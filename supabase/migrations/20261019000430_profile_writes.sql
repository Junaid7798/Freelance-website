create function private.save_profile(p_profile jsonb, p_publish boolean, p_revision integer,
  p_user_id uuid, p_owner_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare clean jsonb := private.clean_profile(p_profile); previous public.profiles%rowtype;
  target public.profiles%rowtype; v_profile_id uuid; publication jsonb; next_revision integer;
begin
  if p_revision is null or p_revision < 0 or p_publish is null then
    raise sqlstate 'PT400' using message = 'A valid save revision and publish flag are required.';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(coalesce(p_user_id::text, p_owner_hash), 0));
  if p_user_id is null then perform private.assert_legacy_owner(p_owner_hash); end if;
  select * into target from public.profiles where handle = clean ->> 'username' for update;
  if target.id is not null and not (coalesce(target.owner_user_id = p_user_id, false)
    or coalesce(target.legacy_owner_hash = p_owner_hash, false)) then
    raise sqlstate 'PT403' using message = 'This handle belongs to another creator. Choose a different handle.';
  end if;
  if target.id is not null and target.payload_id <> clean ->> 'id' then
    raise sqlstate 'PT409' using message = 'This handle already has a page. Open that profile or choose another handle.';
  end if;
  select * into previous from public.profiles where payload_id = clean ->> 'id'
    and (owner_user_id = p_user_id or legacy_owner_hash = p_owner_hash) for update;
  if p_user_id is null and previous.id is null then
    raise sqlstate 'PT401' using message = 'Sign in to create a new profile. Existing browser profiles remain editable.';
  end if;
  if (previous.id is null and p_revision <> 0) or
    (previous.id is not null and previous.revision <> p_revision) then
    raise sqlstate 'PT409' using message = 'This profile changed in another tab. Reload before saving again.';
  end if;
  v_profile_id := coalesce(previous.id, gen_random_uuid());
  perform private.check_profile_quota(v_profile_id, clean, previous.draft, p_publish,
    p_user_id);
  perform private.assert_profile_assets(clean, p_user_id, p_owner_hash);
  next_revision := coalesce(previous.revision, 0) + 1;
  insert into public.profiles(id,payload_id,handle,owner_user_id,legacy_owner_hash,draft,revision)
    values(v_profile_id,clean ->> 'id',clean ->> 'username',p_user_id,p_owner_hash,clean,next_revision)
    on conflict(id) do update set handle = excluded.handle,draft = excluded.draft,
      revision = excluded.revision,updated_at = now();
  update public.profile_assets set profile_id = v_profile_id
    where id in (select private.profile_asset_ids(clean)) and public.profile_assets.profile_id is null;
  select document into publication from public.published_profiles where profile_id = v_profile_id;
  if p_publish then publication := clean;
  elsif publication is not null then
    publication := publication || jsonb_build_object('username', clean ->> 'username');
  end if;
  if publication is not null then
    insert into public.published_profiles(profile_id,handle,document)
      values(v_profile_id,clean ->> 'username',publication)
      on conflict(profile_id) do update set handle = excluded.handle,document = excluded.document,
        published_at = case when p_publish then now() else public.published_profiles.published_at end;
    delete from public.published_profile_assets where profile_id = v_profile_id;
    insert into public.published_profile_assets(profile_id,asset_id)
      select v_profile_id, a.id from public.profile_assets a
      where a.id in (select private.profile_asset_ids(publication));
  end if;
  return jsonb_build_object('profile',private.profile_document(v_profile_id,clean),'revision',next_revision,
    'published',publication is not null,'isPublishedVersion',publication is not null and publication = clean,'canEdit',true);
exception when unique_violation then
  raise sqlstate 'PT409' using message = 'This handle or profile is already in use. Reload and choose another handle.';
end;
$$;
revoke all on function private.save_profile(jsonb,boolean,integer,uuid,text) from public, anon, authenticated;

create function public.account_save_editor_profile(p_user_id uuid,p_profile jsonb,p_publish boolean,p_revision integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_confirmed_user(p_user_id);
  return private.save_profile(p_profile,p_publish,p_revision,p_user_id,null);
end;
$$;
revoke all on function public.account_save_editor_profile(uuid,jsonb,boolean,integer) from public, anon, authenticated;
grant execute on function public.account_save_editor_profile(uuid,jsonb,boolean,integer) to service_role;

create function public.legacy_save_editor_profile(p_owner_hash text,p_profile jsonb,p_publish boolean,p_revision integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_legacy_owner(p_owner_hash);
  return private.save_profile(p_profile,p_publish,p_revision,null,p_owner_hash);
end;
$$;
revoke all on function public.legacy_save_editor_profile(text,jsonb,boolean,integer) from public, anon, authenticated;
grant execute on function public.legacy_save_editor_profile(text,jsonb,boolean,integer) to service_role;
