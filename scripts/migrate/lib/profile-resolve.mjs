import { randomUUID } from 'node:crypto';

const PROFILE_FIELDS = 'id, owner_user_id, handle, payload_id, legacy_owner_hash';

export async function findExistingProfile(client, entry) {
  const payloadId = entry.draft.id;
  const byPayload = await client.from('profiles').select(PROFILE_FIELDS).eq('payload_id', payloadId).maybeSingle();
  if (byPayload.data) return byPayload.data;
  const byHandle = await client.from('profiles').select(PROFILE_FIELDS).eq('handle', entry.username).maybeSingle();
  return byHandle.data ?? null;
}

export function isClaimedProfile(row) {
  return Boolean(row?.owner_user_id);
}

export async function resolveProfileIds(manifest, checkpoint, client) {
  const map = { ...checkpoint.profileIds };
  const claimed = new Set(checkpoint.claimedProfiles || []);
  for (const entry of manifest.profiles) {
    if (map[entry.username]) continue;
    const existing = await findExistingProfile(client, entry);
    if (existing) {
      map[entry.username] = existing.id;
      if (isClaimedProfile(existing)) claimed.add(entry.username);
      continue;
    }
    map[entry.username] = randomUUID();
  }
  checkpoint.claimedProfiles = [...claimed];
  return map;
}
