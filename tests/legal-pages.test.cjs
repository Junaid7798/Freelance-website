const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

const CLOSED = { checkoutOpen: false, analyticsAvailable: false, freeLinkLimit: 15, freeSubscriberLimit: 25 };
const OPEN = { checkoutOpen: true, analyticsAvailable: true, freeLinkLimit: 5, freeSubscriberLimit: 5 };

const PAGES = [
  {
    route: '/terms', file: 'src/app/terms/page.tsx', title: 'Terms of service',
    headings: ['Who can use Flought', 'Accounts and security', 'Acceptable use', 'Your content', 'Your responsibilities as a creator',
      'Copyright complaints and repeat infringers', 'Flought materials and trademarks', 'Third-party links, products and services',
      'Plans, trial and billing', 'Cancellation and refunds', 'When Pro ends', 'Availability and changes to the service',
      'Suspension and termination', 'Exporting and deleting your data', 'Disclaimers', 'Limitation of liability', 'Indemnity',
      'Governing law and disputes', 'Changes to these terms', 'General', 'Contact'],
    phrases: [/at least 18/, /merchant of record/, /Severability/, /Entire agreement/, /FTC/, /renew automatically/, /30 days before that renewal/],
  },
  {
    route: '/privacy', file: 'src/app/privacy/page.tsx', title: 'Privacy policy',
    headings: ['Who we are', 'Personal data we collect', 'Visitors and subscribers on creators’ pages', 'Why we use data and our legal bases',
      'Cookies, local storage and analytics', 'Service providers we share data with', 'International transfers', 'How long we keep data',
      'Security', 'Children', 'Your rights', 'How to exercise your rights', 'Notice for California and other US states',
      'Do Not Track and Global Privacy Control', 'If something goes wrong', 'Changes to this policy', 'Contact'],
    phrases: [/Supabase/, /Vercel/, /Cloudflare/, /Resend/, /Dodo Payments/, /do not sell personal information/, /creator is the controller/, /processor/,
      /portability/i, /data protection authority/, /done by us on request/],
  },
  {
    route: '/privacy/cookies', file: 'src/app/privacy/cookies/page.tsx', title: 'Cookies and storage',
    headings: ['In short', 'Cookies Flought sets', 'Local and session storage', 'Pixels added by creators', 'Your choices', 'Contact'],
    phrases: [/flought_owner/, /flought_google_flow/, /flought_recovery_proof/, /sb-/, /flought_profiles/, /flought_starter_handoff/, /does not set advertising cookies/],
  },
  {
    route: '/terms/refunds', file: 'src/app/terms/refunds/page.tsx', title: 'Refund and cancellation policy',
    headings: ['Cancelling Pro', 'Refunds within 30 days', 'What a refund changes', 'Special cases', 'Chargebacks and disputes', 'If Flought closes or changes', 'Your legal rights', 'How to ask'],
    phrases: [/Charged twice/, /Pro did not appear/, /Trial/, /Gift codes/, /Taxes/, /two clicks/, /until the end of the period you have paid for/],
  },
  {
    route: '/terms/acceptable-use', file: 'src/app/terms/acceptable-use/page.tsx', title: 'Acceptable use policy',
    headings: ['Illegal content and activity', 'Hate, harassment and violence', 'Malware, phishing and security abuse', 'Spam and manipulation',
      'Adult content', 'Intellectual property', 'Impersonation and deception', 'Affiliate, sponsored and product links',
      'Prohibited goods and services', 'Reporting a page', 'How we enforce'],
    phrases: [],
  },
  {
    route: '/terms/copyright', file: 'src/app/terms/copyright/page.tsx', title: 'Copyright and DMCA policy',
    headings: ['Filing a copyright notice', 'What happens next', 'Filing a counter-notice', 'Repeat infringers', 'Where to send notices'],
    phrases: [/penalty of perjury/, /512/],
  },
];

function shellMocks(offer) {
  return {
    react: React,
    'next/link': ({ href, children, ...props }) => React.createElement('a', { href, ...props }, children),
    '@/components/Navbar': { Navbar: () => React.createElement('nav') },
    '@/components/Footer': { Footer: () => React.createElement('footer') },
    '@/lib/server/publicOffer': { getPublicOffer: () => offer },
  };
}

