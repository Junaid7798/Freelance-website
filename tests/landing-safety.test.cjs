const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
function Anchor({ href, children, className }) { return React.createElement('a', { href, className }, children); }

test('the initial gallery graph excludes full fixtures and motion has static mobile and reduced-motion alternatives', () => {
  const gallery = fs.readFileSync('src/components/templates/TemplateLibrary.tsx', 'utf8');
  assert.doesNotMatch(gallery, /ArchetypeView|templates\/model|landing\/examples|profileDraftStorage|commitExampleDraft/);
  const dialog = fs.readFileSync('src/components/landing/TemplatePreviewDialog.tsx', 'utf8');
  assert.match(dialog, /lazy\(\(\) => import\('\.\/GalleryPreview'\)/);
  const css = fs.readFileSync('src/components/landing/hero.css', 'utf8');
  assert.match(css, /prefers-reduced-motion:no-preference/);
  assert.match(css, /hero-rise 700ms/);
  assert.doesNotMatch(css, /infinite|animation-timeline|scroll-timeline/);
});

test('homepage plan teaser repeats /pricing: catalog prices, the early line and the real template count, with no free-plan card', async () => {
  let offer = { checkoutOpen: false, analyticsAvailable: false, freeLinkLimit: 15, freeSubscriberLimit: 25 };
  let early = null;
  const { PlansAndQuestions } = loadTs('src/components/landing/PlansAndQuestions.tsx', {
    'next/link': Anchor,
    '@/lib/server/publicOffer': { getPublicOffer: () => offer },
    '@/lib/server/billing/earlyPlacesCache': { cachedEarlyPlacesLeft: async () => early },
  });
  const { TEMPLATES } = loadTs('src/lib/templates/catalog.ts');
  const render = async () => renderToStaticMarkup(await PlansAndQuestions());
  let html = await render();
  assert.match(html, />\$48<span> \/ year/);
  assert.match(html, /Or \$6 a month/);
  assert.match(html, /Paid checkout is not open yet/);
  assert.match(html, /Free pages are available now/);
  assert.match(html, /15 links/);
  assert.match(html, /25 subscribers/);
  assert.match(html, new RegExp(`All ${TEMPLATES.length} templates and customization`));
  assert.doesNotMatch(html, /All 18|Twenty/);
  assert.match(html, /See plans and availability/);
  assert.doesNotMatch(html, /14 days|trial|\$36/i);
  assert.doesNotMatch(html, /lifetime|founder|Full subscriber list and CSV export/i);
  assert.doesNotMatch(html, /\$0/, 'no free-plan price card');
  assert.match(html, /Linktree/);
  assert.match(html, /href="\/pricing"/);
  assert.doesNotMatch(html, /checkout\/|Buy now|Upgrade now/);
  assert.equal((html.match(/<details>/g) || []).length, 5);

  offer = { checkoutOpen: true, analyticsAvailable: false, freeLinkLimit: 5, freeSubscriberLimit: 5 };
  early = 37;
  html = await render();
  assert.match(html, />\$36<span> \/ year/);
  assert.match(html, /Early-customer price: 37 of 100 places left\. \$48 a year after that\./);
  assert.match(html, /14-day trial/);
  assert.match(html, /14 days/);
  assert.match(html, /5 links/);
  assert.match(html, /5 subscribers/);
  assert.match(html, /Keep your chosen template and appearance/);
  assert.doesNotMatch(html, /All \d+ templates and customization/);
  assert.doesNotMatch(html, /Traffic analytics|\$0/);
  assert.doesNotMatch(html, /Free (includes|remains|keeps)/, 'the open offer never promises a permanent Free plan');
  early = 0;
  html = await render();
  assert.match(html, />\$48<span> \/ year/);
  assert.doesNotMatch(html, /\$36|places left/);
  early = null;
  html = await render();
  assert.match(html, />\$48<span> \/ year/);
  assert.match(html, /first 100 annual customers/);
  assert.doesNotMatch(html, /\d+ of 100/);
});

test('plan wording lives in one place and no page hard-codes the template count', () => {
  const { TEMPLATES } = loadTs('src/lib/templates/catalog.ts');
  assert.equal(TEMPLATES.length, 20);
  for (const file of ['src/components/landing/PlansAndQuestions.tsx', 'src/components/templates/TemplateLibrary.tsx', 'src/app/pricing/PricingPlanCards.tsx', 'src/app/pricing/PricingPlansClient.tsx', 'src/components/audience/AudiencePage.tsx']) {
    assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /\b(All 18|18 templates|Twenty|twenty)\b/, file);
  }
  for (const file of ['src/components/landing/PlansAndQuestions.tsx', 'src/app/pricing/PricingPlanCards.tsx', 'src/app/pricing/PricingPlansClient.tsx']) {
    assert.match(fs.readFileSync(file, 'utf8'), /@\/lib\/pricing\/offerCopy/, file);
  }
});

test('the plan block says "available now" once and the Linktree importer is the last row of the questions list', async () => {
  const { PlansAndQuestions } = loadTs('src/components/landing/PlansAndQuestions.tsx', {
    'next/link': Anchor,
    './ImportIsland': { ImportIsland: () => React.createElement('div', { className: 'import-island' }) },
    '@/lib/server/publicOffer': { getPublicOffer: () => ({ checkoutOpen: false, analyticsAvailable: false, freeLinkLimit: 15, freeSubscriberLimit: 25 }) },
    '@/lib/server/billing/earlyPlacesCache': { cachedEarlyPlacesLeft: async () => null },
  });
  const html = renderToStaticMarkup(await PlansAndQuestions());
  assert.doesNotMatch(html, /plan-kicker|landing-plan-note/);
  assert.doesNotMatch(html, /Free is available now\./);
  assert.match(html, /Free, available now/);
  const faq = html.slice(html.indexOf('class="landing-faq"'));
  assert.ok(faq.indexOf('id="import"') > faq.lastIndexOf('<details><summary>'), 'the importer sits under the last question, in the same column');
  assert.doesNotMatch(html, /landing-import landing-container/);
  const css = fs.readFileSync('src/components/landing/landing-plans.css', 'utf8');
  assert.match(css, /\.landing-plan-grid\{[^}]*align-items:stretch/);
  assert.doesNotMatch(css, /\.landing-plans\{[^}]*border-top/);
});
