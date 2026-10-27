create or replace function private.confirmed_user() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare actor_id uuid := auth.uid();
begin
  if actor_id is null or not private.current_session_is_active(actor_id)
    or not private.account_access_allowed(actor_id) then
    raise sqlstate 'PT401' using message = 'Confirm your email and sign in to continue.';
  end if;
  return actor_id;
end;
$$;
revoke all on function private.confirmed_user() from public, anon, authenticated;
grant execute on function private.confirmed_user() to authenticated;

create function private.auth_notification_recipient_allowed(p_profile_id uuid, p_checkout_id uuid,
  p_kind text, p_recipient text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case p_kind
    when 'subscriber' then exists (
      select 1 from public.profiles p join auth.users u on u.id = p.owner_user_id
      where p.id = p_profile_id and lower(btrim(u.email)) = lower(btrim(p_recipient))
        and private.account_verified(u.id))
    when 'renewal_reminder' then exists (
      select 1 from public.billing_checkouts c join auth.users u on u.id = c.user_id
      where c.id = p_checkout_id and lower(btrim(u.email)) = lower(btrim(p_recipient))
        and private.account_verified(u.id))
    else false
  end;
$$;
revoke all on function private.auth_notification_recipient_allowed(uuid,uuid,text,text)
  from public, anon, authenticated, service_role;

create function private.enforce_verified_mail_recipient() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not private.auth_notification_recipient_allowed(new.profile_id,new.checkout_id,new.kind,new.recipient) then
    return null;
  end if;
  return new;
end;
$$;
revoke all on function private.enforce_verified_mail_recipient() from public, anon, authenticated;
create trigger mail_outbox_verified_recipient before insert on private.mail_outbox
  for each row execute function private.enforce_verified_mail_recipient();

create or replace function public.claim_mail_notices() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare result jsonb;
begin
  update private.mail_outbox m set status = 'skipped', last_error = 'Recipient is no longer verified.'
    where m.kind = 'subscriber' and m.status = 'pending'
      and not private.auth_notification_recipient_allowed(m.profile_id,m.checkout_id,m.kind,m.recipient);
  with claimed as (
    update private.mail_outbox m set status = 'sending', claimed_at = now()
    where m.id in (select candidate.id from private.mail_outbox candidate
      where candidate.kind = 'subscriber' and candidate.status = 'pending'
        and candidate.next_attempt_at <= now()
        and private.auth_notification_recipient_allowed(candidate.profile_id,candidate.checkout_id,
          candidate.kind,candidate.recipient)
      order by candidate.created_at limit 10 for update skip locked)
    returning m.id, m.recipient, m.lead_id)
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'recipient',recipient,'leadId',lead_id)),'[]'::jsonb)
    into result from claimed;
  return result;
end;
$$;

create or replace function public.claim_renewal_reminders() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare result jsonb;
begin
  update private.mail_outbox m set status = 'skipped', last_error = 'Recipient is no longer verified.'
    where m.kind = 'renewal_reminder'
      and (m.status = 'pending' or (m.status = 'sending' and m.claimed_at < now() - interval '15 minutes'))
      and not private.auth_notification_recipient_allowed(m.profile_id,m.checkout_id,m.kind,m.recipient);
  update private.mail_outbox m set status = 'skipped', last_error = 'No renewal is due.'
    where m.kind = 'renewal_reminder'
      and (m.status = 'pending' or (m.status = 'sending' and m.claimed_at < now() - interval '15 minutes'))
      and not exists (select 1 from public.billing_checkouts c where c.id = m.checkout_id
        and c.status = 'paid' and c.subscription_status = 'active' and not c.cancel_at_period_end
        and c.next_billing_at > now() and abs(extract(epoch from (m.renews_at - c.next_billing_at))) < 172800);
  with claimed as (
    update private.mail_outbox set status = 'sending', claimed_at = now()
    where id in (select candidate.id from private.mail_outbox candidate
      where candidate.kind = 'renewal_reminder'
        and ((candidate.status = 'pending' and candidate.next_attempt_at <= now())
          or (candidate.status = 'sending' and candidate.claimed_at < now() - interval '15 minutes'))
        and private.auth_notification_recipient_allowed(candidate.profile_id,candidate.checkout_id,
          candidate.kind,candidate.recipient)
      order by candidate.created_at limit 10 for update skip locked)
    returning id, recipient, renews_at, checkout_id)
  select coalesce(jsonb_agg(jsonb_build_object('id',cl.id,'recipient',cl.recipient,'renewsAt',cl.renews_at,
      'product',c.product_key,'amountCents',c.amount_cents)), '[]'::jsonb)
    into result from claimed cl join public.billing_checkouts c on c.id = cl.checkout_id;
  return result;
end;
$$;
