create table public.founder_slots (
  slot integer primary key check (slot between 1 and 100),
  user_id uuid unique references auth.users(id),
  profile_id uuid unique references public.profiles(id),
  checkout_id uuid unique references public.billing_checkouts(id),
  reserved_at timestamptz,
  claimed_at timestamptz,
  check ((user_id is null and profile_id is null and checkout_id is null) or
    (user_id is not null and profile_id is not null and checkout_id is not null and reserved_at is not null))
);
insert into public.founder_slots(slot) select generate_series(1, 100);
alter table public.founder_slots enable row level security;
revoke all on public.founder_slots from public, anon, authenticated;
grant select, update on public.founder_slots to service_role;

create function public.billing_prepare_checkout(p_account_id uuid, p_profile_id uuid, p_product text,
  p_request_key uuid, p_provider_product text, p_amount integer, p_environment text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare entry public.billing_checkouts%rowtype; slot_number integer; existing_slot public.founder_slots%rowtype;
begin
  if not exists (select 1 from auth.users where id = p_account_id and email_confirmed_at is not null) then
    raise sqlstate 'PT403' using message = 'Confirm your email before checkout.';
  end if;
  if not exists (select 1 from public.profiles where id = p_profile_id and owner_user_id = p_account_id) then
    raise sqlstate 'PT403' using message = 'This profile does not belong to your account.';
  end if;
  if not exists (select 1 from private.runtime_config where id and billing_environment = p_environment) then
    raise sqlstate 'PT503' using message = 'Billing environment needs operator verification.';
  end if;
  if p_amount <> (case p_product when 'proMonthly' then 599 when 'proAnnual' then 4900
      when 'founderLifetime' then 9900 when 'lifetime' then 19900 else -1 end) then
    raise sqlstate 'PT400' using message = 'Invalid billing product.';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('flought.billing.checkout', 0));
  select * into entry from public.billing_checkouts where user_id = p_account_id and request_key = p_request_key;
  if entry.id is not null then
    if entry.profile_id <> p_profile_id or entry.product_key <> p_product or entry.environment <> p_environment then
      raise sqlstate 'PT409' using message = 'This request key was already used for another checkout.';
    end if;
    return jsonb_build_object('checkout',to_jsonb(entry),'create',false);
  end if;
  select * into entry from public.billing_checkouts where profile_id = p_profile_id
    and product_key = p_product and status in ('creating','ready','paid');
  if entry.id is not null then return jsonb_build_object('checkout',to_jsonb(entry),'create',false); end if;
  if p_product = 'founderLifetime' then
    select * into existing_slot from public.founder_slots where user_id = p_account_id;
    if existing_slot.checkout_id is not null then
      if existing_slot.profile_id <> p_profile_id then
        raise sqlstate 'PT409' using message = 'Your founder allocation belongs to another profile. Choose the standard lifetime plan.';
      end if;
      select * into entry from public.billing_checkouts where id = existing_slot.checkout_id;
      return jsonb_build_object('checkout',to_jsonb(entry),'create',false);
    end if;
    select slot into slot_number from public.founder_slots where user_id is null order by slot limit 1 for update;
    if slot_number is null then raise sqlstate 'PT409' using message = 'Founder allocation is full. Choose the standard lifetime plan.'; end if;
  end if;
  insert into public.billing_checkouts(user_id,profile_id,request_key,product_key,provider_product_id,amount_cents,environment)
    values (p_account_id,p_profile_id,p_request_key,p_product,p_provider_product,p_amount,p_environment) returning * into entry;
  if slot_number is not null then
    update public.founder_slots set user_id = p_account_id, profile_id = p_profile_id, checkout_id = entry.id,
      reserved_at = now() where slot = slot_number;
  end if;
  return jsonb_build_object('checkout',to_jsonb(entry),'create',true);
end;
$$;

create function public.billing_attach_checkout(p_id uuid, p_session text, p_url text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  update public.billing_checkouts set provider_session_id = p_session, checkout_url = p_url,
    status = case when status = 'creating' then 'ready' else status end
    where id = p_id and (provider_session_id is null or provider_session_id = p_session);
  if not found then raise sqlstate 'PT409' using message = 'Checkout session conflict.'; end if;
  return jsonb_build_object('attached',true);
end;
$$;
revoke all on function public.billing_prepare_checkout(uuid,uuid,text,uuid,text,integer,text) from public, anon, authenticated;
revoke all on function public.billing_attach_checkout(uuid,text,text) from public, anon, authenticated;
grant execute on function public.billing_prepare_checkout(uuid,uuid,text,uuid,text,integer,text) to service_role;
grant execute on function public.billing_attach_checkout(uuid,text,text) to service_role;
