create or replace function public.billing_finish_event(p_id text, p_token uuid, p_error text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare updated integer;
begin
  update public.billing_events set
    status = case when p_error is null then 'processed' when attempts >= 8 then 'dead' else 'retry' end,
    processed_at = case when p_error is null then now() else null end,
    next_attempt_at = case when p_error is null then next_attempt_at
      else now() + make_interval(secs => least(300, 30 * power(2, greatest(0, attempts - 1)))) end,
    last_error = left(p_error, 100), lease_until = null
    where event_id = p_id and lease_token = p_token;
  get diagnostics updated = row_count;
  return jsonb_build_object('recorded', updated > 0);
end;
$$;

create or replace function public.billing_queue_health() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'deadEvents',(select count(*) from public.billing_events where status = 'dead'),
    'overdueEvents',(select count(*) from public.billing_events where status in ('pending','retry') and received_at < now() - interval '15 minutes'),
    'uncertainCheckouts',(select count(*) from public.billing_checkouts where status = 'creating' and created_at < now() - interval '15 minutes'),
    'unresolvedEvents',(select count(*) from public.billing_events where status in ('pending','retry') and last_error = 'checkout_unresolved'),
    'founderUnassigned',(
      select count(*) from public.billing_checkouts c
      where c.product_key = 'founderLifetime'
        and (c.status = 'paid' or exists (
          select 1 from public.billing_payments p where p.checkout_id = c.id and p.paid))
        and not exists (select 1 from public.founder_slots fs where fs.checkout_id = c.id)
    )
  );
$$;
revoke all on function public.billing_finish_event(text,uuid,text) from public, anon, authenticated;
revoke all on function public.billing_queue_health() from public, anon, authenticated;
grant execute on function public.billing_finish_event(text,uuid,text) to service_role;
grant execute on function public.billing_queue_health() to service_role;
