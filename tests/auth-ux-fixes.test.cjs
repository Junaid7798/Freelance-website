const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

const ORIGIN = 'https://flought.test';
const sameOrigin = { Origin: ORIGIN, 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' };

// D1 ---------------------------------------------------------------------------------------------

test('sign-in aliases redirect temporarily to the account screen and sign-up aliases open sign-up mode', async () => {
  const config = loadTs('next.config.ts');
  const redirects = await config.default.redirects();
  const bySource = new Map(redirects.map(item => [item.source, item]));
  for (const source of ['/login', '/signin', '/sign-in', '/log-in']) {
    assert.deepEqual({ ...bySource.get(source) }, { source, destination: '/account', permanent: false }, source);
  }
  for (const source of ['/signup', '/sign-up']) {
    assert.deepEqual({ ...bySource.get(source) }, { source, destination: '/account?mode=sign-up&next=/studio', permanent: false }, source);
  }
  const page = fs.readFileSync('src/app/account/page.tsx', 'utf8');
  assert.match(page, /searchParams\.get\('mode'\) === 'sign-up'/);
  assert.match(page, /safeAuthReturn/);
});

// D2 ---------------------------------------------------------------------------------------------

test('password policy rejects short, personal, patterned and common passwords with specific messages', () => {
  const { passwordPolicyError } = loadTs('src/lib/auth/password.ts');
  const email = 'Creator.Name@example.com';
  assert.match(passwordPolicyError('12345678', email), /between 10 and 72/);
  assert.match(passwordPolicyError('a'.repeat(73), email), /between 10 and 72/);
  assert.match(passwordPolicyError('my-creator.name-pass', email), /email/);
  assert.match(passwordPolicyError('xxcreatorname99xx', email), /email/);
  assert.match(passwordPolicyError('creator.name@example.com', email), /email/);
  for (const weak of ['1234567890', 'aaaaaaaaaa', 'abcdefghij', 'qwertyuiop', '0987654321', 'abababababab', 'qwertyuiop1234']) {
    assert.match(passwordPolicyError(weak, 'someone@example.com'), /repeated or sequential/, weak);
  }
  for (const weak of ['password123', 'Password1234!', 'letmein12345', 'Welcome2026!!', 'iloveyou', 'Summer2026!']) {
    const result = weak.length < 10 ? 'between 10' : 'commonly used';
    assert.match(passwordPolicyError(weak, 'someone@example.com'), new RegExp(result), weak);
  }
  for (const fine of ['maple-orbit-lantern-42', 'correct horse battery staple', 'Tr0ub4dor&3-river']) {
    assert.equal(passwordPolicyError(fine, 'someone@example.com'), null, fine);
  }
  assert.equal(passwordPolicyError('maple-orbit-lantern-42'), null);
});

test('sign-in keeps the 8 character bound for older accounts while sign-up, reset and change apply the policy', () => {
  const password = loadTs('src/lib/auth/password.ts');
  assert.deepEqual({ ...password.readPasswordCredentials({ email: 'A@b.co', password: '12345678' }) }, { email: 'a@b.co', password: '12345678' });
  assert.throws(() => password.readNewPasswordCredentials({ email: 'a@b.co', password: '12345678' }), /between 10 and 72/);
  assert.throws(() => password.readNewPasswordCredentials({ email: 'a@b.co', password: '1234567890' }), /repeated or sequential/);
  assert.equal(password.readNewPasswordCredentials({ email: 'a@b.co', password: 'maple-orbit-lantern-42' }).password, 'maple-orbit-lantern-42');
  assert.throws(() => password.readPasswordUpdate({ password: 'Dragon123456', confirm: 'Dragon123456' }), /commonly used/);
  assert.throws(() => password.readPasswordUpdate({ password: 'janedoe-secret-9', confirm: 'janedoe-secret-9' }, 'janedoe@example.com'), /email/);
  assert.throws(() => password.readPasswordChange({ currentPassword: 'old-password-1', password: 'qwertyuiop', confirm: 'qwertyuiop' }), /repeated or sequential/);
  assert.equal(password.readPasswordChange({ currentPassword: 'old-password-1', password: 'maple-orbit-lantern-42', confirm: 'maple-orbit-lantern-42' }).password, 'maple-orbit-lantern-42');
});

test('sign-up rejects weak passwords before any rate limit or account lookup, with a 400', async () => {
  let limited = 0;
  let lookups = 0;
  const route = loadTs('src/app/api/auth/sign-up/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase' },
    '@/lib/server/limits': { assertAuthRateLimit: async () => { limited++; } },
    '@/lib/auth/readiness': { authSignupReady: () => true },
    '@/lib/auth/server': { privilegedDataClient: () => { lookups++; return {}; }, publicDataClient: () => ({}) },
  });
  for (const password of ['12345678', 'password123', 'person@example.com']) {
    const response = await route.POST(new Request(`${ORIGIN}/api/auth/sign-up`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ email: 'person@example.com', password }) }));
    assert.equal(response.status, 400, password);
    assert.match((await response.json()).error, /^Use a password/);
  }
  assert.equal(limited, 0);
  assert.equal(lookups, 0);
});

