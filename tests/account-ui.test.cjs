const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

test('shared account copy matches instant sign-up expectations', () => {
  const copy = loadTs('src/lib/auth/copy.ts');
  assert.match(copy.ACCOUNT_CHECK_EMAIL, /check your email/i);
  assert.match(copy.ACCOUNT_FORGOT_PROMPT, /Forgot password/i);
  assert.match(copy.ACCOUNT_RESET_REQUEST_SUCCESS, /If that email has an account/i);
  assert.ok(copy.ACCOUNT_CREATE_STEPS.length >= 3);
  assert.match(copy.ACCOUNT_CREATE_STEPS[1][0], /Confirm your email/i);
});

test('account UI keeps accessible credential modes and approved return context', () => {
  const source = fs.readFileSync('src/app/account/page.tsx', 'utf8');
  const access = fs.readFileSync('src/components/account/AccountAccess.tsx', 'utf8');
  assert.match(source, /safeAuthReturn/);
  assert.match(source, /AccountAccess/);
  assert.match(access, /forgot-password/);
  assert.match(access, /aria-live="polite"/);
  assert.match(access, /role="alert"/);
  assert.match(access, /current-password/);
  assert.match(access, /new-password/);
  assert.match(source, /id="main-content"/);
  assert.doesNotMatch(access, /15 minutes|sign-in link/);
});

test('account hook treats accepted signup as check-email and supports scoped sign-out', () => {
  const source = fs.readFileSync('src/components/account/useAccount.ts', 'utf8');
  assert.match(source, /result\.status !== 202/);
  assert.match(source, /\/api\/auth\/resend/);
  assert.match(source, /scope = 'local'/);
  assert.match(source, /scope === 'global'/);
  assert.match(source, /accessAllowed: value\.accessAllowed/);
  assert.match(source, /needsReverification: value\.needsReverification/);
  assert.match(source, /body\.signupEnabled === true/);
  assert.match(source, /requestPasswordReset: \(email, secureAccount = false\)/);
  assert.match(source, /secureAccount \? \{ secureAccount: true \}/);
  assert.match(source, /window\.location\.assign\(safeReturn\)/);
});

test('account creation follows server readiness and legacy recovery stays bound to the current email', () => {
  const access = fs.readFileSync('src/components/account/AccountAccess.tsx', 'utf8');
  const page = fs.readFileSync('src/app/account/page.tsx', 'utf8');
  const settings = fs.readFileSync('src/components/account/AccountSettings.tsx', 'utf8');
  assert.match(access, /!props\.signupEnabled/);
  assert.match(access, /New account creation is temporarily unavailable/);
  assert.match(access, /readOnly=\{props\.mode === 'legacy-upgrade'\}/);
  assert.match(page, /setEmail\(accountUser\.email\)/);
  assert.match(page, /requestPasswordReset\(email, mode === 'legacy-upgrade'\)/);
  assert.match(settings, /Confirm your email and choose a new password\. Your pages and current subscription stay available\./);
});

