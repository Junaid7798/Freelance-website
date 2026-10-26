const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');

const globals = { crypto, structuredClone };
const { validateProfile } = loadTs('src/lib/validation/profile.ts');
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: globals });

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
  const profile = { ...createBlankProfile('showcase-check'), displayName: 'Showcase check' };
  profile.themeConfig = { ...profile.themeConfig, bgImageUrl: '/showcase/story-work.webp' };
  profile.blocks = [{ id: 'journal', type: 'link', title: 'Journal', isActive: true, sortOrder: 0, destinationUrl: 'https://example.com/journal' }];
  assert.equal(validateProfile(profile).themeConfig.bgImageUrl, '/showcase/story-work.webp');
  profile.blocks[0].destinationUrl = '/showcase/story-work.webp';
  assert.throws(() => validateProfile(profile));
});

