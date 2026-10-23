const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');

const globals = { crypto, structuredClone };
const { LANDING_EXAMPLES } = loadTs('src/lib/landing/catalog.ts');
const { buildShowcaseProfile, GALLERY_THEMES } = loadTs('src/lib/landing/examples.ts');
const { createExampleDraft, commitExampleDraft } = loadTs('src/lib/landing/draft.ts', { __globals: globals });
const { validateProfile } = loadTs('src/lib/validation/profile.ts');

test('every illustrative example validates in each selected theme without altering its content', () => {
  for (const example of LANDING_EXAMPLES) {
    const first = buildShowcaseProfile(example.key, 'flought-light');
    for (const theme of GALLERY_THEMES) {
      const profile = buildShowcaseProfile(example.key, theme.id);
      assert.equal(validateProfile(profile).themeConfig.themePresetId, theme.id);
      assert.deepEqual(JSON.parse(JSON.stringify(validateProfile(profile).themeConfig)), JSON.parse(JSON.stringify(profile.themeConfig)), `${example.key}/${theme.id} must keep its displayed theme after saving`);
      if (theme.id === 'midnight-pro') assert.equal(profile.themeConfig.titleFontFamily, 'geist');
      assert.equal(profile.archetypeId, example.archetypeId);
      assert.equal(JSON.stringify(profile.blocks), JSON.stringify(first.blocks));
      assert.equal(profile.isVerified, false);
      assert.equal(profile.pixelConfig, undefined);
    }
  }
  assert.throws(() => buildShowcaseProfile('unknown', 'flought-light'), /available examples/);
  assert.throws(() => buildShowcaseProfile('stack', 'unknown'), /available gallery themes/);
});

test('an example draft keeps the displayed design but has independent identities and no owner claims', () => {
  const source = buildShowcaseProfile('shop', 'cream-editorial');
  source.isVerified = true;
  source.customDomain = 'owner.example.com';
  source.importedFrom = 'https://linktr.ee/owner';
  source.pixelConfig = { metaPixelId: '12345678901' };
  source.seoConfig = { metaTitle: 'Previous owner' };
  source.blocks[0].scheduleStart = '2026-10-19T00:00:00Z';
  const snapshot = JSON.stringify(source);
  const draft = createExampleDraft(source);
  const another = createExampleDraft(source);
  assert.equal(JSON.stringify(source), snapshot);
  assert.notEqual(draft.id, source.id);
  assert.notEqual(draft.id, another.id);
  assert.notEqual(draft.username, another.username);
  assert.notEqual(draft.blocks[0].id, source.blocks[0].id);
  assert.equal(draft.themeConfig.themePresetId, 'cream-editorial');
  assert.equal(draft.themeConfig.bgGradient, source.themeConfig.bgGradient);
  assert.equal(draft.blocks[0].scheduleStart, undefined);
  for (const key of ['customDomain', 'importedFrom', 'pixelConfig', 'seoConfig']) assert.equal(draft[key], undefined);
  assert.equal(draft.isVerified, false);
  assert.equal(draft.planStatus, 'free');
  draft.blocks[1].metadata.operatingHours[0].open = '12:00';
  assert.equal(source.blocks[1].metadata.operatingHours[0].open, '09:00');
});

test('only a successful local save produces a Studio destination', () => {
  const profile = buildShowcaseProfile('stack', 'midnight-pro');
  const failure = commitExampleDraft(profile, () => ({ success: false, error: 'Storage is full.' }));
  assert.equal(failure.success, false);
  assert.equal(failure.error, 'Storage is full.');
  assert.equal(failure.href, undefined);
  assert.equal(commitExampleDraft(profile, () => { throw new Error('Storage is blocked.'); }).error, 'Storage is blocked.');
  let saved;
  const result = commitExampleDraft(profile, (draft) => { saved = draft; return { success: true }; });
  assert.equal(result.success, true);
  assert.equal(result.href, `/studio?handle=${saved.username}`);
  assert.equal(saved.themeConfig.themePresetId, 'midnight-pro');
});

test('bundled artwork is accepted only in image fields with an exact safe path', () => {
  const { safeImageUrl } = loadTs('src/lib/urlSafety.ts');
  const { imageUrl, url } = loadTs('src/lib/validation/values.ts');
  for (const extension of ['webp', 'avif', 'jpg', 'png']) {
    const path = `/showcase/stack-work.${extension}`;
    assert.equal(safeImageUrl(path), path);
    assert.equal(imageUrl(path), path);
    assert.throws(() => url(path), /complete http or https URL/);
  }
  for (const path of ['/showcase/../secret.png', '//showcase/stack.png', '/showcase/stack.webp?x=1', '/showcase/stack.webp#x', '/showcase/nested/stack.png', '/showcase/stack.svg', '/showcase/%2e%2e.png']) {
    assert.equal(safeImageUrl(path), null);
    assert.throws(() => imageUrl(path));
  }
  const profile = buildShowcaseProfile('story', 'flought-light');
  assert.equal(validateProfile(profile).themeConfig.bgImageUrl, '/showcase/story-work.webp');
  profile.blocks[0].destinationUrl = '/showcase/story-work.webp';
  assert.throws(() => validateProfile(profile));
});

