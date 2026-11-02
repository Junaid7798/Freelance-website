const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('example imagery is disclosed as illustrative and possibly AI-generated where previews appear', () => {
  const note = /Example photos and people (?:in these previews )?are illustrative and may be AI-generated; your page shows only what you add\./;
  assert.match(read('src/components/templates/TemplateLibrary.tsx'), note);
  assert.match(read('src/components/landing/TemplatePreviewDialog.tsx'), note);
  assert.match(read('src/app/terms/page.tsx'), /may be created with AI tools/);
});

test('pricing links to the refund policy and Terms beside the refund promise', () => {
  const pricing = read('src/app/pricing/page.tsx');
  assert.match(pricing, /Refunds are available within 30 days of any payment[^]*href="\/terms\/refunds"[^]*href="\/terms"/);
});

test('the footer offers a Contact mailto link', () => {
  assert.match(read('src/components/Footer.tsx'), /<a href="mailto:support@flought\.com">Contact<\/a>/);
});

test('trial and card wording agree across pricing and the Studio plan section', () => {
  const plan = read('src/components/studio/PlanCheckout.tsx');
  assert.match(plan, /Your 14-day trial needs no card\. A card is only asked for when you choose a plan\./);
  assert.doesNotMatch(plan, /A card is charged when you continue to checkout/);
  assert.match(read('src/app/pricing/page.tsx'), /try Pro for 14 days with no card/);
});

test('post-trial copy says a page without Pro rather than naming a Free plan', () => {
  const layout = read('src/app/pricing/layout.tsx');
  assert.match(layout, /A page without Pro includes up to \$\{offer\.freeLinkLimit\} links\./);
  assert.doesNotMatch(layout, /Free includes|Choose Free/);
  assert.match(read('src/components/audience/AudiencePage.tsx'), /After the trial, a page without Pro includes up to/);
  assert.doesNotMatch(read('src/components/audience/AudiencePage.tsx'), /After the trial, Free includes/);
});
