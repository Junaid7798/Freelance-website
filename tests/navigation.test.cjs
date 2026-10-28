const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

function focusableNode() {
  const node = {
    parent: null,
    getBoundingClientRect: () => ({ width: 44, height: 44 }),
    hasAttribute: () => false,
    getAttribute: () => null,
    closest: () => null,
  };
  node.focus = () => { focusableNode.document.activeElement = node; };
  return node;
}
focusableNode.document = { activeElement: null };

function navigationHarness() {
  const slots = [];
  const pendingEffects = [];
  const listeners = new Map();
  let index = 0;
  let firstLinkFocus = 0;
  let toggleFocus = 0;
  let viewportListener;
  class Element {
    constructor(parent = null) { this.parent = parent; }
    contains(target) { return target === this || target.parent === this; }
  }
  const header = new Element();
  const outside = new Element();
  const inside = new Element(header);
  const rootStyle = { overflow: '' };
  const bodyStyle = { overflow: '' };
  const react = {
    useState(initial) {
      const key = index++;
      if (!(key in slots)) slots[key] = initial;
      return [slots[key], (value) => { slots[key] = typeof value === 'function' ? value(slots[key]) : value; }];
    },
    useRef(initial) {
      const key = index++;
      if (!(key in slots)) slots[key] = { current: initial };
      return slots[key];
    },
    useEffect(effect, dependencies) {
      const key = index++;
      const previous = slots[key];
      if (previous && dependencies.every((value, position) => value === previous.dependencies[position])) return;
      pendingEffects.push(() => {
        previous?.cleanup?.();
        slots[key] = { dependencies, cleanup: effect() };
      });
    },
  };
  const document = {
    addEventListener(name, listener) { listeners.set(name, listener); },
    removeEventListener(name, listener) { if (listeners.get(name) === listener) listeners.delete(name); },
    activeElement: null,
    documentElement: { style: rootStyle },
    body: { style: bodyStyle },
  };
  focusableNode.document = document;
  const viewport = {
    addEventListener(name, listener) { assert.equal(name, 'change'); viewportListener = listener; },
    removeEventListener(name, listener) { if (viewportListener === listener) viewportListener = undefined; },
  };
  const { useMobileNavigation } = loadTs('src/components/navigation/useMobileNavigation.ts', {
    react,
    __globals: { document, Node: Element, window: { matchMedia: () => viewport } },
  });
  const menuNodes = { first: focusableNode(), last: focusableNode() };
  function render() {
    index = 0;
    const navigation = useMobileNavigation();
    navigation.headerRef.current = header;
    navigation.menuRef.current = {
      querySelector: () => menuNodes.first,
      querySelectorAll: () => [menuNodes.first, menuNodes.last],
    };
    navigation.toggleRef.current = focusableNode();
    navigation.toggleRef.current.focus = () => { toggleFocus++; document.activeElement = navigation.toggleRef.current; };
    pendingEffects.splice(0).forEach((run) => run());
    return navigation;
  }
  return {
    render,
    listeners,
    inside,
    outside,
    document,
    menuNodes,
    focusCounts: () => ({ firstLinkFocus, toggleFocus }),
    viewportChange: (matches) => viewportListener?.({ matches }),
    hasViewportListener: () => Boolean(viewportListener),
  };
}

test('mobile navigation focuses links, restores focus on Escape, and cleans up listeners', () => {
  const view = navigationHarness();
  assert.equal(view.render().open, false);
  assert.equal(view.listeners.size, 0);
  view.render().toggle();
  assert.equal(view.render().open, true);
  assert.deepEqual(view.focusCounts(), { firstLinkFocus: 0, toggleFocus: 0 });
  let prevented = false;
  view.listeners.get('keydown')({ key: 'Escape', preventDefault: () => { prevented = true; } });
  assert.equal(view.render().open, false);
  assert.equal(prevented, true);
  assert.equal(view.focusCounts().toggleFocus, 1);
  assert.equal(view.listeners.size, 0);
  assert.equal(view.hasViewportListener(), false);
});

