import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const LIMIT = 209647;
const BASE = 'http://localhost:3102';
const OUTPUT = 'docs/codex/layout-commerce/production-measurement.json';

async function inventory(html) {
  const urls = [...new Set([...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"?]+)(?:\?[^\"]*)?"/g)].map(match => match[1]))];
  const files = [];
  for (const url of urls) {
    if (!/\.(js|css)$/.test(url)) continue;
    const data = await readFile(path.join('.next', url.slice('/_next/'.length)));
    files.push({ url, bytes: data.length, gzipBytes: gzipSync(data).length });
  }
  const gzipBytes = suffix => files.filter(file => file.url.endsWith(suffix)).reduce((sum, file) => sum + file.gzipBytes, 0);
  return { files, jsGzipBytes: gzipBytes('.js'), cssGzipBytes: gzipBytes('.css') };
}

const shell = await inventory(await readFile('.next/server/app/index.html', 'utf8'));
const response = await fetch(BASE);
assert.equal(response.status, 200);
const served = await inventory(await response.text());
const fonts = new Map();
for (const file of served.files.filter(file => file.url.endsWith('.css'))) {
  const cssPath = path.join('.next', file.url.slice('/_next/'.length));
  const css = await readFile(cssPath, 'utf8');
  for (const match of css.matchAll(/url\(([^)]+\.woff2[^)]*)\)/g)) {
    const url = match[1].replaceAll('"', '').replaceAll("'", '').split('?')[0];
    if (/^(https?:|data:)/.test(url)) continue;
    const fontPath = path.resolve(path.dirname(cssPath), url);
    if (fonts.has(fontPath)) continue;
    fonts.set(fontPath, { file: path.relative('.next', fontPath).replaceAll('\\', '/'), bytes: (await readFile(fontPath)).length });
  }
}
const report = { limitGzipBytes: LIMIT, shell, served,
  headroomGzipBytes: LIMIT - Math.max(shell.jsGzipBytes, served.jsGzipBytes), cssReferencedFonts: [...fonts.values()],
  note: 'Local gzip inventory of initial shell and served HTML; excludes lazy chunks. Font inventory is separate, not observed transfer or field performance.' };
await writeFile(OUTPUT, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ shell: shell.jsGzipBytes, served: served.jsGzipBytes, css: served.cssGzipBytes,
  headroom: report.headroomGzipBytes, fontAssets: fonts.size }));
assert.ok(shell.jsGzipBytes <= LIMIT && served.jsGzipBytes <= LIMIT, 'Homepage exceeds the hard JavaScript budget.');
