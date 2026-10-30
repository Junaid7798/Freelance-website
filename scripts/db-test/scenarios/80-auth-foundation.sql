begin;

create function pg_temp.assert(ok boolean, message text) returns void language plpgsql as $fn$
begin
  if ok is not true then raise exception 'ASSERT FAILED: %', message; end if;
end
$fn$;

create function pg_temp.auth_metadata(email text, legacy boolean, proof boolean default true) returns jsonb
language sql stable as $fn$
  select jsonb_build_object('flought_auth', jsonb_strip_nulls(jsonb_build_object(
    'version',1,'legacy_access',legacy,
    'verified_email',case when proof then lower(btrim(email)) end,
    'verified_at',case when proof then now()::text end,
    'credential_secured',case when proof then true end,
    'needs_reverification',case when proof then false end)))
$fn$;

do $$
declare strict_user uuid := gen_random_uuid(); changed_email uuid := gen_random_uuid();
  legacy_user uuid := gen_random_uuid(); unconfirmed uuid := gen_random_uuid();
  session_id uuid := gen_random_uuid(); operation uuid; expired_operation uuid; result record; cutoff timestamptz; cutover jsonb;
  v_profile_id uuid; v_lead_id uuid; verified_lead_id uuid; recipient_count integer; mail_claim jsonb; stale_status text;
