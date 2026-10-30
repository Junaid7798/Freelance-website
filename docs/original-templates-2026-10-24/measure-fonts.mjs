import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const directory = 'docs/original-templates-2026-10-24';
const [resourcesFile = 'stage2-resources.json', fontsFile = 'stage2-fonts.json'] = process.argv.slice(2);
const resources = JSON.parse(await readFile(`${directory}/${resourcesFile}`, 'utf8'));
const origin = 'https://local.invalid';
const newFamily = /instrument.?serif|fraunces|big.?shoulders/i;

function localPath(url) {
  return path.join('.next', new URL(url, origin).pathname.slice('/_next/'.length));
}

async function inspectStyles(urls) {
  const visited = new Set();
  const faces = [];
  async function inspect(url) {
    if (visited.has(url)) return;
    visited.add(url);
    const css = await readFile(localPath(url), 'utf8');
    for (const match of css.matchAll(/@import\s+(?:url\()?['"]([^'"]+\.css)['"]/g)) {
      await inspect(new URL(match[1], origin + url).pathname);
    }
    for (const match of css.matchAll(/@font-face\s*\{([^}]+)\}/g)) {
      const body = match[1];
      const property = key => body.match(new RegExp(`${key}:\\s*([^;]+)`))?.[1]?.replace(/['"]/g, '').trim();
      const source = body.match(/url\(['"]?([^)'"\s]+\.woff2)/)?.[1];
      if (!source) continue;
      const resource = new URL(source, origin + url).pathname;
      faces.push({ family: property('font-family'), style: property('font-style'), weight: property('font-weight'),
        unicodeRange: property('unicode-range'), resource, bytes: (await readFile(localPath(resource))).length });
    }
  }
  for (const url of urls) await inspect(url);
  return faces;
}

async function cssFiles(directoryPath) {
  const files = [];
  for (const entry of await readdir(directoryPath, { withFileTypes: true })) {
    const name = path.join(directoryPath, entry.name);
    if (entry.isDirectory()) files.push(...await cssFiles(name));
    else if (name.endsWith('.css')) files.push('/_next/' + path.relative('.next', name).replaceAll('\\', '/'));
  }
  return files;
}

function totals(faces) {
  const files = [...new Map(faces.map(face => [face.resource, face.bytes])).entries()];
  return { files: files.length, bytes: files.reduce((sum, [, bytes]) => sum + bytes, 0) };
}

const home = await inspectStyles(resources.resources.styles.map(style => style.resource));
const creator = (await inspectStyles(await cssFiles('.next/static'))).filter(face => newFamily.test(face.family));
const result = { description: 'Static emitted font declarations, not observed downloads. WOFF2 sizes are raw bytes; deduplicated by URL.',
  totals: { homepageCssFonts: totals(home), homepageNewCreatorFonts: totals(home.filter(face => newFamily.test(face.family))), newCreatorFontsBuilt: totals(creator) }, home, creator };
await writeFile(`${directory}/${fontsFile}`, JSON.stringify(result, null, 2) + '\n');
process.stdout.write(JSON.stringify(result.totals) + '\n');
