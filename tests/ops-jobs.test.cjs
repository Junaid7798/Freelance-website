const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { createServer } = require('node:http');
const path = require('node:path');

const secret = 'b'.repeat(40);
const repoRoot = path.join(__dirname, '..');
const localEnv = { NO_PROXY: '127.0.0.1,localhost', no_proxy: '127.0.0.1,localhost' };

function runScript(scriptName, args, env) {
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';
    const child = spawn(process.execPath, [path.join(repoRoot, 'scripts', scriptName), ...args], {
      cwd: repoRoot,
      env: { ...process.env, ...localEnv, ...env },
    });
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.on('error', reject);
    child.on('close', (status) => resolve({ status, stdout, stderr }));
  });
}

function listen(server) {
  return new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
}

function respondJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}

test('run-jobs dry-run never calls the network or requires secrets', async () => {
  const result = await runScript('run-jobs.mjs', ['--dry-run', '--base-url', 'http://127.0.0.1:9', '--job', 'all'], {
    BILLING_RECONCILE_SECRET: '',
    MAIL_JOB_SECRET: '',
  });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /"dryRun":true/);
  assert.doesNotMatch(result.stdout + result.stderr, /b{40}/);
});

test('run-jobs exits 2 when scheduler secret is missing', async () => {
  const result = await runScript('run-jobs.mjs', ['--base-url', 'http://127.0.0.1:9', '--job', 'reconcile'], {
    BILLING_RECONCILE_SECRET: '',
  });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /BILLING_RECONCILE_SECRET/);
});

test('run-jobs rejects insecure non-local base URLs', async () => {
  const result = await runScript('run-jobs.mjs', ['--dry-run', '--base-url', 'http://example.com', '--job', 'mail'], {
    MAIL_JOB_SECRET: secret,
  });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /https/);
});

test('run-jobs exits non-zero when reconcile reports attentionRequired', async () => {
  const server = createServer((req, res) => {
    req.resume();
    if (req.url === '/api/billing/reconcile' && req.method === 'POST') {
      respondJson(res, 503, { attentionRequired: true, health: { deadEvents: 1 } });
      return;
    }
    res.writeHead(404).end();
  });
  await listen(server);
  const port = server.address().port;
  try {
    const result = await runScript('run-jobs.mjs', ['--base-url', `http://127.0.0.1:${port}`, '--job', 'reconcile'], {
      BILLING_RECONCILE_SECRET: secret,
    });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /"attentionRequired":true/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('check-readiness reports the builder schema version and --require-builder-schema needs version 2', async () => {
  let version = 1;
  const server = createServer((req, res) => {
    req.resume();
    respondJson(res, 200, { status: 'ready', checks: { database: true, billingConfig: true, mailConfig: true, builderLayout: true, builderSchemaVersion: version } });
  });
  await listen(server);
  const args = extra => ['--base-url', `http://127.0.0.1:${server.address().port}`, ...extra];
  try {
    const plain = await runScript('check-readiness.mjs', args([]), { HEALTH_READINESS_SECRET: secret });
    assert.equal(plain.status, 0);
    assert.match(plain.stdout, /"builderSchemaVersion":1/);
    assert.equal((await runScript('check-readiness.mjs', args(['--require-builder-schema']), { HEALTH_READINESS_SECRET: secret })).status, 1);
    version = 2;
    assert.equal((await runScript('check-readiness.mjs', args(['--require-builder-schema']), { HEALTH_READINESS_SECRET: secret })).status, 0);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('check-readiness exits zero only when ready', async () => {
  const server = createServer((req, res) => {
    req.resume();
    if (req.url === '/api/health/ready') {
      respondJson(res, 200, { status: 'ready', checks: { database: true, billingConfig: true, mailConfig: true } });
      return;
    }
    res.writeHead(404).end();
  });
  await listen(server);
  const port = server.address().port;
  try {
    const result = await runScript('check-readiness.mjs', ['--base-url', `http://127.0.0.1:${port}`], {
      HEALTH_READINESS_SECRET: secret,
    });
    assert.equal(result.status, 0);
    assert.match(result.stdout, /"ok":true/);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
