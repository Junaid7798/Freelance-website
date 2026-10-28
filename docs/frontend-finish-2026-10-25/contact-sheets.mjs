import { mkdir, readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const directory = 'docs/frontend-finish-2026-10-25/captures';
const ids = ['canvas', 'persona', 'journal', 'frame', 'sound', 'motion', 'corner', 'practice', 'market',
  'relay', 'gather', 'learn', 'index', 'press', 'table', 'club', 'resume', 'launch'];
const tileWidth = 240;
const tileHeight = 1450;
const columns = 3;
await mkdir(`${directory}/sheets`, { recursive: true });
for (const width of [375, 1440]) {
  for (const state of ['finished', 'minimum', 'creator']) {
    for (let offset = 0; offset < ids.length; offset += 6) {
      const tiles = [];
      for (const [index, id] of ids.slice(offset, offset + 6).entries()) {
        const file = `${directory}/template-${id}-${state}-${width}.jpg`;
        const label = Buffer.from(`<svg width="240" height="30"><rect width="100%" height="100%" fill="#fff"/><text x="8" y="20" fill="#111" font-size="15">${id} · ${state} · ${width}</text></svg>`);
        const buffer = await sharp(await readFile(file)).resize({ width: tileWidth, height: tileHeight - 30, fit: 'inside' }).toBuffer();
        const left = (index % columns) * tileWidth;
        const top = Math.floor(index / columns) * tileHeight;
        tiles.push({ input: label, left, top }, { input: buffer, left, top: top + 30 });
      }
      await sharp({ create: { width: tileWidth * columns, height: tileHeight * 2, channels: 3, background: '#ddd' } })
        .composite(tiles).jpeg({ quality: 88 }).toFile(`${directory}/sheets/${state}-${width}-${offset / 6 + 1}.jpg`);
    }
  }
}
const results = JSON.parse(await readFile(`${directory}/matrix-results.json`, 'utf8'));
await writeFile(`${directory}/matrix-summary.json`, JSON.stringify({ cases: results.length,
  horizontalOverflow: results.filter(result => result.scrollWidth > result.width),
  failedImages: results.filter(result => result.failedImages),
  note: 'CUA browser checks with shared rendering. Contact sheets preserve captures; physical-device and screen-reader checks are separate.' }, null, 2) + '\n');
