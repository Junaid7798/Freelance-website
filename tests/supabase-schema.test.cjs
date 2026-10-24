const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const directory = path.join(__dirname, '..', 'supabase', 'migrations');
const names = fs.readdirSync(directory).filter((name) => /^20261019000[1-4]\d{2}_.*\.sql$/.test(name)).sort();
const files = names.map((name) => ({ name, sql: fs.readFileSync(path.join(directory, name), 'utf8') }));
const sql = files.map((file) => file.sql).join('\n');
const functions = [...sql.matchAll(/create function ([\w.]+)\(([\s\S]*?)\)\s+returns\s+([\s\S]*?)\$\$([\s\S]*?)\$\$;/gi)];

function body(name) {
  const definition = functions.find((entry) => entry[1] === name);
  assert.ok(definition, `Missing function ${name}`);
  return definition[4];
}

test('schema migrations are ordered, focused files with explicit definer permissions', () => {
  assert.equal(files.length, 12);
  assert.ok(functions.length >= 25);
  for (const file of files) assert.ok(file.sql.split('\n').length < 200, file.name);
  for (const definition of functions) {
    if (/security definer/i.test(definition[3])) assert.match(definition[3], /set search_path = ''/i, definition[1]);
    assert.match(sql, new RegExp(`revoke all on function ${definition[1].replaceAll('.', '\\.')}\\(`, 'i'));
  }
});

test('private records have RLS, stable keys and no direct client mutations', () => {
  for (const table of ['profiles', 'published_profiles', 'profile_leads', 'profile_assets', 'published_profile_assets', 'profile_entitlements']) {
    assert.match(sql, new RegExp(`alter table public\\.${table} enable row level security`, 'i'));
  }
  assert.match(sql, /profiles_exactly_one_owner[\s\S]*?owner_user_id is not null[\s\S]*?legacy_owner_hash is not null/);
  assert.match(sql, /unique\(profile_id, email\)/);
  assert.match(sql, /profile_id uuid primary key references public\.profiles\(id\)/);
  assert.doesNotMatch(sql, /grant\s+(?:all|insert|update|delete)[^;]*\bto\s+(?:anon|authenticated)\b/i);
  assert.match(body('private.confirmed_user'), /auth\.uid\(\)[\s\S]*email_confirmed_at is not null/);
});

test('account reads use the session while validated mutations and legacy RPCs are service only', () => {
  const mutations = ['public.account_save_editor_profile', 'public.account_register_asset'];
  for (const definition of functions.filter((entry) => entry[1].startsWith('public.account_') && !mutations.includes(entry[1]))) {
    assert.doesNotMatch(definition[2], /p_(?:user_id|owner_hash|legacy_hash)/);
    assert.match(definition[4], /private\.confirmed_user\(\)/);
  }
  for (const name of mutations) {
    const definition = functions.find((entry) => entry[1] === name);
    assert.match(definition[2], /^p_user_id uuid,/);
    assert.match(definition[4], /private\.assert_confirmed_user\(p_user_id\)/);
    const escaped = name.replaceAll('.', '\\.');
    assert.match(sql, new RegExp(`grant execute on function ${escaped}\\([^;]*\\) to service_role;`));
    assert.doesNotMatch(sql, new RegExp(`grant execute on function ${escaped}\\([^;]*\\) to (?:anon|authenticated)`));
  }
  assert.match(body('private.assert_confirmed_user'), /u\.id = p_user_id and u\.email_confirmed_at is not null/);
  const legacy = functions.filter((entry) => entry[1].startsWith('public.legacy_') || entry[1] === 'public.claim_legacy_profiles');
  assert.ok(legacy.length >= 6);
  for (const definition of legacy) {
    const escaped = definition[1].replaceAll('.', '\\.');
    assert.match(sql, new RegExp(`grant execute on function ${escaped}\\([^;]*\\) to service_role;`, 'i'));
    assert.doesNotMatch(sql, new RegExp(`grant execute on function ${escaped}\\([^;]*\\) to (?:anon|authenticated)`, 'i'));
  }
});

