const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

test('shared account copy matches instant sign-up expectations', () => {
  const copy = loadTs('src/lib/auth/copy.ts');
  assert.match(copy.ACCOUNT_INSTANT_SIGNUP, /Nothing is sent to your inbox/i);
  assert.match(copy.ACCOUNT_FORGOT_PROMPT, /Forgot password/i);
  assert.match(copy.ACCOUNT_RESET_REQUEST_SUCCESS, /If that email has an account/i);
  assert.ok(copy.ACCOUNT_CREATE_STEPS.length >= 3);
  assert.match(copy.ACCOUNT_CREATE_STEPS[2][0], /Choose a starting page/i);
});

test('account page supports sign-in and sign-up modes with page-level error alert', () => {
  const source = fs.readFileSync('src/app/account/page.tsx', 'utf8');
  assert.match(source, /signUp/);
  assert.match(source, /Create account/);
  assert.match(source, /forgot-password/);
  assert.match(source, /aria-live="polite"/);
  assert.match(source, /account-page-error/);
  assert.match(source, /role="alert"/);
  assert.match(source, /id="main-content"/);
  assert.doesNotMatch(source, /Confirm your email before saving/);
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
    '@/components/Navbar': { Navbar: () => React.createElement('nav') },
    '@/components/Footer': { Footer: () => React.createElement('footer') },
    '@/components/FloughtLoading': { FloughtLoading: () => React.createElement('p') },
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
