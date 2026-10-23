import { createHash } from 'node:crypto';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

/** @typedef {{ id: string, name: string, url: string }} Template */
/** @typedef {{ source: string, width: number, height: number, bytes: number, modifiedAt: string, sha256: string }} Capture */
/** @typedef {{ kind: 'crop' | 'contain', width: number, height: number, left?: number, top?: number, background?: string }} ImageOperation */

const ROOT = process.cwd();
const CAPTURE_DIRECTORY = 'docs/screenshots/premium-visual';
const CONTENT_STATES = ['finished', 'minimum', 'creator'];
const STUDIO_STATES = process.argv.includes('--templates-only') ? [] : ['choose', 'personalize', 'preview'];
const THUMBNAIL = { width: 390, height: 650 };
const STUDIO = { width: 1440, height: 1000 };
const SHEET = { columns: 6, width: 200, gap: 12, labelHeight: 38, background: '#ECEFF4' };
const WEBP_QUALITY = 86;
const EXPECTED_TEMPLATE_COUNT = 18;

/** @returns {Promise<Template[]>} */
async function readTemplates() {
  const catalog = await readFile(path.join(ROOT, 'src/lib/templates/catalog.ts'), 'utf8');
  const entries = [...catalog.matchAll(/name:\s*'([^']+)'[\s\S]*?thumbnail:\s*'([^']+)'/g)];
  const templates = entries.map(([, name, url]) => {
    const match = /^\/templates\/([a-z][a-z0-9-]*)\.webp$/.exec(url);
    if (!match) throw new Error(`Unexpected catalog thumbnail URL: ${url}`);
    return { id: match[1], name, url };
  });
  if (templates.length !== EXPECTED_TEMPLATE_COUNT || new Set(templates.map(item => item.id)).size !== templates.length) {
    throw new Error('Expected eighteen distinct template thumbnail URLs in the shared catalog.');
  }
  return templates;
}

/** @param {string} source @returns {Promise<Capture>} */
async function inspectCapture(source) {
  const absolute = path.join(ROOT, source);
  const [image, file, bytes] = await Promise.all([sharp(absolute).metadata(), stat(absolute), readFile(absolute)]);
  if (!image.width || !image.height || image.width < THUMBNAIL.width || image.height < THUMBNAIL.height) {
    throw new Error(`${source} must be at least ${THUMBNAIL.width}×${THUMBNAIL.height}.`);
  }
  return {
    source, width: image.width, height: image.height, bytes: file.size, modifiedAt: file.mtime.toISOString(),
    sha256: createHash('sha256').update(bytes).digest('hex'),
  };
}

/** @param {Template[]} templates @returns {Promise<Map<string, Capture>>} */
async function inspectAllCaptures(templates) {
  const names = templates.flatMap(template => CONTENT_STATES.map(state => `${template.id}-${state}`));
  names.push(...STUDIO_STATES.map(state => `studio-${state}`));
  const results = await Promise.allSettled(names.map(name => inspectCapture(`${CAPTURE_DIRECTORY}/${name}.jpg`)));
  const failures = results.flatMap((result, index) => result.status === 'rejected' ? [`${names[index]}: ${result.reason.message}`] : []);
  if (failures.length) throw new Error(`No outputs written. Resolve missing or invalid captures:\n${failures.join('\n')}`);
  const captures = new Map();
  results.forEach((result, index) => { if (result.status === 'fulfilled') captures.set(names[index], result.value); });
  return captures;
}

/** @param {Capture} capture @param {string} output @param {ImageOperation} operation */
async function writeAsset(capture, output, operation) {
  await mkdir(path.dirname(path.join(ROOT, output)), { recursive: true });
  const image = sharp(path.join(ROOT, capture.source));
  if (operation.kind === 'crop') image.extract({ left: 0, top: 0, ...THUMBNAIL });
  else image.resize(STUDIO.width, STUDIO.height, { fit: 'contain', background: '#F5F6FA' });
  const info = await image.webp({ quality: WEBP_QUALITY, effort: 6 }).toFile(path.join(ROOT, output));
  return { source: capture, output, width: info.width, height: info.height, bytes: info.size, operation };
}

