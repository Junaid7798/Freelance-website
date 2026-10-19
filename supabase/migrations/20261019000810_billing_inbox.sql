create function public.billing_receive_event(p_id text, p_hash text, p_type text, p_hint jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare entry public.billing_events%rowtype;
begin
  insert into public.billing_events(event_id, body_hash, event_type, hint)
    values (p_id, p_hash, p_type, p_hint) on conflict (event_id) do nothing;
  select * into entry from public.billing_events where event_id = p_id;
  if entry.body_hash <> p_hash then raise sqlstate 'PT409' using message = 'Webhook ID payload conflict.'; end if;
  return jsonb_build_object('status',entry.status);
end;
$$;

create function public.billing_claim_event(p_token uuid, p_id text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare entry public.billing_events%rowtype;
begin
  update public.billing_events set status = 'dead',last_error = 'retry_limit'
    where attempts >= 8 and status in ('pending','retry') and lease_until < now();
  select * into entry from public.billing_events
    where (p_id is null or event_id = p_id) and status in ('pending','retry') and attempts < 8
      and next_attempt_at <= now() and (lease_until is null or lease_until < now())
    order by received_at limit 1 for update skip locked;
  if entry.event_id is null then return null; end if;
  update public.billing_events set lease_token = p_token, lease_until = now() + interval '2 minutes',
    attempts = attempts + 1 where event_id = entry.event_id returning * into entry;
  return to_jsonb(entry);
end;
$$;

create function public.billing_finish_event(p_id text, p_token uuid, p_error text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  update public.billing_events set
    status = case when p_error is null then 'processed' when attempts >= 8 then 'dead' else 'retry' end,
    processed_at = case when p_error is null then now() else null end,
    next_attempt_at = now() + interval '5 minutes', last_error = left(p_error, 100), lease_until = null
    where event_id = p_id and lease_token = p_token;
  return jsonb_build_object('recorded',found);
end;
$$;

create function public.billing_lock_checkout(p_id uuid, p_token uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare entry public.billing_checkouts%rowtype;
begin
  update public.billing_checkouts set reconcile_token = p_token, reconcile_until = now() + interval '2 minutes'
    where id = p_id and (reconcile_until is null or reconcile_until < now()) returning * into entry;
  if entry.id is null then raise sqlstate 'PT409' using message = 'Checkout reconciliation is already running.'; end if;
  return to_jsonb(entry);
end;
$$;

create function public.billing_reconcile_candidates(p_environment text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(c)), '[]'::jsonb) from (
    select id from public.billing_checkouts where environment = p_environment
      and (reconcile_until is null or reconcile_until < now())
      and (reconciled_at is null or reconciled_at < now() - interval '15 minutes')
    order by reconciled_at nulls first, created_at limit 3
  ) c;
$$;

revoke all on function public.billing_receive_event(text,text,text,jsonb) from public, anon, authenticated;
revoke all on function public.billing_claim_event(uuid,text) from public, anon, authenticated;
revoke all on function public.billing_finish_event(text,uuid,text) from public, anon, authenticated;
revoke all on function public.billing_lock_checkout(uuid,uuid) from public, anon, authenticated;
revoke all on function public.billing_reconcile_candidates(text) from public, anon, authenticated;
grant execute on function public.billing_receive_event(text,text,text,jsonb) to service_role;
grant execute on function public.billing_claim_event(uuid,text) to service_role;
grant execute on function public.billing_finish_event(text,uuid,text) to service_role;
grant execute on function public.billing_lock_checkout(uuid,uuid) to service_role;
grant execute on function public.billing_reconcile_candidates(text) to service_role;
