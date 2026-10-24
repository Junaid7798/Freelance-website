const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadTs } = require('./helpers.cjs');

const root = path.resolve(__dirname, '..');
const migration = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261024000800_funnel_counters.sql'), 'utf8');
const lib = loadTs('src/lib/funnel.ts');

test('the funnel step and audience lists match the migration whitelist', () => {
  const quoted = (text) => [...text.matchAll(/'([a-z_-]+)'/g)].map((match) => match[1]);
  const steps = /step in \(([^)]*)\)/.exec(migration);
  const audiences = /audience in \(([^)]*)\)/.exec(migration);
  assert.deepEqual(quoted(steps[1]).sort(), [...lib.FUNNEL_STEPS].sort());
  assert.deepEqual(quoted(audiences[1]).sort(), [...lib.FUNNEL_AUDIENCES].sort());
  assert.deepEqual([...lib.FUNNEL_AUDIENCES], ['influencers', 'musicians', 'visual-makers', 'general']);
});

test('the migration keeps both functions and the table away from public roles', () => {
  assert.match(migration, /enable row level security/);
  assert.match(migration, /revoke all on private\.funnel_daily from public, anon, authenticated/);
  for (const signature of ['record_funnel_event(text, text)', 'funnel_summary(integer)']) {
    assert.ok(migration.includes(`revoke all on function public.${signature} from public, anon, authenticated`), signature);
    assert.ok(migration.includes(`grant execute on function public.${signature} to service_role`), signature);
  }
  assert.doesNotMatch(migration, /create policy/i);
});

test('only the browser-reportable steps pass the body parser', () => {
  assert.deepEqual([...lib.CLIENT_FUNNEL_STEPS].sort(),
    ['audience_view', 'first_link', 'landing_view', 'publish_click', 'shared', 'studio_open', 'upgrade_view']);
  for (const step of lib.CLIENT_FUNNEL_STEPS) {
    assert.deepEqual({ ...lib.parseFunnelBody({ step }) }, { ok: true, step, audience: null });
  }
  assert.deepEqual({ ...lib.parseFunnelBody({ step: 'audience_view', audience: 'musicians' }) },
    { ok: true, step: 'audience_view', audience: 'musicians' });
  assert.equal(lib.parseFunnelBody({ step: 'studio_open', audience: null }).audience, null);
  for (const step of ['signup_done', 'published', 'checkout_started', 'paid', 'waitlist_joined']) {
    assert.equal(lib.parseFunnelBody({ step }).ok, false, step);
    assert.equal(lib.isFunnelStep(step), true, step);
    assert.equal(lib.isClientFunnelStep(step), false, step);
  }
  for (const body of [null, undefined, 'landing_view', [], 7, {}, { step: 'nope' }, { step: 7 }, { step: ['landing_view'] },
    { step: 'landing_view', audience: 'plumbers' }, { step: 'landing_view', audience: '' }, { step: 'landing_view', audience: 3 }]) {
    assert.equal(lib.parseFunnelBody(body).ok, false, JSON.stringify(body));
  }
});

function server(backend, rpc, extra = {}) {
  const calls = [];
  const clients = [];
  const mocks = {
    './config': {
      dataBackend: extra.backend || (() => backend),
      requireSupabaseConfig: () => ({ url: 'https://example.supabase.test' }),
      supabaseSecret: extra.secret || (() => 'service-key-for-tests'),
    },
    '@supabase/supabase-js': { createClient: (...args) => { clients.push(args); return { rpc: (...call) => { calls.push(call); return rpc(...call); } }; } },
    'next/server': { after: extra.after || ((task) => { void task(); }) },
  };
  return { mocks, calls, clients, funnel: loadTs('src/lib/server/funnel.ts', mocks) };
}
const settle = () => new Promise((resolve) => setImmediate(resolve));

test('recordFunnel calls the RPC once on supabase, mapping a missing audience to null', async () => {
  const { funnel, calls, clients } = server('supabase', async () => ({ error: null }));
  await funnel.sendFunnelEvent('paid');
  await funnel.sendFunnelEvent('audience_view', 'musicians');
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), [['record_funnel_event', { p_step: 'paid', p_audience: null }],
    ['record_funnel_event', { p_step: 'audience_view', p_audience: 'musicians' }]]);
  assert.equal(clients.length, 1, 'the client is created once');
  assert.equal(clients[0][0], 'https://example.supabase.test');
  assert.equal(clients[0][1], 'service-key-for-tests');
});