function render(file, offer) {
  const loaded = loadTs(path.join(root, file), shellMocks(offer));
  return { markup: renderToStaticMarkup(React.createElement(loaded.default)), metadata: loaded.metadata };
}

function text(markup) {
  return markup.replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, '\'').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
}

test('each legal page exists and is linked from the footer and the sitemap', async () => {
  const footer = read('src/components/Footer.tsx');
  const previous = process.env.NEXT_PUBLIC_SITE_URL;
  process.env.NEXT_PUBLIC_SITE_URL = 'https://flought.test';
  try {
    const sitemap = loadTs(path.join(root, 'src/app/sitemap.ts'), {
      'next/server': { connection: async () => {} },
      '@/lib/server/profiles': { listPublishedHandles: async () => [] },
    });
    const urls = (await sitemap.default()).map((entry) => entry.url);
    for (const page of PAGES) {
      assert.ok(fs.existsSync(path.join(root, page.file)), page.file);
      assert.ok(footer.includes(`href="${page.route}"`), `footer links ${page.route}`);
      assert.ok(urls.includes('https://flought.test' + page.route), `sitemap lists ${page.route}`);
    }
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_SITE_URL; else process.env.NEXT_PUBLIC_SITE_URL = previous;
  }
});

test('legal pages are nested under reserved routes so they never shadow a creator handle', () => {
  const { isReservedHandle } = loadTs(path.join(root, 'src/lib/handles.ts'));
  for (const page of PAGES) assert.ok(isReservedHandle(page.route.split('/')[1]), page.route);
});

test('legal pages render their essential sections, the contact route and cross-links', () => {
  const routes = PAGES.map((page) => page.route);
  for (const offer of [CLOSED, OPEN]) {
    for (const page of PAGES) {
      const { markup } = render(page.file, offer);
      const plain = text(markup);
      assert.match(markup, /id="main-content"/, page.route);
      assert.match(markup, /<h1>/, page.route);
      assert.ok(plain.includes(page.title), `${page.route} title`);
      const h2s = [...markup.matchAll(/<h2[^>]*>([^<]*)<\/h2>/g)].map((match) => text(match[1]).trim());
      for (const heading of page.headings) assert.ok(h2s.includes(heading), `${page.route} is missing heading "${heading}"`);
      for (const phrase of page.phrases) assert.match(plain, phrase, `${page.route} ${phrase}`);
      assert.match(markup, /href="tel:\+917770067030"/, `${page.route} contact link`);
      assert.ok(plain.includes('+91 77700 67030'), `${page.route} contact number`);
      assert.match(markup, /href="mailto:support@flought\.com"/, `${page.route} support email link`);
      assert.match(plain, /Last updated \d{1,2} [A-Z][a-z]+ \d{4}/, `${page.route} last updated`);
      for (const route of routes) assert.ok(markup.includes(`href="${route}"`), `${page.route} legal nav links ${route}`);
      assert.match(markup, new RegExp(`href="${page.route}" aria-current="page"`), `${page.route} marks itself current`);
    }
  }
});

test('no placeholder, draft or reviewed-by-counsel wording is rendered', () => {
  for (const offer of [CLOSED, OPEN]) {
    for (const page of PAGES) {
      const plain = text(render(page.file, offer).markup);
      assert.doesNotMatch(plain, /lorem|ipsum|TODO|TBD|FIXME|XXX|\[[A-Z _]+\]|placeholder|example\.com|REPORT_ADDRESS/i, page.route);
      assert.doesNotMatch(plain, /pending legal review|draft terms|draft notice/i, page.route);
      assert.doesNotMatch(plain, /(reviewed|approved|drafted) by (a |our )?(lawyer|counsel|attorney|solicitor)/i, page.route);
      assert.doesNotMatch(plain, /custom[- ]domain|own domain|lifetime|founder/i, page.route);
      assert.doesNotMatch(plain.replace(/support@flought\.com/g, ''), /@(mail\.)?flought\.com/, `${page.route} must not show an unmonitored address (only support@flought.com receives mail)`);
    }
  }
});

