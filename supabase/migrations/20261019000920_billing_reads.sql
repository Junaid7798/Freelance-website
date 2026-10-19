create function public.billing_account_state(p_account_id uuid, p_profile_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare entitlement public.profile_entitlements%rowtype; checkout public.billing_checkouts%rowtype;
begin
  if not exists (select 1 from auth.users where id = p_account_id and email_confirmed_at is not null)
    or not exists (select 1 from public.profiles where id = p_profile_id and owner_user_id = p_account_id) then
    raise sqlstate 'PT403' using message = 'This profile does not belong to a verified account.';
  end if;
  select * into entitlement from public.profile_entitlements where profile_id = p_profile_id;
  select * into checkout from public.billing_checkouts where profile_id = p_profile_id
    and environment = (select billing_environment from private.runtime_config where id)
    order by created_at desc limit 1;
  return jsonb_build_object('profileId',p_profile_id,'plan',case when entitlement.tier = 'pro'
      and entitlement.status = 'active' and (entitlement.ends_at is null or entitlement.ends_at > now()) then 'pro' else 'free' end,
    'validUntil',entitlement.ends_at,'checkoutStatus',checkout.status,'customer',checkout.customer_id,
    'billingEnvironment',(select billing_environment from private.runtime_config where id),
    'founderRemaining',(select count(*) from public.founder_slots where user_id is null));
end;
$$;

create function public.billing_find_checkout(p_id uuid default null, p_session text default null,
  p_subscription text default null) returns jsonb
language sql stable security definer set search_path = '' as $$
  select to_jsonb(c) from public.billing_checkouts c where c.id = p_id or c.provider_session_id = p_session
    or c.provider_subscription_id = p_subscription limit 1;
$$;
create function public.billing_account_profile(p_account_id uuid, p_handle text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare profile_id uuid;
begin
  perform private.assert_confirmed_user(p_account_id);
  select id into profile_id from public.profiles where handle = private.normalized_handle(p_handle) and owner_user_id = p_account_id;
  if profile_id is null then raise sqlstate 'PT404' using message = 'Choose a profile owned by your account.'; end if;
  return jsonb_build_object('profileId',profile_id);
end;
$$;
revoke all on function public.billing_account_state(uuid,uuid) from public, anon, authenticated;
revoke all on function public.billing_find_checkout(uuid,text,text) from public, anon, authenticated;
revoke all on function public.billing_account_profile(uuid,text) from public, anon, authenticated;
grant execute on function public.billing_account_state(uuid,uuid) to service_role;
grant execute on function public.billing_find_checkout(uuid,text,text) to service_role;
grant execute on function public.billing_account_profile(uuid,text) to service_role;

create function public.billing_queue_health() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'deadEvents',(select count(*) from public.billing_events where status = 'dead'),
    'overdueEvents',(select count(*) from public.billing_events where status in ('pending','retry') and received_at < now() - interval '15 minutes'),
    'uncertainCheckouts',(select count(*) from public.billing_checkouts where status = 'creating' and created_at < now() - interval '15 minutes')
  );
$$;
revoke all on function public.billing_queue_health() from public, anon, authenticated;
grant execute on function public.billing_queue_health() to service_role;