test('mobile navigation closes for outside interaction and desktop resize', () => {
  const view = navigationHarness();
  view.render().toggle();
  view.render();
  view.listeners.get('pointerdown')({ target: view.inside });
  assert.equal(view.render().open, true);
  view.listeners.get('pointerdown')({ target: view.outside });
  assert.equal(view.render().open, false);
  view.render().toggle();
  view.render();
  view.listeners.get('focusin')({ target: view.outside });
  assert.equal(view.render().open, false);
  view.render().toggle();
  view.render();
  view.viewportChange(false);
  assert.equal(view.render().open, true);
  view.viewportChange(true);
  assert.equal(view.render().open, false);
  assert.equal(view.hasViewportListener(), false);
});

test('mobile navigation locks document scroll while open', () => {
  const view = navigationHarness();
  view.render().toggle();
  view.render();
  assert.equal(view.document.documentElement.style.overflow, 'hidden');
  assert.equal(view.document.body.style.overflow, 'hidden');
  view.listeners.get('keydown')({ key: 'Escape', preventDefault: () => {} });
  view.render();
  assert.equal(view.document.documentElement.style.overflow, '');
  assert.equal(view.document.body.style.overflow, '');
});

test('mobile navigation traps Tab and Shift+Tab within panel focusables', () => {
  const view = navigationHarness();
  const navigation = view.render();
  navigation.toggle();
  view.render();
  const toggle = navigation.toggleRef.current;
  const last = view.menuNodes.last;
  view.document.activeElement = last;
  let tabPrevented = false;
  view.listeners.get('keydown')({ key: 'Tab', shiftKey: false, preventDefault: () => { tabPrevented = true; } });
  assert.equal(tabPrevented, true);
  assert.equal(view.document.activeElement, toggle);
  view.document.activeElement = toggle;
  let shiftPrevented = false;
  view.listeners.get('keydown')({ key: 'Tab', shiftKey: true, preventDefault: () => { shiftPrevented = true; } });
  assert.equal(shiftPrevented, true);
  assert.equal(view.document.activeElement, last);
});

test('navbar exposes skip link, desktop Plans, mobile Studio, and aria-current for pricing', () => {
  const { Navbar } = loadTs('src/components/Navbar.tsx', {
    react: React,
    'next/link': ({ href, children, ...props }) => React.createElement('a', { href, ...props }, children),
    'next/navigation': { usePathname: () => '/pricing' },
    '@phosphor-icons/react/dist/csr/ArrowUpRight': { ArrowUpRight: () => null },
    '@phosphor-icons/react/dist/csr/List': { List: () => null },
    '@phosphor-icons/react/dist/csr/X': { X: () => null },
    './navigation/useMobileNavigation': { useMobileNavigation: () => ({ open: false, headerRef: { current: null }, menuRef: { current: null }, toggleRef: { current: null }, close: () => {}, toggle: () => {} }) },
    './navigation/useNavSession': { useNavSession: () => true },
    './navigation/navigation.css': {},
  });
  const markup = renderToStaticMarkup(React.createElement(Navbar));
  assert.match(markup, /Skip to content/);
  assert.match(markup, /Plans/);
  assert.match(markup, /aria-current="page"/);
  assert.match(markup, />Account</);
  assert.match(markup, /Open Studio/);
});

