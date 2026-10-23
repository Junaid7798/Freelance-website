const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadTs } = require('./helpers.cjs');
const { asFreeProfile } = require('./freeProfile.cjs');

function isolated(prefix) {
  const previous = process.env.FLOUGHT_DATA_DIR;
  process.env.FLOUGHT_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  return { cache: new Map(), restore() { if (previous == null) delete process.env.FLOUGHT_DATA_DIR; else process.env.FLOUGHT_DATA_DIR = previous; } };
}

test('a Free page owner can export subscribers, and nobody else can', async () => {
  const { cache, restore } = isolated('flought-export-free-');
  try {
    const profiles = loadTs('src/app/api/profiles/route.ts', {}, cache);
    const leads = loadTs('src/app/api/leads/route.ts', {}, cache);
    const fixture = asFreeProfile({ ...loadTs('src/lib/mockData.ts', {}, cache).FLAGSHIP_PROFILES.alex, username: 'free-exporter' });
    const init = await profiles.GET(new Request('http://localhost/api/profiles'));
    const cookie = init.headers.get('set-cookie').split(';')[0];
    await profiles.POST(new Request('http://localhost/api/profiles', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://localhost', cookie },
      body: JSON.stringify({ profile: fixture, publish: true, revision: 0 }),
    }));
    await leads.POST(new Request('http://localhost/api/leads', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://localhost' },
      body: JSON.stringify({ username: 'free-exporter', email: 'fan@example.test' }),
    }));
    const exported = await leads.GET(new Request('http://localhost/api/leads?username=free-exporter&export=1', { headers: { cookie } }));
    assert.equal(exported.status, 200);
    assert.deepEqual((await exported.json()).leads.map((lead) => lead.email), ['fan@example.test']);
    const stranger = await leads.GET(new Request('http://localhost/api/leads?username=free-exporter&export=1'));
    assert.equal(stranger.status, 403);
  } finally { restore(); }
});

test('the audience page offers export without a paid plan', () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'src', 'app', 'analytics', 'page.tsx'), 'utf8');
  assert.doesNotMatch(source, /isPaidPlanStatus|Lifetime|\(Pro\)/);
  assert.match(source, /Export CSV/);
});

test('stored lifetime plan status loads as pro and is not a plan status any more', () => {
  const { validateProfile } = loadTs('src/lib/validation/profile.ts');
  const { FLAGSHIP_PROFILES } = loadTs('src/lib/mockData.ts');
  assert.equal(validateProfile({ ...FLAGSHIP_PROFILES.alex, planStatus: 'lifetime' }).planStatus, 'pro');
  assert.equal(validateProfile({ ...FLAGSHIP_PROFILES.alex, planStatus: 'free' }).planStatus, 'free');
  assert.throws(() => validateProfile({ ...FLAGSHIP_PROFILES.alex, planStatus: 'bogus' }));
  const { hasPaidAddons } = loadTs('src/lib/planGrant.ts');
  assert.equal(hasPaidAddons({ planStatus: 'lifetime' }), false);
  assert.equal(hasPaidAddons({ planStatus: 'pro' }), true);
});

test('no source file names a lifetime plan status', () => {
  for (const file of ['src/lib/coreTypes.ts', 'src/lib/planGrant.ts', 'src/app/analytics/page.tsx', 'src/app/api/leads/route.ts']) {
    assert.doesNotMatch(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), /lifetime/i, file);
  }
  const validation = fs.readFileSync(path.join(__dirname, '..', 'src/lib/validation/profile.ts'), 'utf8');
  assert.doesNotMatch(validation, /'trial', 'free', 'pro', 'lifetime'/);
});
