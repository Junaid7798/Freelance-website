import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const html = await readFile('.next/server/app/index.html', 'utf8');
const paths = [...new Set(Array.from(html.matchAll(/(?:src|href)="(\/_next\/static\/[^"?]+)"/g), match => match[1]))];
const groups = { scripts: [], styles: [], fonts: [] };
for (const resource of paths) {
  const group = resource.endsWith('.js') ? 'scripts' : resource.endsWith('.css') ? 'styles' : resource.endsWith('.woff2') ? 'fonts' : null;
  if (!group) continue;
  const data = await readFile(path.join('.next', resource.slice('/_next/'.length)));
  groups[group].push({ resource, bytes: data.length, gzipBytes: gzipSync(data).length });
}
const measurement = {
  description: 'Resources declared by the prerendered homepage; gzip is computed locally, not observed network transfer. No field Web Vitals are measured.',
  htmlBytes: Buffer.byteLength(html),
  totals: Object.fromEntries(Object.entries(groups).map(([group, resources]) => [group, {
    files: resources.length,
    bytes: resources.reduce((sum, resource) => sum + resource.bytes, 0),
    gzipBytes: resources.reduce((sum, resource) => sum + resource.gzipBytes, 0),
  }])),
  resources: groups,
};
if (process.argv[2]) await writeFile(process.argv[2], JSON.stringify(measurement, null, 2) + '\n');
process.stdout.write(JSON.stringify(measurement.totals) + '\n');
