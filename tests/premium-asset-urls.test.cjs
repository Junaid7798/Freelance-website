const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

test('premium showcase images allow one exact asset directory through image validation and public rendering', () => {
  const { safeImageUrl, isShowcaseImage, absolutePublicImageUrl } = loadTs('src/lib/urlSafety.ts');
  const { imageUrl } = loadTs('src/lib/validation/values.ts');
  const source = '/showcase/premium/persona-cover.webp';
  assert.equal(isShowcaseImage(source), true);
  assert.equal(imageUrl(source), source);
  assert.equal(safeImageUrl(source), source);
  assert.equal(absolutePublicImageUrl(source, 'https://flought.test'), `https://flought.test${source}`);
});

test('local image allowance rejects traversal, arbitrary directories, active formats and URL suffixes', () => {
  const { safeImageUrl, isShowcaseImage } = loadTs('src/lib/urlSafety.ts');
  for (const source of ['/showcase/premium/../secret.png', '/showcase/premium/deeper/image.webp', '/showcase/other/image.webp', '/showcase/premium/image.svg', '/showcase/premium/image.webp?x=1', '/showcase/premium/image.webp#x', '/showcase/premium/%2e%2e/image.png']) {
    assert.equal(isShowcaseImage(source), false, source);
    assert.equal(safeImageUrl(source), null, source);
  }
  assert.equal(safeImageUrl('/showcase/stack-avatar.webp'), '/showcase/stack-avatar.webp');
});
