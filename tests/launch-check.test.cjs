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
