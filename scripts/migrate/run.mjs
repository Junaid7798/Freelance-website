import { planLines } from './lib/manifest.mjs';
import { parseArgs } from './lib/migrate-env.mjs';
import { assertOutputPathOutsideData } from './lib/paths.mjs';
import { exportFromSqlite } from './export-sqlite.mjs';
import { runImport } from './import-records.mjs';
import { copyAssets } from './copy-assets.mjs';
import { verifyMigration } from './verify.mjs';

const args = parseArgs(process.argv.slice(2));

async function main() {
  const manifest = exportFromSqlite(args.dataDir);
  const issues = manifest.assetIssues || { missing: [], invalid: [] };
  if (!args.apply) {
    for (const line of planLines(manifest)) console.log(line);
    console.log(`Asset files missing: ${issues.missing.length}, invalid ids: ${issues.invalid.length}.`);
    if (issues.missing.length || issues.invalid.length) process.exitCode = 1;
    return;
  }
  if (!args.statePath) throw new Error('Pass --state=/absolute/path/outside-.data for apply mode.');
  assertOutputPathOutsideData(args.statePath, args.dataDir);
  await runImport(args);
  const copied = await copyAssets(args);
  const report = await verifyMigration(args);
  console.log('Assets:', copied);
  console.log('Verify:', report);
  if (!report.ok) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
