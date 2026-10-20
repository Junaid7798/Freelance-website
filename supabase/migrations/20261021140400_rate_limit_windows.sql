create table if not exists private.rate_limit_windows (
  bucket_key text not null check (length(bucket_key) between 1 and 220),
  window_start timestamptz not null,
  count integer not null default 0 check (count >= 0),
  primary key (bucket_key, window_start)
);
alter table private.rate_limit_windows enable row level security;
revoke all on private.rate_limit_windows from public, anon, authenticated;
grant select, insert, update, delete on private.rate_limit_windows to service_role;

create or replace function public.rate_limit_consume(p_key text, p_limit integer, p_window_ms bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
declare window_start timestamptz; current_count integer;
begin
  if p_key is null or length(p_key) > 220 or p_limit < 1 or p_window_ms < 1000 then
    raise sqlstate 'PT400' using message = 'Invalid rate limit parameters.';
  end if;
  window_start := to_timestamp(floor(extract(epoch from clock_timestamp()) * 1000 / p_window_ms) * p_window_ms / 1000.0);
  insert into private.rate_limit_windows(bucket_key, window_start, count) values (p_key, window_start, 1)
    on conflict (bucket_key, window_start) do update set count = private.rate_limit_windows.count + 1
    returning count into current_count;
  return current_count <= p_limit;
end;
$$;

create or replace function private.rate_limit_windows_cleanup() returns integer
language plpgsql security definer set search_path = '' as $$
declare removed integer;
begin
  delete from private.rate_limit_windows where ctid in (
    select ctid from private.rate_limit_windows where window_start < now() - interval '2 days' limit 5000);
  get diagnostics removed = row_count;
  return removed;
end;
$$;

create or replace function public.rate_limit_windows_cleanup() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare removed integer;
begin
  removed := private.rate_limit_windows_cleanup();
  return jsonb_build_object('removed', removed);
end;
$$;
revoke all on function public.rate_limit_consume(text,integer,bigint) from public, anon, authenticated;
revoke all on function private.rate_limit_windows_cleanup() from public, anon, authenticated;
revoke all on function public.rate_limit_windows_cleanup() from public, anon, authenticated;
grant execute on function public.rate_limit_consume(text,integer,bigint) to service_role;
grant execute on function private.rate_limit_windows_cleanup() to service_role;
grant execute on function public.rate_limit_windows_cleanup() to service_role;
