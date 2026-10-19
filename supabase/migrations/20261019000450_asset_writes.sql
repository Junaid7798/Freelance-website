create function private.asset_document(p_asset public.profile_assets) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object('id',(p_asset).id,'objectPath',(p_asset).object_path,
    'mime',(p_asset).mime,'byteSize',(p_asset).byte_size);
$$;
revoke all on function private.asset_document(public.profile_assets) from public, anon, authenticated;

create function private.register_asset(p_id uuid,p_mime text,p_byte_size bigint,p_user_id uuid,p_owner_hash text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare asset public.profile_assets%rowtype; object_path text;
begin
  if p_id is null or p_mime is null or p_mime not in ('image/jpeg','image/png','image/webp','image/gif')
    or p_byte_size is null or p_byte_size < 1 or p_byte_size > 5242880 then
    raise sqlstate 'PT400' using message = 'Choose a JPEG, PNG, WebP or GIF image smaller than 5 MB.';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(coalesce(p_user_id::text,p_owner_hash),0));
  if p_user_id is null then
    perform private.assert_legacy_owner(p_owner_hash);
    if not exists (select 1 from public.profiles where legacy_owner_hash = p_owner_hash) then
      raise sqlstate 'PT401' using message = 'Sign in to upload an image for a new profile.';
    end if;
  end if;
  object_path := 'assets/' || p_id::text;
  insert into public.profile_assets(id,owner_user_id,legacy_owner_hash,object_path,mime,byte_size)
    values(p_id,p_user_id,p_owner_hash,object_path,p_mime,p_byte_size) returning * into asset;
  return private.asset_document(asset);
exception when unique_violation then
  raise sqlstate 'PT409' using message = 'This image identifier is already in use. Retry the upload.';
end;
$$;
revoke all on function private.register_asset(uuid,text,bigint,uuid,text) from public, anon, authenticated;

create function public.account_register_asset(p_user_id uuid,p_id uuid,p_mime text,p_byte_size bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_confirmed_user(p_user_id);
  return private.register_asset(p_id,p_mime,p_byte_size,p_user_id,null);
end;
$$;
revoke all on function public.account_register_asset(uuid,uuid,text,bigint) from public, anon, authenticated;
grant execute on function public.account_register_asset(uuid,uuid,text,bigint) to service_role;

create function public.legacy_register_asset(p_owner_hash text,p_id uuid,p_mime text,p_byte_size bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_legacy_owner(p_owner_hash);
  return private.register_asset(p_id,p_mime,p_byte_size,null,p_owner_hash);
end;
$$;
revoke all on function public.legacy_register_asset(text,uuid,text,bigint) from public, anon, authenticated;
grant execute on function public.legacy_register_asset(text,uuid,text,bigint) to service_role;
