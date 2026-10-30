const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadTs } = require('./helpers.cjs');

const ON = { MIN_WRITER_VERSION: '2', LAYOUT_COMMERCE_WRITES_ENABLED: 'true', BUILDER_LAYOUT_WRITES_ENABLED: 'true' };

function setup({ backend = 'supabase', env = ON, result = { data: 2, error: null } } = {}) {
  const state = { reads: 0, result, backend };
  const cache = new Map();
  const mocks = {
    '@/lib/server/config': { dataBackend: () => state.backend },
    '@/lib/auth/server': { privilegedDataClient: () => ({ rpc: async name => {
      state.reads++;
      assert.equal(name, 'builder_layout_schema_version');
      const next = typeof state.result === 'function' ? state.result() : state.result;
      if (next instanceof Error) throw next;
      return next;
    } }) },
    '@/lib/server/profiles': { getEditorProfile: async () => ({ profile: null }), findStoredProfile: async () => ({ kind: 'none' }) },
    __globals: { process: { env } },
  };
  return { state, schema: loadTs('src/lib/server/builderSchema.ts', mocks, cache), commerce: loadTs('src/lib/server/layoutCommerce.ts', mocks, cache), mocks, cache };
}

function withClock(callback) {
  const realNow = Date.now;
  let now = 1_000_000;
  Date.now = () => now;
  const warnings = [];
  const realWarn = console.warn;
  console.warn = (...args) => warnings.push(args.join(' '));
  return Promise.resolve(callback({ advance: ms => { now += ms; }, warnings })).finally(() => { Date.now = realNow; console.warn = realWarn; });
}

test('the migration reports schema version 2 only when both builder validators exist, to the service role alone', () => {
  const directory = path.join(__dirname, '..', 'supabase', 'migrations');
  const sql = fs.readFileSync(path.join(directory, '20261031000200_builder_schema_version.sql'), 'utf8');
  assert.match(sql, /create or replace function public\.builder_layout_schema_version\(\) returns integer/);
  assert.match(sql, /security definer set search_path = ''/);
  assert.match(sql, /to_regprocedure\('private\.assert_builder_appearance\(jsonb,text\[\],text\[\]\)'\)[\s\S]*?then 2/);
  assert.match(sql, /revoke all on function public\.builder_layout_schema_version\(\) from public, anon, authenticated;/);
  assert.match(sql, /grant execute on function public\.builder_layout_schema_version\(\) to service_role;/);
  assert.deepEqual(sql.match(/grant execute[^;]*;/g), ['grant execute on function public.builder_layout_schema_version() to service_role;'], 'the only grant is to the service role');
  const names = fs.readdirSync(directory).filter(name => name.includes('builder'));
  assert.deepEqual(names.sort(), ['20261029000100_builder_layout_reader.sql', '20261031000100_builder_appearance.sql', '20261031000200_builder_schema_version.sql']);
});

test('there is no synchronous capability that can bypass the schema check', () => {
  const { commerce } = setup();
  assert.equal(commerce.builderLayoutWritesEnabled, undefined);
  assert.equal(typeof commerce.builderLayoutCapability, 'function');
});

test('on Supabase the capability needs the flag, minimum two, layout/commerce and a verified schema version 2', async () => {
  for (const [env, expected] of [[ON, true], [{ ...ON, BUILDER_LAYOUT_WRITES_ENABLED: 'false' }, false], [{ ...ON, MIN_WRITER_VERSION: '1' }, false],
    [{ ...ON, LAYOUT_COMMERCE_WRITES_ENABLED: 'false' }, false], [{}, false]]) {
    const { commerce, state } = setup({ env });
    assert.equal(await commerce.builderLayoutCapability(), expected, JSON.stringify(env));
    if (!expected) assert.equal(state.reads, 0, 'the database is not asked when the environment already says no');
  }
  await withClock(async ({ warnings }) => {
    for (const [result, expected] of [[{ data: 2, error: null }, true], [{ data: 3, error: null }, true], [{ data: 1, error: null }, false], [{ data: 0, error: null }, false],
      [{ data: null, error: null }, false], [{ data: '2', error: null }, false], [{ data: 2.5, error: null }, false],
      [{ data: null, error: { code: 'PGRST202', message: 'missing' } }, false], [new Error('network down'), false]]) {
      const { commerce } = setup({ result });
      assert.equal(await commerce.builderLayoutCapability(), expected, JSON.stringify(result));
    }
    assert.ok(warnings.some(line => /\[builder-schema\] .*need 2.*20261029000100, 20261031000100 and 20261031000200/.test(line)), warnings.join('\n'));
    assert.ok(warnings.some(line => /\[builder-schema\] Could not read builder_layout_schema_version/.test(line)));
    assert.ok(warnings.some(line => /\[builder-schema\] The database builder schema check failed/.test(line)));
  });
});

test('SQLite skips the schema check', async () => {
  const { commerce, state } = setup({ backend: 'sqlite', result: new Error('must not be called') });
  assert.equal(await commerce.builderLayoutCapability(), true);
  assert.equal(state.reads, 0);
});

