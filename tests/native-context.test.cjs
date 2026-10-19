const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

test('Telegram semantic query context stays on the original web destination', () => {
  const { convertToNativeDeepLink } = loadTs('src/lib/nativeLinks.ts');
  for (const suffix of ['?start=invite123', '?startgroup=group123', '?startapp=launch123', '?comment=456', '?thread=123', '?single', '#reply']) {
    assert.equal(convertToNativeDeepLink(`https://t.me/creator/42${suffix}`), null, suffix);
  }
  assert.equal(convertToNativeDeepLink('https://t.me/creator/42?utm_source=flought&utm_campaign=alice'), 'tg://resolve?domain=creator&post=42');
  assert.equal(convertToNativeDeepLink('https://t.me/creator'), 'tg://resolve?domain=creator');
});
