create table private.auth_recovery_operations (
  operation_id uuid primary key default gen_random_uuid(),
  nonce_hash text not null unique check (nonce_hash ~ '^[a-f0-9]{64}$'),
  user_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null,
  purpose text not null check (purpose in ('password_recovery','legacy_upgrade','password_change')),
  email text not null check (email = lower(btrim(email))),
  stage text not null default 'issued' check (stage in (
    'issued','rotating','password_rotated','sessions_revoked','complete','rotation_uncertain')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '15 minutes',
  updated_at timestamptz not null default now()
);
create index auth_recovery_by_user on private.auth_recovery_operations(user_id, created_at desc);
alter table private.auth_recovery_operations enable row level security;
revoke all on private.auth_recovery_operations from public, anon, authenticated, service_role;

create function public.begin_account_recovery(
  p_nonce_hash text, p_user_id uuid, p_session_id uuid, p_purpose text, p_email text
) returns table(operation_id uuid, expires_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare row private.auth_recovery_operations%rowtype; normalized_email text := lower(btrim(p_email));
begin
  if p_nonce_hash is null or p_nonce_hash !~ '^[a-f0-9]{64}$'
    or p_user_id is null or p_session_id is null
    or p_purpose is null or p_purpose not in ('password_recovery','legacy_upgrade','password_change')
    or normalized_email is null or normalized_email = '' then
    raise sqlstate 'PT400' using message = 'Invalid recovery operation.';
  end if;
  insert into private.auth_recovery_operations(nonce_hash,user_id,session_id,purpose,email)
    values (p_nonce_hash,p_user_id,p_session_id,p_purpose,normalized_email) on conflict (nonce_hash) do nothing;
  select * into row from private.auth_recovery_operations r where r.nonce_hash = p_nonce_hash for update;
  if row.user_id <> p_user_id or row.session_id <> p_session_id or row.purpose <> p_purpose
    or row.email <> normalized_email then
    raise sqlstate 'PT403' using message = 'Recovery operation binding does not match.';
  end if;
  if row.expires_at <= now() then
    raise sqlstate 'PT410' using message = 'Recovery operation expired.';
  end if;
  return query select row.operation_id, row.expires_at;
end;
$$;
revoke all on function public.begin_account_recovery(text,uuid,uuid,text,text) from public, anon, authenticated;
grant execute on function public.begin_account_recovery(text,uuid,uuid,text,text) to service_role;

create function public.consume_account_recovery(
  p_nonce_hash text, p_user_id uuid, p_session_id uuid, p_purpose text, p_email text
) returns table(accepted boolean, operation_id uuid, stage text, expires_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare row private.auth_recovery_operations%rowtype; normalized_email text := lower(btrim(p_email));
begin
  if p_nonce_hash is null or p_nonce_hash !~ '^[a-f0-9]{64}$'
    or p_user_id is null or p_session_id is null or p_purpose is null
    or normalized_email is null or normalized_email = '' then
    raise sqlstate 'PT400' using message = 'Invalid recovery operation.';
  end if;
  select * into row from private.auth_recovery_operations r where r.nonce_hash = p_nonce_hash for update;
  if row.operation_id is null or row.user_id is distinct from p_user_id
    or row.session_id is distinct from p_session_id or row.purpose is distinct from p_purpose
    or row.email is distinct from normalized_email then
    raise sqlstate 'PT403' using message = 'Recovery operation binding does not match.';
  end if;
  if row.expires_at <= now() then raise sqlstate 'PT410' using message = 'Recovery operation expired.'; end if;
  if row.stage = 'issued' then
    update private.auth_recovery_operations r set stage = 'rotating', updated_at = now()
      where r.operation_id = row.operation_id returning * into row;
    return query select true, row.operation_id, row.stage, row.expires_at;
    return;
  end if;
  return query select row.stage in ('password_rotated','sessions_revoked'), row.operation_id, row.stage, row.expires_at;
end;
$$;
revoke all on function public.consume_account_recovery(text,uuid,uuid,text,text) from public, anon, authenticated;
grant execute on function public.consume_account_recovery(text,uuid,uuid,text,text) to service_role;

create function public.advance_account_recovery(p_operation_id uuid, p_stage text) returns text
language plpgsql security definer set search_path = '' as $$
declare current_stage text;
begin
  select stage into current_stage from private.auth_recovery_operations where operation_id = p_operation_id for update;
  if current_stage is null then raise sqlstate 'PT404' using message = 'Recovery operation was not found.'; end if;
  if (current_stage = 'rotating' and p_stage in ('password_rotated','rotation_uncertain'))
    or (current_stage = 'password_rotated' and p_stage = 'sessions_revoked')
    or (current_stage = 'sessions_revoked' and p_stage = 'complete') then
    update private.auth_recovery_operations set stage = p_stage, updated_at = now()
      where operation_id = p_operation_id;
    return p_stage;
  end if;
  if current_stage = p_stage then return current_stage; end if;
  raise sqlstate 'PT409' using message = 'Invalid recovery stage transition.';
end;
$$;
revoke all on function public.advance_account_recovery(uuid,text) from public, anon, authenticated;
grant execute on function public.advance_account_recovery(uuid,text) to service_role;
