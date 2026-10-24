const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { loadTs } = require('./helpers.cjs');

const calls = [];
function load(backend) {
  return loadTs('src/lib/server/billing/earlyPlaces.ts', { '../config': { dataBackend: () => backend } });
}

test('early places accept only a whole number inside the cap', () => {
  const { earlyPlacesFrom } = load('supabase');
  assert.equal(earlyPlacesFrom(37), 37);
  assert.equal(earlyPlacesFrom(0), 0);
  assert.equal(earlyPlacesFrom(100), 100);
  for (const bad of [101, -1, 3.5, '12', null, undefined, {}, NaN]) assert.equal(earlyPlacesFrom(bad), null, String(bad));
});

test('the public count is null off Supabase or when the database fails, and never throws', async () => {
  const { readEarlyPlacesLeft } = load('supabase');
  assert.equal(await readEarlyPlacesLeft(() => ({ call: async (name, args) => { calls.push([name, args]); return 12; } })), 12);
  assert.equal(JSON.stringify(calls[0]), JSON.stringify(['billing_early_places_left', {}]));
  assert.equal(await readEarlyPlacesLeft(() => ({ call: async () => { throw new Error('down'); } })), null);
  assert.equal(await readEarlyPlacesLeft(() => { throw new Error('not configured'); }), null);
  assert.equal(await readEarlyPlacesLeft(() => ({ call: async () => 'many' })), null);
  const local = load('sqlite');
  let touched = false;
  assert.equal(await local.readEarlyPlacesLeft(() => { touched = true; return { call: async () => 5 }; }), null);
  assert.equal(touched, false);
});

test('the pricing page reads the cached count and the migration keeps it server-only', () => {
  const page = fs.readFileSync('src/app/pricing/page.tsx', 'utf8');
  assert.match(page, /await cachedEarlyPlacesLeft\(\)/);
  const cache = fs.readFileSync('src/lib/server/billing/earlyPlacesCache.ts', 'utf8');
  assert.match(cache, /'use cache'/);
  const sql = fs.readFileSync('supabase/migrations/20261024000600_early_places_and_cleanup.sql', 'utf8');
  assert.match(sql, /revoke all on function public\.billing_early_places_left\(\) from public, anon, authenticated/);
  assert.match(sql, /grant execute on function public\.billing_early_places_left\(\) to service_role/);
  assert.match(sql, /drop function if exists public\.billing_product_cents\(text\)/);
  assert.doesNotMatch(sql, /to (?:anon|authenticated)/);
});
