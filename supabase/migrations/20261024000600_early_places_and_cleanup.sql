-- Public count of early-customer places left, for the signed-out /pricing page. Same rule as the
-- 'earlyRemaining' field of billing_account_state: free slots plus unclaimed reservations that have expired.
-- Only the server (service role) calls it; the page shows the number, never the rows.
create or replace function public.billing_early_places_left() returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::integer from public.founder_slots fs
  where fs.user_id is null or (
    fs.claimed_at is null and exists (
      select 1 from public.billing_checkouts c where c.id = fs.checkout_id
        and c.status in ('creating','ready')
        and c.created_at <= now() - interval '60 minutes'
        and not exists (select 1 from public.billing_payments p where p.checkout_id = c.id and p.paid)
    )
  );
$$;
revoke all on function public.billing_early_places_left() from public, anon, authenticated;
grant execute on function public.billing_early_places_left() to service_role;

-- billing_product_cents exists only on the live database (hand-made, not in any earlier migration). It holds the
-- retired prices (599, 4900, lifetime) and had a mutable search_path. Its only caller was the old
-- billing_prepare_checkout, which this series replaces, so it is removed.
drop function if exists public.billing_product_cents(text);
