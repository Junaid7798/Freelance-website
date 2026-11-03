const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');

const text = (path) => fs.readFileSync(path, 'utf8');

test('concept C mark, lockups, and app icons share the selected identity', () => {
  const mark = text('public/flought-mark.svg');
  const lockup = text('public/assets/brand/flought-lockup.svg');
  const inverseLockup = text('public/assets/brand/flought-lockup-reverse.svg');
  const ico = fs.readFileSync('src/app/favicon.ico');
  const touch = fs.readFileSync('public/assets/brand/flought-touch.png');

  // App-icon tile: ink rounded square carrying the porcelain stem and the lightened cobalt bar.
  assert.match(mark, /viewBox="0 0 64 64"/);
  assert.match(mark, /<title>Flought<\/title>/);
  assert.match(mark, /<rect width="64" height="64" rx="14" fill="#171B24"\/>/);
  assert.match(mark, /<path fill="#FCFCF9" d="M/);
  assert.match(mark, /<path fill="#6F8CFF" d="M/);

  // Lockups: exactly bar + stem + one merged wordmark path (the OG route relies on this shape).
  const paths = (svg) => Array.from(svg.matchAll(/<path fill="([^"]+)" d="([^"]+)"\/>/g), ([, fill, d]) => ({ fill, d }));
  for (const [svg, fills] of [[lockup, ['#3155E7', '#171B24', '#171B24']], [inverseLockup, ['#6F8CFF', '#FCFCF9', '#FCFCF9']]]) {
    assert.match(svg, /viewBox="0 0 259 64"/);
    assert.match(svg, /<title>Flought<\/title>/);
    assert.deepEqual(paths(svg).map((path) => path.fill), fills);
    assert.equal((svg.match(/<path\b/g) || []).length, 3, 'no stray paths');
    assert.doesNotMatch(svg, /<text|stroke|<mask|<clipPath|<filter|<image|font-family|<linearGradient|<radialGradient|transform=/, 'lockup is pure fill outlines');
    assert.ok(paths(svg)[2].d.length > 1500, 'wordmark letters are outlined into the third path');
  }
  assert.equal(paths(lockup)[2].d, paths(inverseLockup)[2].d, 'both lockups draw the same wordmark');

  assert.equal(ico.readUInt16LE(2), 1);
  const count = ico.readUInt16LE(4);
  const entries = Array.from({ length: count }, (_, index) => {
    const at = 6 + index * 16;
    const size = ico.readUInt32LE(at + 8);
    const offset = ico.readUInt32LE(at + 12);
    return { edge: ico.readUInt8(at) || 256, png: ico.subarray(offset, offset + size) };
  });
  assert.deepEqual(entries.map((entry) => entry.edge), [16, 32, 48]);
  for (const entry of entries) {
    assert.equal(entry.png.subarray(1, 4).toString('latin1'), 'PNG', 'ICO entries are PNG-encoded');
    assert.deepEqual([entry.png.readUInt32BE(16), entry.png.readUInt32BE(20)], [entry.edge, entry.edge]);
  }
  assert.deepEqual([touch.readUInt32BE(16), touch.readUInt32BE(20)], [180, 180]);
});

test('brand lockup boxes follow the lockup aspect ratio', () => {
  const css = text('src/components/brand/BrandIdentity.module.css');
  assert.match(css, /flought-lockup\.svg/);
  assert.match(css, /flought-lockup-reverse\.svg/);
  const boxes = Array.from(css.matchAll(/^\.(nav|footer|studio|loading|status|compact) \{ width: (\d+)px; height: (\d+)px; \}/gm), ([, name, w, h]) => [name, Number(w), Number(h)]);
  assert.equal(boxes.length, 6);
  for (const [name, width, height] of boxes) {
    assert.ok(Math.abs(width / height - 259 / 64) < 0.05, `${name} box matches the 259:64 lockup`);
  }
});

test('shared brand identity is used across app chrome without changing creator marks', () => {
  const integrations = [
    ['src/components/Navbar.tsx', 'size="nav"'],
    ['src/components/Footer.tsx', 'size="footer"'],
    ['src/components/studio/StudioToolbar.tsx', 'size="studio"'],
    ['src/components/studio/StudioShell.tsx', 'size="studio"'],
    ['src/components/FloughtLoading.tsx', 'size="loading"'],
    ['src/components/BrandedStatusPage.tsx', 'size="status"'],
  ];

  for (const [path, size] of integrations) {
    const source = text(path);
    assert.match(source, /BrandIdentity/);
    assert.ok(source.includes(size), `${path} uses the appropriate lockup size`);
  }

  assert.match(text('src/components/Navbar.tsx'), /aria-label="Flought home"/);
  assert.match(text('src/components/studio/StudioToolbar.tsx'), /aria-label="Flought home"/);
  assert.match(text('src/app/layout.tsx'), /flought-mark\.svg\?v=4/);
  assert.match(text('src/app/layout.tsx'), /flought-touch\.png\?v=4/);
  assert.match(text('src/app/opengraph-image.tsx'), /flought-lockup\.svg/);
  assert.match(text('src/app/opengraph-image.tsx'), /<svg width="420" height="104"/);
  assert.match(text('src/app/layout.tsx'), /favicon\.ico\?v=4/);
  assert.equal(fs.existsSync('src/components/FloughtMark.tsx'), false, 'legacy petal-and-dot mark is gone');
  assert.match(text('src/components/profile/ProfileHeader.tsx'), /BrandMark/);
});
