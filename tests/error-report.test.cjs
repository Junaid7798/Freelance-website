const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadTs } = require('./helpers.cjs');

const root = path.resolve(__dirname, '..');
const DSN = 'https://abc123publickey@o42.ingest.sentry.io/4507';

function load(globals = {}) { return loadTs('src/lib/server/errorReport.ts', { __globals: globals }); }

function withEnv(values, run) {
  const names = Object.keys(values);
  const previous = names.map((name) => process.env[name]);
  names.forEach((name) => { if (values[name] === undefined) delete process.env[name]; else process.env[name] = values[name]; });
  const restore = () => names.forEach((name, index) => { if (previous[index] === undefined) delete process.env[name]; else process.env[name] = previous[index]; });
  return Promise.resolve().then(run).finally(restore);
}

function capture() {
  const lines = [];
  const original = console.error;
  console.error = (...args) => { lines.push(args.map(String).join(' ')); };
  return { lines, restore: () => { console.error = original; } };
}

const CONTEXT = { routerKind: 'App Router', routePath: '/app/[username]', routeType: 'render', renderSource: 'react-server-components', revalidateReason: undefined, renderType: 'dynamic' };

test('parseDsn accepts a Sentry DSN and builds the envelope URL from host and project', () => {
  const { parseDsn } = load();
  assert.deepEqual({ ...parseDsn(DSN) }, { publicKey: 'abc123publickey', host: 'o42.ingest.sentry.io', projectId: '4507',
    envelopeUrl: 'https://o42.ingest.sentry.io/api/4507/envelope/' });
  assert.equal(parseDsn('https://pub:secret@host.example/12').publicKey, 'pub', 'a legacy secret is ignored');
  assert.equal(parseDsn('  ' + DSN + '\n').projectId, '4507');
  for (const bad of [undefined, null, '', '   ', 'not a url', 'http://k@host.example/1', 'https://host.example/1', 'https://k@host.example/',
    'https://k@host.example/abc', 'https://k@host.example/1/2', 'ftp://k@host.example/1', 42]) {
    assert.equal(parseDsn(bad), null, String(bad));
  }
});

test('scrub removes email addresses, bearer tokens and query strings, then truncates', () => {
  const { scrub } = load();
  assert.equal(scrub('failed for jane.doe+tag@example.co.uk today', 500), 'failed for [email] today');
  assert.equal(scrub('Authorization: Bearer abc.DEF-123_xyz== rejected', 500), 'Authorization: Bearer [token] rejected');
  assert.equal(scrub('bearer   tok_en123', 500), 'bearer [token]');
  assert.equal(scrub('jwt eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.c2lnbmF0dXJl end', 500), 'jwt [token] end');
  assert.equal(scrub('at fetch (https://api.example.com/v1/items?token=secret&email=a@b.co#frag)', 500), 'at fetch (https://api.example.com/v1/items)');
  assert.equal(scrub('x'.repeat(600), 500).length, 500);
  assert.equal(scrub(undefined, 500), '');
  assert.equal(scrub(12, 500), '');
  const split = scrub('y'.repeat(495) + ' a@bcdef.com', 500);
  assert.doesNotMatch(split, /@/, 'an address is removed before the text is cut');
});

test('buildEvent keeps only scrubbed error fields and route facts', () => {
  const { buildEvent } = load();
  const error = new TypeError('Cannot read user ada@example.com');
  error.stack = 'TypeError: Cannot read user ada@example.com\n    at run (/var/task/app.js:1:1)\n' + 'z'.repeat(20000);
  const event = buildEvent(error, { method: 'POST', path: '/ada?email=ada@example.com', headers: { cookie: 'flought_owner=secret', authorization: 'Bearer x' } }, CONTEXT,
    { environment: 'production', release: 'abc1234' });
  assert.equal(event.name, 'TypeError');
  assert.doesNotMatch(event.message, /ada@/);
  assert.ok(event.stack.length <= 8192);
  assert.doesNotMatch(event.stack, /ada@/);
  assert.equal(event.route, '/app/[username]');
  assert.equal(event.method, 'POST');
  assert.equal(event.routerKind, 'App Router');
  assert.equal(event.routeType, 'render');
  assert.equal(event.environment, 'production');
  assert.equal(event.release, 'abc1234');
  const serialized = JSON.stringify(event);
  assert.doesNotMatch(serialized, /cookie|authorization|flought_owner|\?email|\/ada/i);
  assert.deepEqual(Object.keys(event).sort(), ['digest', 'environment', 'message', 'method', 'name', 'release', 'routeType', 'routerKind', 'route', 'stack'].sort());
});

