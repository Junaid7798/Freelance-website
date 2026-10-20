export function compareCounts(source, target) {
  const keys = ['profiles', 'leads', 'assets', 'publishedAssets', 'entitlements', 'hostnames'];
  const mismatches = [];
  for (const key of keys) {
    if (Number(source[key] ?? 0) !== Number(target[key] ?? 0)) mismatches.push({ key, source: source[key], target: target[key] });
  }
  return mismatches;
}

export async function fetchTargetCounts(client) {
  const count = async (table) => {
    const { count: total, error } = await client.from(table).select('*', { count: 'exact', head: true });
    if (error) throw new Error(`${table}: ${error.message}`);
    return total ?? 0;
  };
  const hostnames = await client.rpc('service_count_custom_hostnames');
  return {
    profiles: await count('profiles'),
    leads: await count('profile_leads'),
    assets: await count('profile_assets'),
    publishedAssets: await count('published_profile_assets'),
    entitlements: await count('profile_entitlements'),
    hostnames: typeof hostnames.data === 'number' ? hostnames.data : 0,
  };
}

export function verifyDigests(sourceDigests, checkpointDigests) {
  const keys = ['profiles', 'leads', 'assets'];
  return keys.filter((key) => checkpointDigests?.[key] && sourceDigests[key] !== checkpointDigests[key]);
}
