import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const directory = 'docs/visual-systems-2026-10-25';
const limit = 209647;
const shell = JSON.parse(await readFile(`${directory}/resources-final.json`, 'utf8'));
const response = await fetch('http://localhost:3100/');
assert.equal(response.status, 200);
const html = await response.text();
const resources = [...new Set(Array.from(html.matchAll(/(?:src|href)="(\/_next\/static\/[^"?]+)"/g), match => match[1]))];
const scripts = [];
for (const resource of resources.filter(value => value.endsWith('.js'))) {
  const data = await readFile(path.join('.next', resource.slice('/_next/'.length)));
  scripts.push({ resource, bytes: data.length, gzipBytes: gzipSync(data).length });
}
const servedBytes = scripts.reduce((sum, entry) => sum + entry.gzipBytes, 0);
assert.ok(shell.totals.scripts.gzipBytes <= limit, `Shell JS exceeds ${limit}`);
assert.ok(servedBytes <= limit, `Served JS exceeds ${limit}`);
const fonts = new Map();
for (const resource of shell.resources.styles) {
  const cssFile = path.join('.next', resource.resource.slice('/_next/'.length));
  const css = await readFile(cssFile, 'utf8');
  for (const match of css.matchAll(/url\(([^)]+\.woff2[^)]*)\)/g)) {
    const source = match[1].replaceAll('"', '').replaceAll("'", '').split('?')[0];
    if (/^(https?:|data:)/.test(source)) continue;
    const file = path.resolve(path.dirname(cssFile), source);
    if (fonts.has(file)) continue;
    const data = await readFile(file);
    fonts.set(file, { file: path.relative('.next', file).replaceAll('\\', '/'), bytes: data.length });
  }
}
const report = { hardLimitGzipBytes: limit, prerenderedGzipBytes: shell.totals.scripts.gzipBytes,
  servedGzipBytes: servedBytes, headroomGzipBytes: limit - servedBytes, cssGzipBytes: shell.totals.styles.gzipBytes,
  cssReferencedFonts: [...fonts.values()], scripts,
  note: 'Local gzip resource inventory from prerendered and served HTML, not observed transfer or field Web Vitals. Fonts are separate CSS-referenced assets. Creator design assets load on demand.' };
await writeFile(`${directory}/production-measurement.json`, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
