const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('landing reveal respects reduced motion and remains visible without animation', () => {
  const loader = fs.readFileSync('src/components/landing/LandingMotion.tsx', 'utf8');
  const css = fs.readFileSync('src/components/landing/landing-motion.css', 'utf8');
  assert.match(loader, /IntersectionObserver/);
  assert.match(loader, /prefers-reduced-motion: reduce/);
  assert.match(loader, /data-reveal/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(css, /\[data-reveal\]\{opacity:1;transform:none\}/);
});
