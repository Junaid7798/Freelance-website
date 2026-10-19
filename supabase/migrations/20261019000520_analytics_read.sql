create function public.account_read_traffic(p_handle text,p_days integer default 7) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare actor uuid := private.confirmed_user(); profile uuid; document jsonb; daily jsonb; links jsonb;
  start_day date;
begin
  if p_days is null or p_days not in (1,7,30) then raise sqlstate 'PT400' using message = 'Choose a 1, 7, or 30 day range.'; end if;
  select p.id,p.draft into profile,document from public.profiles p
    where p.handle = private.normalized_handle(p_handle) and p.owner_user_id = actor;
  if profile is null then raise sqlstate 'PT403' using message = 'Traffic is available only to the profile owner.'; end if;
  if private.profile_document(profile,document) ->> 'planStatus' <> 'pro' then
    raise sqlstate 'PT403' using message = 'Traffic analytics are included with Pro.';
  end if;
  start_day := (now() at time zone 'UTC')::date - (p_days - 1);
  select coalesce(jsonb_agg(jsonb_build_object('day',day,'views',views,'clicks',clicks) order by day),'[]'::jsonb)
    into daily from private.traffic_daily where profile_id = profile and day >= start_day and block_id = '';
  select coalesce(jsonb_agg(jsonb_build_object('blockId',block_id,'clicks',clicks)),'[]'::jsonb) into links
    from (select block_id,sum(clicks) clicks from private.traffic_daily
      where profile_id = profile and day >= start_day and block_id <> '' group by block_id
      order by sum(clicks) desc,block_id limit 100) ranked;
  return jsonb_build_object('handle',p_handle,'days',p_days,'asOf',now(),'daily',daily,'links',links);
end;
$$;
revoke all on function public.account_read_traffic(text,integer) from public, anon, authenticated;
grant execute on function public.account_read_traffic(text,integer) to authenticated;

create function public.purge_traffic_retention() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare raw_count bigint; daily_count bigint;
begin
  delete from private.traffic_events where received_at < now() - interval '30 days';
  get diagnostics raw_count = row_count;
  delete from private.traffic_daily where day < (now() at time zone 'UTC')::date - 89;
  get diagnostics daily_count = row_count;
  return jsonb_build_object('rawDeleted',raw_count,'dailyDeleted',daily_count);
end;
$$;
revoke all on function public.purge_traffic_retention() from public, anon, authenticated;
grant execute on function public.purge_traffic_retention() to service_role;
