const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadTs } = require('./helpers.cjs');

const directory = path.resolve('supabase', 'migrations');
const migrations = fs.readdirSync(directory).filter((name) => name.endsWith('.sql')).sort();
const all = migrations.map((name) => fs.readFileSync(path.join(directory, name), 'utf8')).join('\n');

const INGEST = 'public\\.ingest_traffic_event\\(text,\\s*text,\\s*text,\\s*text,\\s*text,\\s*text,\\s*text\\)';
const CAPTURE = 'public\\.capture_profile_lead\\(text,\\s*text\\)';

// The role a function is last granted to, once every migration has run in order.
function finalGrantees(signature) {
  const grants = [...all.matchAll(new RegExp(`grant execute on function ${signature} to ([\\w, ]+);`, 'gi'))];
  assert.ok(grants.length > 0, `No grant found for ${signature}`);
  return grants.at(-1)[1].split(',').map((role) => role.trim());
}

test('lead capture and traffic ingest end up executable by the service role only', () => {
  assert.deepEqual(finalGrantees(CAPTURE), ['service_role']);
  assert.deepEqual(finalGrantees(INGEST), ['service_role']);
});

test('the lock-down migration revokes public access and guards the Supabase-created function', () => {
  const sql = fs.readFileSync(path.join(directory, '20261024000100_lock_public_rpcs.sql'), 'utf8');
  assert.match(sql, new RegExp(`revoke all on function ${CAPTURE} from public, anon, authenticated;`, 'i'));
  assert.match(sql, new RegExp(`revoke all on function ${INGEST} from public, anon, authenticated;`, 'i'));
  assert.match(sql, /to_regprocedure\('public\.rls_auto_enable\(\)'\) is not null/);
  assert.match(sql, /revoke all on function public\.rls_auto_enable\(\) from public, anon, authenticated;/);
  assert.ok(migrations.indexOf('20261024000100_lock_public_rpcs.sql') > migrations.indexOf('20261023000100_trial_entitlements.sql'));
});

test('subscriber capture calls the database with the privileged client, never the public key', async () => {
  const calls = [];
  const privileged = { rpc: async (name, args) => { calls.push({ name, args }); return { data: null, error: null }; } };
  const mocks = { '@/lib/auth/server': {
    publicDataClient: () => { throw new Error('capture_profile_lead must not use the public key.'); },
    privilegedDataClient: () => privileged,
    accountClient: async () => privileged,
    verifiedAccount: async () => null,
  } };
  const { supabaseSubscribers } = loadTs('src/lib/server/supabase/subscribers.ts', mocks);
  await supabaseSubscribers.captureSubscriber('alexrivera', 'Fan@Example.com');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].name, 'capture_profile_lead');
  assert.equal(calls[0].args.p_handle, 'alexrivera');
  assert.equal(calls[0].args.p_email, 'fan@example.com');
});

test('track route reads and writes traffic through the privileged analytics store', async () => {
  const modes = [];
  const names = [];
  const store = { call: async (name) => {
    names.push(name);
    return name === 'get_published_profile' ? { blocks: [] } : { accepted: true, duplicate: false };
  } };
  const mocks = {
    'next/server': { NextResponse: Response, NextRequest: Request },
    '@/lib/server/analytics/store': { analyticsStore: (privileged = false) => { modes.push(privileged); return store; } },
  };
  const previous = [process.env.FLOUGHT_DATA_BACKEND, process.env.FLOUGHT_ANALYTICS_ENABLED];
  process.env.FLOUGHT_DATA_BACKEND = 'supabase';
  process.env.FLOUGHT_ANALYTICS_ENABLED = 'true';
  try {
    const { POST } = loadTs('src/app/api/track/route.ts', mocks);
    const response = await POST(new Request('https://flought.test/api/track', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
      body: JSON.stringify({ kind: 'page_view', handle: 'alexrivera', deliveryKey: 'beacon-key-1234567890' }),
    }));
    assert.equal(response.status, 202);
    assert.equal(names.join(), 'get_published_profile,ingest_traffic_event');
    assert.equal(modes.join(), 'true');
  } finally {
    if (previous[0] === undefined) delete process.env.FLOUGHT_DATA_BACKEND; else process.env.FLOUGHT_DATA_BACKEND = previous[0];
    if (previous[1] === undefined) delete process.env.FLOUGHT_ANALYTICS_ENABLED; else process.env.FLOUGHT_ANALYTICS_ENABLED = previous[1];
  }
});
