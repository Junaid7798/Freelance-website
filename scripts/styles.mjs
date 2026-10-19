import { readFile, writeFile } from 'node:fs/promises';
import { watch } from 'node:fs';
import path from 'node:path';
import { compile, optimize } from '@tailwindcss/node';
import { Scanner } from '@tailwindcss/oxide';

const source = path.resolve('src/styles/globals.css');
const output = path.resolve('src/app/globals.css');
let pending = false;
let running = false;
let timer;

export async function buildStyles() {
  if (running) { pending = true; return; }
  running = true;
  try {
    const compiler = await compile(await readFile(source, 'utf8'), { from: source, base: path.dirname(source), onDependency: () => {} });
    const scanner = new Scanner({ sources: [{ base: path.resolve('src'), pattern: '**/*', negated: false }] });
    const generated = optimize(compiler.build(scanner.scan()), { minify: true }).code;
    const previous = await readFile(output, 'utf8').catch(() => '');
    if (generated !== previous) await writeFile(output, generated);
  } finally {
    running = false;
    if (pending) { pending = false; await buildStyles(); }
  }
}

await buildStyles();
if (process.argv.includes('--watch')) {
  watch(path.resolve('src'), { recursive: true }, (_event, filename) => {
    if (!filename || path.resolve('src', filename) === output) return;
    clearTimeout(timer);
    timer = setTimeout(() => { buildStyles().catch((error) => { process.stderr.write('Style build failed: ' + String(error) + '\n'); }); }, 250);
  });
}
