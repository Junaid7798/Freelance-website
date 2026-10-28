import { mkdir, readFile } from 'node:fs/promises';
import sharp from 'sharp';

const directory = 'docs/brand-mark-2026-10-26';
const vector = await readFile('public/flought-mark.svg');
await mkdir('public/assets/brand', { recursive: true });
await mkdir(`${directory}/sizes`, { recursive: true });
await sharp(vector).resize(512, 512).png().toFile(`${directory}/master.png`);
await sharp(vector).resize(192, 192).png().toFile(`${directory}/mark-preview.png`);
await sharp(vector).resize(180, 180).flatten({ background: '#FCFCF9' }).png().toFile('public/assets/brand/flought-touch.png');
for (const size of [16, 24, 32, 48, 64]) {
  await sharp(vector).resize(size, size).png().toFile(`${directory}/sizes/${size}.png`);
}
await sharp(await readFile(`${directory}/previous-mark.svg`)).resize(256, 256).png().toFile(`${directory}/previous-mark.png`);
console.log('Rendered matching vector, touch and review assets.');