test('buildEvent copes with non-Error values and long messages', () => {
  const { buildEvent } = load();
  const text = buildEvent('plain string failure', {}, {}, {});
  assert.equal(text.name, 'Error');
  assert.equal(text.message, 'plain string failure');
  assert.equal(buildEvent(null, undefined, undefined, {}).message, 'Unknown error');
  assert.equal(buildEvent({ digest: 'd123', message: 'obj' }, {}, {}, {}).digest, 'd123');
  assert.equal(buildEvent(new Error('m'.repeat(900)), {}, {}, {}).message.length, 500);
});

test('buildEnvelope writes a header, an item header and one event payload', () => {
  const { buildEnvelope, buildEvent, parseDsn } = load();
  const event = buildEvent(new RangeError('bad range'), { method: 'GET' }, CONTEXT, { environment: 'preview', release: 'r1' });
  const envelope = buildEnvelope(event, parseDsn(DSN), { now: new Date('2026-10-24T10:00:00.000Z'), eventId: 'a'.repeat(32) });
  const lines = envelope.split('\n');
  assert.equal(lines.length, 3);
  const [header, item, payload] = lines.map((line) => JSON.parse(line));
  assert.deepEqual(header, { event_id: 'a'.repeat(32), sent_at: '2026-10-24T10:00:00.000Z', dsn: DSN });
  assert.equal(item.type, 'event');
  assert.equal(payload.event_id, 'a'.repeat(32));
  assert.equal(payload.level, 'error');
  assert.equal(payload.platform, 'node');
  assert.equal(payload.environment, 'preview');
  assert.equal(payload.release, 'r1');
  assert.equal(payload.exception.values[0].type, 'RangeError');
  assert.equal(payload.exception.values[0].value, 'bad range');
  assert.equal(payload.tags.route, '/app/[username]');
  assert.equal(payload.tags.method, 'GET');
  assert.ok(payload.extra.stack.length <= 8192);
  for (const forbidden of ['request', 'user', 'server_name', 'contexts', 'breadcrumbs']) assert.equal(Object.hasOwn(payload, forbidden), false, forbidden);
});

test('shouldSend allows one report per name and route every 60 seconds', () => {
  const { shouldSend } = load();
  const seen = new Map();
  assert.equal(shouldSend('TypeError /a', 1000, seen), true);
  assert.equal(shouldSend('TypeError /a', 1000 + 59_999, seen), false);
  assert.equal(shouldSend('TypeError /b', 1000 + 1, seen), true);
  assert.equal(shouldSend('RangeError /a', 1000 + 2, seen), true);
  assert.equal(shouldSend('TypeError /a', 1000 + 60_000, seen), true);
  assert.equal(shouldSend('TypeError /a', 1000 + 60_001, seen), false, 'the window restarts at the last report');
  for (let index = 0; index < 1000; index += 1) shouldSend('k' + index, 5_000_000 + index, seen);
  assert.ok(seen.size <= 500, 'the table cannot grow without bound');
});

test('reportServerError logs one scrubbed JSON line and sends nothing without a DSN', async () => {
  const fetches = [];
  const { reportServerError } = load({ fetch: (...args) => { fetches.push(args); return Promise.resolve({}); } });
  const logs = capture();
  try {
    await withEnv({ SENTRY_DSN: undefined, VERCEL_ENV: 'production', VERCEL_GIT_COMMIT_SHA: 'deadbeef' }, async () => {
      await reportServerError(new Error('boom for ada@example.com'), { method: 'GET', path: '/x?a=1', headers: { cookie: 'c=1' } }, CONTEXT);
    });
  } finally { logs.restore(); }
  assert.equal(fetches.length, 0);
  assert.equal(logs.lines.length, 1);
  const line = JSON.parse(logs.lines[0]);
  assert.equal(line.kind, 'server-error');
  assert.equal(line.route, '/app/[username]');
  assert.equal(line.environment, 'production');
  assert.equal(line.release, 'deadbeef');
  assert.doesNotMatch(logs.lines[0], /ada@|cookie|a=1/);
});

