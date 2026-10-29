const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');
const { validatePageLayout } = loadTs('src/lib/validation/pageLayout.ts');
const { validateProfile } = loadTs('src/lib/validation/profile.ts');
const { updateSection } = loadTs('src/lib/studio/sectionMutations.ts', { __globals: { crypto, structuredClone } });
const { isJsonbSafeText, truncateText } = loadTs('src/lib/validation/values.ts');

const section = name => ({ id: 'first', ...(name === undefined ? {} : { name }), arrangement: 'list', columns: 1, mobileColumns: 1, aspect: 'auto', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content' });
const layout = (version, name) => ({ version, enabled: true, sections: [section(name)], ...(version === 2 ? { canvas: { version: 1, sections: [] } } : {}) });
const unsafe = ['Shop\u0000', '\u0000', 'lone \ud800 high', 'lone \udc00 low', 'ends high \ud83d', '\ude00 starts low', 'swapped \ude00\ud83d'];
const ESCAPED = /\\u0000|\\ud[89a-f]/i;
const SAFE = ['Shop', 'Café ☕', 'Emoji \ud83d\ude00 pair', 'Ünïcode', '日本語'];

test('text that PostgreSQL jsonb cannot store is detected exactly', () => {
  for (const value of unsafe) {
    assert.equal(isJsonbSafeText(value), false, JSON.stringify(value));
    assert.match(JSON.stringify(value), ESCAPED);
  }
  for (const value of SAFE) {
    assert.equal(isJsonbSafeText(value), true, value);
    assert.doesNotMatch(JSON.stringify(value), ESCAPED);
  }
});

test('section names with a NUL or an unpaired surrogate are rejected in both layout versions', () => {
  for (const version of [1, 2]) {
    for (const name of unsafe) assert.throws(() => validatePageLayout(layout(version, name)), /Section names cannot contain/, `${version}:${JSON.stringify(name)}`);
    for (const name of SAFE) assert.equal(validatePageLayout(layout(version, name)).sections[0].name, name);
  }
});

test('full profile validation reports the usual error and nothing unsafe survives into serialized JSON', () => {
  const base = { id: 'p', username: 'name-safety', displayName: 'Name', bio: '', avatarUrl: '', archetypeId: 'bento', planStatus: 'free', socials: [], blocks: [], themeConfig: {} };
  for (const version of [1, 2]) {
    for (const name of unsafe) assert.throws(() => validateProfile({ ...base, pageLayout: layout(version, name) }), /Section names cannot contain/);
    const clean = validateProfile({ ...base, pageLayout: layout(version, 'Café') });
    assert.doesNotMatch(JSON.stringify(clean), ESCAPED);
  }
});

test('truncation never leaves half of a surrogate pair', () => {
  const long = `${'a'.repeat(39)}\ud83d\ude00 tail`;
  const [cut] = [truncateText(long, 40)];
  assert.equal(cut, 'a'.repeat(39));
  assert.equal(isJsonbSafeText(cut), true);
  assert.equal(truncateText('short', 40), 'short');
  assert.equal(truncateText(`${'a'.repeat(38)}\ud83d\ude00`, 40), `${'a'.repeat(38)}\ud83d\ude00`);
  const result = validatePageLayout(layout(1, long));
  assert.equal(result.sections[0].name, 'a'.repeat(39));
  assert.equal(isJsonbSafeText(result.sections[0].name), true);
});

test('editing a section name to an unsafe value fails the mutation and leaves the page untouched', () => {
  const profile = { id: 'p', blocks: [], pageLayout: layout(2, 'Shop') };
  const before = JSON.stringify(profile);
  for (const name of unsafe) {
    const result = updateSection(profile, 'first', { name });
    assert.equal(result.ok, false);
    assert.match(result.error, /Section names cannot contain/);
  }
  assert.equal(updateSection(profile, 'first', { name: 'Café' }).ok, true);
  assert.equal(JSON.stringify(profile), before);
});

test('the profile API answers 400 for an unsafe section name', async () => {
  const api = loadTs('src/app/api/profiles/route.ts', {
    '@/lib/auth/identity': { requestOwner: async () => 'owner' }, '@/lib/server/config': { dataBackend: () => 'sqlite', assertWritesEnabled() {} },
    '@/lib/server/profiles': { getEditorProfile: async () => ({ profile: null, canEdit: true }), saveEditorProfile: async () => { throw new Error('must not be reached'); } },
  });
  const base = { id: 'p', username: 'name-safety', displayName: 'Name', bio: '', avatarUrl: '', archetypeId: 'bento', planStatus: 'free', socials: [], blocks: [], themeConfig: {} };
  for (const version of [1, 2]) {
    const response = await api.POST(new Request('https://flought.test/api/profiles', { method: 'POST', headers: { Origin: 'https://flought.test', 'Content-Type': 'application/json', 'X-Flought-Writer': '2' },
      body: JSON.stringify({ profile: { ...base, pageLayout: layout(version, 'Bad\u0000name') }, revision: 0, expectedRecoveryScope: 'legacy' }) }));
    assert.equal(response.status, 400);
    assert.match((await response.json()).error, /Section names cannot contain/);
  }
});
