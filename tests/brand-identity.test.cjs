const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');

const text = (path) => fs.readFileSync(path, 'utf8');

test('Open Portal mark, lockups, and app icons share the selected identity', () => {
  const mark = text('public/flought-mark.svg');
  const lockup = text('public/assets/brand/flought-lockup.svg');
  const inverseLockup = text('public/assets/brand/flought-lockup-reverse.svg');
  const ico = fs.readFileSync('src/app/favicon.ico');
  const touch = fs.readFileSync('public/assets/brand/flought-touch.png');

  assert.match(mark, /viewBox="0 0 64 64"/);
  assert.match(mark, /fill="#171B24"/);
  assert.match(mark, /fill="#3155E7"/);
  assert.match(lockup, /<path fill="#171B24"/);
  assert.match(lockup, /<path fill="#3155E7"/);
  assert.match(lockup, /<path fill="#171B24" d="[Mm]/);
  assert.match(inverseLockup, /<path fill="#FCFCF9" d="[Mm]/);
  assert.equal(ico.readUInt16LE(2), 1);
  const count = ico.readUInt16LE(4);
  const iconSizes = Array.from({ length: count }, (_, index) => {
    const edge = ico.readUInt8(6 + index * 16);
    return edge || 256;
  });
  assert.deepEqual(iconSizes, [16, 24, 32, 48, 64]);
  assert.deepEqual([touch.readUInt32BE(16), touch.readUInt32BE(20)], [180, 180]);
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
  assert.match(text('src/app/layout.tsx'), /flought-mark\.svg\?v=3/);
  assert.match(text('src/app/layout.tsx'), /flought-touch\.png\?v=3/);
  assert.match(text('src/app/opengraph-image.tsx'), /flought-lockup\.svg/);
  assert.match(text('src/app/opengraph-image.tsx'), /<svg width="410" height="86"/);
  assert.match(text('src/components/profile/ProfileHeader.tsx'), /BrandMark/);
});
