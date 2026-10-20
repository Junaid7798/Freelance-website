const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadTs } = require('./helpers.cjs');

const migrations = path.join('supabase', 'migrations');
const groupedSql = fs.readFileSync(path.join(migrations, '20261021130000_analytics_breakdown_grouped.sql'), 'utf8');
const json = (value) => JSON.stringify(value);

function closingParen(text, open) {
  let depth = 0;
  for (let index = open; index < text.length; index += 1) {
    if (text[index] === '(') depth += 1;
    if (text[index] === ')' && --depth === 0) return index;
  }
  return -1;
}

function withTrafficDb(run) {
  const previous = process.env.FLOUGHT_DATA_DIR;
  process.env.FLOUGHT_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'flought-breakdown-'));
  const cache = new Map();
  try {
    const db = loadTs('src/lib/server/database.ts', {}, cache).getDatabase();
    const { readLocalTraffic } = loadTs('src/lib/server/analytics/local.ts', {}, cache);
    db.prepare('INSERT INTO profiles (username, owner, published, draft, revision, updated_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run('paid-creator', 'owner-a', '{}', '{}', 0, new Date().toISOString());
    return run(db, readLocalTraffic);
  } finally {
    if (previous == null) delete process.env.FLOUGHT_DATA_DIR;
    else process.env.FLOUGHT_DATA_DIR = previous;
  }
}

test('partitionTrafficBreakdown orders by count, then label in binary order', () => {
  const { partitionTrafficBreakdown } = loadTs('src/lib/server/analytics/breakdown.ts');
  const summary = partitionTrafficBreakdown([
    { dimension: 'browser', label: 'browser', count: 4 },
    { dimension: 'browser', label: 'instagram', count: 9 },
    { dimension: 'device', label: 'phone', count: 7 },
    { dimension: 'device', label: 'desktop', count: 2 },
    { dimension: 'country', label: 'US', count: 1 },
    { dimension: 'country', label: 'CA', count: 1 },
    { dimension: 'country', label: 'ca', count: 1 },
  ]);
  assert.equal(json(summary.browsers), json([{ label: 'instagram', count: 9 }, { label: 'browser', count: 4 }]));
  assert.equal(json(summary.devices), json([{ label: 'phone', count: 7 }, { label: 'desktop', count: 2 }]));
  assert.equal(json(summary.countries), json([{ label: 'CA', count: 1 }, { label: 'US', count: 1 }, { label: 'ca', count: 1 }]));
});

test('sqlite breakdown runs one grouped query with label tie-breaks', () => {
  withTrafficDb((db, readLocalTraffic) => {
    db.prepare(`INSERT INTO entitlements (username, tier, status) VALUES ('paid-creator', 'pro', 'active')`).run();
    const insert = db.prepare(`INSERT INTO traffic_events (id, username, kind, block_id, delivery_key, browser, device, country, created_at)
      VALUES (?, 'paid-creator', 'page_view', '', ?, ?, ?, ?, ?)`);
    const now = new Date().toISOString();
    insert.run('e1', 'd1', 'instagram', 'phone', 'US', now);
    insert.run('e2', 'd2', 'browser', 'desktop', 'CA', now);
    insert.run('e3', 'd3', 'instagram', 'phone', null, now);
    const summary = readLocalTraffic('paid-creator', 7, 'owner-a');
    assert.equal(json(summary.browsers), json([{ label: 'instagram', count: 2 }, { label: 'browser', count: 1 }]));
    assert.equal(json(summary.devices), json([{ label: 'phone', count: 2 }, { label: 'desktop', count: 1 }]));
    assert.equal(json(summary.countries), json([{ label: 'CA', count: 1 }, { label: 'US', count: 1 }]));
  });
});

