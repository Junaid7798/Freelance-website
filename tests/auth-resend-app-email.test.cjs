const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

const ORIGIN = 'https://flought.test';
const sameOrigin = { Origin: ORIGIN, 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' };

function harness(routePath, state, options = {}) {
  const calls = [];
  const route = loadTs(routePath, {
    '@/lib/server/config': { dataBackend: () => 'supabase', siteOrigin: () => ORIGIN },
    '@/lib/server/limits': { assertAuthRateLimit: async () => {} },
    '@/lib/auth/readiness': { authSignupReady: () => true },
    '@/lib/auth/redirects': { safeAuthReturn: value => typeof value === 'string' ? value : '/account' },
    '@/lib/urlSafety': { publicSiteOrigin: () => ORIGIN },
    '@/lib/server/mail/send': { sendResend: async message => { calls.push(['mail', message]); return 'sent'; } },
    '@/lib/auth/server': {
      publicDataClient: () => ({ auth: { resend: async input => { calls.push(['resend', input]); return { error: null }; } } }),
      privilegedDataClient: () => ({
        rpc: async () => ({ data: state, error: null }),
        auth: { admin: { generateLink: async input => {
          calls.push(['generate', input]);
          if (options.generateError) return { data: null, error: options.generateError };
          return { data: { user: { id: 'user-1' }, properties: { hashed_token: 'hashed-abc', action_link: 'https://project.supabase.co/auth/v1/verify?token=raw', verification_type: options.verificationType || input.type } }, error: null };
        } } },
      }),
    },
  });
  return { route, calls };
}

const resendRequest = (body = {}) => new Request(`${ORIGIN}/api/auth/resend`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ email: 'Person@Example.com', next: '/studio', ...body }) });
const signUpRequest = () => new Request(`${ORIGIN}/api/auth/sign-up`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ email: 'Person@Example.com', password: 'maple-orbit-lantern-42', next: '/studio' }) });
const surfaces = [
  ['resend', 'src/app/api/auth/resend/route.ts', resendRequest],
  ['sign-up', 'src/app/api/auth/sign-up/route.ts', signUpRequest],
];

