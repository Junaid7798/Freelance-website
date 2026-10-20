import {
  assetUpsertRow,
  hostnameUpsertRow,
  leadUpsertRow,
  profileUpsertRow,
  publishedUpsertRow,
  coerceHostnameStatuses,
} from './import-rows.mjs';
import { markPhase } from './checkpoint.mjs';
import { resolveProfileIds } from './profile-resolve.mjs';
import { importEntitlement } from './entitlement-import.mjs';

async function upsert(client, table, row, onConflict) {
  const { error } = await client.from(table).upsert(row, { onConflict });
  if (error) throw new Error(`${table}: ${error.message}`);
}

async function insert(client, table, row) {
  const { error } = await client.from(table).insert(row);
  if (error) throw new Error(`${table}: ${error.message}`);
}

export async function importManifest(manifest, checkpoint, client, persistCheckpoint) {
  const save = async () => {
    if (persistCheckpoint) await persistCheckpoint(structuredClone(checkpoint));
  };
  const profileIds = await resolveProfileIds(manifest, checkpoint, client);
  checkpoint.profileIds = profileIds;
  const claimed = new Set(checkpoint.claimedProfiles || []);

  if (!checkpoint.completed.includes('profiles')) {
    for (const entry of manifest.profiles) {
      const id = profileIds[entry.username];
      if (claimed.has(entry.username)) continue;
      const existing = await client.from('profiles').select('id, owner_user_id').eq('id', id).maybeSingle();
      const row = profileUpsertRow(entry, id);
      if (existing.data) await upsert(client, 'profiles', row, 'id');
      else await insert(client, 'profiles', row);
      const published = publishedUpsertRow(entry, id);
      if (published) await upsert(client, 'published_profiles', published, 'profile_id');
    }
    markPhase(checkpoint, 'profiles');
    await save();
  }

  if (!checkpoint.completed.includes('leads')) {
    for (const lead of manifest.leads) {
      const profileId = profileIds[lead.username];
      if (!profileId) throw new Error(`Missing profile id for lead ${lead.id}`);
      await upsert(client, 'profile_leads', leadUpsertRow(lead, profileId), 'id');
    }
    markPhase(checkpoint, 'leads');
    await save();
  }

  if (!checkpoint.completed.includes('assets')) {
    for (const asset of manifest.assets) {
      await upsert(client, 'profile_assets', assetUpsertRow(asset, null), 'id');
    }
    for (const link of manifest.publishedAssets) {
      const profileId = profileIds[link.username];
      await upsert(client, 'published_profile_assets', { profile_id: profileId, asset_id: link.assetId }, 'profile_id,asset_id');
    }
    markPhase(checkpoint, 'assets');
    await save();
  }

  if (!checkpoint.completed.includes('entitlements')) {
    for (const row of manifest.entitlements) {
      const profileId = profileIds[row.username];
      if (!profileId) continue;
      await importEntitlement(client, row, profileId);
    }
    markPhase(checkpoint, 'entitlements');
    await save();
  }

  if (!checkpoint.completed.includes('hostnames')) {
    for (const row of manifest.hostnames) {
      const profileId = profileIds[row.username];
      if (!profileId) continue;
      const statuses = coerceHostnameStatuses(row.hostnameStatus, row.sslStatus);
      const payload = hostnameUpsertRow({ ...row, ...statuses }, profileId);
      const { error } = await client.rpc('service_upsert_custom_hostname', { p_row: payload });
      if (error) throw new Error(`custom_hostnames: ${error.message}`);
    }
    markPhase(checkpoint, 'hostnames');
    await save();
  }

  checkpoint.digests = manifest.digests;
  await save();
  return checkpoint;
}