test('reset confirmation and password change refuse a password built from the account email', async () => {
  const recovery = { consumeRecoveryProof: async () => { throw new Error('proof must not be consumed'); }, sessionIdFromAccessToken: () => 'session', hasRecoveryProof: async () => false, clearRecoveryProof: async () => {} };
  const auth = { auth: {
    getSession: async () => ({ data: { session: { access_token: 'token' } } }),
    getUser: async () => ({ data: { user: { id: 'user-1', email: 'creator@example.com' } }, error: null }),
    signInWithPassword: async () => { throw new Error('current password must not be checked'); },
  } };
  const common = { '@/lib/server/config': { dataBackend: () => 'supabase' }, '@/lib/server/limits': { assertAuthRateLimit: async () => {} }, '@/lib/auth/recoveryProof': recovery };
  const confirm = loadTs('src/app/api/auth/reset/confirm/route.ts', { ...common, '@/lib/auth/server': { accountClient: async () => auth } });
  const reset = await confirm.POST(new Request(`${ORIGIN}/api/auth/reset/confirm`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ password: 'creator-2026-x', confirm: 'creator-2026-x' }) }));
  assert.equal(reset.status, 400);
  assert.match((await reset.json()).error, /email/);
  const change = loadTs('src/app/api/auth/password/change/route.ts', { ...common, '@/lib/auth/server': { accountClient: async () => auth, verifiedAccount: async () => ({ id: 'user-1', email: 'creator@example.com', confirmed: true, needsReverification: false }) } });
  const changed = await change.POST(new Request(`${ORIGIN}/api/auth/password/change`, { method: 'POST', headers: sameOrigin, body: JSON.stringify({ currentPassword: 'old-password-1', password: 'creator-2026-x', confirm: 'creator-2026-x' }) }));
  assert.equal(changed.status, 400);
  assert.match((await changed.json()).error, /email/);
});

// D3 ---------------------------------------------------------------------------------------------

function limitHarness() {
  const counts = new Map();
  const http = loadTs('src/lib/server/http.ts');
  const calls = [];
  const limits = { assertAuthRateLimit: async (key, limit, windowMs, message) => {
    calls.push({ key, limit, windowMs });
    const next = (counts.get(key) || 0) + 1;
    counts.set(key, next);
    if (next > limit) throw new http.HttpError(429, message, 900);
  } };
  const authLimits = loadTs('src/lib/auth/authLimits.ts', { '@/lib/server/limits': limits, '@/lib/server/http': http });
  const request = (address = '203.0.113.10') => new Request(`${ORIGIN}/api/auth/sign-in`, { headers: { 'x-forwarded-for': address } });
  return { authLimits, request, calls, counts };
}

