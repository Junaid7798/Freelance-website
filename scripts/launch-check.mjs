const requiredForAccounts = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_SECRET_KEY', 'NEXT_PUBLIC_SITE_URL'];
const missing = requiredForAccounts.filter((name) => !process.env[name]?.trim());
const problems = [];
if (process.env.FLOUGHT_DATA_BACKEND === 'supabase' && missing.length) problems.push('Supabase backend is selected without ' + missing.join(', ') + '.');
if (process.env.FLOUGHT_PRO_READY === 'true') {
  for (const name of ['FLOUGHT_ANALYTICS_ENABLED', 'DODO_CHECKOUT_ENABLED']) {
    if (process.env[name] !== 'true') problems.push(name + ' must equal true before FLOUGHT_PRO_READY.');
  }
  for (const name of ['RESEND_API_KEY', 'DODO_API_KEY', 'DODO_WEBHOOK_SECRET']) {
    if (!process.env[name]?.trim()) problems.push(name + ' must be set before FLOUGHT_PRO_READY.');
  }
  for (const name of ['MAIL_JOB_SECRET', 'BILLING_RECONCILE_SECRET']) {
    if (!process.env[name] || process.env[name].length < 32) problems.push(name + ' must contain at least 32 characters before FLOUGHT_PRO_READY.');
  }
  if (!['test_mode', 'live_mode'].includes(process.env.DODO_ENVIRONMENT)) {
    problems.push('DODO_ENVIRONMENT must equal test_mode or live_mode before FLOUGHT_PRO_READY.');
  }
  for (const name of ['DODO_PRODUCT_PRO_MONTHLY', 'DODO_PRODUCT_PRO_ANNUAL', 'DODO_PRODUCT_PRO_ANNUAL_EARLY']) {
    if (!/^[a-zA-Z0-9_-]{3,200}$/.test(process.env[name]?.trim() || '')) problems.push(name + ' must be a valid product ID before FLOUGHT_PRO_READY.');
  }
}
if (process.env.LIVE_CHECKOUT_ENABLED === 'true' && !process.env.DODO_PAYOUT_COUNTRY?.trim()) {
  problems.push('Set DODO_PAYOUT_COUNTRY from Dodo before live charges. Do not guess the business country.');
}
if (process.env.NODE_ENV === 'production') {
  const site = String(process.env.NEXT_PUBLIC_SITE_URL || '').trim();
  if (!site) problems.push('Set NEXT_PUBLIC_SITE_URL before production deploy.');
  else {
    try {
      const parsed = new URL(site);
      const host = parsed.hostname.toLowerCase();
      if (parsed.protocol === 'http:' && host !== 'localhost' && host !== '127.0.0.1') {
        problems.push('Production requires https NEXT_PUBLIC_SITE_URL for non-local deployments.');
      }
    } catch {
      problems.push('NEXT_PUBLIC_SITE_URL must be a valid origin.');
    }
  }
}
if (process.env.NODE_ENV === 'production' && (process.env.FLOUGHT_DATA_BACKEND || 'sqlite') === 'sqlite' && process.env.FLOUGHT_PERSISTENT_VOLUME !== 'true') {
  problems.push('Production sqlite requires FLOUGHT_PERSISTENT_VOLUME=true on a persistent volume.');
}
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(missing.length ? 'Accounts are not connected yet. Still unset: ' + missing.join(', ') : 'Account configuration is present.');
console.log('Checkout stays off until FLOUGHT_PRO_READY and LIVE_CHECKOUT_ENABLED are both true.');
