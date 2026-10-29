const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const script = path.join(__dirname, '..', 'scripts', 'launch-check.mjs');

function runLaunchCheck(env) {
  return spawnSync(process.execPath, [script], {
    env: { ...process.env, ...env },
    encoding: 'utf8',
  });
}

const proEnvironment = {
  NODE_ENV: 'test', FLOUGHT_DATA_BACKEND: 'supabase',
  NEXT_PUBLIC_SUPABASE_URL: 'https://supabase.example', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'test-public',
  SUPABASE_SECRET_KEY: 'test-secret', NEXT_PUBLIC_SITE_URL: 'https://flought.test',
  FLOUGHT_PRO_READY: 'true', FLOUGHT_ANALYTICS_ENABLED: 'true', DODO_CHECKOUT_ENABLED: 'true',
  DODO_ENVIRONMENT: 'test_mode', DODO_API_KEY: 'test-api-key', DODO_WEBHOOK_SECRET: 'test-webhook-key',
  RESEND_API_KEY: 'test-mail-key', MAIL_JOB_SECRET: 'm'.repeat(32), BILLING_RECONCILE_SECRET: 'b'.repeat(32),
  DODO_PRODUCT_PRO_MONTHLY: 'p_monthly', DODO_PRODUCT_PRO_ANNUAL: 'p_annual', DODO_PRODUCT_PRO_ANNUAL_EARLY: 'p_early',
  LIVE_CHECKOUT_ENABLED: 'false', RESEND_FROM: '',
};

test('Pro readiness accepts configured test mode without enabling live checkout or requiring an explicit mail sender', () => {
  const result = runLaunchCheck(proEnvironment);
  assert.equal(result.status, 0, result.stderr || result.stdout);
});

test('Pro readiness rejects disabled boolean prerequisites', () => {
  for (const name of ['FLOUGHT_ANALYTICS_ENABLED', 'DODO_CHECKOUT_ENABLED']) {
    for (const value of ['', 'false', '1', 'TRUE']) {
      const result = runLaunchCheck({ ...proEnvironment, [name]: value });
      assert.notEqual(result.status, 0, `${name}=${value}`);
      assert.match(result.stderr, new RegExp(name));
    }
  }
});

test('Pro readiness rejects missing or malformed runtime billing and mail prerequisites', () => {
  const invalidValues = {
    DODO_ENVIRONMENT: ['', 'sandbox', ' live_mode '],
    DODO_API_KEY: ['', '   '], DODO_WEBHOOK_SECRET: ['', '   '], RESEND_API_KEY: ['', '   '],
    MAIL_JOB_SECRET: ['', 'm'.repeat(31)], BILLING_RECONCILE_SECRET: ['', 'b'.repeat(31)],
    DODO_PRODUCT_PRO_MONTHLY: ['', 'ab', 'bad/id', 'a'.repeat(201)],
    DODO_PRODUCT_PRO_ANNUAL: ['', 'bad id'], DODO_PRODUCT_PRO_ANNUAL_EARLY: ['', 'bad?id'],
  };
  for (const [name, values] of Object.entries(invalidValues)) {
    for (const value of values) {
      const result = runLaunchCheck({ ...proEnvironment, [name]: value });
      assert.notEqual(result.status, 0, `${name}=${value}`);
      assert.match(result.stderr, new RegExp(name));
    }
  }
});

test('disabled Pro readiness does not require provider or mail setup', () => {
  const environment = Object.fromEntries(Object.keys(proEnvironment).map((name) => [name, '']));
  const result = runLaunchCheck({ ...environment, NODE_ENV: 'test', FLOUGHT_DATA_BACKEND: 'sqlite', FLOUGHT_PRO_READY: 'false' });
  assert.equal(result.status, 0, result.stderr || result.stdout);
});

test('launch-check rejects missing or insecure production site origins', () => {
  const missing = runLaunchCheck({ NODE_ENV: 'production', FLOUGHT_DATA_BACKEND: 'sqlite', FLOUGHT_PERSISTENT_VOLUME: 'true', NEXT_PUBLIC_SITE_URL: '' });
  assert.notEqual(missing.status, 0);
  assert.match(missing.stderr + missing.stdout, /NEXT_PUBLIC_SITE_URL/);
  const insecure = runLaunchCheck({
    NODE_ENV: 'production',
    FLOUGHT_DATA_BACKEND: 'sqlite',
    FLOUGHT_PERSISTENT_VOLUME: 'true',
    NEXT_PUBLIC_SITE_URL: 'http://flought.test',
  });
  assert.notEqual(insecure.status, 0);
  assert.match(insecure.stderr + insecure.stdout, /https/i);
  const local = runLaunchCheck({
    NODE_ENV: 'production',
    FLOUGHT_DATA_BACKEND: 'sqlite',
    FLOUGHT_PERSISTENT_VOLUME: 'true',
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
  });
  assert.equal(local.status, 0, local.stderr || local.stdout);
});

test('launch-check rejects production sqlite without a persistent volume flag', () => {
  const failed = runLaunchCheck({
    NODE_ENV: 'production',
    FLOUGHT_DATA_BACKEND: 'sqlite',
    FLOUGHT_PERSISTENT_VOLUME: '',
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
  });
  assert.notEqual(failed.status, 0);
  assert.match(failed.stderr + failed.stdout, /FLOUGHT_PERSISTENT_VOLUME/);
  const ok = runLaunchCheck({
    NODE_ENV: 'production',
    FLOUGHT_DATA_BACKEND: 'sqlite',
    FLOUGHT_PERSISTENT_VOLUME: 'true',
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
  });
  assert.equal(ok.status, 0, ok.stderr || ok.stdout);
});