test('recordFunnel does nothing on sqlite or for values the database would reject', async () => {
  const local = server('sqlite', async () => ({ error: null }));
  await local.funnel.sendFunnelEvent('published');
  local.funnel.recordFunnel('published');
  const remote = server('supabase', async () => ({ error: null }));
  for (const [step, audience] of [['page_view'], ['landing_view', 'plumbers'], [undefined]]) {
    await remote.funnel.sendFunnelEvent(step, audience);
    remote.funnel.recordFunnel(step, audience);
  }
  await settle();
  assert.equal(local.calls.length + remote.calls.length, 0);
  assert.equal(local.clients.length + remote.clients.length, 0);
});

test('recordFunnel never throws or rejects, whatever fails', async () => {
  const rejecting = server('supabase', async () => { throw new Error('network down'); });
  const failing = server('supabase', async () => ({ error: { code: 'PT400', message: 'Unknown funnel step.' } }));
  const syncThrow = server('supabase', () => { throw new Error('boom'); });
  const afterThrows = server('supabase', async () => ({ error: null }), { after: () => { throw new Error('outside a request'); } });
  const brokenConfig = server('supabase', async () => ({ error: null }), { secret: () => { throw new Error('Configure the server-only Supabase secret key.'); } });
  const badBackend = server('supabase', async () => ({ error: null }), { backend: () => { throw new Error('Choose sqlite or supabase for FLOUGHT_DATA_BACKEND.'); } });
  const originalError = console.error;
  try {
    for (const scenario of [rejecting, failing, syncThrow, afterThrows, brokenConfig, badBackend]) {
      const funnel = scenario.funnel;
      assert.doesNotThrow(() => funnel.recordFunnel('landing_view'));
      await assert.doesNotReject(async () => funnel.sendFunnelEvent('landing_view'));
    }
    await settle();
  } finally { console.error = originalError; }
  await settle();
  assert.ok(afterThrows.calls.length >= 1, 'a call outside a request scope still runs');
});

test('recordFunnel hands the write to after() so the response never waits for it', async () => {
  const queued = [];
  const { funnel, calls } = server('supabase', async () => ({ error: null }), { after: (task) => { queued.push(task); } });
  funnel.recordFunnel('checkout_started');
  assert.equal(calls.length, 0, 'nothing is sent before the response finishes');
  assert.equal(queued.length, 1);
  await queued[0]();
  assert.equal(calls.length, 1);
});

test('a hung database call resolves the funnel promise within its time limit', async () => {
  const { funnel } = server('supabase', () => new Promise(() => {}));
  const started = Date.now();
  await funnel.sendFunnelEvent('landing_view', null, 30);
  assert.ok(Date.now() - started < 1000);
});

function post(body, headers = {}, init = {}) {
  return new Request('https://flought.test/api/funnel', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'sec-fetch-site': 'same-origin', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
    ...init,
  });
}

function loadRoute() {
  const recorded = [];
  const cache = new Map();
  const mocks = { '@/lib/server/funnel': { recordFunnel: (...args) => { recorded.push(args); return Promise.resolve(); } } };
  return { recorded, route: loadTs('src/app/api/funnel/route.ts', mocks, cache) };
}

test('POST /api/funnel records a client step and answers 204 with no body', async () => {
  const { route, recorded } = loadRoute();
  const response = await route.POST(post({ step: 'landing_view', audience: 'influencers' }));
  assert.equal(response.status, 204);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(await response.text(), '');
  assert.deepEqual(recorded, [['landing_view', 'influencers']]);
  await route.POST(post({ step: 'studio_open' }));
  assert.deepEqual(recorded[1], ['studio_open', null]);
});

test('POST /api/funnel rejects server-only steps, unknown values and malformed bodies with 400', async () => {
  const { route, recorded } = loadRoute();
  for (const body of [{ step: 'paid' }, { step: 'published' }, { step: 'signup_done' }, { step: 'checkout_started' },
    { step: 'waitlist_joined' }, { step: 'bogus' }, { step: 'landing_view', audience: 'plumbers' }, {}, [], 'x']) {
    const response = await route.POST(post(body));
    assert.equal(response.status, 400, JSON.stringify(body));
    const text = await response.text();
    assert.doesNotMatch(text, /paid|published|supabase|rpc/i, 'the error never echoes internals');
  }
  assert.equal((await route.POST(post('{not json'))).status, 400);
  assert.equal((await route.POST(post({ step: 'landing_view' }, { 'content-type': 'text/plain' }))).status, 415);
  assert.equal((await route.POST(post(JSON.stringify({ step: 'landing_view', pad: 'x'.repeat(5000) })))).status, 413);
  assert.equal(recorded.length, 0);
});

