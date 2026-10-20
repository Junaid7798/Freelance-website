import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';

export const ASSET_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function attachAssetSizes(manifest, dataDir) {
  const directory = path.join(dataDir, 'assets');
  const missing = [];
  const invalid = [];
  for (const asset of manifest.assets) {
    if (!ASSET_UUID.test(asset.id)) {
      invalid.push(asset.id);
      continue;
    }
    const file = path.join(directory, asset.id);
    const relative = path.relative(directory, file);
    if (relative.includes('..') || path.isAbsolute(relative)) throw new Error('Asset path escaped the assets directory.');
    try {
      const bytes = readFileSync(file);
      asset.byteSize = bytes.length;
      asset.contentHash = createHash('sha256').update(bytes).digest('hex');
    } catch {
      missing.push(asset.id);
    }
  }
  manifest.assetIssues = { missing, invalid };
  return manifest;
}

export function assertManifestAssetsReady(manifest) {
  const issues = manifest.assetIssues || { missing: [], invalid: [] };
  if (issues.invalid.length) throw new Error(`Asset ids must be UUIDs (${issues.invalid.length} invalid).`);
  if (issues.missing.length) throw new Error(`Missing asset files on disk (${issues.missing.length}).`);
}
