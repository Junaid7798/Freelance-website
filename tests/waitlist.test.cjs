const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadTs } = require('./helpers.cjs');

const root = path.resolve(__dirname, '..');
const migration = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261024000700_waitlist.sql'), 'utf8');

function isolated(prefix) {
  const previous = [process.env.FLOUGHT_DATA_DIR, process.env.FLOUGHT_DATA_BACKEND, process.env.FLOUGHT_WRITE_MAINTENANCE];
  process.env.FLOUGHT_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  delete process.env.FLOUGHT_DATA_BACKEND;
  delete process.env.FLOUGHT_WRITE_MAINTENANCE;
  return {
    cache: new Map(),
    restore() {
      const names = ['FLOUGHT_DATA_DIR', 'FLOUGHT_DATA_BACKEND', 'FLOUGHT_WRITE_MAINTENANCE'];
      names.forEach((name, index) => { if (previous[index] === undefined) delete process.env[name]; else process.env[name] = previous[index]; });
    },
  };
}

test('waitlist input is normalized and validated before it reaches a repository', () => {
  const { parseWaitlistInput, WAITLIST_AUDIENCES } = loadTs('src/lib/waitlist.ts');
  assert.deepEqual([...WAITLIST_AUDIENCES], ['influencers', 'musicians', 'visual-makers', 'general']);
  const ok = parseWaitlistInput({ email: '  Fan@Example.COM ', audience: 'musicians', handle: '@Sol.Sessions', source: 'for-musicians' });
  assert.deepEqual({ ...ok.value }, { email: 'fan@example.com', audience: 'musicians', handle: 'sol.sessions', source: 'for-musicians' });
  const bare = parseWaitlistInput({ email: 'a@b.co', audience: 'general' });
  assert.deepEqual({ ...bare.value }, { email: 'a@b.co', audience: 'general', handle: null, source: null });
  assert.equal(parseWaitlistInput({ email: 'a@b.co', audience: 'general', handle: '   ' }).value.handle, null);
  for (const email of ['', 'nobody', 'a@b', 'a b@c.de', 'a@@b.co', 42, null, undefined, `${'a'.repeat(250)}@b.co`]) {
    const bad = parseWaitlistInput({ email, audience: 'musicians' });
    assert.equal(bad.ok, false, String(email));
    assert.equal(bad.field, 'email');
  }
  for (const audience of ['everyone', '', 'Musicians', null, 7]) {
    const bad = parseWaitlistInput({ email: 'a@b.co', audience });
    assert.equal(bad.ok, false, String(audience));
    assert.equal(bad.field, 'audience');
  }
  for (const handle of ['studio', 'has space', '..dots', 'robots.txt', 'x'.repeat(61), 12]) {
    const bad = parseWaitlistInput({ email: 'a@b.co', audience: 'musicians', handle });
    assert.equal(bad.ok, false, String(handle));
    assert.equal(bad.field, 'handle');
  }
  assert.equal(parseWaitlistInput({ email: 'a@b.co', audience: 'musicians', source: 'x'.repeat(200) }).value.source, null);
  assert.equal(parseWaitlistInput({ email: 'a@b.co', audience: 'musicians', source: '<script>' }).value.source, null);
});

test('the sqlite waitlist is idempotent, never reveals a duplicate and keeps one reservation per handle', async () => {
  const { cache, restore } = isolated('flought-waitlist-');
  try {
    const { captureWaitlist } = loadTs('src/lib/server/waitlist.ts', {}, cache);
    const { getDatabase } = loadTs('src/lib/server/database.ts', {}, cache);
    const rows = () => getDatabase().prepare('SELECT email, audience, handle_reservation, source FROM waitlist ORDER BY email').all().map((row) => ({ ...row }));

    await captureWaitlist({ email: 'one@example.com', audience: 'musicians', handle: null, source: null });
    await captureWaitlist({ email: 'one@example.com', audience: 'influencers', handle: null, source: 'again' });
    assert.deepEqual(rows(), [{ email: 'one@example.com', audience: 'musicians', handle_reservation: null, source: null }]);

    // A repeat visit may add the handle that the first visit left out.
    await captureWaitlist({ email: 'one@example.com', audience: 'musicians', handle: 'sol', source: null });
    assert.equal(rows()[0].handle_reservation, 'sol');

    // A second address cannot take a held handle, and the failed attempt stores nothing.
    await assert.rejects(captureWaitlist({ email: 'two@example.com', audience: 'musicians', handle: 'sol', source: null }), (error) => error.status === 409);
    assert.equal(rows().length, 1);
    // The holder repeating the same request is not an error.
    await captureWaitlist({ email: 'one@example.com', audience: 'musicians', handle: 'sol', source: null });

    // A handle already used by a profile is refused.
    getDatabase().prepare('INSERT INTO profiles (username, owner, draft, published, revision, updated_at) VALUES (?, ?, ?, NULL, 1, ?)').run('taken', 'o', '{}', new Date().toISOString());
    await assert.rejects(captureWaitlist({ email: 'three@example.com', audience: 'general', handle: 'taken', source: null }), (error) => error.status === 409);
    await captureWaitlist({ email: 'three@example.com', audience: 'general', handle: null, source: null });
    assert.deepEqual(rows().map((row) => row.email), ['one@example.com', 'three@example.com']);
  } finally { restore(); }
});