test('POST /api/funnel refuses cross-site requests and rate limits one address', async () => {
  const { route, recorded } = loadRoute();
  assert.equal((await route.POST(post({ step: 'landing_view' }, { 'sec-fetch-site': 'cross-site' }))).status, 403);
  assert.equal((await route.POST(post({ step: 'landing_view' }, { 'sec-fetch-site': '', origin: 'https://evil.test' }))).status, 403);
  assert.equal(recorded.length, 0);
  let limited = 0;
  for (let index = 0; index < 400 && !limited; index += 1) {
    const response = await route.POST(post({ step: 'landing_view' }));
    if (response.status === 429) limited = index;
    else assert.equal(response.status, 204);
  }
  assert.ok(limited > 10 && limited <= 300, `rate limit kicked in after ${limited} requests`);
});

test('reportFunnel sends one beacon per step per page load and swallows every failure', () => {
  const beacons = [];
  const fetches = [];
  const globals = {
    navigator: { sendBeacon: (url, blob) => { beacons.push([url, blob]); return true; } },
    fetch: (...args) => { fetches.push(args); return Promise.resolve({}); },
    Blob,
  };
  const client = loadTs('src/lib/funnelClient.ts', { __globals: globals });
  client.reportFunnel('studio_open');
  client.reportFunnel('studio_open');
  client.reportFunnel('studio_open', 'musicians');
  client.reportFunnel('publish_click');
  assert.equal(beacons.length, 2, 'a repeated step is dropped, even with another audience');
  assert.equal(beacons[0][0], '/api/funnel');
  assert.equal(beacons[0][1].type, 'application/json');
  assert.equal(fetches.length, 0);

  const refused = [];
  const fallback = loadTs('src/lib/funnelClient.ts', { __globals: {
    navigator: { sendBeacon: () => false },
    fetch: (...args) => { refused.push(args); return Promise.reject(new Error('offline')); },
    Blob,
  } });
  assert.doesNotThrow(() => fallback.reportFunnel('upgrade_view'));
  assert.equal(refused.length, 1, 'a refused beacon falls back to fetch');
  assert.equal(refused[0][0], '/api/funnel');
  assert.equal(refused[0][1].keepalive, true);
  assert.equal(refused[0][1].method, 'POST');
  assert.deepEqual(JSON.parse(refused[0][1].body), { step: 'upgrade_view' });

  const broken = loadTs('src/lib/funnelClient.ts', { __globals: {
    navigator: { sendBeacon: () => { throw new Error('blocked'); } },
    fetch: () => { throw new Error('blocked'); },
    Blob,
  } });
  assert.doesNotThrow(() => broken.reportFunnel('shared'));
  const noWindow = loadTs('src/lib/funnelClient.ts', { __globals: { navigator: undefined, fetch: undefined, Blob } });
  assert.doesNotThrow(() => noWindow.reportFunnel('first_link'));
});

test('summarizeFunnel totals each step across days and splits it by audience, in funnel order', () => {
  const rows = [
    { day: '2026-10-24', step: 'paid', audience: 'general', events: 1 },
    { day: '2026-10-24', step: 'landing_view', audience: 'general', events: 10 },
    { day: '2026-10-23', step: 'landing_view', audience: 'general', events: 5 },
    { day: '2026-10-23', step: 'landing_view', audience: 'musicians', events: 4 },
    { day: '2026-10-23', step: 'bogus', audience: 'general', events: 99 },
    { day: '2026-10-23', step: 'studio_open', audience: 'plumbers', events: 99 },
  ];
  const summary = JSON.parse(JSON.stringify(lib.summarizeFunnel(rows)));
  assert.deepEqual(summary.map((entry) => entry.step), [...lib.FUNNEL_ORDER]);
  assert.equal(summary.length, lib.FUNNEL_STEPS.length);
  const landing = summary.find((entry) => entry.step === 'landing_view');
  assert.equal(landing.total, 19);
  assert.deepEqual(landing.audiences, { influencers: 0, musicians: 4, 'visual-makers': 0, general: 15 });
  assert.equal(summary.find((entry) => entry.step === 'paid').total, 1);
  assert.equal(summary.find((entry) => entry.step === 'studio_open').total, 0, 'an unknown audience is dropped');
  assert.deepEqual([...lib.FUNNEL_ORDER].sort(), [...lib.FUNNEL_STEPS].sort());
  assert.equal(lib.summarizeFunnel([]).every((entry) => entry.total === 0), true);
});

