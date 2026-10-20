import { createClient } from '@supabase/supabase-js';
import { loadCheckpoint, saveCheckpoint } from './lib/checkpoint.mjs';
import { migrationApplyEnv, parseArgs } from './lib/migrate-env.mjs';
import { assertOutputPathOutsideData } from './lib/paths.mjs';
import { assertManifestAssetsReady } from './lib/asset-bytes.mjs';
import { exportFromSqlite } from './export-sqlite.mjs';
import { importManifest } from './lib/supabase-writer.mjs';

export async function runImport({ apply, statePath, dataDir }) {
  const manifest = exportFromSqlite(dataDir);
  if (!apply) return { manifest, applied: false };
  assertOutputPathOutsideData(statePath, dataDir);
  assertManifestAssetsReady(manifest);
  const env = migrationApplyEnv();
  if (!env.ok) throw new Error(env.message);
  const client = createClient(env.url, env.key, { auth: { persistSession: false } });
  const checkpoint = loadCheckpoint(statePath);
  const next = await importManifest(manifest, checkpoint, client, async (cp) => saveCheckpoint(statePath, cp));
  return { manifest, applied: true, checkpoint: next };
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}`) {
  const args = parseArgs(process.argv.slice(2));
  runImport(args).then(({ manifest, applied }) => {
    console.log(applied ? 'Import applied.' : `Dry run only (${manifest.counts.profiles} profiles).`);
  }).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
