#!/usr/bin/env node
const TIMEOUT_MS = 30_000;

function parseArgs(argv) {
  let baseUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || '';
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--base-url') baseUrl = argv[++index] || '';
    else if (arg.startsWith('--base-url=')) baseUrl = arg.slice('--base-url='.length);
  }
  return baseUrl.replace(/\/$/, '');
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

const requireBuilderSchema = process.argv.slice(2).includes('--require-builder-schema');
const baseUrl = parseArgs(process.argv.slice(2));
requireBaseUrl(baseUrl);
const secret = process.env.HEALTH_READINESS_SECRET?.trim();
if (!secret || secret.length < 32) {
  console.error(JSON.stringify({ ok: false, error: 'HEALTH_READINESS_SECRET is missing or too short.' }));
  process.exit(2);
}

try {
  const response = await fetch(`${baseUrl}/api/health/ready`, {
    headers: { Authorization: `Bearer ${secret}` },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const body = await response.json().catch(() => ({}));
  const schemaVersion = Number.isInteger(body.checks?.builderSchemaVersion) ? body.checks.builderSchemaVersion : null;
  // Before BUILDER_LAYOUT_WRITES_ENABLED is turned on, --require-builder-schema proves builder migrations 20261029000100, 20261031000100 and 20261031000200 are applied.
  const schemaOk = !requireBuilderSchema || schemaVersion !== null && schemaVersion >= 2;
  const ready = response.status === 200 && body.status === 'ready' && schemaOk;
  console.log(JSON.stringify({ ok: ready, status: response.status, readiness: body.status, builderSchemaVersion: schemaVersion, checks: body.checks || null }));
  process.exit(ready ? 0 : 1);
} catch (error) {
  console.log(JSON.stringify({ ok: false, status: 0, error: error instanceof Error ? error.message : 'Request failed.' }));
  process.exit(1);
}
