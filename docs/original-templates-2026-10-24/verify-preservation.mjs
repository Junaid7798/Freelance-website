import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const snapshot = JSON.parse(await readFile('docs/original-templates-2026-10-24/protected-worktree.json', 'utf8'));
const goldenPath = 'tests/fixtures/engine-golden.json';
const goldenHash = '11e0f3e80261c80663537665f755cd1f8e562012c160a1b042a22d23ec22eb24';
const changed = [];
for (const [file, expected] of Object.entries({ ...snapshot.files, [goldenPath]: goldenHash })) {
  const actual = createHash('sha256').update(await readFile(file)).digest('hex');
  if (actual !== expected) changed.push(file);
}
process.stdout.write(JSON.stringify({ protectedFiles: Object.keys(snapshot.files).length, changed, goldenHash }) + '\n');
if (changed.length) process.exitCode = 1;