test('readFunnelSummary returns validated rows through the service client and fails closed', async () => {
  const good = [{ day: '2026-10-24', step: 'paid', audience: 'general', events: 2 }, { day: 'x', step: 'paid' }, null, 'junk'];
  const ok = server('supabase', async () => ({ data: good, error: null }));
  const rows = await ok.funnel.readFunnelSummary(30);
  assert.deepEqual(JSON.parse(JSON.stringify(rows)), [good[0]]);
  assert.deepEqual(JSON.parse(JSON.stringify(ok.calls)), [['funnel_summary', { p_days: 30 }]]);
  await ok.funnel.readFunnelSummary(500);
  assert.equal(ok.calls[1][1].p_days, 90, 'the window is clamped before the call');
  await ok.funnel.readFunnelSummary(Number.NaN);
  assert.equal(ok.calls[2][1].p_days, 30);
  await assert.rejects(() => server('supabase', async () => ({ data: null, error: { code: 'XX', message: 'db secret detail' } })).funnel.readFunnelSummary(30), /unavailable/);
  await assert.rejects(() => server('supabase', async () => ({ data: { not: 'an array' }, error: null })).funnel.readFunnelSummary(30), /unavailable/);
  await assert.rejects(() => server('sqlite', async () => ({ data: [], error: null })).funnel.readFunnelSummary(30), /shared database/);
});

function loadAdminRoute({ user, funnelRows = [], admins = 'admin-1' }) {
  const mocks = {
    '@/lib/auth/server': { accountClient: async () => ({}), verifiedAccount: async () => user },
    '@/lib/server/funnel': { readFunnelSummary: async (days) => { mocks.requested = days; return funnelRows; } },
  };
  const previous = process.env.FLOUGHT_ADMIN_USER_IDS;
  process.env.FLOUGHT_ADMIN_USER_IDS = admins;
  const restore = () => { if (previous === undefined) delete process.env.FLOUGHT_ADMIN_USER_IDS; else process.env.FLOUGHT_ADMIN_USER_IDS = previous; };
  return { route: loadTs('src/app/api/admin/funnel/route.ts', mocks), mocks, restore };
}
const adminGet = (query = '') => new Request('https://flought.test/api/admin/funnel' + query, { headers: { 'sec-fetch-site': 'same-origin' } });

test('GET /api/admin/funnel is open only to an allowlisted admin on the shared database', async () => {
  const previousBackend = process.env.FLOUGHT_DATA_BACKEND;
  process.env.FLOUGHT_DATA_BACKEND = 'supabase';
  const closers = [];
  try {
    const anonymous = loadAdminRoute({ user: null }); closers.push(anonymous.restore);
    assert.equal((await anonymous.route.GET(adminGet())).status, 401);
    const stranger = loadAdminRoute({ user: { id: 'someone', email: 'a@b.co', confirmed: true } }); closers.push(stranger.restore);
    assert.equal((await stranger.route.GET(adminGet())).status, 403);
    assert.equal(stranger.mocks.requested, undefined, 'the database is never read for a non-admin');
    const rows = [{ day: '2026-10-24', step: 'paid', audience: 'general', events: 3 }];
    const admin = loadAdminRoute({ user: { id: 'admin-1', email: 'o@b.co', confirmed: true }, funnelRows: rows }); closers.push(admin.restore);
    const response = await admin.route.GET(adminGet());
    assert.equal(response.status, 200);
    assert.match(response.headers.get('cache-control'), /no-store/);
    const body = await response.json();
    assert.equal(body.days, 30);
    assert.equal(body.steps.find((entry) => entry.step === 'paid').total, 3);
    assert.equal(admin.mocks.requested, 30);
    assert.equal((await admin.route.GET(adminGet('?days=7'))).status, 200);
    assert.equal(admin.mocks.requested, 7);
    await admin.route.GET(adminGet('?days=9999'));
    assert.equal(admin.mocks.requested, 90);
    const crossSite = new Request('https://flought.test/api/admin/funnel', { headers: { 'sec-fetch-site': 'cross-site' } });
    assert.equal((await admin.route.GET(crossSite)).status, 403);
  } finally {
    closers.forEach((close) => close());
    if (previousBackend === undefined) delete process.env.FLOUGHT_DATA_BACKEND; else process.env.FLOUGHT_DATA_BACKEND = previousBackend;
  }
});
