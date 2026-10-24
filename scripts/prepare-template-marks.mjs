import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import sharp from 'sharp';

const ids = ['table', 'corner', 'market', 'relay', 'gather', 'index', 'club', 'launch'];
const records = [];
for (const id of ids) {
  const source = `public/showcase/premium/${id}-avatar.svg`;
  const output = `public/showcase/premium/${id}-avatar.webp`;
  const info = await sharp(resolve(source)).resize(512, 512).webp({ quality: 90, effort: 6 }).toFile(resolve(output));
  records.push({ id, source, output, width: info.width, height: info.height, bytes: info.size, provenance: 'Original native SVG mark authored for the illustrative Flought template.' });
}
await writeFile(resolve('docs/PREMIUM_NATIVE_MARKS_2026-10-23.json'), JSON.stringify(records, null, 2) + '\n');