test('profile writes enforce revisions, immutable payload identity, owner and paid privilege boundaries', () => {
  const save = body('private.save_profile');
  assert.match(save, /pg_advisory_xact_lock/);
  assert.match(save, /target\.payload_id <> clean ->> 'id'/);
  assert.match(save, /previous\.revision <> p_revision/);
  assert.match(save, /previous\.id is null and p_revision <> 0/);
  assert.match(save, /p_user_id is null and previous\.id is null[\s\S]*raise sqlstate 'PT401'/);
  assert.doesNotMatch(save, /insert into public\.profiles\([^)]*legacy_grandfathered/);
  assert.match(save, /private\.assert_profile_assets/);
  assert.match(body('private.clean_profile'), /'planStatus', 'free', 'isVerified', false/);
  assert.match(body('private.profile_document'), /e\.tier = 'pro' and e\.status = 'active'/);
  assert.match(body('private.profile_document'), /e\.ends_at is null or e\.ends_at > now\(\)/);
  assert.match(save, /publication := publication \|\| jsonb_build_object\('username'/);
});

test('quota rollout defaults off and atomically preserves existing excess and duplicate leads', () => {
  assert.match(sql, /quota_enforcement boolean not null default false/);
  assert.match(sql, /values \(true, false\)/);
  const quota = body('private.check_profile_quota');
  assert.doesNotMatch(quota, /p_user_id is null|p_grandfathered/);
  assert.match(quota, /array\['link','bento_card'\]/);
  assert.match(quota, /greatest\(15, previous_links\)/);
  assert.match(quota, /greatest\(1, previous_newsletters\)/);
  assert.match(quota, /p\.owner_user_id = p_user_id[\s\S]*not pp\.legacy_grandfathered/);
  const capture = body('public.capture_profile_lead');
  assert.match(capture, /join public\.published_profiles[\s\S]*for update of p/);
  assert.ok(capture.indexOf('l.email = email_address') < capture.indexOf('>= 25'));
  assert.doesNotMatch(capture, /owner_user_id is not null|not profile\.legacy_grandfathered/);
  assert.match(capture, /on conflict\(profile_id,email\) do nothing/);
});

test('media remains private until an exact published asset reference exists', () => {
  assert.match(sql, /values \('profile-media','profile-media',false/);
  assert.match(sql, /on conflict\(id\) do update set public = false/);
  assert.match(body('private.register_asset'), /object_path := 'assets\/' \|\| p_id::text/);
  assert.match(body('private.register_asset'), /if not exists \(select 1 from public\.profiles where legacy_owner_hash = p_owner_hash\)/);
  assert.match(body('private.read_asset'), /public\.published_profile_assets/);
  assert.match(body('private.save_profile'), /delete from public\.published_profile_assets[\s\S]*insert into public\.published_profile_assets/);
  assert.match(body('private.profile_asset_ids'), /\^\/api\/assets\//);
  assert.match(sql, /bucket_id = 'profile-media' and public\.can_read_profile_media\(name\)/);
  assert.doesNotMatch(sql, /create policy[^;]*on storage\.objects for (?:insert|update|delete|all)/i);
});

test('Free policy guards paid edits and projects public pixels and custom SEO without dropping schedules', () => {
  assert.match(body('private.check_profile_quota'), /private\.check_paid_fields\(p_profile,p_previous\)/);
  const guard = body('private.check_paid_fields');
  assert.match(guard, /paid_config_values\(p_profile\) is distinct from private\.paid_config_values\(p_previous\)/);
  assert.match(guard, /previous_schedules -> s\.key is distinct from s\.value/);
  assert.match(guard, /next_schedules -> s\.key is distinct from s\.value/);
  assert.match(body('private.profile_schedules'), /'scheduleStart'[\s\S]*'scheduleEnd'/);
  const projection = body('private.public_profile_document');
  assert.match(projection, /quota_enforcement[\s\S]*'planStatus' = 'free'/);
  assert.match(projection, /'pixelConfig','\{\}'::jsonb/);
  assert.match(projection, /'seoConfig',jsonb_build_object\('appendUtmParams'/);
  assert.doesNotMatch(projection, /scheduleStart|scheduleEnd|'blocks'/);
  assert.match(body('public.get_published_profile'), /private\.public_profile_document/);
  assert.match(body('private.editor_profile'), /else private\.public_profile_document/);
  assert.doesNotMatch(sql, /grant select on public\.published_profiles to (?:anon|authenticated)/);
});

test('legacy claims transfer stable ownership once and deny later legacy access', () => {
  const claim = body('public.claim_legacy_profiles');
  assert.match(claim, /pg_advisory_xact_lock\(hashtextextended\(p_legacy_hash,0\)\)/);
  assert.match(claim, /previous_claim\.owner_user_id <> p_user_id/);
  assert.match(claim, /'alreadyClaimed',true/);
  for (const table of ['profiles', 'profile_assets']) {
    assert.match(claim, new RegExp(`update public\\.${table} set owner_user_id = p_user_id,legacy_owner_hash = null`));
  }
  assert.doesNotMatch(claim, /delete from|set id =|set object_path =|legacy_grandfathered =/i);
  assert.match(body('private.assert_legacy_owner'), /private\.legacy_claim_history/);
});

test('ingest traffic restores capacity checks, per-profile locks and scheduled retention only', () => {
  const latest = fs.readFileSync(path.join(directory, '20261021000100_ingest_caps.sql'), 'utf8');
  assert.match(latest, /drop function if exists public\.ingest_traffic_event\(text,text,text,text,text,text,text\)/);
  assert.match(latest, /revoke all on function public\.ingest_traffic_event\(text,text,text,text,text,text,text\) from public, anon, authenticated;/);
  assert.match(latest, /grant execute on function public\.ingest_traffic_event\(text,text,text,text,text,text,text\) to anon, authenticated, service_role;/);
  assert.match(latest, /ingest_traffic_event\(p_handle text,p_kind text,p_block_id text,p_delivery_key text/);
  assert.match(latest, /traffic-ingest-' \|\| profile::text/);
  assert.match(latest, /interval '1 minute'\) >= 300/);
  assert.match(latest, /PT429/);
  assert.doesNotMatch(latest, /delete from private\.traffic_events where received_at/);
  assert.doesNotMatch(latest, /delete from private\.traffic_daily where day/);
  assert.match(fs.readFileSync(path.join(directory, '20261019000520_analytics_read.sql'), 'utf8'), /purge_traffic_retention/);
});

test('claim previews and failed-upload cleanup remain server-only and preserve referenced media', () => {
  for (const name of ['preview_legacy_claim', 'discard_failed_asset']) {
    assert.match(sql, new RegExp(`grant execute on function public\\.${name}\\([^;]*\\) to service_role;`));
    assert.doesNotMatch(sql, new RegExp(`grant execute on function public\\.${name}\\([^;]*\\) to (?:anon|authenticated)`));
  }
  assert.match(body('public.preview_legacy_claim'), /claimed_by <> p_user_id/);
  const discard = body('public.discard_failed_asset');
  const definition = functions.find((entry) => entry[1] === 'public.discard_failed_asset');
  assert.match(definition[3], /^boolean/);
  assert.match(discard, /if asset\.id is null then return false/);
  assert.match(discard, /pg_advisory_xact_lock/);
  assert.match(discard, /a\.id = p_id and a\.object_path = p_object_path/);
  assert.match(discard, /not exists[\s\S]*published_profile_assets/);
  assert.match(discard, /private\.profile_asset_ids\(p\.draft\)/);
  assert.match(discard, /returning a\.id into removed_id[\s\S]*return removed_id is not null/);
});

test('the live trial migration switches the free cap and leaves the historical 25-subscriber body in place', () => {
  assert.match(body('public.capture_profile_lead'), />= 25/);
  const live = fs.readFileSync(path.join(directory, '20261023000100_trial_entitlements.sql'), 'utf8');
  const capture = live.slice(live.indexOf('function public.capture_profile_lead'));
  assert.match(capture, /subscriber_cap := case when \(select trials_enabled from private.runtime_config where id\) then 5 else 25 end/);
  assert.ok(capture.indexOf('l.email = email_address') < capture.indexOf('>= subscriber_cap'));
  assert.match(capture, /planGrant' not in \('paid', 'trial'\)/);
});
