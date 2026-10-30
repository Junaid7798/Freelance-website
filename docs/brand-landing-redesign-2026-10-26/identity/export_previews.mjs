import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const publicDir = join(root, 'public');
const appDir = join(root, 'src/app');
const identityDir = join(root, 'docs/brand-landing-redesign-2026-10-26/identity');
const brandDir = join(publicDir, 'assets/brand');
const mark = await readFile(join(publicDir, 'flought-mark.svg'));
const lockup = await readFile(join(brandDir, 'flought-lockup.svg'));
const reverse = await readFile(join(brandDir, 'flought-lockup-reverse.svg'));

const iconBuffers = await Promise.all([16, 24, 32, 48, 64].map(async size => [
  size,
  await sharp(mark).resize(size, size).png().toBuffer(),
]));
const directory = Buffer.alloc(6);
directory.writeUInt16LE(0, 0);
directory.writeUInt16LE(1, 2);
directory.writeUInt16LE(iconBuffers.length, 4);
let offset = 6 + iconBuffers.length * 16;
const entries = iconBuffers.map(([size, image]) => {
  const entry = Buffer.alloc(16);
  entry.writeUInt8(size, 0);
  entry.writeUInt8(size, 1);
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(image.length, 8);
  entry.writeUInt32LE(offset, 12);
  offset += image.length;
  return entry;
});
await writeFile(join(appDir, 'favicon.ico'), Buffer.concat([directory, ...entries, ...iconBuffers.map(([, image]) => image)]));

await sharp({ create: { width: 180, height: 180, channels: 4, background: '#FCFCF9' } })
  .composite([{ input: await sharp(mark).resize(136, 136).png().toBuffer(), left: 22, top: 22 }])
  .flatten({ background: '#FCFCF9' }).png()
  .toFile(join(brandDir, 'flought-touch.png'));

const sheet = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1000"><rect width="1200" height="1000" fill="#EEF0F4"/><rect x="40" y="40" width="1120" height="350" rx="24" fill="#FCFCF9"/><rect x="40" y="420" width="1120" height="540" rx="24" fill="#171B24"/><text x="72" y="78" font-family="sans-serif" font-size="18" fill="#596173">LIGHT LOCKUP</text><text x="72" y="458" font-family="sans-serif" font-size="18" fill="#B8BECA">INVERSE LOCKUP</text><text x="72" y="720" font-family="sans-serif" font-size="18" fill="#B8BECA">ICON AT 16 / 24 / 32 PX, SHOWN 4×</text></svg>');
const lockupLight = await sharp(lockup).resize({ height: 176 }).png().toBuffer();
const lockupDark = await sharp(reverse).resize({ height: 128 }).png().toBuffer();
const iconTiles = await Promise.all([16, 24, 32].map(async (size, index) => {
  const raster = await sharp(mark).resize(size, size).resize(size * 4, size * 4, { kernel: 'nearest' }).png().toBuffer();
  const tile = 144;
  const x = 520 + index * 188;
  return [
    { input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${tile}" height="${tile}"><rect width="100%" height="100%" rx="20" fill="#FCFCF9"/></svg>`), left: x, top: 770 },
    { input: raster, left: x + (tile - size * 4) / 2, top: 770 + 8 },
  ];
}));
const composites = [
  { input: sheet, left: 0, top: 0 },
  { input: lockupLight, left: 155, top: 145 },
  { input: lockupDark, left: 170, top: 492 },
  ...iconTiles.flat(),
];

await sharp({ create: { width: 1200, height: 1000, channels: 4, background: '#EEF0F4' } })
  .composite(composites)
  .png()
  .toFile(join(identityDir, 'identity-review.png'));
