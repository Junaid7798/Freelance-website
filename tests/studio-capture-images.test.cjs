const test = require('node:test');
const assert = require('node:assert/strict');
const { hasLocalMatch } = require('next/dist/shared/lib/match-local-pattern');
const { imageConfigDefault } = require('next/dist/shared/lib/image-config');
const { default: imageLoader } = require('next/dist/shared/lib/image-loader');
const { loadTs } = require('./helpers.cjs');

test('versioned Studio captures render on the server and pass the optimizer allowlist', () => {
  const { default: nextConfig } = loadTs('next.config.ts');
  const config = { ...imageConfigDefault, ...nextConfig.images };
  for (const capture of ['choose', 'personalize', 'preview']) {
    const src = `/showcase/premium/studio-${capture}.webp?v=2`;
    assert.equal(hasLocalMatch(config.localPatterns, src), true);
    const optimized = new URL(imageLoader({ config, src, width: 750, quality: 75 }), 'https://flought.test');
    assert.equal(optimized.searchParams.get('url'), src);
  }
  assert.equal(hasLocalMatch(config.localPatterns, '/showcase/hero/persona-compact.webp'), true);
  assert.equal(hasLocalMatch(config.localPatterns, '/showcase/hero/persona-compact.webp?v=2'), false);
  assert.equal(hasLocalMatch(config.localPatterns, '/showcase/premium/studio-choose.webp?v=3'), false);
  assert.equal(hasLocalMatch(config.localPatterns, '/showcase/premium/studio-choose.webp?v=2&other=1'), false);
});