test('sign-in attempts lock one email on one address, not the whole address or the other actions', async () => {
  const previous = process.env.TRUST_PROXY;
  process.env.TRUST_PROXY = 'true';
  try {
    const { authLimits, request } = limitHarness();
    for (let attempt = 0; attempt < 10; attempt++) await authLimits.assertSignInLimits(request(), 'target@example.com', 'Too many sign-in attempts.');
    await assert.rejects(authLimits.assertSignInLimits(request(), 'target@example.com', 'Too many sign-in attempts.'), error => error.status === 429 && error.retryAfterSeconds === 900);
    // Other emails from the same address, and the same email from another address, keep working.
    for (let index = 0; index < 20; index++) await authLimits.assertSignInLimits(request(), `person${index}@example.com`, 'Too many sign-in attempts.');
    await authLimits.assertSignInLimits(request('198.51.100.7'), 'target@example.com', 'Too many sign-in attempts.');
    // Recovery, resend and sign-up use separate buckets, so failed sign-ins never block them.
    await authLimits.assertAuthIpLimit(request(), 'reset', 'Too many reset attempts.');
    await authLimits.assertEmailSendLimit('reset', 'target@example.com', 'Too many reset attempts.');
    await authLimits.assertEmailSendLimit('resend', 'target@example.com', 'Too many sign-up attempts.');
  } finally {
    if (previous === undefined) delete process.env.TRUST_PROXY;
    else process.env.TRUST_PROXY = previous;
  }
});

test('the address bucket is generous, still finite, and an unknown address does not behave like one person', async () => {
  const previous = process.env.TRUST_PROXY;
  process.env.TRUST_PROXY = 'true';
  try {
    const { authLimits, request, calls } = limitHarness();
    await authLimits.assertSignInLimits(request(), 'a@example.com', 'm');
    const [ip, pair, email] = calls;
    assert.deepEqual([ip.limit, pair.limit, email.limit], [60, 10, 30]);
    assert.ok(ip.key.startsWith('auth-ip:signin:') && pair.key.startsWith('auth-pair:signin:') && email.key.startsWith('auth-email:signin:'));
    assert.ok(pair.key.includes('203.0.113.10') && pair.key.includes('a@example.com'));
    assert.ok(calls.every(call => call.windowMs === 15 * 60 * 1000));
    for (let index = 1; index < 60; index++) await authLimits.assertAuthIpLimit(request(), 'signin', 'm');
    await assert.rejects(authLimits.assertAuthIpLimit(request(), 'signin', 'm'), error => error.status === 429);
    delete process.env.TRUST_PROXY;
    calls.length = 0;
    await authLimits.assertAuthIpLimit(request(), 'signin', 'm');
    assert.equal(calls[0].limit, 600);
    assert.equal(calls[0].key, 'auth-ip:signin:local');
  } finally {
    if (previous === undefined) delete process.env.TRUST_PROXY;
    else process.env.TRUST_PROXY = previous;
  }
});

test('Retry-After reports the time left in the shared window and the UI turns it into a wait message', () => {
  const { secondsUntilWindowEnds } = loadTs('src/lib/server/rateLimitWindow.ts');
  const windowMs = 15 * 60 * 1000;
  assert.equal(secondsUntilWindowEnds(windowMs, windowMs * 10), 900);
  assert.equal(secondsUntilWindowEnds(windowMs, windowMs * 10 + 899_500), 1);
  assert.equal(secondsUntilWindowEnds(windowMs, windowMs * 10 + 300_000), 600);
  const { authRequestError, retryAfterSentence } = loadTs('src/lib/auth/clientErrors.ts');
  assert.equal(retryAfterSentence(30), 'Try again in less than a minute.');
  assert.equal(retryAfterSentence(60), 'Try again in about a minute.');
  assert.equal(retryAfterSentence(601), 'Try again in about 11 minutes.');
  const limited = authRequestError({ status: 429, headers: new Headers({ 'Retry-After': '840' }) }, { error: 'Too many sign-in attempts. Please wait a few minutes and try again.' }, 'x');
  assert.equal(limited.message, 'Too many sign-in attempts. Try again in about 14 minutes.');
  assert.equal(limited.retryAfterSeconds, 840);
  const plain = authRequestError({ status: 401, headers: new Headers() }, { error: 'That email or password does not match.' }, 'x');
  assert.equal(plain.message, 'That email or password does not match.');
  assert.equal(plain.status, 401);
});

