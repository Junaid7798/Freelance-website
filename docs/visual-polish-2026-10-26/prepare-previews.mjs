import { mkdir, readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const directory = 'docs/visual-polish-2026-10-26';
const designs = { signal: 'grid', relief: 'stack', mallow: 'grid', lens: 'stack' };
const width = 375;
const tileHeight = 1500;
await mkdir(`${directory}/sheets`, { recursive: true });
const provenance = [];
for (const state of ['finished', 'minimum', 'no-images', 'creator', 'stress']) {
  const layers = [];
  for (const [index, [id, layout]] of Object.entries(designs).entries()) {
    const capture = `${directory}/captures/${id}-v1-${layout}-${state}-375.jpg`;
    const image = await sharp(await readFile(capture)).resize({ width }).toBuffer();
    const metadata = await sharp(image).metadata();
    const clipped = await sharp(image).extract({ left: 0, top: 0, width, height: Math.min(metadata.height, tileHeight) }).toBuffer();
    const label = Buffer.from(`<svg width="375" height="36"><rect width="100%" height="100%" fill="#fff"/><text x="12" y="24" font-family="sans-serif" font-size="16">${id} / ${layout} / ${state}</text></svg>`);
    layers.push({ input: label, left: index * width, top: 0 }, { input: clipped, left: index * width, top: 36 });
    if (state !== 'finished') continue;
    const asset = `public/visual-designs/${id}.webp`;
    const height = Math.min(metadata.height, Math.round(width * 14 / 9));
    const result = await sharp(image).extract({ left: 0, top: 0, width, height }).resize({ width: 480 }).webp({ quality: 84 }).toFile(asset);
    provenance.push({ asset, source: capture, revision: `${id}:v1`, layout,
      identity: 'Avery Stone - illustrative', width: result.width, height: result.height, bytes: result.size,
      method: 'Actual shared-renderer screenshot, cropped to the gallery viewport and resized with Sharp.' });
  }
  await sharp({ create: { width: width * 4, height: tileHeight + 36, channels: 3, background: '#eee' } })
    .composite(layers).jpeg({ quality: 88 }).toFile(`${directory}/sheets/${state}.jpg`);
}
await writeFile(`${directory}/preview-assets.json`, JSON.stringify(provenance, null, 2) + '\n');
console.log('Prepared four cropped actual-render thumbnails and five comparison sheets.');
