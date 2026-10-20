import { digestRows } from './hash.mjs';

const OWNER_HASH = /^[a-f0-9]{64}$/;

export function parseProfileJson(raw, label) {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== 'object' || typeof value.id !== 'string' || typeof value.username !== 'string') {
      throw new Error('missing identity');
    }
    return value;
  } catch (error) {
    throw new Error(`${label} JSON is invalid: ${error.message}`);
  }
}

export function buildManifest(snapshot) {
  const profiles = [];
  for (const row of snapshot.profiles) {
    if (!OWNER_HASH.test(String(row.owner))) throw new Error(`Profile ${row.username} has a non-legacy owner. Claim accounts before migration.`);
    const draft = parseProfileJson(row.draft, `draft:${row.username}`);
    if (!draft) throw new Error(`Profile ${row.username} is missing draft JSON.`);
    const published = row.published ? parseProfileJson(row.published, `published:${row.username}`) : null;
    profiles.push({
      username: String(row.username),
      legacyOwnerHash: String(row.owner),
      revision: Number(row.revision),
      updatedAt: String(row.updated_at),
      draft,
      published,
      legacyGrandfathered: Boolean(published),
    });
  }
  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    counts: {
      profiles: profiles.length,
      leads: snapshot.leads.length,
      assets: snapshot.assets.length,
      publishedAssets: snapshot.publishedAssets.length,
      entitlements: snapshot.entitlements.length,
      hostnames: snapshot.hostnames.length,
    },
    profiles,
    leads: snapshot.leads.map((row) => ({
      id: String(row.id),
      username: String(row.username),
      email: String(row.email).toLowerCase(),
      capturedAt: String(row.captured_at),
    })),
    assets: snapshot.assets.map((row) => ({
      id: String(row.id),
      legacyOwnerHash: String(row.owner),
      mime: String(row.mime),
      createdAt: String(row.created_at),
    })),
    publishedAssets: snapshot.publishedAssets.map((row) => ({
      username: String(row.username),
      assetId: String(row.asset_id),
    })),
    entitlements: snapshot.entitlements.map((row) => ({
      username: String(row.username),
      tier: String(row.tier),
      status: String(row.status),
      notifyEmail: row.notify_email ? String(row.notify_email) : null,
    })),
    hostnames: snapshot.hostnames.map((row) => ({
      hostname: String(row.hostname),
      username: String(row.username),
      legacyOwnerHash: String(row.owner),
      hostnameStatus: String(row.hostname_status),
      sslStatus: String(row.ssl_status),
      target: String(row.target),
      updatedAt: String(row.updated_at),
    })),
    digests: {
      profiles: digestRows(profiles, ['username', 'legacyOwnerHash', 'revision']),
      leads: digestRows(snapshot.leads, ['id', 'username', 'email']),
      assets: digestRows(snapshot.assets, ['id', 'owner', 'mime']),
    },
  };
}

export function planLines(manifest) {
  const lines = [
    `Migration plan (dry run) — ${manifest.generatedAt}`,
    `Profiles: ${manifest.counts.profiles} (digest ${manifest.digests.profiles.slice(0, 12)}…)`,
    `Leads: ${manifest.counts.leads}, Assets: ${manifest.counts.assets}, Published asset links: ${manifest.counts.publishedAssets}`,
    `Entitlements: ${manifest.counts.entitlements}, Custom hostnames: ${manifest.counts.hostnames}`,
    'Draft and published JSON are copied verbatim; entitlements and hostname rows upsert by stable keys.',
  ];
  return lines;
}
