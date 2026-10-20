const HOST_STATUS = new Set(['pending', 'active', 'error', 'suspended']);
const SSL_STATUS = new Set(['pending', 'active', 'error']);

export function coerceHostnameStatuses(hostnameStatus, sslStatus) {
  return {
    hostnameStatus: HOST_STATUS.has(hostnameStatus) ? hostnameStatus : 'error',
    sslStatus: SSL_STATUS.has(sslStatus) ? sslStatus : 'error',
  };
}

export function profileUpsertRow(entry, profileId) {
  return {
    id: profileId,
    payload_id: entry.draft.id,
    handle: entry.username,
    legacy_owner_hash: entry.legacyOwnerHash,
    owner_user_id: null,
    draft: entry.draft,
    revision: entry.revision,
    legacy_grandfathered: entry.legacyGrandfathered,
    updated_at: entry.updatedAt,
  };
}

export function publishedUpsertRow(entry, profileId) {
  if (!entry.published) return null;
  return {
    profile_id: profileId,
    handle: entry.username,
    document: entry.published,
    legacy_grandfathered: entry.legacyGrandfathered,
  };
}

export function leadUpsertRow(lead, profileId) {
  return { id: lead.id, profile_id: profileId, email: lead.email, captured_at: lead.capturedAt };
}

export function assetUpsertRow(asset, profileId) {
  return {
    id: asset.id,
    profile_id: profileId,
    legacy_owner_hash: asset.legacyOwnerHash,
    owner_user_id: null,
    object_path: `assets/${asset.id}`,
    mime: asset.mime,
    byte_size: asset.byteSize,
    created_at: asset.createdAt,
  };
}

export function hostnameUpsertRow(row, profileId) {
  return {
    hostname: row.hostname,
    profile_id: profileId,
    hostname_status: row.hostnameStatus,
    ssl_status: row.sslStatus,
    target: row.target,
    updated_at: row.updatedAt,
  };
}
