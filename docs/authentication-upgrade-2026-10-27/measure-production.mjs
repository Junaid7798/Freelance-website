import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const LIMIT = 209647;
const OUTPUT = 'docs/authentication-upgrade-2026-10-27/production-measurement.json';
const BASE = 'http://localhost:3100';

function resources(html) {
  return [...new Set([...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"?]+)(?:\?[^\"]*)?"/g)].map(match => match[1]))];
}

async function inventory(html) {
  const files = [];
  for (const url of resources(html)) {
    if (!/\.(js|css)$/.test(url)) continue;
    const file = path.join('.next', url.slice('/_next/'.length));
    const data = await readFile(file);
    files.push({ url, bytes: data.length, gzipBytes: gzipSync(data).length });
  }
  return { files, jsGzipBytes: files.filter(file => file.url.endsWith('.js')).reduce((sum, file) => sum + file.gzipBytes, 0),
    cssGzipBytes: files.filter(file => file.url.endsWith('.css')).reduce((sum, file) => sum + file.gzipBytes, 0) };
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
    const value = match[1].replaceAll('"', '').replaceAll("'", '').split('?')[0];
    if (/^(https?:|data:)/.test(value)) continue;
    const fontPath = path.resolve(path.dirname(cssPath), value);
    if (fonts.has(fontPath)) continue;
    fonts.set(fontPath, { file: path.relative('.next', fontPath).replaceAll('\\', '/'), bytes: (await readFile(fontPath)).length });
  }
}
const report = { limitGzipBytes: LIMIT, shell, served, headroomGzipBytes: LIMIT - Math.max(shell.jsGzipBytes, served.jsGzipBytes),
  cssReferencedFonts: [...fonts.values()],
  note: 'Local gzip inventory of initial shell and served HTML resources; excludes lazy chunks. Fonts are an asset inventory, not observed transfer or field performance.' };
await writeFile(OUTPUT, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ shell: shell.jsGzipBytes, served: served.jsGzipBytes, css: served.cssGzipBytes, headroom: report.headroomGzipBytes, fontAssets: fonts.size }));
assert.ok(shell.jsGzipBytes <= LIMIT && served.jsGzipBytes <= LIMIT, `Homepage JavaScript exceeds hard ${LIMIT} gzip-byte budget.`);
