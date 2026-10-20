export function rlsGateEnv() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY;
  const userA = process.env.RLS_TEST_USER_A_EMAIL;
  const passA = process.env.RLS_TEST_USER_A_PASSWORD;
  const userB = process.env.RLS_TEST_USER_B_EMAIL;
  const passB = process.env.RLS_TEST_USER_B_PASSWORD;
  const missing = [];
  if (!url) missing.push('SUPABASE_URL or NEXT_PUBLIC_SUPABASE_URL');
  if (!anonKey) missing.push('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY');
  if (!userA || !passA) missing.push('RLS_TEST_USER_A_EMAIL and RLS_TEST_USER_A_PASSWORD');
  if (!userB || !passB) missing.push('RLS_TEST_USER_B_EMAIL and RLS_TEST_USER_B_PASSWORD');
  if (missing.length) {
    return {
      ready: false,
      message: `RLS live checks skipped. Set ${missing.join(', ')} to run scripts/rls-check.mjs.`,
    };
  }
  return { ready: true, url, anonKey, users: [{ email: userA, password: passA }, { email: userB, password: passB }] };
}

export function expectDenied(result) {
  return Boolean(result.error) || result.data === null;
}

export function expectAllowed(result) {
  return !result.error;
}