test('refund, trial and shutdown promises agree with the pricing page', () => {
  const pricing = read('src/app/pricing/page.tsx');
  assert.match(pricing, /within 30 days of any payment/);
  assert.match(pricing, /14 days/);
  for (const offer of [CLOSED, OPEN]) {
    for (const page of PAGES) {
      const plain = text(render(page.file, offer).markup);
      for (const match of plain.matchAll(/refund[^.]*?within (\d+) days/gi)) assert.equal(match[1], '30', `${page.route}: ${match[0]}`);
      for (const match of plain.matchAll(/(\d+)[- ]day(?:s)? (?:Pro )?trial/gi)) assert.equal(match[1], '14', `${page.route}: ${match[0]}`);
      for (const match of plain.matchAll(/(\d+) days(?:'|’)? notice/gi)) assert.equal(match[1], '90', `${page.route}: ${match[0]}`);
      for (const match of plain.matchAll(/(\d+) days before an annual plan renews/g)) assert.equal(match[1], '7', page.route);
      assert.doesNotMatch(plain, /no refunds?|non-refundable subscription|refunds? (are|is) not available/i, page.route);
    }
  }
  const terms = text(render('src/app/terms/page.tsx', OPEN).markup);
  assert.match(terms, /within 30 days of any payment, including a renewal/);
  assert.match(terms, /14-day Pro trial with no card/);
  assert.match(terms, /at least 90 days' notice/);
  assert.match(terms, /\$6 monthly or \$48 yearly/);
  assert.match(terms, /early annual price is \$36/);
  const refunds = text(render('src/app/terms/refunds/page.tsx', OPEN).markup);
  assert.match(refunds, /within 30 days of any payment, including a renewal/);
  assert.match(refunds, /14-day Pro trial needs no card/);
  assert.match(refunds, /at least 90 days' notice/);
});

test('trial-dependent terms follow the public offer', () => {
  const closed = text(render('src/app/terms/page.tsx', CLOSED).markup);
  const open = text(render('src/app/terms/page.tsx', OPEN).markup);
  assert.match(closed, /Pro tools and paid checkout are coming soon/);
  assert.doesNotMatch(closed, /Your first publish starts a 14-day Pro trial/);
  assert.match(open, /Your first publish starts a 14-day Pro trial/);
  assert.match(open, /up to 5 links/);
  assert.match(closed, /up to 15 links/);
});

test('each legal page sets a title, a description and a canonical URL', () => {
  for (const page of PAGES) {
    const { metadata } = render(page.file, CLOSED);
    assert.equal(metadata.title, page.title, page.route);
    assert.ok(typeof metadata.description === 'string' && metadata.description.length >= 60 && metadata.description.length <= 200, `${page.route} description`);
    assert.equal(metadata.alternates?.canonical, page.route, `${page.route} canonical`);
    assert.notEqual(metadata.robots?.index, false, `${page.route} must stay indexable`);
  }
});

test('web vitals accept every legal page route so visitors do not trigger failed beacons', () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'src/lib/server/analytics/vitals.ts'), 'utf8');
  for (const route of ['/terms/refunds', '/terms/acceptable-use', '/terms/copyright', '/privacy/cookies']) assert.ok(source.includes(`'${route}'`), route);
});

test('the operator, venue and DMCA position are stated and no owner placeholder is left in rendered text', () => {
  const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
  const chrome = read('src/components/legal/LegalPage.tsx');
  assert.match(chrome, /LEGAL_OPERATOR_NAME = 'ZK Enterprises'/);
  assert.match(chrome, /LEGAL_VENUE = 'Aurangabad, Maharashtra, India'/);
  assert.match(read('src/app/terms/page.tsx'), /courts at \{LEGAL_VENUE\}/);
  assert.match(read('src/app/privacy/page.tsx'), /operated by <LegalOperator \/>/);
  assert.match(read('src/app/terms/copyright/page.tsx'), /have not registered a designated agent/);
});
