#!/usr/bin/env node
const DEFAULT_TIMEOUT_MS = 130_000;

function parseArgs(argv) {
  let baseUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || '';
  let job = 'all';
  let dryRun = false;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--dry-run') dryRun = true;
    else if (arg === '--job') job = argv[++index] || 'all';
    else if (arg === '--base-url') baseUrl = argv[++index] || '';
    else if (arg.startsWith('--job=')) job = arg.slice('--job='.length);
    else if (arg.startsWith('--base-url=')) baseUrl = arg.slice('--base-url='.length);
  }
  return { baseUrl: baseUrl.replace(/\/$/, ''), job, dryRun };
}

function requireBaseUrl(baseUrl) {
  if (!baseUrl) {
    console.error(JSON.stringify({ ok: false, error: 'Set --base-url or NEXT_PUBLIC_SITE_URL.' }));
    process.exit(2);
  }
  let parsed;
  try {
    parsed = new URL(baseUrl);
  } catch {
    console.error(JSON.stringify({ ok: false, error: 'Base URL must be a valid origin.' }));
    process.exit(2);
  }
  const host = parsed.hostname.toLowerCase();
  const local = host === 'localhost' || host === '127.0.0.1';
  if (parsed.protocol !== 'https:' && !local) {
    console.error(JSON.stringify({ ok: false, error: 'Use https base URLs except localhost.' }));
    process.exit(2);
  }
}

function jobDefs(selected) {
  const all = [
    { name: 'reconcile', path: '/api/billing/reconcile', method: 'POST', secretVar: 'BILLING_RECONCILE_SECRET', timeoutMs: DEFAULT_TIMEOUT_MS },
    { name: 'mail', path: '/api/jobs/mail', method: 'POST', secretVar: 'MAIL_JOB_SECRET', timeoutMs: 60_000 },
  ];
  if (selected === 'all') return all;
  const match = all.find((entry) => entry.name === selected);
  if (!match) {
    console.error(JSON.stringify({ ok: false, error: 'Unknown --job; use reconcile, mail, or all.' }));
    process.exit(2);
  }
  return [match];
}

function requireSecret(entry) {
  const secret = process.env[entry.secretVar]?.trim();
  if (!secret || secret.length < 32) {
    console.error(JSON.stringify({ ok: false, error: `${entry.secretVar} is missing or too short.` }));
    process.exit(2);
  }
  return secret;
}

async function runJob(baseUrl, entry, dryRun) {
  const url = `${baseUrl}${entry.path}`;
  if (dryRun) return { job: entry.name, ok: true, dryRun: true, url, method: entry.method };
  const secret = requireSecret(entry);
  try {
    const response = await fetch(url, {
      method: entry.method,
      headers: { Authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(entry.timeoutMs),
    });
    let body = null;
    try { body = await response.json(); } catch { body = null; }
    const attentionRequired = Boolean(body && body.attentionRequired);
    const ok = response.status >= 200 && response.status < 300 && !attentionRequired;
    return {
      job: entry.name,
      ok,
      status: response.status,
      ...(attentionRequired ? { attentionRequired: true } : {}),
      ...(body && typeof body.event === 'string' ? { event: body.event } : {}),
      ...(body && typeof body.success === 'boolean' ? { delivered: body.success } : {}),
    };
  } catch (error) {
    return { job: entry.name, ok: false, status: 0, error: error instanceof Error ? error.message : 'Request failed.' };
  }
}

const { baseUrl, job, dryRun } = parseArgs(process.argv.slice(2));
requireBaseUrl(baseUrl);

let exitCode = 0;
for (const entry of jobDefs(job)) {
  const summary = await runJob(baseUrl, entry, dryRun);
  console.log(JSON.stringify(summary));
  if (!summary.ok) exitCode = 1;
}
process.exit(exitCode);
