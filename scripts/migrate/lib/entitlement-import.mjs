export function canImportEntitlement(existing) {
  if (!existing) return 'insert';
  if (existing.source !== 'legacy') return 'skip';
  const activePaid = existing.tier === 'pro' && existing.status === 'active'
    && (existing.ends_at == null || new Date(existing.ends_at).getTime() > Date.now());
  if (activePaid) return 'skip';
  return 'update';
}

export async function importEntitlement(client, row, profileId) {
  const { data: existing } = await client.from('profile_entitlements')
    .select('source, tier, status, ends_at').eq('profile_id', profileId).maybeSingle();
  const action = canImportEntitlement(existing);
  if (action === 'skip') return;
  const payload = {
    profile_id: profileId,
    tier: row.tier === 'pro' ? 'pro' : 'free',
    status: row.status || 'inactive',
    source: 'legacy',
    updated_at: new Date().toISOString(),
  };
  if (action === 'insert') {
    const { error } = await client.from('profile_entitlements').insert(payload);
    if (error) throw new Error(`profile_entitlements: ${error.message}`);
    return;
  }
  const { error } = await client.from('profile_entitlements').update(payload).eq('profile_id', profileId).eq('source', 'legacy');
  if (error) throw new Error(`profile_entitlements: ${error.message}`);
}