begin
  insert into auth.users(id,email,email_confirmed_at,raw_app_meta_data,raw_user_meta_data) values
    (strict_user,'verified@example.com',now(),pg_temp.auth_metadata('verified@example.com',false),'{}'),
    (changed_email,'changed@example.com',now(),pg_temp.auth_metadata('old@example.com',false),'{}'),
    (legacy_user,'legacy@example.com',now(),pg_temp.auth_metadata('legacy@example.com',true,false),'{}'),
    (unconfirmed,'pending@example.com',null,'{}',jsonb_build_object('flought_auth',pg_temp.auth_metadata('pending@example.com',false)));

  perform pg_temp.assert(private.account_verified(strict_user), 'current server app metadata proves a confirmed email');
  update auth.users set raw_app_meta_data = jsonb_set(raw_app_meta_data,
    '{flought_auth,verified_at}','"not-a-timestamp"'::jsonb) where id = strict_user;
  perform pg_temp.assert(not private.account_verified(strict_user), 'invalid proof timestamp fails closed');
  update auth.users set raw_app_meta_data = pg_temp.auth_metadata('verified@example.com',false,true) where id = strict_user;
  update auth.users set raw_app_meta_data = jsonb_set(raw_app_meta_data,
    '{flought_auth,needs_reverification}','true'::jsonb) where id = strict_user;
  perform pg_temp.assert(not private.account_verified(strict_user), 'reverification flag blocks stale proof');
  update auth.users set raw_app_meta_data = pg_temp.auth_metadata('verified@example.com',false,true) where id = strict_user;
  perform pg_temp.assert(not private.account_verified(changed_email), 'email changes invalidate an earlier proof');
  perform pg_temp.assert(not private.account_verified(unconfirmed), 'user metadata cannot prove a provider-confirmed email');
  perform pg_temp.assert(private.account_access_allowed(legacy_user), 'explicit legacy marker preserves confirmed access');
  perform pg_temp.assert(not private.account_verified(legacy_user), 'legacy access does not imply fresh mailbox proof');

  perform pg_temp.assert(public.auth_email_state('  VERIFIED@EXAMPLE.COM ') = 'confirmed', 'email lookup normalizes case and whitespace');
  perform pg_temp.assert(public.auth_email_state('pending@example.com') = 'unconfirmed', 'email lookup distinguishes unconfirmed accounts');
  perform pg_temp.assert(public.auth_email_state('new@example.com') = 'new', 'email lookup reports new addresses');
  perform pg_temp.assert(not has_function_privilege('anon','public.auth_email_state(text)','execute'), 'email state is not browser callable');
  perform pg_temp.assert(not has_function_privilege('authenticated','private.account_verified(uuid)','execute'), 'verification helper denies arbitrary authenticated lookups');
  perform pg_temp.assert(not has_function_privilege('authenticated','private.account_access_allowed(uuid)','execute'), 'continuity helper denies arbitrary authenticated lookups');
  perform pg_temp.assert(has_function_privilege('service_role','public.auth_google_ready()','execute'), 'service can inspect OAuth readiness');
  perform pg_temp.assert(not has_function_privilege('anon','public.auth_google_ready()','execute'), 'OAuth readiness is not public');

  cutover := public.auth_cutover_status();
  cutoff := (cutover ->> 'cutover_at')::timestamptz;
  perform pg_temp.assert(cutover ? 'cutover_at' and cutover ->> 'finalized_at' is null, 'service reads the cutoff before finalization');
  update auth.users set created_at = cutoff - interval '1 second', raw_app_meta_data = '{}' where id = legacy_user;
  begin
    perform public.finalize_auth_cutover();
    raise exception 'FAIL: cutover finalized without explicit legacy proof metadata';
  exception when sqlstate 'PT409' then null; end;
  update auth.users set raw_app_meta_data = pg_temp.auth_metadata('legacy@example.com',true,false)
    where id = legacy_user;
  perform public.finalize_auth_cutover();
  cutover := public.auth_cutover_status();
  perform pg_temp.assert(cutover ->> 'finalized_at' is not null, 'cutover finalization is durable and visible to the service');
  perform pg_temp.assert(not public.auth_google_ready(), 'legacy cohort keeps OAuth disabled until upgraded');
  insert into public.profiles(payload_id,handle,owner_user_id,draft)
    values ('auth-legacy','auth-legacy',legacy_user,jsonb_build_object('id','auth-legacy','username','auth-legacy'))
    returning id into v_profile_id;
  insert into public.profile_leads(profile_id,email) values (v_profile_id,'lead@example.com') returning id into v_lead_id;
  insert into public.profile_leads(profile_id,email) values (v_profile_id,'verified-lead@example.com') returning id into verified_lead_id;
  insert into private.mail_outbox(profile_id,lead_id,recipient) values (v_profile_id,verified_lead_id,'legacy@example.com');
  select count(*) into recipient_count from private.mail_outbox m where m.profile_id = v_profile_id and m.status = 'pending';
  perform pg_temp.assert(recipient_count = 0, 'legacy-only access cannot queue subscriber email to an unverified owner');
  alter table private.mail_outbox disable trigger mail_outbox_verified_recipient;
  insert into private.mail_outbox(profile_id,lead_id,recipient) values (v_profile_id,v_lead_id,'legacy@example.com');
  alter table private.mail_outbox enable trigger mail_outbox_verified_recipient;
  mail_claim := public.claim_mail_notices();
  select status into stale_status from private.mail_outbox where profile_id = v_profile_id;
  perform pg_temp.assert(mail_claim = '[]'::jsonb and stale_status = 'skipped', 'legacy pending mail is suppressed at dispatch');
  update auth.users set raw_app_meta_data = pg_temp.auth_metadata('legacy@example.com',true,true)
    where id = legacy_user;
  perform pg_temp.assert(not public.auth_google_ready(), 'unmarked confirmed account still blocks OAuth readiness');
  update auth.users set raw_app_meta_data = pg_temp.auth_metadata('changed@example.com',false,true)
    where id = changed_email;
  perform pg_temp.assert(public.auth_google_ready(), 'OAuth readiness opens after all confirmed users have strict proof');
  insert into private.mail_outbox(profile_id,lead_id,recipient) values (v_profile_id,verified_lead_id,'legacy@example.com');
  select count(*) into recipient_count from private.mail_outbox m where m.profile_id = v_profile_id and m.status = 'pending';
  perform pg_temp.assert(recipient_count = 1, 'strictly verified owner can receive subscriber notification');
  mail_claim := public.claim_mail_notices();
  perform pg_temp.assert(jsonb_array_length(mail_claim) = 1, 'verified pending mail is claimable');

  insert into auth.sessions(id,user_id,not_after) values (session_id,strict_user,now()+interval '1 hour');
  perform pg_temp.assert(public.auth_session_is_active(strict_user,session_id), 'live session is recognized for its owner');
  perform pg_temp.assert(not public.auth_session_is_active(changed_email,session_id), 'session lookup binds the account id');
  perform set_config('request.jwt.claims',jsonb_build_object('sub',strict_user,'session_id',session_id)::text,true);
  perform pg_temp.assert(private.confirmed_user() = strict_user, 'authenticated account helper accepts a live session');
  update auth.sessions set not_after = now()-interval '1 second' where id = session_id;
  perform pg_temp.assert(not public.auth_session_is_active(strict_user,session_id), 'expired sessions are rejected');
  begin
    perform private.confirmed_user();
    raise exception 'FAIL: authorization accepted a revoked live session';
  exception when sqlstate 'PT401' then null; end;
  update auth.sessions set not_after = null where id = session_id;

  insert into auth.sessions(id,user_id) values (session_id,strict_user) on conflict (id) do nothing;
  select * into result from public.begin_account_recovery(repeat('a',64),strict_user,session_id,'legacy_upgrade','verified@example.com');
  operation := result.operation_id;
  select * into result from public.consume_account_recovery(repeat('a',64),strict_user,session_id,'legacy_upgrade','verified@example.com');
  perform pg_temp.assert(result.accepted and result.stage = 'rotating', 'first recovery consumer atomically claims password rotation');
  begin
    perform public.consume_account_recovery(repeat('a',64),null,session_id,'legacy_upgrade','verified@example.com');
    raise exception 'FAIL: recovery accepted a null user binding';
  exception when sqlstate 'PT400' then null; end;
  select * into result from public.consume_account_recovery(repeat('a',64),strict_user,session_id,'legacy_upgrade','verified@example.com');
  perform pg_temp.assert(not result.accepted and result.stage = 'rotating', 'replay cannot repeat an in-flight password rotation');
  begin
    perform public.advance_account_recovery(operation,'complete');
    raise exception 'FAIL: recovery stage skipped required security work';
  exception when sqlstate 'PT409' then null; end;
  perform public.advance_account_recovery(operation,'password_rotated');
  select * into result from public.consume_account_recovery(repeat('a',64),strict_user,session_id,'legacy_upgrade','verified@example.com');
  perform pg_temp.assert(result.accepted and result.stage = 'password_rotated', 'retry resumes after rotation without reopening it');
  perform public.advance_account_recovery(operation,'sessions_revoked');
  perform public.advance_account_recovery(operation,'complete');
  select * into result from public.consume_account_recovery(repeat('a',64),strict_user,session_id,'legacy_upgrade','verified@example.com');
  perform pg_temp.assert(not result.accepted and result.stage = 'complete', 'completed recovery cannot be reused');
  select * into result from public.begin_account_recovery(repeat('b',64),strict_user,session_id,'password_change','verified@example.com');
  select * into result from public.consume_account_recovery(repeat('b',64),strict_user,session_id,'password_change','verified@example.com');
  perform pg_temp.assert(result.accepted and result.stage = 'rotating', 'password change uses a separate bound recovery purpose');
  select * into result from public.begin_account_recovery(repeat('d',64),strict_user,session_id,'password_recovery','verified@example.com');
  perform public.consume_account_recovery(repeat('d',64),strict_user,session_id,'password_recovery','verified@example.com');
  perform public.advance_account_recovery(result.operation_id,'issued');
  select * into result from public.consume_account_recovery(repeat('d',64),strict_user,session_id,'password_recovery','verified@example.com');
  perform pg_temp.assert(result.accepted and result.stage = 'rotating', 'a refused password reopens the proof for one more try');
  perform public.advance_account_recovery(result.operation_id,'password_rotated');
  begin
    perform public.advance_account_recovery(result.operation_id,'issued');
    raise exception 'FAIL: a rotated password reopened its recovery proof';
  exception when sqlstate 'PT409' then null; end;
  select * into result from public.begin_account_recovery(repeat('c',64),strict_user,session_id,'password_recovery','verified@example.com');
  expired_operation := result.operation_id;
  perform public.consume_account_recovery(repeat('c',64),strict_user,session_id,'password_recovery','verified@example.com');
  perform public.advance_account_recovery(expired_operation,'password_rotated');
  update private.auth_recovery_operations set expires_at = now()-interval '1 second' where operation_id = expired_operation;
  begin
    perform public.consume_account_recovery(repeat('c',64),strict_user,session_id,'password_recovery','verified@example.com');
    raise exception 'FAIL: recovery resumed after its 15-minute operation window';
  exception when sqlstate 'PT410' then null; end;
  begin
    perform public.begin_account_recovery(repeat('c',64),strict_user,session_id,'password_recovery','verified@example.com');
    raise exception 'FAIL: begin returned an expired retry grant';
  exception when sqlstate 'PT410' then null; end;
  perform pg_temp.assert(not has_function_privilege('authenticated','public.consume_account_recovery(text,uuid,uuid,text,text)','execute'), 'recovery operation is service-only');
end $$;

rollback;
