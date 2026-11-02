const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

const root = path.resolve(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');
const SLUGS = ['influencers', 'musicians', 'visual-makers'];

const audiences = loadTs('src/lib/audiences.ts');
const { TEMPLATES } = loadTs('src/lib/templates/catalog.ts');
const { PRICE_CENTS, formatUsdCents } = loadTs('src/lib/pricing/catalog.ts');

test('exactly three audience routes exist, each with its own static page', () => {
  assert.deepEqual([...audiences.AUDIENCE_SLUGS], SLUGS);
  assert.deepEqual(fs.readdirSync(path.join(root, 'src/app/for')).sort(), [...SLUGS].sort());
  for (const slug of SLUGS) {
    const page = read(`src/app/for/${slug}/page.tsx`);
    assert.match(page, new RegExp(`audienceMetadata\\('${slug}'\\)`));
    assert.match(page, new RegExp(`AUDIENCE_PAGES\\['${slug}'\\]`));
  }
  assert.equal(audiences.isAudienceSlug('everyone'), false);
});

test('audience pages are in the sitemap', async () => {
  const previous = process.env.NEXT_PUBLIC_SITE_URL;
  process.env.NEXT_PUBLIC_SITE_URL = 'https://flought.test';
  try {
    const sitemap = loadTs('src/app/sitemap.ts', {
      'next/server': { connection: async () => {} },
      '@/lib/server/profiles': { listPublishedHandles: async () => [] },
    });
    const urls = (await sitemap.default()).map((entry) => entry.url);
    for (const slug of SLUGS) assert.ok(urls.includes(`https://flought.test/for/${slug}`), slug);
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_SITE_URL; else process.env.NEXT_PUBLIC_SITE_URL = previous;
  }
});

test('each page has its own metadata and canonical URL', () => {
  const previous = process.env.NEXT_PUBLIC_SITE_URL;
  process.env.NEXT_PUBLIC_SITE_URL = 'https://flought.test';
  try {
    const { audienceMetadata } = loadTs('src/lib/audienceMetadata.ts');
    const titles = new Set();
    for (const slug of SLUGS) {
      const metadata = audienceMetadata(slug);
      assert.equal(metadata.alternates.canonical, `/for/${slug}`);
      assert.ok(metadata.description.length > 80 && metadata.description.length < 300);
      assert.equal(metadata.robots, undefined);
      titles.add(metadata.title);
    }
    assert.equal(titles.size, 3);
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_SITE_URL; else process.env.NEXT_PUBLIC_SITE_URL = previous;
  }
});

test('page content names real templates and a complete structure', () => {
  const ids = new Set(TEMPLATES.map((template) => template.id));
  const { WAITLIST_AUDIENCES } = loadTs('src/lib/waitlist.ts');
  const headlines = new Set();
  for (const slug of SLUGS) {
    const page = audiences.AUDIENCE_PAGES[slug];
    assert.equal(page.slug, slug);
    assert.ok(WAITLIST_AUDIENCES.includes(page.slug), 'the waitlist tag is the slug');
    assert.ok(page.templates.length >= 2 && page.templates.length <= 4);
    for (const entry of page.templates) assert.ok(ids.has(entry.id), `${slug}: ${entry.id}`);
    assert.ok(page.templates.some((entry) => entry.id === page.primary));
    assert.equal(page.things.length, 3);
    assert.ok(page.faq.length >= 5 && page.faq.length <= 6);
    assert.match(page.importBody, /Linktree/);
    headlines.add(page.headline.join(' '));
  }
  assert.equal(headlines.size, 3);
  assert.deepEqual([...audiences.AUDIENCE_PAGES.musicians.templates.map((entry) => entry.id)], ['sound', 'press', 'relay']);
  assert.deepEqual([...audiences.AUDIENCE_PAGES['visual-makers'].templates.map((entry) => entry.id)], ['frame', 'canvas', 'motion']);
  assert.equal(audiences.audienceStudioHref('musicians', 'sound'), '/studio?new=1&template=sound&audience=musicians');
});

test('audience sources avoid unsupported offers and fabricated customer proof', () => {
  const files = ['src/lib/audiences.ts', 'src/lib/audienceMetadata.ts', 'src/components/audience/AudiencePage.tsx', 'src/components/audience/WaitlistForm.tsx',
    'src/components/audience/TemplatePreviewButton.tsx', 'src/components/audience/audience.css', ...SLUGS.map((slug) => `src/app/for/${slug}/page.tsx`)];
  for (const file of files) {
    const source = read(file);
    assert.doesNotMatch(source, /lifetime|pre-?sale|founding member|testimonial/i, file);
    assert.doesNotMatch(source, /\b\d[\d,]*\s*(creators|users|customers|artists)\b/i, `${file} states a count`);
  }
});

test('prices come from the pricing catalog, never from the page source', () => {
  for (const file of ['src/lib/audiences.ts', 'src/components/audience/AudiencePage.tsx']) {
    assert.doesNotMatch(read(file), /\$\d/, `${file} hard-codes a price`);
  }
  assert.match(read('src/components/audience/AudiencePage.tsx'), /formatUsdCents\(PRICE_CENTS\.proMonthly\)/);
});

function withDefault(component) { component.default = component; return component; }

function render(slug, offer = { checkoutOpen: false, analyticsAvailable: false, freeLinkLimit: 15, freeSubscriberLimit: 25 }) {
  const mocks = {
    'next/image': withDefault((props) => React.createElement('img', { src: props.src, alt: props.alt, width: props.width, height: props.height })),
    'next/link': withDefault((props) => React.createElement('a', { href: props.href, className: props.className, 'aria-label': props['aria-label'] }, props.children)),
    '@/components/Navbar': { Navbar: () => React.createElement('nav') },
    '@/components/Footer': { Footer: () => React.createElement('footer') },
    '@/lib/server/publicOffer': { getPublicOffer: () => offer },
    '@/components/audience/TemplatePreviewButton': { TemplatePreviewButton: (props) => React.createElement('button', { type: 'button', 'data-template': props.templateId }, 'Scroll the live page') },
    './TemplatePreviewButton': { TemplatePreviewButton: (props) => React.createElement('button', { type: 'button', 'data-template': props.templateId }, 'Scroll the live page') },
  };
  const { AudiencePage } = loadTs('src/components/audience/AudiencePage.tsx', mocks);
  return renderToStaticMarkup(React.createElement(AudiencePage, { content: audiences.AUDIENCE_PAGES[slug] }));
}

function planSection(html) {
  return html.slice(html.indexOf('id="plans"'), html.indexOf('id="faq"'));
}

test('the rendered pages carry catalog prices, real template captures, a tagged CTA and an accessible waitlist form', () => {
  for (const slug of SLUGS) {
    const html = render(slug);
    const page = audiences.AUDIENCE_PAGES[slug];
    assert.equal((html.match(/<h1/g) ?? []).length, 1);
    assert.ok(html.includes(page.headline[0]));
    assert.ok(html.includes(formatUsdCents(PRICE_CENTS.proMonthly)));
    assert.ok(html.includes(formatUsdCents(PRICE_CENTS.proAnnual)));
    for (const entry of page.templates) {
      assert.ok(html.includes(`/templates/${entry.id}.webp`), `${slug} shows the ${entry.id} capture`);
      assert.ok(html.includes(`href="/studio?new=1&amp;template=${entry.id}&amp;audience=${slug}"`), `${slug} links ${entry.id} with the audience tag`);
    }
    assert.ok(html.includes(`href="/studio?new=1&amp;template=${page.primary}&amp;audience=${slug}"`));
    const form = /<form[^>]*>/.exec(html)[0];
    assert.match(form, /method="post"/);
    assert.match(form, /action="\/api\/waitlist"/);
    assert.match(html, new RegExp(`name="audience"[^>]*value="${slug}"|value="${slug}"[^>]*name="audience"`));
    assert.match(html, /<label[^>]*for="[^"]+-email"[^>]*>Your email/);
    assert.match(html, /<label[^>]*for="[^"]+-handle"/);
    assert.match(html, /role="status"[^>]*aria-live="polite"|aria-live="polite"[^>]*role="status"/);
    assert.match(html, /id="waitlist-joined"/);
    assert.match(html, /id="waitlist-problem-taken"/);
    assert.match(html, /Linktree/);
    assert.match(html, /application\/ld\+json/);
  }
});

test('audience plan section reflects checkout, current limits and analytics availability', () => {
  const offline = render('influencers', { checkoutOpen: false, analyticsAvailable: false, freeLinkLimit: 15, freeSubscriberLimit: 25 });
  const offlinePlan = planSection(offline);
  assert.match(offlinePlan, /Free pages are available now with up to 15 links and 25 subscribers/);
  assert.match(offlinePlan, /All 20 templates and customization/);
  assert.match(offlinePlan, /Pro tools and paid checkout are coming soon/);
  assert.doesNotMatch(offlinePlan, /14-day trial|Traffic analytics|Custom domain/);
  for (const slug of SLUGS) {
    const html = render(slug, { checkoutOpen: false, analyticsAvailable: false, freeLinkLimit: 15, freeSubscriberLimit: 25 });
    assert.match(html, /Start on Free with up to 15 links and 25 subscribers/);
    assert.doesNotMatch(html, /14 days of Pro|14-day trial|Try Pro for 14 days|Custom domain/);
  }

  const onlineWithoutAnalytics = render('musicians', { checkoutOpen: true, analyticsAvailable: false, freeLinkLimit: 5, freeSubscriberLimit: 5 });
  const onlinePlanWithoutAnalytics = planSection(onlineWithoutAnalytics);
  assert.match(onlinePlanWithoutAnalytics, /Try Pro for 14 days/);
  assert.match(onlinePlanWithoutAnalytics, /After the trial, a page without Pro includes up to 5 links and 5 subscribers/);
  assert.doesNotMatch(onlinePlanWithoutAnalytics, /Traffic analytics|Custom domain/);

  const onlineWithAnalytics = render('visual-makers', { checkoutOpen: true, analyticsAvailable: true, freeLinkLimit: 5, freeSubscriberLimit: 5 });
  const onlinePlanWithAnalytics = planSection(onlineWithAnalytics);
  assert.match(onlinePlanWithAnalytics, /Traffic analytics/);
  assert.doesNotMatch(onlinePlanWithAnalytics, /Custom domain/);
});

test('the homepage bundle does not import the audience pages', () => {
  for (const file of fs.readdirSync(path.join(root, 'src/components/landing')).filter((name) => name.endsWith('.tsx'))) {
    assert.doesNotMatch(read(`src/components/landing/${file}`), /audiences|components\/audience/, file);
  }
  assert.doesNotMatch(read('src/app/page.tsx'), /audiences|components\/audience/);
  assert.doesNotMatch(read('src/components/Navbar.tsx'), /audiences/);
});
