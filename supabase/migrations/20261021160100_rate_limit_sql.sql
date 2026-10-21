create or replace function public.rate_limit_consume(p_key text, p_limit integer, p_window_ms bigint) returns boolean
language sql security definer set search_path = '' as $$
  with written as (
    insert into private.rate_limit_windows(bucket_key, window_start, count)
    select p_key,
      to_timestamp(floor(extract(epoch from clock_timestamp()) * 1000 / nullif(p_window_ms, 0)) * p_window_ms / 1000.0),
      1
    where p_key is not null and length(p_key) between 1 and 220 and p_limit >= 1 and p_window_ms >= 1000
    on conflict (bucket_key, window_start) do update set count = private.rate_limit_windows.count + 1
    returning count
  )
  select coalesce((select written.count <= p_limit from written), false);
$$;

revoke all on function public.rate_limit_consume(text,integer,bigint) from public, anon, authenticated;
grant execute on function public.rate_limit_consume(text,integer,bigint) to service_role;