test('a backend lookup that throws fails closed', async () => {
  const thrower = setup();
  thrower.mocks['@/lib/server/config'].dataBackend = () => { throw new Error('bad backend'); };
  assert.equal(await thrower.commerce.builderLayoutCapability(), false);
});

test('a good result is cached for a minute, a failure for ten seconds, and recovery is noticed', () => withClock(async ({ advance }) => {
  const good = setup();
  assert.equal(await good.commerce.builderLayoutCapability(), true);
  assert.equal(await good.commerce.builderLayoutCapability(), true);
  assert.equal(good.state.reads, 1);
  advance(59_000);
  await good.commerce.builderLayoutCapability();
  assert.equal(good.state.reads, 1, 'still cached at 59 seconds');
  advance(2_000);
  await good.commerce.builderLayoutCapability();
  assert.equal(good.state.reads, 2, 'refreshed after a minute');

  const flaky = setup({ result: new Error('down') });
  assert.equal(await flaky.commerce.builderLayoutCapability(), false);
  assert.equal(await flaky.commerce.builderLayoutCapability(), false);
  assert.equal(flaky.state.reads, 1, 'failure is cached');
  advance(9_000);
  await flaky.commerce.builderLayoutCapability();
  assert.equal(flaky.state.reads, 1, 'still cached at 9 seconds');
  flaky.state.result = { data: 2, error: null };
  advance(2_000);
  assert.equal(await flaky.commerce.builderLayoutCapability(), true, 'recovered after the short failure window');
  assert.equal(flaky.state.reads, 2);
}));

test('concurrent checks share one database read', async () => {
  const { commerce, state } = setup();
  const results = await Promise.all([commerce.builderLayoutCapability(), commerce.builderLayoutCapability(), commerce.builderLayoutCapability()]);
  assert.deepEqual(results, [true, true, true]);
  assert.equal(state.reads, 1);
});

test('a version 2 save is refused when the schema cannot be verified, even with everything else on', async () => {
  const { commerce } = setup({ result: { data: 1, error: null } });
  const profile = { id: 'p', username: 'p', pageLayout: { version: 2, enabled: true } };
  await assert.rejects(() => commerce.assertLayoutCommerceWrite(profile, 'owner', 0, undefined, 2), error => error.status === 409 && /not available yet/.test(error.message));
});

test('readiness reports the schema version and fails only when freeform writes are requested without it', async () => {
  for (const [backend, requested, result, expected] of [
    ['sqlite', false, { data: 2, error: null }, { builderLayout: true, builderSchemaVersion: null }],
    ['sqlite', true, { data: 0, error: null }, { builderLayout: true, builderSchemaVersion: null }],
    ['supabase', false, { data: 0, error: null }, { builderLayout: true, builderSchemaVersion: 0 }],
    ['supabase', false, { data: 2, error: null }, { builderLayout: true, builderSchemaVersion: 2 }],
    ['supabase', true, { data: 2, error: null }, { builderLayout: true, builderSchemaVersion: 2 }],
    ['supabase', true, { data: 1, error: null }, { builderLayout: false, builderSchemaVersion: 1 }],
    ['supabase', true, new Error('down'), { builderLayout: false, builderSchemaVersion: null }],
  ]) {
    const { mocks, cache } = setup({ backend, result });
    const readiness = loadTs('src/lib/server/health/readiness.ts', {
      ...mocks, '../config': { dataBackend: () => backend }, '../database': { getDatabase: () => ({ prepare: () => ({ get: () => 1 }) }) },
      '../profiles': { getPublishedProfile: async () => null }, '../layoutCommerce': { builderLayoutRequested: () => requested },
      '../builderSchema': loadTs('src/lib/server/builderSchema.ts', mocks, cache),
    }, new Map());
    const checks = await readiness.readinessChecks();
    assert.equal(checks.database, true);
    assert.deepEqual({ builderLayout: checks.builderLayout, builderSchemaVersion: checks.builderSchemaVersion }, expected, JSON.stringify({ backend, requested }));
  }
});

test('readiness reads the schema fresh instead of trusting a cached answer', async () => {
  const { mocks, cache, state, schema } = setup({ result: { data: 1, error: null } });
  assert.equal(await schema.builderSchemaReady(), false);
  state.result = { data: 2, error: null };
  const readiness = loadTs('src/lib/server/health/readiness.ts', {
    ...mocks, '../config': { dataBackend: () => 'supabase' }, '../database': {}, '../profiles': { getPublishedProfile: async () => null },
    '../layoutCommerce': { builderLayoutRequested: () => true }, '../builderSchema': schema,
  }, new Map());
  const checks = await readiness.readinessChecks();
  assert.deepEqual([checks.builderSchemaVersion, checks.builderLayout], [2, true]);
  assert.equal(await schema.builderSchemaReady(), true, 'the fresh read also refreshed the cache');
  void cache;
});
