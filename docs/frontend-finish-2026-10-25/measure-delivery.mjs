import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const directory = 'docs/frontend-finish-2026-10-25';
const HOME_JS_LIMIT = 209647;
const baseline = JSON.parse(await readFile(`${directory}/resources-final.json`, 'utf8'));
const response = await fetch('http://localhost:3100/');
assert.equal(response.status, 200);
const html = await response.text();
assert.ok(html.includes('Your world.'));
const resources = [...new Set(Array.from(html.matchAll(/(?:src|href)="(\/_next\/static\/[^"?]+)"/g), match => match[1]))];
const scripts = [];
for (const resource of resources.filter(resource => resource.endsWith('.js'))) {
  const buffer = await readFile(path.join('.next', resource.slice('/_next/'.length)));
  scripts.push({ resource, bytes: buffer.length, gzipBytes: gzipSync(buffer).length });
}
const servedGzipBytes = scripts.reduce((total, script) => total + script.gzipBytes, 0);
assert.ok(baseline.totals.scripts.gzipBytes <= HOME_JS_LIMIT, 'Prerendered JS exceeds the hard cap');
assert.ok(servedGzipBytes <= HOME_JS_LIMIT, 'Served JS exceeds the hard cap');
const instrumentFonts = new Map();
for (const resource of baseline.resources.styles) {
  const css = await readFile(path.join('.next', resource.resource.slice('/_next/'.length)), 'utf8');
  const definitions = css.match(/@font-face\{font-family:Instrument Serif;[^}]+\}/g) ?? [];
  for (const definition of definitions) {
    const source = definition.match(/url\(([^)]+)\)/)?.[1];
    assert.ok(source, 'Instrument Serif font source missing');
    const file = path.resolve('.next/static/chunks', source);
    const buffer = await readFile(file);
    instrumentFonts.set(source, { source, style: definition.match(/font-style:([^;]+)/)?.[1],
      subset: definition.includes('U+??') ? 'latin' : 'latin-ext', bytes: buffer.length });
  }
}
const privateResponse = await fetch('http://localhost:3100/studio-local-review-1025');
const privateHtml = await privateResponse.text();
assert.ok(!privateHtml.includes('Listen to my latest release'), 'Private draft content escaped to the public route');
assert.ok(!privateHtml.includes('Studio Review'), 'Private identity escaped to the public route');
assert.ok(privateHtml.includes('noindex'), 'Unpublished route must be excluded from indexing');
const report = { hardLimitGzipBytes: HOME_JS_LIMIT, prerenderedGzipBytes: baseline.totals.scripts.gzipBytes,
  servedGzipBytes, headroomGzipBytes: HOME_JS_LIMIT - servedGzipBytes,
  cssGzipBytes: baseline.totals.styles.gzipBytes, instrumentFonts: [...instrumentFonts.values()],
  fontNote: 'No font preload declarations. CSS references are asset inventory, not observed transfer; the Latin italic face supplies the landing headline.',
  privateDraftPublicRoute: { status: privateResponse.status, contentExposed: false, noindex: true },
  scripts, note: 'Local gzip sizes, not field Web Vitals. External services disabled; no Publish action was performed.' };
await writeFile(`${directory}/delivery-measurement.json`, JSON.stringify(report, null, 2) + '\n');
process.stdout.write(JSON.stringify(report, null, 2) + '\n');
