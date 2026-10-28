// usage: node docs/original-templates-2026-10-24/produce-stage4-thumbnails.mjs <pngDir> canvas,learn,...
// Encodes actual-render captures (capture-thumbnails-stage4.py) as the gallery thumbnails and records provenance.
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const sharp = require('sharp');
const docs = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(docs, '../..');
const [pngDir, list] = process.argv.slice(2);
const manifestPath = path.join(docs, 'STAGE4_THUMBNAILS.json');
let manifest = { schemaVersion: 1, source: 'Actual renders of buildTemplatePreview(id) through the shared engine (dev-only visual-check harness, finished state).',
  capture: { viewport: '390x650 CSS px', deviceScaleFactor: 2, browser: 'Google Chrome via Playwright, --hide-scrollbars' },
  encoding: { tool: 'Sharp', format: 'WebP', quality: 80, effort: 6, size: '780x1300' }, thumbnails: {} };
try { manifest = { ...manifest, ...JSON.parse(await readFile(manifestPath, 'utf8')) }; } catch { /* first run */ }
for (const id of list.split(',')) {
  const source = await readFile(path.join(pngDir, `${id}.png`));
  const output = await sharp(source).resize(780, 1300).webp({ quality: 80, effort: 6 }).toBuffer();
  const target = path.join(repo, 'public/templates', `${id}.webp`);
  await writeFile(target, output);
  manifest.thumbnails[id] = { url: `/templates/${id}.webp`, bytes: output.byteLength, width: 780, height: 1300,
    sourceSha256: createHash('sha256').update(source).digest('hex'), outputSha256: createHash('sha256').update(output).digest('hex') };
  console.log(id, output.byteLength);
}
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
