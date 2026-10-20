create or replace function public.account_read_traffic(p_handle text,p_days integer default 7) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare actor uuid := private.confirmed_user(); profile uuid; document jsonb; daily jsonb; links jsonb;
  browsers jsonb; devices jsonb; countries jsonb; breakdown_map jsonb; start_day date; start_at timestamptz;
begin
  if p_days is null or p_days not in (1,7,30) then raise sqlstate 'PT400' using message = 'Choose a 1, 7, or 30 day range.'; end if;
  select p.id,p.draft into profile,document from public.profiles p
    where p.handle = private.normalized_handle(p_handle) and p.owner_user_id = actor;
  if profile is null then raise sqlstate 'PT403' using message = 'Traffic is available only to the profile owner.'; end if;
  if coalesce(private.profile_document(profile,document) ->> 'planStatus','free') not in ('pro','lifetime') then
    raise sqlstate 'PT403' using message = 'Traffic analytics are included with Pro.';
  end if;
  start_day := (now() at time zone 'UTC')::date - (p_days - 1);
  start_at := start_day::timestamp at time zone 'UTC';
  select coalesce(jsonb_agg(jsonb_build_object('day',day,'views',views,'clicks',clicks) order by day),'[]'::jsonb)
    into daily from private.traffic_daily where profile_id = profile and day >= start_day and block_id = '';
  select coalesce(jsonb_agg(jsonb_build_object('blockId',block_id,'clicks',clicks)),'[]'::jsonb) into links
    from (select block_id,sum(clicks) clicks from private.traffic_daily
      where profile_id = profile and day >= start_day and block_id <> '' group by block_id
      order by sum(clicks) desc,block_id limit 100) ranked;
  with filtered as (
    select browser, device, country from private.traffic_events
      where profile_id = profile and received_at >= start_at
  ), breakdown as (
    (select 'browser'::text as dimension, browser as label, count(*) as total from filtered
      where browser is not null group by browser order by count(*) desc, browser collate pg_catalog."C" limit 12)
    union all
    (select 'device'::text, device, count(*) from filtered
      where device is not null group by device order by count(*) desc, device collate pg_catalog."C" limit 12)
    union all
    (select 'country'::text, country, count(*) from filtered
      where country is not null group by country order by count(*) desc, country collate pg_catalog."C" limit 12)
  )
  select coalesce(jsonb_object_agg(dimension, items), '{}'::jsonb) into breakdown_map
    from (select dimension, jsonb_agg(jsonb_build_object('label', label, 'count', total)
        order by total desc, label collate pg_catalog."C") as items
      from breakdown group by dimension) grouped;
  browsers := coalesce(breakdown_map -> 'browser', '[]'::jsonb);
  devices := coalesce(breakdown_map -> 'device', '[]'::jsonb);
  countries := coalesce(breakdown_map -> 'country', '[]'::jsonb);
  return jsonb_build_object('handle',p_handle,'days',p_days,'asOf',now(),'daily',daily,'links',links,
    'browsers',browsers,'devices',devices,'countries',countries);
end;
$$;
revoke all on function public.account_read_traffic(text,integer) from public, anon, authenticated;
grant execute on function public.account_read_traffic(text,integer) to authenticated;