test('every credential route uses action-scoped limits and the shared store still fails closed', () => {
  for (const [file, pattern] of [
    ['sign-in', /assertSignInLimits/], ['sign-up', /assertAuthIpLimit\(request, 'signup'/], ['resend', /assertAuthIpLimit\(request, 'resend'/],
    ['reset', /assertAuthIpLimit\(request, 'reset'/], ['reset/confirm', /assertAuthIpLimit\(request, 'reset-confirm'/],
    ['password/change', /assertAuthIpLimit\(request, 'password-change'/], ['confirm-email', /assertAuthIpLimit\(request, 'confirm'/],
  ]) {
    const source = fs.readFileSync(`src/app/api/auth/${file}/route.ts`, 'utf8');
    assert.match(source, pattern, file);
    assert.doesNotMatch(source, /'auth-ip:' \+ clientAddress/, file);
  }
  const limits = fs.readFileSync('src/lib/server/limits.ts', 'utf8');
  assert.match(limits, /throw new HttpError\(503, 'Authentication is temporarily unavailable/);
});

// D4 ---------------------------------------------------------------------------------------------

function callbackRoute(flow, exchange) {
  const calls = [];
  const route = loadTs('src/app/auth/callback/route.ts', {
    '@/lib/server/config': { dataBackend: () => 'supabase', siteOrigin: () => ORIGIN },
    '@/lib/auth/googleFlow': { consumeGoogleFlow: async () => flow, clearGoogleFlow: async () => {} },
    '@/lib/auth/redirects': { safeAuthReturn: value => typeof value === 'string' && value.startsWith('/') ? value : '/account' },
    '@/lib/auth/server': { accountClient: async () => ({ auth: { exchangeCodeForSession: exchange, signOut: async options => { calls.push(options.scope); return { error: null }; } } }) },
  });
  return { route, calls };
}

test('an invalid or expired email or OAuth code reports a bad link and never mentions Google without a Google flow', async () => {
  const failed = async () => ({ error: { message: 'invalid flow state' }, data: { session: null } });
  const { route } = callbackRoute(null, failed);
  for (const path of ['/auth/callback?code=bogus', '/auth/callback', '/auth/callback?error=access_denied&error_code=otp_expired']) {
    const response = await route.GET(new Request(ORIGIN + path));
    const location = response.headers.get('Location');
    assert.match(location, /authError=link-invalid/, path);
    assert.doesNotMatch(location, /google/i, path);
  }
  const googleFlow = { createdAt: 1, nonce: 'n', next: '/account' };
  const fromGoogle = callbackRoute(googleFlow, failed).route;
  assert.match((await fromGoogle.GET(new Request(ORIGIN + '/auth/callback?code=bogus'))).headers.get('Location'), /authError=google-unavailable/);
  assert.match((await fromGoogle.GET(new Request(ORIGIN + '/auth/callback?error=access_denied'))).headers.get('Location'), /authError=google-cancelled/);
});

test('the account screen words a bad link as invalid or expired and offers a new one', () => {
  const copy = loadTs('src/lib/auth/copy.ts');
  assert.match(copy.ACCOUNT_LINK_INVALID, /invalid or has expired/);
  assert.match(copy.ACCOUNT_LINK_INVALID, /Request a new one/);
  assert.doesNotMatch(copy.ACCOUNT_LINK_INVALID, /google/i);
  const hook = fs.readFileSync('src/components/account/useAccount.ts', 'utf8');
  assert.match(hook, /authError === 'link-invalid' \|\| authError === 'expired'/);
  assert.match(hook, /setHelp\('link'\)/);
});

// D5 / D6 ----------------------------------------------------------------------------------------

function accessMarkup(overrides) {
  const { AccountAccess } = loadTs('src/components/account/AccountAccess.tsx', {
    react: React,
    'next/link': ({ href, children }) => React.createElement('a', { href }, children),
    'next/image': ({ alt }) => React.createElement('img', { alt }),
  });
  const noop = () => {};
  const props = { mode: 'sign-in', email: '', password: '', pendingEmail: '', pendingEmailAction: '', error: '', notice: '', busy: false, googleEnabled: false, signupEnabled: true,
    next: '/account', help: '', sentAt: 0, onEmail: noop, onPassword: noop, onMode: noop, onSignIn: noop, onSignUp: noop, onReset: noop, onResend: async () => true, onResendEmail: async () => true, ...overrides };
  return renderToStaticMarkup(React.createElement(AccountAccess, props));
}

test('check-your-email screens say it once and show a resend cooldown with a polite sent message region', () => {
  for (const action of ['confirmation', 'recovery']) {
    const markup = accessMarkup({ mode: 'check-email', pendingEmail: 'person@example.com', pendingEmailAction: action, notice: 'Check your email for the next step.', sentAt: Date.now() });
    assert.equal((markup.match(/next step/gi) || []).length, 0, action);
    assert.equal((markup.match(/check your inbox/gi) || []).length, 0, action);
    assert.equal((markup.match(/check your email/gi) || []).length, 1, 'only the heading');
    assert.match(markup, /person@example\.com/);
    assert.match(markup, /<button[^>]*disabled=""[^>]*>Resend (reset )?email \(wait \d+s\)<\/button>/);
    assert.match(markup, /role="status" aria-live="polite" class="account-sent"/);
  }
  const ready = accessMarkup({ mode: 'check-email', pendingEmail: 'person@example.com', pendingEmailAction: 'confirmation', sentAt: Date.now() - 61_000 });
  assert.doesNotMatch(ready, /wait \d+s/);
  assert.doesNotMatch(ready, /<button[^>]*disabled=""[^>]*>Resend email/);
  const copy = loadTs('src/lib/auth/copy.ts');
  assert.equal(copy.ACCOUNT_RESEND_SENT, 'Sent. Check your inbox (and spam).');
  assert.equal(copy.ACCOUNT_RESEND_COOLDOWN_SECONDS, 60);
  assert.doesNotMatch(JSON.stringify(copy.ACCOUNT_CREATE_STEPS), /redeemed/);
});

test('a failed sign-in keeps a neutral unconfirmed-account hint with the resend action beside the error', () => {
  const error = 'That email or password does not match.';
  const markup = accessMarkup({ mode: 'sign-in', error, help: 'credentials' });
  assert.ok(markup.indexOf(error) < markup.indexOf('Just signed up? Open the confirmation email first, or request a new link below.'));
  assert.match(markup, /Send a new confirmation link/);
  assert.doesNotMatch(markup, /not confirmed|no account|doesn.t exist/i);
  assert.doesNotMatch(accessMarkup({ mode: 'sign-in', error: '', help: '' }), /Just signed up/);
  assert.match(accessMarkup({ mode: 'sign-in', error: 'That link is invalid or has expired.', help: 'link' }), /Send a new confirmation link/);
});

test('password fields offer an accessible show or hide control and sign-up asks for the new minimum', () => {
  const signUp = accessMarkup({ mode: 'sign-up' });
  assert.match(signUp, /minLength="10"/);
  assert.match(signUp, /aria-label="Show password" aria-pressed="false"/);
  assert.match(accessMarkup({ mode: 'sign-in' }), /minLength="8"/);
  assert.match(fs.readFileSync('src/app/account/reset/page.tsx', 'utf8'), /aria-pressed=\{showPassword\}/);
  assert.match(fs.readFileSync('src/components/studio/StudioStart.tsx', 'utf8'), /aria-label=\{showPassword \? 'Hide password' : 'Show password'\}/);
  const css = fs.readFileSync('src/components/account/account.css', 'utf8') + fs.readFileSync('src/components/studio/studio.css', 'utf8');
  assert.match(css, /\.account-password-toggle \{[^}]*min-height: 44px/);
  assert.match(css, /\.studio-start-toggle\{[^}]*min-height:44px/);
});

// D7 ---------------------------------------------------------------------------------------------

test('the signed-out Studio gate has a 44px brand link and a skip link without touching the signed-in toolbar', () => {
  const chrome = fs.readFileSync('src/components/studio/StudioPageChrome.tsx', 'utf8');
  assert.match(chrome, /href="#studio-start-content"/);
  assert.match(chrome, /id="studio-start-content" tabIndex=\{-1\}/);
  const css = fs.readFileSync('src/components/studio/studio.css', 'utf8');
  assert.match(css, /\.studio-start-shell \.studio-toolbar-brand>a\{[^}]*min-height:44px/);
  assert.match(css, /\.studio-skip-link:focus\{transform:none\}/);
  assert.doesNotMatch(css.replace(/\.studio-start-shell \.studio-toolbar-brand>a\{[^}]*\}/, ''), /^\.studio-toolbar-brand>a\{[^}]*min-height/m);
});

test('a new password equal to the current one is refused up front, and the provider same-password error is recognised', () => {
  const password = loadTs('src/lib/auth/password.ts');
  const body = { currentPassword: 'Flt-Same-Pw-42!x', password: 'Flt-Same-Pw-42!x', confirm: 'Flt-Same-Pw-42!x' };
  assert.throws(() => password.readPasswordChange(body, 'person@example.com'), /different from your current one/);
  assert.doesNotThrow(() => password.readPasswordChange({ ...body, password: 'Flt-Other-Pw-77!y', confirm: 'Flt-Other-Pw-77!y' }, 'person@example.com'));
  assert.equal(password.isSamePasswordError({ code: 'same_password' }), true);
  assert.equal(password.isSamePasswordError({ message: 'New password should be different from the old password.' }), true);
  assert.equal(password.isSamePasswordError({ code: 'weak_password' }), false);
  assert.equal(password.isSamePasswordError(null), false);
});

test('a refused checkout for an account that still needs its security upgrade points to the account page', () => {
  const source = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'src/components/studio/PlanCheckout.tsx'), 'utf8');
  assert.match(source, /response\.status === 403\) setNeedsSecuring\(true\)/);
  assert.match(source, /needsSecuring && <Link href="\/account">Open your account to secure it<\/Link>/);
});

test('a password the provider refuses reopens the single-use proof, while any other failure still spends it', () => {
  const password = loadTs('src/lib/auth/password.ts');
  assert.equal(password.isRejectedPasswordError({ code: 'same_password' }), true);
  assert.equal(password.isRejectedPasswordError({ code: 'weak_password' }), true);
  assert.equal(password.isRejectedPasswordError({ status: 422, code: 'password_too_short' }), true);
  assert.equal(password.isRejectedPasswordError({ status: 500, code: 'unexpected_failure' }), false);
  assert.equal(password.isRejectedPasswordError({ message: 'fetch failed' }), false);
  const route = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'src/app/api/auth/reset/confirm/route.ts'), 'utf8');
  assert.match(route, /advanceRecoveryProof\(challenge\.operation_id, 'issued'\)/);
  assert.match(route, /advanceRecoveryProof\(challenge\.operation_id, 'rotation_uncertain'\)/);
});

test('a paid page shows Pro as active with a Manage billing link to the account billing section', () => {
  const read = file => require('node:fs').readFileSync(require('node:path').join(__dirname, '..', file), 'utf8');
  const plan = read('src/components/studio/PlanCheckout.tsx');
  assert.match(plan, /body\.plan === 'pro'/);
  assert.match(plan, /Pro is active/);
  assert.match(plan, /<Link href="\/account#billing">Manage billing<\/Link>/);
  assert.match(read('src/components/account/BillingPanel.tsx'), /<section id="billing"/);
});

test('the Studio plan card states the price before checkout', () => {
  const source = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'src/components/studio/PlanCheckout.tsx'), 'utf8');
  assert.match(source, /Pro monthly: \$\{formatUsdCents\(PRICE_CENTS\.proMonthly\)\} a month/);
  assert.match(source, /Tax such as GST or VAT is added at checkout/);
});