for (const [name, routePath, makeRequest] of surfaces) {
  test(`${name} for an unconfirmed account sends the app's own confirm link, never Supabase's email`, async () => {
    const { route, calls } = harness(routePath, 'unconfirmed');
    const response = await route.POST(makeRequest());
    assert.equal(response.status, 202);
    assert.equal(calls.some(call => call[0] === 'resend'), false);
    const generate = calls.find(call => call[0] === 'generate')[1];
    assert.equal(generate.type, 'magiclink');
    assert.equal(generate.email, 'person@example.com');
    const mails = calls.filter(call => call[0] === 'mail');
    assert.equal(mails.length, 1);
    const message = mails[0][1];
    assert.equal(message.to, 'person@example.com');
    for (const body of [message.text, message.html]) {
      assert.doesNotMatch(body, /supabase\.co/);
      assert.doesNotMatch(body, /auth\/v1\/verify/);
    }
    const link = new URL(/https:\/\/flought\.test\/account\/confirm\?[^\s"<]+/.exec(message.text)[0]);
    assert.equal(link.origin, ORIGIN);
    assert.equal(link.pathname, '/account/confirm');
    assert.equal(link.searchParams.get('token_hash'), 'hashed-abc');
    assert.equal(link.searchParams.get('type'), 'magiclink');
    assert.equal(link.searchParams.get('next'), '/studio');
    assert.equal(message.idempotencyKey, 'auth-signup:user-1:hashed-abc');
    assert.match(message.subject, /Confirm your Flought account/);
  });

  test(`${name} for an unconfirmed account accepts a signup-typed token and never emits another type`, async () => {
    const signup = harness(routePath, 'unconfirmed', { verificationType: 'signup' });
    await signup.route.POST(makeRequest());
    const mail = signup.calls.find(call => call[0] === 'mail')[1];
    assert.equal(new URL(/https:\/\/flought\.test\/account\/confirm\?[^\s"<]+/.exec(mail.text)[0]).searchParams.get('type'), 'signup');
    for (const bad of ['recovery', 'invite', 'email_change_current', undefined]) {
      const refused = harness(routePath, 'unconfirmed', { verificationType: bad === undefined ? 'unset' : bad });
      const response = await refused.route.POST(makeRequest());
      assert.equal(response.status, 202, String(bad));
      assert.equal(refused.calls.some(call => call[0] === 'mail'), false, String(bad));
      assert.equal(refused.calls.some(call => call[0] === 'resend'), false, String(bad));
    }
  });

  test(`${name} keeps the neutral response when the link cannot be generated and logs only code and status`, async () => {
    const logs = [];
    const original = console.error;
    console.error = line => logs.push(line);
    try {
      const { route, calls } = harness(routePath, 'unconfirmed', { generateError: { code: 'over_email_send_rate_limit', status: 429, message: 'person@example.com secret' } });
      const response = await route.POST(makeRequest());
      assert.equal(response.status, 202);
      assert.match((await response.json()).message, /Check your email/);
      assert.equal(calls.some(call => call[0] === 'mail' || call[0] === 'resend'), false);
    } finally { console.error = original; }
    assert.equal(logs.length, 1);
    assert.match(logs[0], /"code":"over_email_send_rate_limit"/);
    assert.match(logs[0], /"status":429/);
    assert.doesNotMatch(logs[0], /person@example\.com|secret/);
  });

  test(`${name} for a confirmed account still sends only the sign-in reminder`, async () => {
    const { route, calls } = harness(routePath, 'confirmed');
    const response = await route.POST(makeRequest());
    assert.equal(response.status, 202);
    assert.equal(calls.some(call => call[0] === 'generate' || call[0] === 'resend'), false);
    const mail = calls.find(call => call[0] === 'mail')[1];
    assert.match(mail.subject, /Sign in to Flought/);
    assert.match(mail.idempotencyKey, /^auth-signin-reminder:person@example\.com:/);
    assert.doesNotMatch(mail.text, /token_hash/);
  });
}

test('sign-up for a new account still generates a signup link with the password and sends the signup email', async () => {
  const { route, calls } = harness('src/app/api/auth/sign-up/route.ts', 'new');
  const response = await route.POST(signUpRequest());
  assert.equal(response.status, 202);
  const generate = calls.find(call => call[0] === 'generate')[1];
  assert.equal(generate.type, 'signup');
  assert.equal(generate.password, 'maple-orbit-lantern-42');
  assert.equal(calls.some(call => call[0] === 'resend'), false);
  const mail = calls.find(call => call[0] === 'mail')[1];
  const link = new URL(/https:\/\/flought\.test\/account\/confirm\?[^\s"<]+/.exec(mail.text)[0]);
  assert.equal(link.searchParams.get('type'), 'signup');
  assert.equal(link.searchParams.get('token_hash'), 'hashed-abc');
  assert.equal(mail.idempotencyKey, 'auth-signup:user-1:hashed-abc');
});

test('resend for a new address sends nothing and generates nothing', async () => {
  const { route, calls } = harness('src/app/api/auth/resend/route.ts', 'new');
  const response = await route.POST(resendRequest());
  assert.equal(response.status, 202);
  assert.deepEqual(calls, []);
});

// Confirm endpoint ------------------------------------------------------------------------------

function confirmRoute(options = {}) {
  const calls = [];
  const route = loadTs('src/app/api/auth/confirm-email/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase' },
    '@/lib/server/limits': { assertAuthRateLimit: async () => {} },
    '@/lib/auth/redirects': { safeAuthReturn: value => value === '/studio' ? value : '/account' },
    '@/lib/auth/trustServer': { accountRequiresUpgrade: async () => Boolean(options.upgrade) },
    '@/lib/auth/recoveryProof': { issueRecoveryProof: async () => {}, sessionIdFromAccessToken: () => '11111111-1111-4111-8111-111111111111' },
    '@/lib/auth/server': {
      accountClient: async () => ({ auth: {
        verifyOtp: async input => { calls.push(['verify', input.type]); return { data: { session: { user: { id: 'u1', email: 'person@example.com', email_confirmed_at: '2026-10-31T00:00:00.000Z', app_metadata: options.metadata || {} }, access_token: 'x' } }, error: null }; },
        signOut: async input => { calls.push(['signout', input.scope]); return { error: null }; },
      } }),
      privilegedDataClient: () => ({ auth: { admin: {
        getUserById: async () => ({ data: { user: { id: 'u1', email: 'person@example.com', app_metadata: options.metadata || {} } }, error: null }),
        updateUserById: async (_id, update) => { calls.push(['metadata', update.app_metadata.flought_auth]); return { error: null }; },
      } } }),
    },
  });
  return { route, calls };
}
const confirmRequest = type => new Request(`${ORIGIN}/api/auth/confirm-email`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ token_hash: 'hashed-abc', type, next: '/studio' }) });

test('confirm endpoint allow-lists token types and rejects unknown ones before any verification', async () => {
  const { route, calls } = confirmRoute();
  for (const type of ['invite', 'email_change', 'sms', 'magic', 'MAGICLINK', '', 7, null]) {
    const response = await route.POST(confirmRequest(type));
    assert.equal(response.status, 400, String(type));
  }
  assert.equal(calls.length, 0);
});

test('a magiclink token confirms an unconfirmed account through the same strict proof as signup', async () => {
  for (const type of ['signup', 'magiclink']) {
    const { route, calls } = confirmRoute();
    const response = await route.POST(confirmRequest(type));
    assert.equal(response.status, 200, type);
    assert.deepEqual(await response.json(), { success: true, next: '/studio' });
    assert.deepEqual(calls[0], ['verify', type]);
    const proof = calls.find(call => call[0] === 'metadata')[1];
    assert.equal(proof.version, 1);
    assert.equal(proof.verified_email, 'person@example.com');
    assert.equal(proof.credential_secured, true);
    assert.equal(proof.needs_reverification, false);
  }
});

test('a magiclink token never signs in an account that is already verified', async () => {
  const verified = { flought_auth: { version: 1, legacy_access: false, verified_email: 'person@example.com', verified_at: '2026-10-01T00:00:00.000Z', credential_secured: true, needs_reverification: false } };
  const { route, calls } = confirmRoute({ metadata: verified });
  const response = await route.POST(confirmRequest('magiclink'));
  assert.equal(response.status, 400);
  assert.deepEqual(calls, [['verify', 'magiclink'], ['signout', 'local']]);
});

test('a magiclink token for a pre-cutover account is signed out for password recovery like a signup token', async () => {
  const { route, calls } = confirmRoute({ upgrade: true });
  const response = await route.POST(confirmRequest('magiclink'));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { success: true, next: '/account', needsReverification: true });
  assert.deepEqual(calls, [['verify', 'magiclink'], ['signout', 'local']]);
});

test('the confirm page and callback keep magiclink tokens inert until an explicit click', () => {
  const fs = require('node:fs');
  const page = fs.readFileSync('src/app/account/confirm/page.tsx', 'utf8');
  assert.match(page, /type !== 'magiclink'/);
  assert.doesNotMatch(page, /useEffect/);
  const callback = fs.readFileSync('src/app/auth/callback/route.ts', 'utf8');
  assert.match(callback, /\['signup', 'magiclink', 'email', 'recovery'\]\.includes/);
});
