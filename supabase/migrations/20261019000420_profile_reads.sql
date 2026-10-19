create function private.editor_profile(p_handle text, p_user_id uuid, p_owner_hash text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare entry public.profiles%rowtype; publication jsonb; owns boolean; document jsonb;
begin
  if p_handle is not null then
    select * into entry from public.profiles where handle = private.normalized_handle(p_handle);
  else
    select * into entry from public.profiles where owner_user_id = p_user_id or legacy_owner_hash = p_owner_hash
      order by updated_at desc, id limit 1;
  end if;
  if entry.id is null then
    return jsonb_build_object('profile',null,'revision',0,'published',false,'isPublishedVersion',false,'canEdit',true);
  end if;
  owns := coalesce(entry.owner_user_id = p_user_id, false) or coalesce(entry.legacy_owner_hash = p_owner_hash, false);
  select pp.document into publication from public.published_profiles pp where pp.profile_id = entry.id;
  document := case when owns then entry.draft else publication end;
  return jsonb_build_object('profile',case when owns then private.profile_document(entry.id,document)
    else private.public_profile_document(entry.id,document) end,
    'revision',case when owns then entry.revision else 0 end,'published',publication is not null,
    'isPublishedVersion',publication is not null and document = publication,'canEdit',owns);
end;
$$;
revoke all on function private.editor_profile(text,uuid,text) from public, anon, authenticated;

create function public.get_published_profile(p_handle text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare result jsonb;
begin
  select private.public_profile_document(profile_id, document) into result from public.published_profiles
    where handle = private.normalized_handle(p_handle);
  return result;
exception when sqlstate 'PT400' then return null;
end;
$$;
revoke all on function public.get_published_profile(text) from public, anon, authenticated;
grant execute on function public.get_published_profile(text) to anon, authenticated, service_role;

create function public.account_get_editor_profile(p_handle text default null) returns jsonb
language sql stable security definer set search_path = '' as $$
  select private.editor_profile(p_handle, private.confirmed_user(), null);
$$;
revoke all on function public.account_get_editor_profile(text) from public, anon, authenticated;
grant execute on function public.account_get_editor_profile(text) to authenticated;

create function public.legacy_get_editor_profile(p_owner_hash text, p_handle text default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.assert_legacy_owner(p_owner_hash);
  return private.editor_profile(p_handle, null, p_owner_hash);
end;
$$;
revoke all on function public.legacy_get_editor_profile(text,text) from public, anon, authenticated;
grant execute on function public.legacy_get_editor_profile(text,text) to service_role;
