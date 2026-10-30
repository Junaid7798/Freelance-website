const PAGE_SIZE = 1000;

export function normalizeProjectUrl(value) {
  const url = new URL(value);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if ((!local && url.protocol !== 'https:') || (url.protocol !== 'https:' && url.protocol !== 'http:')) {
    throw new Error('Supabase project URL must use HTTPS except for local development.');
  }
  if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('Supabase project URL must not include credentials, a path, or a query.');
  }
  return url.origin;
}

export function readCutoverStatus(data) {
  const status = Array.isArray(data) ? data[0] : data;
  if (!status || typeof status.cutover_at !== 'string') throw new Error('auth_cutover_status returned no cutoff timestamp.');
  if (!Number.isFinite(Date.parse(status.cutover_at))) throw new Error('Cutover timestamp is invalid.');
  return { cutoverAt: status.cutover_at, finalizedAt: status.finalized_at ?? null };
}

export async function callRpc(client, name, args) {
  const { data, error } = await client.rpc(name, args);
  if (error) throw new Error(`${name} failed: ${error.message || 'database request failed'}`);
  return data;
}

export async function listAllUsers(client) {
  const users = [];
  for (let page = 1; page <= 10000; page += 1) {
    const { data, error } = await client.auth.admin.listUsers({ page, perPage: PAGE_SIZE });
    if (error) throw new Error(`Auth user listing failed on page ${page}: ${error.message || 'request failed'}`);
    if (!Array.isArray(data?.users)) throw new Error(`Auth user listing returned no user array on page ${page}.`);
    users.push(...data.users);
    if (data.users.length < PAGE_SIZE) return users;
  }
  throw new Error('Auth user listing exceeded the supported page limit.');
}

export function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

export function isStrictProof(user, now = Date.now()) {
  const proof = user?.app_metadata?.flought_auth;
  const email = normalizeEmail(user?.email);
  const proofDate = typeof proof?.verified_at === 'string' ? Date.parse(proof.verified_at) : Number.NaN;
  return Boolean(user?.email_confirmed_at && email && proof && typeof proof === 'object'
    && proof.version === 1 && typeof proof.legacy_access === 'boolean'
    && proof.verified_email === email && Number.isFinite(proofDate) && proofDate <= now
    && proof.credential_secured === true && proof.needs_reverification === false);
}

export function isLegacyMarker(user) {
  const proof = user?.app_metadata?.flought_auth;
  return Boolean(proof && typeof proof === 'object' && proof.version === 1 && proof.legacy_access === true);
}

export function authMetadataForUser(user) {
  if (isStrictProof(user)) return user.app_metadata;
  const appMetadata = user?.app_metadata && typeof user.app_metadata === 'object' ? user.app_metadata : {};
  const confirmed = Boolean(user?.email_confirmed_at);
  return {
    ...appMetadata,
    flought_auth: {
      version: 1,
      legacy_access: confirmed,
      verified_email: '',
      verified_at: '',
      credential_secured: false,
      needs_reverification: true,
    },
  };
}

export function cutoverUsers(users, cutoffAt) {
  const cutoff = Date.parse(cutoffAt);
  if (!Number.isFinite(cutoff) || users.some((user) => typeof user.id !== 'string'
    || !Number.isFinite(Date.parse(user.created_at)))) {
    throw new Error('Auth user snapshot contains a missing ID or creation timestamp.');
  }
  return users.filter((user) => typeof user.id === 'string' && Number.isFinite(Date.parse(user.created_at))
    && Date.parse(user.created_at) <= cutoff).sort((a, b) => a.id.localeCompare(b.id));
}

export function createManifest(projectUrl, cutoffAt, users, createdAt = new Date().toISOString()) {
  const userIds = cutoverUsers(users, cutoffAt).map((user) => user.id);
  if (new Set(userIds).size !== userIds.length) throw new Error('Auth user snapshot contains duplicate IDs.');
  return { version: 1, projectUrl, cutoverAt: cutoffAt, createdAt, userIds };
}

export function validateManifest(manifest, projectUrl, cutoffAt) {
  if (!manifest || manifest.version !== 1 || !Array.isArray(manifest.userIds)
    || manifest.userIds.some((id) => typeof id !== 'string')
    || new Set(manifest.userIds).size !== manifest.userIds.length) {
    throw new Error('Cutover manifest is malformed.');
  }
  if (normalizeProjectUrl(manifest.projectUrl) !== projectUrl) throw new Error('Manifest belongs to a different Supabase project.');
  if (Date.parse(manifest.cutoverAt) !== Date.parse(cutoffAt)) throw new Error('Manifest cutoff does not match auth_cutover_status.');
}

export function assertSameSnapshot(manifest, users, cutoffAt) {
  const currentIds = cutoverUsers(users, cutoffAt).map((user) => user.id);
  if (currentIds.length !== manifest.userIds.length || currentIds.some((id, index) => id !== manifest.userIds[index])) {
    throw new Error('Pre-cutover user set changed; create a new manifest before applying.');
  }
}

export function hasSeededCohort(users, cutoffAt) {
  return cutoverUsers(users, cutoffAt).every((user) => !user.email_confirmed_at
    || isStrictProof(user) || isLegacyMarker(user));
}
