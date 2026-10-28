import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { loadTs } from '../../../tests/helpers.cjs';

process.env.FLOUGHT_DATA_BACKEND = 'sqlite';
process.env.FLOUGHT_DATA_DIR = path.resolve('.data/layout-commerce-verification');
process.env.FLOUGHT_PERSISTENT_VOLUME = 'true';
const globals = { crypto, structuredClone };
const { SHOP_PREVIEW_BUILDERS } = loadTs('src/lib/shop/previewProfiles.ts', { __globals: globals });
const { sqliteProfiles } = loadTs('src/lib/server/repositories/sqliteProfiles.ts', { __globals: globals });
const owner = 'local-shop-preview-seed';

(async () => {
  const handles = [];
  for (const [key, build] of Object.entries(SHOP_PREVIEW_BUILDERS)) {
    const profile = build();
    profile.id = `shop-preview-${key}`;
    const fixtureOwner = `${owner}:${profile.id}`;
    const previous = await sqliteProfiles.getEditorProfile(profile.username, fixtureOwner);
    if (previous.profile && (!previous.canEdit || previous.profile.id !== profile.id)) {
      throw new Error(`Handle ${profile.username} is already owned by another record.`);
    }
    await sqliteProfiles.saveEditorProfile(profile, fixtureOwner, true, previous.revision);
    handles.push(profile.username);
  }
  fs.writeFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'shop-preview-fixtures.json'),
    JSON.stringify({ handles, dataDirectory: process.env.FLOUGHT_DATA_DIR }, null, 2) + '\n');
  console.log(JSON.stringify({ seededLocalProfiles: handles.length, dataDirectory: process.env.FLOUGHT_DATA_DIR, handles }));
})().catch(error => { console.error(error.message); process.exitCode = 1; });