function post(route, { type, body, headers = {} }) {
  return route.POST(new Request('http://localhost/api/waitlist', {
    method: 'POST', redirect: 'manual',
    headers: { 'content-type': type, origin: 'http://localhost', ...headers }, body,
  }));
}

test('POST /api/waitlist answers JSON for the enhanced form and never says whether an email existed', async () => {
  const { cache, restore } = isolated('flought-waitlist-json-');
  try {
    const route = loadTs('src/app/api/waitlist/route.ts', {}, cache);
    const json = (payload, headers) => post(route, { type: 'application/json', body: JSON.stringify(payload), headers });
    const first = await json({ email: 'Fan@Example.com', audience: 'visual-makers', handle: 'noa' });
    const again = await json({ email: 'fan@example.com', audience: 'visual-makers', handle: 'noa' });
    const other = await json({ email: 'fan@example.com', audience: 'influencers' });
    for (const response of [first, again, other]) {
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { success: true });
      assert.equal(response.headers.get('cache-control'), 'no-store');
    }
    const bad = await json({ email: 'nope', audience: 'visual-makers' });
    assert.equal(bad.status, 400);
    assert.match((await bad.json()).error, /valid email/i);
    const taken = await json({ email: 'second@example.com', audience: 'visual-makers', handle: 'noa' });
    assert.equal(taken.status, 409);
    assert.match((await taken.json()).error, /handle/i);
    const wrongAudience = await json({ email: 'x@example.com', audience: 'pirates' });
    assert.equal(wrongAudience.status, 400);
    const notJson = await post(route, { type: 'text/plain', body: 'hello' });
    assert.equal(notJson.status, 415);
  } finally { restore(); }
});

test('POST /api/waitlist works as a plain HTML form and redirects back with 303', async () => {
  const { cache, restore } = isolated('flought-waitlist-form-');
  try {
    const route = loadTs('src/app/api/waitlist/route.ts', {}, cache);
    const form = (fields, headers) => post(route, { type: 'application/x-www-form-urlencoded', body: new URLSearchParams(fields).toString(), headers });
    const ok = await form({ email: 'fan@example.com', audience: 'musicians', handle: '', website: '' });
    assert.equal(ok.status, 303);
    assert.equal(ok.headers.get('location'), '/for/musicians?joined=1#waitlist-joined');
    const repeat = await form({ email: 'fan@example.com', audience: 'musicians', handle: '' });
    assert.equal(repeat.headers.get('location'), '/for/musicians?joined=1#waitlist-joined');
    const makers = await form({ email: 'maker@example.com', audience: 'visual-makers' });
    assert.equal(makers.headers.get('location'), '/for/visual-makers?joined=1#waitlist-joined');

    const badEmail = await form({ email: 'nope', audience: 'influencers' });
    assert.equal(badEmail.status, 303);
    assert.equal(badEmail.headers.get('location'), '/for/influencers?joined=0&problem=email#waitlist-problem-email');
    await form({ email: 'holder@example.com', audience: 'musicians', handle: 'sol' });
    const taken = await form({ email: 'late@example.com', audience: 'musicians', handle: 'sol' });
    assert.equal(taken.headers.get('location'), '/for/musicians?joined=0&problem=taken#waitlist-problem-taken');
    const reserved = await form({ email: 'late@example.com', audience: 'musicians', handle: 'studio' });
    assert.equal(reserved.headers.get('location'), '/for/musicians?joined=0&problem=handle#waitlist-problem-handle');

    // A bot that fills the hidden field is thanked and nothing is stored.
    const bot = await form({ email: 'bot@example.com', audience: 'musicians', website: 'https://spam.example' });
    assert.equal(bot.headers.get('location'), '/for/musicians?joined=1#waitlist-joined');
    const { getDatabase } = loadTs('src/lib/server/database.ts', {}, cache);
    const stored = getDatabase().prepare('SELECT email FROM waitlist ORDER BY email').all().map((row) => row.email);
    assert.deepEqual(stored, ['fan@example.com', 'holder@example.com', 'maker@example.com']);

    // The redirect is chosen from the audience allow-list, never from the request.
    const general = await form({ email: 'general@example.com', audience: 'general', next: 'https://evil.example' });
    assert.equal(general.headers.get('location'), '/?joined=1#waitlist-joined');
  } finally { restore(); }
});

