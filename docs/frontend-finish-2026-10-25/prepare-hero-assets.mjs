import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const directory = 'docs/frontend-finish-2026-10-25';
await mkdir('public/showcase/hero', { recursive: true });
const records = [];
const offsets = JSON.parse(await readFile(`${directory}/captures/hero-block-offsets.json`, 'utf8'));
for (const id of ['persona', 'frame', 'journal', 'sound']) {
  const source = `${directory}/captures/hero-profile-${id}.jpg`;
  const output = `public/showcase/hero/${id}.webp`;
  await sharp(source).extract({ left: 0, top: 0, width: 780, height: 1300 }).webp({ quality: 88, effort: 6 }).toFile(output);
  const bytes = await readFile(output);
  const metadata = await sharp(output).metadata();
  records.push({ id, source, output, width: metadata.width, height: metadata.height, bytes: bytes.length,
    sourceSha256: createHash('sha256').update(await readFile(source)).digest('hex'),
    sha256: createHash('sha256').update(bytes).digest('hex') });
  const compact = `public/showcase/hero/${id}-compact.webp`;
  const top = offsets.find(entry => entry.id === id)?.top;
  if (!Number.isSafeInteger(top) || top < 0) throw new Error(`Missing native content position for ${id}`);
  await sharp(source).extract({ left: 0, top, width: 780, height: 900 }).webp({ quality: 88, effort: 6 }).toFile(compact);
  const compactBytes = await readFile(compact);
  records.push({ id: `${id}-compact`, source, output: compact, width: 780, height: 900, top, bytes: compactBytes.length,
    sha256: createHash('sha256').update(compactBytes).digest('hex') });
}
await writeFile(`${directory}/hero-assets.json`, JSON.stringify({
  provenance: 'Actual shared-engine buildHeroExample renders, captured through CUA at 390 logical CSS px with browser zoom 2. Identity/content is identical across all four styles. Existing fictional generated imagery is reused. No website screenshot was AI-generated.',
  files: records,
}, null, 2) + '\n');
process.stdout.write(JSON.stringify(records.map(({ id, bytes, width, height }) => ({ id, bytes, width, height }))) + '\n');
