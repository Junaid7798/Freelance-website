import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { exportFromSqlite } from './export-sqlite.mjs';
import { loadCheckpoint, markPhase, saveCheckpoint } from './lib/checkpoint.mjs';
import { ASSET_UUID, assertManifestAssetsReady } from './lib/asset-bytes.mjs';
import { migrationApplyEnv, parseArgs } from './lib/migrate-env.mjs';
import { assertOutputPathOutsideData } from './lib/paths.mjs';

const BUCKET = 'profile-media';

export async function copyAssets({ apply, statePath, dataDir }) {
  const manifest = exportFromSqlite(dataDir);
  if (!apply) {
    const issues = manifest.assetIssues || { missing: [], invalid: [] };
    return { planned: manifest.assets.length, missing: issues.missing.length, invalid: issues.invalid.length };
  }
  assertOutputPathOutsideData(statePath, dataDir);
  assertManifestAssetsReady(manifest);
  const env = migrationApplyEnv();
  if (!env.ok) throw new Error(env.message);
  const client = createClient(env.url, env.key, { auth: { persistSession: false } });
  const checkpoint = loadCheckpoint(statePath);
  if (checkpoint.completed.includes('asset-bytes')) return { skipped: true };
  const directory = path.join(dataDir, 'assets');
  for (const asset of manifest.assets) {
    if (!ASSET_UUID.test(asset.id)) throw new Error(`Asset id is not a UUID: ${asset.id}`);
    const file = path.join(directory, asset.id);
    const bytes = readFileSync(file);
    const { error } = await client.storage.from(BUCKET).upload(`assets/${asset.id}`, bytes, {
      contentType: asset.mime,
      upsert: true,
    });
    if (error) throw new Error(`upload ${asset.id}: ${error.message}`);
  }
  markPhase(checkpoint, 'asset-bytes');
  saveCheckpoint(statePath, checkpoint);
  return { uploaded: manifest.assets.length };
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}`) {
  const args = parseArgs(process.argv.slice(2));
  copyAssets(args).then((result) => console.log(JSON.stringify(result))).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