test('email confirmation keeps token hashes inert until an explicit POST', () => {
  const source = fs.readFileSync('src/app/account/confirm/page.tsx', 'utf8');
  assert.match(source, /type !== 'signup' && type !== 'magiclink' && type !== 'email' && type !== 'recovery'/);
  assert.match(source, /fetch\('\/api\/auth\/confirm-email', \{ method: 'POST'/);
  assert.match(source, /window\.location\.assign\(safeAuthReturn\(result\.next\)\)/);
  assert.doesNotMatch(source, /fetch\([^\n]*method: 'GET'[^\n]*token_hash/);
});

test('confirmation screen accepts each supported token purpose without redeeming it on render', () => {
  let search = '';
  let requests = 0;
  const pageModule = loadTs('src/app/account/confirm/page.tsx', {
    react: { ...React, useSyncExternalStore: (_subscribe, read) => read() },
    'next/link': ({ href, children }) => React.createElement('a', { href }, children),
    '@/components/brand/BrandIdentity': { BrandIdentity: () => React.createElement('span') },
    __globals: {
      window: { location: { get search() { return search; } } },
      fetch: async () => { requests++; throw new Error('Render must not redeem a token'); },
    },
  });
  const Page = pageModule.default;
  for (const purpose of ['signup', 'magiclink', 'email', 'recovery']) {
    search = `?token_hash=opaque&type=${purpose}&next=%2Fstudio`;
    const markup = renderToStaticMarkup(React.createElement(Page));
    assert.doesNotMatch(markup, /This email link is incomplete/, purpose);
    assert.match(markup, /<button[^>]*class="account-primary"/, purpose);
  }
  for (const invalid of ['?token_hash=opaque&type=invite', '?type=email']) {
    search = invalid;
    const markup = renderToStaticMarkup(React.createElement(Page));
    assert.match(markup, /This email link is incomplete/);
    assert.doesNotMatch(markup, /<button/);
  }
  assert.equal(requests, 0);
});

test('FloughtLoading exposes status semantics without a main landmark', () => {
  const source = fs.readFileSync('src/components/FloughtLoading.tsx', 'utf8');
  assert.match(source, /role="status"/);
  assert.doesNotMatch(source, /<main/);
});

test('public routes with Navbar expose a skip-link target', () => {
  const routes = [
    'src/app/page.tsx',
    'src/app/account/page.tsx',
    'src/app/account/reset/page.tsx',
    'src/app/pricing/page.tsx',
    'src/app/analytics/page.tsx',
    'src/app/audit/page.tsx',
    'src/components/BrandedStatusPage.tsx',
    'src/app/[username]/ProfileClientView.tsx',
  ];
  for (const file of routes) {
    const source = fs.readFileSync(file, 'utf8');
    assert.match(source, /id="main-content"/, `${file} should define #main-content`);
  }
  const profilePage = fs.readFileSync('src/app/[username]/page.tsx', 'utf8');
  assert.doesNotMatch(profilePage, /fallback=\{<main/);
});

test('mobile drawer lists primary navigation before account actions', () => {
  const source = fs.readFileSync('src/components/Navbar.tsx', 'utf8');
  const mobileBlock = source.slice(source.indexOf('flought-nav-mobile'), source.indexOf('</nav>', source.indexOf('flought-nav-mobile')));
  const primaryIndex = mobileBlock.indexOf('primaryLinks.map');
  const accountIndex = mobileBlock.indexOf('{accountLabel}');
  assert.ok(primaryIndex >= 0 && accountIndex > primaryIndex, 'primary links should precede account link in mobile drawer');
});

test('account reset page exposes password autofill and alert semantics in rendered markup', () => {
  let mode = 'ready';
  const pageModule = loadTs('src/app/account/reset/page.tsx', {
    react: React,
    'next/link': ({ href, children }) => React.createElement('a', { href }, children),
    'next/navigation': { useRouter: () => ({ push: () => {} }) },
    '@/components/brand/BrandIdentity': { BrandIdentity: () => React.createElement('span') },
    '@/components/account/AccountProductCanvas': { AccountProductCanvas: () => React.createElement('aside') },
    '@/components/account/usePasswordReset': {
      usePasswordReset: () => ({
        state: mode === 'ready'
          ? { loading: false, ready: true, email: 'creator@example.com', error: '' }
          : { loading: false, ready: false, email: '', error: '' },
        busy: false,
        notice: '',
        confirm: async () => {},
        clearError: () => {},
      }),
    },
  });
  const Page = pageModule.default || pageModule;
  const readyMarkup = renderToStaticMarkup(React.createElement(Page));
  assert.match(readyMarkup, /autoComplete="new-password"/);
  assert.match(readyMarkup, /id="reset-password"/);
  mode = 'expired';
  const expiredMarkup = renderToStaticMarkup(React.createElement(Page));
  assert.match(expiredMarkup, /role="alert"/);
});

test('profile not-found prefills Studio handle query when available', () => {
  const source = fs.readFileSync('src/app/[username]/ProfileNotFoundActions.tsx', 'utf8');
  assert.match(source, /normalizeHandle/);
  assert.match(source, /studio\?new=1&handle=/);
  const { ProfileNotFoundActions } = loadTs('src/app/[username]/ProfileNotFoundActions.tsx', {
    react: React,
    'next/link': ({ href, children }) => React.createElement('a', { href }, children),
    'next/navigation': { useParams: () => ({ username: 'Valid-Handle_1' }) },
  });
  const markup = renderToStaticMarkup(React.createElement(ProfileNotFoundActions));
  assert.match(markup, /handle=valid-handle_1/);
});

test('profile not-found omits handle query for invalid or reserved handles', () => {
  const { ProfileNotFoundActions } = loadTs('src/app/[username]/ProfileNotFoundActions.tsx', {
    react: React,
    'next/link': ({ href, children }) => React.createElement('a', { href }, children),
    'next/navigation': { useParams: () => ({ username: '!!!' }) },
  });
  const invalidMarkup = renderToStaticMarkup(React.createElement(ProfileNotFoundActions));
  assert.match(invalidMarkup, /href="\/studio\?new=1"/);
  assert.doesNotMatch(invalidMarkup, /handle=/);
  const reserved = loadTs('src/app/[username]/ProfileNotFoundActions.tsx', {
    react: React,
    'next/link': ({ href, children }) => React.createElement('a', { href }, children),
    'next/navigation': { useParams: () => ({ username: 'api' }) },
  }).ProfileNotFoundActions;
  const reservedMarkup = renderToStaticMarkup(React.createElement(reserved));
  assert.match(reservedMarkup, /href="\/studio\?new=1"/);
  assert.doesNotMatch(reservedMarkup, /handle=/);
});
