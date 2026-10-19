create table public.profile_assets (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete set null,
  owner_user_id uuid references auth.users(id) on delete restrict,
  legacy_owner_hash text check (legacy_owner_hash ~ '^[a-f0-9]{64}$'),
  object_path text not null unique check (object_path !~ '(^/|\.\.|//)'),
  mime text not null check (mime in ('image/jpeg','image/png','image/webp','image/gif')),
  byte_size bigint not null check (byte_size > 0 and byte_size <= 5242880),
  created_at timestamptz not null default now(),
  constraint assets_exactly_one_owner check (
    (owner_user_id is not null)::integer + (legacy_owner_hash is not null)::integer = 1
  )
);
create index profile_assets_account on public.profile_assets(owner_user_id);
create index profile_assets_legacy on public.profile_assets(legacy_owner_hash);
create index profile_assets_profile on public.profile_assets(profile_id);
create table public.published_profile_assets (
  profile_id uuid not null references public.published_profiles(profile_id) on delete cascade,
  asset_id uuid not null references public.profile_assets(id) on delete cascade,
  primary key(profile_id, asset_id)
);
create index published_assets_lookup on public.published_profile_assets(asset_id);
alter table public.profile_assets enable row level security;
alter table public.published_profile_assets enable row level security;
revoke all on public.profile_assets, public.published_profile_assets from public, anon, authenticated;
grant select, insert, update, delete on public.profile_assets, public.published_profile_assets to service_role;
grant select on public.profile_assets to authenticated;
create policy profile_assets_owner_read on public.profile_assets for select to authenticated
  using (owner_user_id = (select private.confirmed_user()));

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('profile-media','profile-media',false,5242880,
  array['image/jpeg','image/png','image/webp','image/gif'])
on conflict(id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create function public.can_read_profile_media(p_object_path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profile_assets a where a.object_path = p_object_path
    and ((a.owner_user_id = auth.uid() and exists (select 1 from auth.users u
      where u.id = auth.uid() and u.email_confirmed_at is not null)) or exists (
      select 1 from public.published_profile_assets r where r.asset_id = a.id
    )));
$$;
revoke all on function public.can_read_profile_media(text) from public, anon, authenticated;
grant execute on function public.can_read_profile_media(text) to anon, authenticated, service_role;
create policy profile_media_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'profile-media' and public.can_read_profile_media(name));
-- Uploads and object deletions go through the server, after owner RPC authorization.
