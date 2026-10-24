import { createHash } from 'node:crypto';
import { readFile, writeFile, stat, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const sharp = require('sharp');
const docsDirectory = path.dirname(fileURLToPath(import.meta.url));
const repoDirectory = path.resolve(docsDirectory, '../..');
const outputDirectory = path.join(repoDirectory, 'public/showcase/original-v2');
const manifestPath = path.join(docsDirectory, 'STAGE3_ASSETS.json');
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
const mainByteLimit = 180_000;
const qualities = [82, 78, 74, 70];
const thumbnailEdge = 480;

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

async function describeImage(imagePath) {
  const buffer = await readFile(imagePath);
  const metadata = await sharp(buffer).metadata();
  return {
    path: imagePath,
    width: metadata.width,
    height: metadata.height,
    format: metadata.format,
    bytes: buffer.byteLength,
    sha256: sha256(buffer),
  };
}

async function encodeImage(asset, width, height, byteLimit) {
  for (const quality of qualities) {
    const buffer = await sharp(asset.sourcePath)
      .resize({ width, height, fit: 'cover', position: 'centre' })
      .webp({ quality, effort: 6 })
      .toBuffer();
    if (buffer.byteLength <= byteLimit) return { buffer, quality };
  }
  throw new Error(`Cannot encode ${asset.id} within ${byteLimit} bytes`);
}

async function writeVariant(asset, filename, width, height, byteLimit) {
  const outputPath = path.join(outputDirectory, filename);
  const encoded = await encodeImage(asset, width, height, byteLimit);
  await writeFile(outputPath, encoded.buffer, { flag: 'wx' });
  return {
    ...await describeImage(outputPath),
    url: `/showcase/original-v2/${filename}`,
    quality: encoded.quality,
  };
}

await mkdir(outputDirectory, { recursive: true });
for (const asset of manifest.assets) {
  await stat(asset.sourcePath);
  asset.source = await describeImage(asset.sourcePath);
  asset.main = await writeVariant(asset, asset.filename, asset.width, asset.height, mainByteLimit);
  const ratio = thumbnailEdge / Math.max(asset.width, asset.height);
  const thumbnailName = asset.filename.replace('.webp', '-480.webp');
  asset.thumbnail = await writeVariant(asset, thumbnailName,
    Math.round(asset.width * ratio), Math.round(asset.height * ratio), mainByteLimit);
  asset.inspection = { status: 'pending', tool: 'view_image' };
}

await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(JSON.stringify(manifest.assets.map(({ id, main, thumbnail }) => ({
  id,
  main: { url: main.url, width: main.width, height: main.height, bytes: main.bytes, quality: main.quality },
  thumbnail: { url: thumbnail.url, width: thumbnail.width, height: thumbnail.height, bytes: thumbnail.bytes },
})), null, 2));
