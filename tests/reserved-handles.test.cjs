const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadTs } = require('./helpers.cjs');

const root = path.join(__dirname, '..');
const handles = loadTs('src/lib/handles.ts');
const FILE_ROUTES = { 'robots.ts': 'robots.txt', 'sitemap.ts': 'sitemap.xml', 'opengraph-image.tsx': 'opengraph-image', 'favicon.ico': 'favicon.ico' };

function topLevelNames() {
  const app = path.join(root, 'src', 'app');
  const names = new Set();
  for (const entry of fs.readdirSync(app, { withFileTypes: true })) {
    if (entry.isDirectory() && !/^[[(@_]/.test(entry.name)) names.add(entry.name);
    if (entry.isFile() && FILE_ROUTES[entry.name]) names.add(FILE_ROUTES[entry.name]);
  }
  for (const entry of fs.readdirSync(path.join(root, 'public'), { withFileTypes: true })) {
    if (entry.isFile()) names.add(entry.name);
  }
  return [...names].filter((name) => /^[a-z0-9][a-z0-9._-]{0,59}$/.test(name));
}

test('every top-level route and public file is a reserved handle', () => {
  const names = topLevelNames();
  for (const expected of ['studio', 'account', 'robots.txt', 'sitemap.xml', 'opengraph-image', 'flought-mark.svg', 'favicon.ico']) {
    assert.ok(names.includes(expected), `fixture should discover ${expected}`);
  }
  for (const name of names) {
    assert.equal(handles.normalizeHandle(name), null, `${name} must be rejected by normalizeHandle`);
    assert.ok(handles.describeHandleInput(name).error, `${name} must be rejected by describeHandleInput`);
  }
});

test('the SQL handle list reserves everything the TypeScript list does', () => {
  const dir = path.join(root, 'supabase', 'migrations');
  const latest = fs.readdirSync(dir).sort().map((name) => fs.readFileSync(path.join(dir, name), 'utf8'))
    .filter((sql) => /function private\.normalized_handle/.test(sql)).pop();
  const start = latest.indexOf('function private.normalized_handle');
  const body = latest.slice(start, latest.indexOf('$$;', latest.indexOf('as $$', start) + 5));
  const sqlNames = new Set([...body.slice(body.indexOf('array[')).matchAll(/'([^']+)'/g)].map((match) => match[1]));
  const source = fs.readFileSync(path.join(root, 'src', 'lib', 'handles.ts'), 'utf8');
  const list = source.slice(source.indexOf('new Set(['), source.indexOf(']);'));
  const tsNames = [...list.matchAll(/'([^']+)'/g)].map((match) => match[1]);
  assert.ok(tsNames.length >= 20);
  for (const name of tsNames) assert.ok(sqlNames.has(name), `${name} missing from private.normalized_handle`);
  for (const name of topLevelNames()) assert.ok(sqlNames.has(name), `${name} route missing from private.normalized_handle`);
});

test('every sign-in alias redirect path is a reserved handle', () => {
  const source = fs.readFileSync(path.join(root, 'next.config.ts'), 'utf8');
  const block = source.slice(source.indexOf('AUTH_ALIAS_REDIRECTS = ['), source.indexOf('const nextConfig'));
  const paths = [...block.matchAll(/'\/([a-z-]+)'/g)].map((match) => match[1]);
  for (const alias of ['login', 'signin', 'sign-in', 'log-in', 'signup', 'sign-up']) {
    assert.ok(paths.includes(alias), `next.config.ts should redirect /${alias}`);
  }
  for (const name of paths) {
    assert.equal(handles.normalizeHandle(name), null, `${name} must be rejected by normalizeHandle`);
    assert.ok(handles.isReservedHandle(name), `${name} must be reserved`);
  }
});

test('Flought hostnames and support mailboxes are reserved in TypeScript and in the newest SQL list', () => {
  const extra = ['www', 'support', 'mail', 'notices', 'help', 'status', 'blog', 'docs', 'app', 'cdn', 'static', 'login'];
  for (const name of extra) {
    assert.equal(handles.normalizeHandle(name), null, `${name} must be rejected by normalizeHandle`);
    assert.ok(handles.isReservedHandle(name), `${name} must be reserved`);
    assert.ok(handles.describeHandleInput(`@${name.toUpperCase()}`).error, `${name} must be rejected with @ and capitals`);
  }
  const sql = fs.readFileSync(path.join(root, 'supabase', 'migrations', '20261102000100_reserve_www_support.sql'), 'utf8');
  for (const name of extra) assert.ok(sql.includes(`'${name}'`), `${name} missing from the new migration`);
});

test('robots blocks private areas without hiding handles that share a prefix', () => {
  const { default: robots } = loadTs('src/app/robots.ts', { '@/lib/urlSafety': { publicSiteOrigin: () => 'https://x.test' } });
  const rule = [].concat(robots().rules)[0];
  const disallow = [].concat(rule.disallow);
  for (const bare of ['/studio', '/account', '/analytics']) assert.ok(!disallow.includes(bare), `bare ${bare} also blocks /${bare.slice(1)}-co`);
  for (const area of ['/studio', '/account', '/analytics']) {
    assert.ok(disallow.includes(area + '$'), area + '$');
    assert.ok(disallow.includes(area + '/'), area + '/');
  }
  assert.ok(disallow.includes('/api/'));
});
