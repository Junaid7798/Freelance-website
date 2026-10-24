import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const manifestPath = path.join(root, 'docs', 'PREMIUM_GENERATED_ASSETS_2026-10-22.json');
const outputDirectory = path.join(root, 'public', 'showcase', 'premium');
const jobs = JSON.parse(await readFile(process.argv[2], 'utf8'));
if (!Array.isArray(jobs) || jobs.length === 0) throw new Error('Provide generated asset jobs.');
let previous = [];
try { previous = JSON.parse(await readFile(manifestPath, 'utf8')); }
catch (error) { if (error.code !== 'ENOENT') throw error; }
await mkdir(outputDirectory, { recursive: true });
for (const job of jobs) {
  if (!/^[a-z0-9-]+$/.test(job.id) || typeof job.prompt !== 'string' || typeof job.source !== 'string') throw new Error('Invalid asset job.');
  if (previous.some(item => item.id === job.id && item.source === job.source)) continue;
  const avatar = job.id.endsWith('-avatar');
  const outputPath = path.join(outputDirectory, `${job.id}.webp`);
  const info = await sharp(job.source).rotate().resize({ width: avatar ? 512 : 1200, withoutEnlargement: true }).webp({ quality: avatar ? 83 : 86, effort: 6 }).toFile(outputPath);
  const entry = { ...job, generator: 'built-in image_gen', output: `/showcase/premium/${job.id}.webp`, width: info.width, height: info.height, bytes: info.size };
  previous = [...previous.filter(item => item.id !== job.id), entry];
  process.stdout.write(`${job.id}: ${info.width}x${info.height}, ${info.size} bytes\n`);
}
await writeFile(manifestPath, `[\n${previous.map(item => JSON.stringify(item)).join(',\n')}\n]\n`);
