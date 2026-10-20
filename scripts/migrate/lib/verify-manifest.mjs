const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function idsPresent(client, table, column, ids) {
  const missing = [];
  for (const id of ids) {
    const { data, error } = await client.from(table).select(column).eq(column, id).maybeSingle();
    if (error) throw new Error(`${table}: ${error.message}`);
    if (!data) missing.push(id);
  }
  return missing;
}

export async function verifyManifestIds(manifest, client) {
  const profileIds = manifest.profiles.map((p) => p.draft.id);
  const missingProfiles = await idsPresent(client, 'profiles', 'payload_id', profileIds);
  const leadIds = manifest.leads.map((l) => l.id).filter((id) => UUID.test(id));
  const missingLeads = leadIds.length ? await idsPresent(client, 'profile_leads', 'id', leadIds) : [];
  const assetIds = manifest.assets.map((a) => a.id).filter((id) => UUID.test(id));
  const missingAssets = assetIds.length ? await idsPresent(client, 'profile_assets', 'id', assetIds) : [];
  const missingHostnames = [];
  for (const row of manifest.hostnames) {
    const { data, error } = await client.rpc('service_hostname_exists', { p_hostname: row.hostname });
    if (error) throw new Error(`hostnames: ${error.message}`);
    if (!data) missingHostnames.push(row.hostname);
  }
  const gaps = {
    profiles: missingProfiles.length,
    leads: missingLeads.length,
    assets: missingAssets.length,
    hostnames: missingHostnames.length,
  };
  return {
    ok: !missingProfiles.length && !missingLeads.length && !missingAssets.length && !missingHostnames.length,
    missing: { profiles: missingProfiles, leads: missingLeads, assets: missingAssets, hostnames: missingHostnames },
    gaps,
  };
}
