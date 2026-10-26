const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
function Anchor({ href, children, className }) { return React.createElement('a', { href, className }, children); }

test('the initial gallery graph excludes full fixtures and motion has static mobile and reduced-motion alternatives', () => {
  const gallery = fs.readFileSync('src/components/landing/StyleGallery.tsx', 'utf8');
  assert.doesNotMatch(gallery, /ArchetypeView|templates\/model|landing\/examples|profileDraftStorage|commitExampleDraft/);
  const dialog = fs.readFileSync('src/components/landing/TemplatePreviewDialog.tsx', 'utf8');
  assert.match(dialog, /lazy\(\(\) => import\('\.\/GalleryPreview'\)/);
  const css = fs.readFileSync('src/components/landing/hero.css', 'utf8');
  assert.match(css, /prefers-reduced-motion: no-preference/);
  assert.match(css, /hero-entrance 600ms/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.doesNotMatch(css, /infinite|animation-timeline|scroll-timeline/);
});

test('homepage plan teaser uses catalog prices and keeps unavailable checkout closed', () => {
  let offer = { checkoutOpen: false, analyticsAvailable: false, freeLinkLimit: 15, freeSubscriberLimit: 25 };
  const { PlansAndQuestions } = loadTs('src/components/landing/PlansAndQuestions.tsx', {
    'next/link': Anchor,
    '@/lib/server/publicOffer': { getPublicOffer: () => offer },
  });
  let html = renderToStaticMarkup(PlansAndQuestions());
  assert.match(html, />\$6<span> \/ month/);
  assert.match(html, /\$48 per year/);
  assert.match(html, /Paid checkout is not open yet/);
  assert.match(html, /Free pages are available now/);
  assert.match(html, /15 links/);
  assert.match(html, /25 subscribers/);
  assert.match(html, /All 18 templates and customization/);
  assert.match(html, /See plans and availability/);
  assert.doesNotMatch(html, /14 days|trial/i);
  assert.match(html, /Free pages are available now/);
  assert.doesNotMatch(html, /lifetime|founder|Full subscriber list and CSV export/i);
  assert.match(html, /Linktree/);
  assert.match(html, /href="\/pricing"/);
  assert.doesNotMatch(html, /checkout\/|Buy now|Upgrade now/);
  assert.equal((html.match(/<details>/g) || []).length, 5);
  offer = { checkoutOpen: true, analyticsAvailable: false, freeLinkLimit: 5, freeSubscriberLimit: 5 };
  html = renderToStaticMarkup(PlansAndQuestions());
  assert.match(html, /14 days/);
  assert.match(html, /5 links/);
  assert.match(html, /5 subscribers/);
  assert.match(html, /Keep your chosen template and appearance/);
  assert.doesNotMatch(html, /All 18 templates and customization/);
  assert.doesNotMatch(html, /Traffic analytics/);
});
