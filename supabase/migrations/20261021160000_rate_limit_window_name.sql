create or replace function public.rate_limit_consume(p_key text, p_limit integer, p_window_ms bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
declare bucket_window timestamptz; current_count integer;
begin
  if p_key is null or length(p_key) > 220 or p_limit < 1 or p_window_ms < 1000 then
    raise sqlstate 'PT400' using message = 'Invalid rate limit parameters.';
  end if;
  bucket_window := to_timestamp(floor(extract(epoch from clock_timestamp()) * 1000 / p_window_ms) * p_window_ms / 1000.0);
  insert into private.rate_limit_windows(bucket_key, window_start, count) values (p_key, bucket_window, 1)
    on conflict (bucket_key, window_start) do update set count = private.rate_limit_windows.count + 1
    returning count into current_count;
  return current_count <= p_limit;
end;
$$;

revoke all on function public.rate_limit_consume(text,integer,bigint) from public, anon, authenticated;
grant execute on function public.rate_limit_consume(text,integer,bigint) to service_role;
