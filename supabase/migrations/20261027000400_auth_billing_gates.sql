alter function public.billing_prepare_checkout(uuid,uuid,text,uuid,text,integer,text)
  rename to billing_prepare_checkout_pre_auth;
create function public.billing_prepare_checkout(p_account_id uuid, p_profile_id uuid, p_product text,
  p_request_key uuid, p_provider_product text, p_amount integer, p_environment text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not private.account_verified(p_account_id) then
    raise sqlstate 'PT403' using message = 'Verify your email and secure your account before checkout.';
  end if;
  return public.billing_prepare_checkout_pre_auth(p_account_id,p_profile_id,p_product,p_request_key,
    p_provider_product,p_amount,p_environment);
end;
$$;
revoke all on function public.billing_prepare_checkout_pre_auth(uuid,uuid,text,uuid,text,integer,text)
  from public, anon, authenticated, service_role;
revoke all on function public.billing_prepare_checkout(uuid,uuid,text,uuid,text,integer,text)
  from public, anon, authenticated;
grant execute on function public.billing_prepare_checkout(uuid,uuid,text,uuid,text,integer,text) to service_role;

alter function public.billing_account_state(uuid,uuid) rename to billing_account_state_pre_auth;
create function public.billing_account_state(p_account_id uuid, p_profile_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.account_access_allowed(p_account_id) then
    raise sqlstate 'PT403' using message = 'This profile does not belong to an available account.';
  end if;
  return public.billing_account_state_pre_auth(p_account_id,p_profile_id);
end;
$$;
revoke all on function public.billing_account_state_pre_auth(uuid,uuid) from public, anon, authenticated, service_role;
revoke all on function public.billing_account_state(uuid,uuid) from public, anon, authenticated;
grant execute on function public.billing_account_state(uuid,uuid) to service_role;

alter function public.billing_account_subscriptions(uuid) rename to billing_account_subscriptions_pre_auth;
create function public.billing_account_subscriptions(p_account_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.account_access_allowed(p_account_id) then
    raise sqlstate 'PT403' using message = 'This account is not available.';
  end if;
  return public.billing_account_subscriptions_pre_auth(p_account_id);
end;
$$;
revoke all on function public.billing_account_subscriptions_pre_auth(uuid) from public, anon, authenticated, service_role;
revoke all on function public.billing_account_subscriptions(uuid) from public, anon, authenticated;
grant execute on function public.billing_account_subscriptions(uuid) to service_role;