test('sqlite breakdown caps each dimension at 12 rows like the Supabase read', () => {
  const { partitionTrafficBreakdown, TRAFFIC_BREAKDOWN_LIMIT } = loadTs('src/lib/server/analytics/breakdown.ts');
  assert.equal(TRAFFIC_BREAKDOWN_LIMIT, 12);
  withTrafficDb((db, readLocalTraffic) => {
    db.prepare(`INSERT INTO entitlements (username, tier, status) VALUES ('paid-creator', 'pro', 'active')`).run();
    const insert = db.prepare(`INSERT INTO traffic_events (id, username, kind, block_id, delivery_key, browser, device, country, created_at)
      VALUES (?, 'paid-creator', 'page_view', '', ?, ?, 'phone', 'US', ?)`);
    const now = new Date().toISOString();
    const singles = ['b10', 'b02', 'B99', 'b01', 'b11', 'b03', 'b13', 'b04', 'b05', 'b12', 'b06', 'b07', 'b08', 'b09'];
    const browsers = ['zeta', 'zeta', 'zeta', ...singles];
    browsers.forEach((browser, index) => insert.run('e' + index, 'd' + index, browser, now));
    const summary = readLocalTraffic('paid-creator', 7, 'owner-a');
    const expected = [{ label: 'zeta', count: 3 }, ...['B99', 'b01', 'b02', 'b03', 'b04', 'b05', 'b06', 'b07', 'b08', 'b09', 'b10']
      .map((label) => ({ label, count: 1 }))];
    assert.equal(summary.browsers.length, 12);
    assert.equal(json(summary.browsers), json(expected));
    assert.equal(json(summary.devices), json([{ label: 'phone', count: 17 }]));
    const rows = expected.map((slice) => ({ dimension: 'browser', ...slice }));
    assert.equal(json(partitionTrafficBreakdown([...rows].reverse()).browsers), json(expected));
  });
});

test('lifetime entitlements read sqlite traffic and free profiles are refused', () => {
  withTrafficDb((db, readLocalTraffic) => {
    db.prepare(`INSERT INTO entitlements (username, tier, status) VALUES ('paid-creator', 'lifetime', 'active')`).run();
    assert.equal(readLocalTraffic('paid-creator', 7, 'owner-a').handle, 'paid-creator');
    db.prepare(`UPDATE entitlements SET status = 'inactive' WHERE username = 'paid-creator'`).run();
    assert.throws(() => readLocalTraffic('paid-creator', 7, 'owner-a'), /included with Pro/);
  });
});

test('every limited union branch in the grouped migration is parenthesised', () => {
  const start = groupedSql.search(/breakdown as \(/i);
  assert.ok(start > 0);
  const open = groupedSql.indexOf('(', start);
  const body = groupedSql.slice(open + 1, closingParen(groupedSql, open));
  const branches = body.split(/\bunion all\b/i).map((branch) => branch.trim());
  assert.equal(branches.length, 3);
  for (const branch of branches) {
    if (!/\blimit\b/i.test(branch)) continue;
    assert.ok(branch.startsWith('(') && closingParen(branch, 0) === branch.length - 1, `unparenthesised branch: ${branch}`);
    assert.match(branch, /order by count\(\*\) desc, \w+ collate pg_catalog\."C" limit 12\)$/);
  }
});

test('grouped migration is self-contained and gates on every paid plan', () => {
  assert.match(groupedSql, /revoke all on function public\.account_read_traffic\(text,integer\) from public, anon, authenticated;/);
  assert.match(groupedSql, /grant execute on function public\.account_read_traffic\(text,integer\) to authenticated;/);
  assert.doesNotMatch(groupedSql, /account_read_traffic\(text,integer\) to (?:anon|public)/);
  assert.match(groupedSql, /->> 'planStatus','free'\) not in \('pro','lifetime'\)/);
  assert.doesNotMatch(groupedSql, /<> 'pro'/);
});

test('supabase projects lifetime purchases to the pro tier that profile_document reports', () => {
  const entitlements = fs.readFileSync(path.join(migrations, '20261019000400_entitlements.sql'), 'utf8');
  const projection = fs.readFileSync(path.join(migrations, '20261019000910_billing_projection.sql'), 'utf8');
  assert.match(entitlements, /tier in \('free','pro'\)/);
  assert.match(entitlements, /then 'pro' else 'free' end/);
  assert.match(projection, /case when chosen\.id is null then 'free' else 'pro' end/);
  assert.doesNotMatch(projection, /product_key[^;]*then 'free'/);
});