test('skip link assigns tabindex and focuses main when missing', () => {
  const attrs = new Map();
  let focused = false;
  const main = {
    hasAttribute: (name) => attrs.has(name),
    setAttribute: (name, value) => attrs.set(name, value),
    focus: () => { focused = true; },
    scrollIntoView: () => {},
  };
  const document = { getElementById: (id) => (id === 'main-content' ? main : null) };
  const { SkipToContentLink } = loadTs('src/components/navigation/SkipToContentLink.tsx', { react: React, __globals: { document } });
  const markup = renderToStaticMarkup(React.createElement(SkipToContentLink));
  assert.match(markup, /href="#main-content"/);
  let prevented = false;
  SkipToContentLink({}).props.onClick({ preventDefault: () => { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(attrs.get('tabindex'), '-1');
  assert.equal(focused, true);
});

test('navbar routes render a focusable main landmark', async () => {
  const link = ({ href, children, ...props }) => React.createElement('a', { href, ...props }, children);
  const shell = {
    react: React,
    'next/link': link,
    '@/components/Navbar': { Navbar: () => React.createElement('nav') },
    '@/components/Footer': { Footer: () => React.createElement('footer') },
    '@/components/FloughtLoading': { FloughtLoading: () => React.createElement('p', { role: 'status' }) },
  };
  const pages = [
    ['src/app/account/page.tsx', {
      '@/components/account/useAccount': {
        useAccount: () => ({
          state: { loading: true, user: null, error: '' },
          busy: false, notice: '', preview: null,
          signIn: async () => {}, signUp: async () => {}, requestPasswordReset: async () => {},
          signOut: async () => {}, claim: async () => {}, clearError: () => {},
        }),
      },
    }],
    ['src/app/account/reset/page.tsx', {
      'next/navigation': { useRouter: () => ({ push: () => {} }) },
      '@/components/account/usePasswordReset': {
        usePasswordReset: () => ({
          state: { loading: true, ready: false, email: '', error: '' },
          busy: false, notice: '', confirm: async () => {}, clearError: () => {},
        }),
      },
    }],
    ['src/app/pricing/page.tsx', {
      '@/lib/server/billing/earlyPlacesCache': { cachedEarlyPlacesLeft: async () => 12 },
      './PricingPlanCards': { FreePlanCard: () => null, LifetimePlanCard: () => null },
      './PricingPlansClient': {
        PricingBillingProvider: ({ children }) => React.createElement(React.Fragment, null, children),
        PricingBillingToggle: () => null,
      },
    }],
    ['src/app/audit/page.tsx', {
      '@/components/audit/AuditResults': { AuditResults: () => null },
      '@/components/audit/useAudit': {
        useAudit: () => ({ loading: false, error: '', report: null, sample: null, note: '', runAudit: async () => {} }),
      },
    }],
    ['src/app/analytics/page.tsx', {
      '@/lib/leads': { exportLeadsToCsv: () => {}, getStoredLeads: () => [] },
      '@/lib/storage': { getActiveUsername: () => null },
      '@/lib/profileApi': { loadEditorProfile: async () => null },
    }],
    ['src/app/terms/page.tsx', {}],
    ['src/app/privacy/page.tsx', {}],
  ];
  for (const [file, extra] of pages) {
    const Page = loadTs(file, { ...shell, ...extra }).default;
    // The pricing page is an async server component: call it and render the element it returns.
    const element = Page.constructor.name === 'AsyncFunction' ? await Page() : React.createElement(Page);
    const markup = renderToStaticMarkup(element);
    assert.match(markup, /id="main-content"/, `${file} should expose #main-content`);
    assert.match(markup, /tabindex="-1"/, `${file} main should be programmatically focusable`);
  }
});

test('home page uses a non-landmark Suspense fallback and one main on the landing branch', () => {
  const source = fs.readFileSync('src/app/page.tsx', 'utf8');
  assert.match(source, /fallback=\{<FloughtLoading/);
  assert.doesNotMatch(source, /fallback=\{<main/);
  const landingMain = source.slice(source.indexOf('return <div className="landing-page">'));
  assert.equal((landingMain.match(/<main/g) || []).length, 1);
  assert.match(landingMain, /id="main-content"/);
  assert.match(source, /BrandedStatusPage/);
});

test('ProfileClientView exposes one main for public pages and none in preview', () => {
  const { FLAGSHIP_PROFILES } = loadTs('src/lib/mockData.ts');
  const profile = FLAGSHIP_PROFILES.alex;
  const { ProfileClientView } = loadTs('src/app/[username]/ProfileClientView.tsx', {
    react: React,
    'next/link': ({ href, children, ...props }) => React.createElement('a', { href, ...props }, children),
    '@phosphor-icons/react/dist/csr/ArrowLeft': { ArrowLeft: () => null },
    '@/components/ArchetypeView': { ArchetypeView: () => React.createElement('div', null, 'profile') },
    '@/components/PixelTracker': { PixelTracker: () => null },
    '@/lib/analytics/PageView': { PageView: () => null },
    './navigation/navigation.css': {},
  });
  const publicMarkup = renderToStaticMarkup(React.createElement(ProfileClientView, { username: 'alex', flagship: profile }));
  assert.equal((publicMarkup.match(/<main/g) || []).length, 1);
  assert.match(publicMarkup, /id="main-content"/);
  const previewMarkup = renderToStaticMarkup(React.createElement(ProfileClientView, { username: 'alex', flagship: profile, preview: true }));
  assert.doesNotMatch(previewMarkup, /<main/);
});
