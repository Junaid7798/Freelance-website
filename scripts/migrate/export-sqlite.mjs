import { openReadonlySqlite, readSqliteSnapshot } from './lib/sqlite-reader.mjs';
import { attachAssetSizes } from './lib/asset-bytes.mjs';
import { buildManifest, planLines } from './lib/manifest.mjs';
import { parseArgs } from './lib/migrate-env.mjs';

export function exportFromSqlite(dataDir) {
  const db = openReadonlySqlite(dataDir);
  try {
    const manifest = buildManifest(readSqliteSnapshot(db));
    attachAssetSizes(manifest, dataDir);
    return manifest;
  } finally {
    db.close();
  }
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}`) {
  const { dataDir } = parseArgs(process.argv.slice(2));
  const manifest = exportFromSqlite(dataDir);
  for (const line of planLines(manifest)) console.log(line);
}