test('reportServerError posts one envelope to the project endpoint and samples repeats', async () => {
  const fetches = [];
  const { reportServerError } = load({ fetch: (...args) => { fetches.push(args); return Promise.resolve({ ok: true }); } });
  const logs = capture();
  try {
    await withEnv({ SENTRY_DSN: DSN, VERCEL_ENV: undefined, VERCEL_GIT_COMMIT_SHA: undefined }, async () => {
      const error = new Error('db unreachable for ada@example.com');
      await reportServerError(error, { method: 'POST', path: '/api/x?token=1', headers: { authorization: 'Bearer secret-token-value' } }, CONTEXT);
      await reportServerError(error, { method: 'POST', path: '/api/x?token=2', headers: {} }, CONTEXT);
      await reportServerError(new SyntaxError('different'), { method: 'GET' }, CONTEXT);
    });
  } finally { logs.restore(); }
  assert.equal(logs.lines.length, 3, 'every error is logged');
  assert.equal(fetches.length, 2, 'the repeat within 60 s is not sent');
  const [url, init] = fetches[0];
  assert.equal(url, 'https://o42.ingest.sentry.io/api/4507/envelope/');
  assert.equal(init.method, 'POST');
  assert.match(init.headers['X-Sentry-Auth'], /^Sentry sentry_version=7, sentry_client=flought-server\/1\.0, sentry_key=abc123publickey$/);
  assert.ok(init.signal, 'the request is abortable');
  assert.doesNotMatch(String(init.body), /ada@|secret-token|authorization|token=/i);
  assert.match(String(init.body), /"environment":"/);
  assert.equal(Object.keys(init.headers).some((name) => /cookie|authorization$/i.test(name)), false);
});

test('reportServerError never throws and gives up on a hung or failing endpoint', async () => {
  const hanging = load({ fetch: (_url, init) => new Promise((_resolve, reject) => { init.signal.addEventListener('abort', () => reject(new Error('aborted'))); }) });
  const failing = load({ fetch: () => { throw new Error('dns'); } });
  const rejecting = load({ fetch: () => Promise.reject(new Error('refused')) });
  const logs = capture();
  try {
    await withEnv({ SENTRY_DSN: DSN }, async () => {
      const started = Date.now();
      await hanging.reportServerError(new Error('a'), {}, CONTEXT, { timeoutMs: 25 });
      assert.ok(Date.now() - started < 1500);
      await assert.doesNotReject(() => failing.reportServerError(new Error('b'), {}, CONTEXT));
      await assert.doesNotReject(() => rejecting.reportServerError(new Error('c'), {}, CONTEXT));
      await assert.doesNotReject(() => hanging.reportServerError(undefined, undefined, undefined, { timeoutMs: 5 }));
    });
  } finally { logs.restore(); }
  assert.ok(logs.lines.length >= 3);
});

test('instrumentation exports onRequestError and delegates to the reporter', async () => {
  const calls = [];
  const instrumentation = loadTs('src/instrumentation.ts', { './lib/server/errorReport': { reportServerError: (...args) => { calls.push(args); return Promise.resolve(); } } });
  assert.equal(typeof instrumentation.onRequestError, 'function');
  const error = new Error('x');
  await instrumentation.onRequestError(error, { path: '/x', method: 'GET', headers: {} }, CONTEXT);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], error);
  const throwing = loadTs('src/instrumentation.ts', { './lib/server/errorReport': { reportServerError: () => { throw new Error('reporter bug'); } } });
  await assert.doesNotReject(async () => throwing.onRequestError(error, { path: '/x', method: 'GET', headers: {} }, CONTEXT));
});

test('error reporting adds no dependency and the client error page is unchanged', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const names = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
  assert.equal(names.some((name) => /sentry/i.test(name)), false);
  const page = fs.readFileSync(path.join(root, 'src', 'app', 'error.tsx'), 'utf8');
  assert.doesNotMatch(page, /sentry|errorReport/i);
  const sources = ['src/lib/server/errorReport.ts', 'src/instrumentation.ts'].map((file) => fs.readFileSync(path.join(root, file), 'utf8')).join('\n');
  assert.doesNotMatch(sources, /@sentry|from ['"]node:|require\(/, 'plain fetch only');
});