test('POST /api/waitlist refuses cross-site posts, pauses with maintenance and rate limits by address', async () => {
  const { cache, restore } = isolated('flought-waitlist-guard-');
  try {
    const limits = loadTs('src/lib/server/limits.ts', {}, cache);
    limits.useInMemoryRateLimitStore();
    const route = loadTs('src/app/api/waitlist/route.ts', {}, cache);
    const body = JSON.stringify({ email: 'fan@example.com', audience: 'musicians' });
    const cross = await post(route, { type: 'application/json', body, headers: { origin: 'https://evil.example' } });
    assert.equal(cross.status, 403);
    const crossForm = await post(route, { type: 'application/x-www-form-urlencoded', body: 'email=fan%40example.com&audience=musicians', headers: { origin: 'https://evil.example', 'sec-fetch-site': 'cross-site' } });
    assert.equal(crossForm.status, 403);

    process.env.FLOUGHT_WRITE_MAINTENANCE = 'true';
    assert.equal((await post(route, { type: 'application/json', body })).status, 503);
    delete process.env.FLOUGHT_WRITE_MAINTENANCE;

    let status = 200;
    for (let attempt = 0; attempt < 30 && status !== 429; attempt += 1) {
      status = (await post(route, { type: 'application/json', body: JSON.stringify({ email: `n${attempt}@example.com`, audience: 'musicians' }) })).status;
    }
    assert.equal(status, 429);
    const form = await post(route, { type: 'application/x-www-form-urlencoded', body: 'email=late%40example.com&audience=musicians' });
    assert.equal(form.status, 303);
    assert.equal(form.headers.get('location'), '/for/musicians?joined=0&problem=busy#waitlist-problem-busy');
  } finally { restore(); }
});

test('the supabase repository calls capture_waitlist with the privileged client only', async () => {
  const calls = [];
  const privileged = { rpc: async (name, args) => { calls.push({ name, args }); return { data: null, error: null }; } };
  const mocks = { '@/lib/auth/server': {
    publicDataClient: () => { throw new Error('capture_waitlist must not use the public key.'); },
    privilegedDataClient: () => privileged,
  } };
  const { supabaseWaitlist } = loadTs('src/lib/server/supabase/waitlist.ts', mocks);
  await supabaseWaitlist.captureWaitlist({ email: 'fan@example.com', audience: 'musicians', handle: 'sol', source: 'for-musicians' });
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), [{ name: 'capture_waitlist', args: { p_email: 'fan@example.com', p_audience: 'musicians', p_handle: 'sol', p_source: 'for-musicians' } }]);
  const failing = { rpc: async () => ({ data: null, error: { code: 'PT409', message: 'That handle is already held.' } }) };
  const again = loadTs('src/lib/server/supabase/waitlist.ts', { '@/lib/auth/server': { privilegedDataClient: () => failing } });
  await assert.rejects(again.supabaseWaitlist.captureWaitlist({ email: 'a@b.co', audience: 'general', handle: 'x', source: null }), (error) => error.status === 409);
});

test('the waitlist migration is a locked table and a service-role-only function', () => {
  assert.match(migration, /create or replace function private\.normalized_handle[\s\S]*'flought-mark\.svg','for'/);
  assert.match(migration, /create table private\.waitlist/i);
  assert.match(migration, /alter table private\.waitlist enable row level security/i);
  assert.doesNotMatch(migration, /create policy/i);
  assert.match(migration, /audience text not null check \(audience in \('influencers', 'musicians', 'visual-makers', 'general'\)\)/i);
  assert.match(migration, /create function public\.capture_waitlist\(p_email text, p_audience text, p_handle text default null, p_source text default null\)/i);
  assert.match(migration, /security definer set search_path = ''/i);
  assert.match(migration, /private\.normalized_handle\(/);
  assert.match(migration, /public\.profiles/);
  assert.match(migration, /revoke all on function public\.capture_waitlist\(text, text, text, text\) from public, anon, authenticated;/i);
  assert.match(migration, /grant execute on function public\.capture_waitlist\(text, text, text, text\) to service_role;/i);
  assert.doesNotMatch(migration, /to (public|anon|authenticated)/i);
  const names = fs.readdirSync(path.join(root, 'supabase', 'migrations')).sort();
  assert.ok(names.indexOf('20261024000700_waitlist.sql') > names.indexOf('20261024000300_reserve_route_handles.sql'));
  const types = fs.readFileSync(path.join(root, 'src', 'lib', 'server', 'supabase', 'databaseTypes.ts'), 'utf8');
  assert.match(types, /capture_waitlist: Rpc</);
});
