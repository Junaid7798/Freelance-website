create function public.ingest_traffic_event(p_handle text,p_kind text,p_block_id text,p_delivery_key text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare profile uuid; document jsonb; event_id uuid; block text := coalesce(p_block_id,'');
  today date := (now() at time zone 'UTC')::date;
begin
  if not (select analytics_enabled from private.runtime_config where id) then
    raise sqlstate 'PT503' using message = 'Traffic collection is not enabled.';
  end if;
  if p_kind is null or p_kind not in ('page_view','link_click') or p_delivery_key is null
    or p_delivery_key !~ '^[a-zA-Z0-9_-]{16,128}$' or p_handle is null
    or length(p_handle) > 60 or (p_kind = 'page_view' and block <> '')
    or (p_kind = 'link_click' and block !~ '^[a-zA-Z0-9_.:-]{1,100}$') then
    raise sqlstate 'PT400' using message = 'Invalid traffic delivery metadata.';
  end if;
  select profile_id,private.public_profile_document(profile_id,pp.document) into profile,document
    from public.published_profiles pp where handle = private.normalized_handle(p_handle) for share;
  if profile is null then raise sqlstate 'PT404' using message = 'Published profile not found.'; end if;
  if p_kind = 'link_click' and not private.traffic_clickable(document,block) then
    raise sqlstate 'PT400' using message = 'This link is not currently published and visible.';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('traffic-ingest',0));
  if exists (select 1 from private.traffic_events where profile_id = profile and delivery_key = p_delivery_key) then
    return jsonb_build_object('accepted',true,'duplicate',true);
  end if;
  if (select count(*) from private.traffic_events where received_at > now() - interval '1 minute') >= 300
    or (select count(*) from private.traffic_events where profile_id = profile and received_at > now() - interval '1 minute') >= 60
    or (select coalesce(sum(views + clicks),0) from private.traffic_daily where day = today and block_id = '') >= 10000
    or (select coalesce(sum(views + clicks),0) from private.traffic_daily where day = today and profile_id = profile and block_id = '') >= 2500
    or (select count(*) from private.traffic_events) >= 300000
    or (select count(*) from private.traffic_daily) >= 100000 then
    raise sqlstate 'PT429' using message = 'Traffic collection capacity reached. Please retry later.';
  end if;
  insert into private.traffic_events(profile_id,delivery_key,kind,block_id)
    values(profile,p_delivery_key,p_kind,block) returning id into event_id;
  insert into private.traffic_daily(profile_id,day,block_id,views,clicks)
    values(profile,today,'',(p_kind = 'page_view')::integer,(p_kind = 'link_click')::integer)
    on conflict(profile_id,day,block_id) do update set
      views = traffic_daily.views + excluded.views, clicks = traffic_daily.clicks + excluded.clicks;
  if p_kind = 'link_click' then
    insert into private.traffic_daily(profile_id,day,block_id,clicks) values(profile,today,block,1)
      on conflict(profile_id,day,block_id) do update set clicks = traffic_daily.clicks + 1;
  end if;
  return jsonb_build_object('accepted',true,'duplicate',false);
end;
$$;
revoke all on function public.ingest_traffic_event(text,text,text,text) from public, anon, authenticated;
grant execute on function public.ingest_traffic_event(text,text,text,text) to anon, authenticated, service_role;
