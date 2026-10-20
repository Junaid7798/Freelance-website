import { createClient } from '@supabase/supabase-js';
import { loadCheckpoint } from './lib/checkpoint.mjs';
import { migrationApplyEnv, parseArgs } from './lib/migrate-env.mjs';
import { assertOutputPathOutsideData } from './lib/paths.mjs';
import { exportFromSqlite } from './export-sqlite.mjs';
import { verifyManifestIds } from './lib/verify-manifest.mjs';

export async function verifyMigration({ statePath, dataDir }) {
  assertOutputPathOutsideData(statePath, dataDir);
  const manifest = exportFromSqlite(dataDir);
  const env = migrationApplyEnv();
  if (!env.ok) return { ok: false, message: env.message };
  const client = createClient(env.url, env.key, { auth: { persistSession: false } });
  const report = await verifyManifestIds(manifest, client);
  const checkpoint = loadCheckpoint(statePath);
  const digestMismatch = checkpoint.digests && manifest.digests.profiles !== checkpoint.digests.profiles;
  return {
    ok: report.ok && !digestMismatch,
    gaps: report.gaps,
    digestMismatch: Boolean(digestMismatch),
  };
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}`) {
  const args = parseArgs(process.argv.slice(2));
  verifyMigration(args).then((report) => {
    console.log(JSON.stringify(report, null, 2));
    if (!report.ok) process.exitCode = 1;
  }).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
