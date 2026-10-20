const PRIVATE_RPC = [
  'account_save_editor_profile',
  'legacy_save_editor_profile',
  'claim_legacy_profiles',
  'complete_mail_notice',
];

const PUBLIC_READ_RPC = ['get_published_profile', 'resolve_public_hostname'];

export async function runRlsScenarios(createClient) {
  const gate = (await import('./gate.mjs')).rlsGateEnv();
  if (!gate.ready) return { skipped: true, message: gate.message };
  const anon = createClient(gate.url, gate.anonKey, { auth: { persistSession: false } });
  const failures = [];

  const published = await anon.rpc('get_published_profile', { p_handle: process.env.RLS_TEST_PUBLIC_HANDLE || 'demo' });
  if (published.error && published.error.code !== 'PGRST116') failures.push(`anon published read: ${published.error.message}`);

  const draft = await anon.from('profiles').select('draft').limit(1);
  if (!draft.error) failures.push('anon could select profiles.draft');

  for (const name of PRIVATE_RPC) {
    const { error } = await anon.rpc(name, {});
    if (!error) failures.push(`anon executed ${name}`);
  }

  const sessions = [];
  for (const user of gate.users) {
    const client = createClient(gate.url, gate.anonKey, { auth: { persistSession: false } });
    const signed = await client.auth.signInWithPassword({ email: user.email, password: user.password });
    if (signed.error) failures.push(`sign-in ${user.email}: ${signed.error.message}`);
    else sessions.push(client);
  }

  if (sessions.length === 2) {
    const cross = await sessions[0].rpc('account_get_editor_profile', { p_handle: process.env.RLS_TEST_B_HANDLE || 'missing-handle-b' });
    if (!cross.error && cross.data?.canEdit === true) failures.push('user A read user B draft with canEdit=true');
    const entitlements = await sessions[0].from('profile_entitlements').select('*').limit(5);
    if (!entitlements.error && (entitlements.data || []).some((row) => row.profile_id)) {
      failures.push('user A selected foreign entitlements');
    }
  }

  for (const name of PUBLIC_READ_RPC) {
    const { error } = await anon.rpc(name, name === 'resolve_public_hostname' ? { p_host: 'links.example.com' } : { p_handle: 'demo' });
    if (error && !String(error.message).includes('PT404')) failures.push(`anon blocked public rpc ${name}: ${error.message}`);
  }

  return failures.length ? { skipped: false, ok: false, failures } : { skipped: false, ok: true };
}