/** @param {string} value @returns {string} */
function escapeXml(value) {
  return value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[character]);
}

/** @param {string} name @param {string} state @returns {Buffer} */
function labelImage(name, state) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${SHEET.width}" height="${SHEET.labelHeight}"><rect width="100%" height="100%" fill="${SHEET.background}"/><text x="0" y="17" font-family="Arial,sans-serif" font-size="14" font-weight="bold" fill="#171B24">${escapeXml(name)}</text><text x="0" y="32" font-family="Arial,sans-serif" font-size="10" fill="#596173">${escapeXml(state)} · illustrative content</text></svg>`);
}

/** @param {Template[]} templates @param {Map<string, Capture>} captures @param {string} state */
async function writeContactSheet(templates, captures, state) {
  const pages = await Promise.all(templates.map(async template => {
    const capture = captures.get(`${template.id}-${state}`);
    const { data, info } = await sharp(path.join(ROOT, capture.source)).resize({ width: SHEET.width }).png().toBuffer({ resolveWithObject: true });
    return { template, capture, data, height: info.height };
  }));
  const rowHeights = [];
  for (let index = 0; index < pages.length; index += SHEET.columns) {
    rowHeights.push(Math.max(...pages.slice(index, index + SHEET.columns).map(page => page.height)) + SHEET.labelHeight);
  }
  const width = SHEET.columns * SHEET.width + (SHEET.columns + 1) * SHEET.gap;
  const height = rowHeights.reduce((total, row) => total + row + SHEET.gap, SHEET.gap);
  const layers = pages.flatMap((page, index) => {
    const row = Math.floor(index / SHEET.columns);
    const left = SHEET.gap + (index % SHEET.columns) * (SHEET.width + SHEET.gap);
    const top = SHEET.gap + rowHeights.slice(0, row).reduce((total, item) => total + item + SHEET.gap, 0);
    return [{ input: labelImage(page.template.name, state), left, top }, { input: page.data, left, top: top + SHEET.labelHeight }];
  });
  const output = `${CAPTURE_DIRECTORY}/all-templates-${state}-contact-sheet.png`;
  const info = await sharp({ create: { width, height, channels: 3, background: SHEET.background } }).composite(layers).png().toFile(path.join(ROOT, output));
  return { output, width: info.width, height: info.height, bytes: info.size, state, sourceCaptures: pages.map(page => page.capture.source), operation: 'Whole-page proportional scaling with native SVG labels; six columns and three rows.' };
}

const templates = await readTemplates();
const captures = await inspectAllCaptures(templates);
const thumbnails = [];
for (const template of templates) {
  thumbnails.push(await writeAsset(captures.get(`${template.id}-finished`), `public${template.url}`, { kind: 'crop', left: 0, top: 0, ...THUMBNAIL }));
}
const studio = [];
for (const state of STUDIO_STATES) {
  studio.push(await writeAsset(captures.get(`studio-${state}`), `public/showcase/premium/studio-${state}.webp`, { kind: 'contain', ...STUDIO, background: '#F5F6FA' }));
}
const contactSheets = [];
for (const state of CONTENT_STATES) contactSheets.push(await writeContactSheet(templates, captures, state));
const generatedAt = new Date().toISOString();
const manifest = `docs/PREMIUM_CAPTURE_ASSETS_${generatedAt.slice(0, 10)}.json`;
await writeFile(path.join(ROOT, manifest), JSON.stringify({
  generatedAt, processor: 'Installed Sharp; mechanical crop, proportional resize and labeled contact-sheet composition.',
  evidence: 'JPEG screenshots captured from actual local Flought renders. Generated photographs remain separate source assets.',
  sourceEvidence: `${CAPTURE_DIRECTORY}/template-checks.json`,
  visualAcceptance: 'Not established by this asset-preparation step. Review the contact sheets and source captures separately.',
  quality: WEBP_QUALITY, captures: [...captures.values()], thumbnails, studio, contactSheets,
}, null, 2) + '\n');
process.stdout.write(`${thumbnails.length} thumbnails, ${studio.length} Studio captures and ${contactSheets.length} contact sheets written.\n${manifest}\n`);
