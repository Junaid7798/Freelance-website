const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

const { PRICE_CENTS, EARLY_CUSTOMER_CAP, PRICING_CATALOG, formatUsdCents } = loadTs('src/lib/pricing/catalog.ts');

function harness() {
  const values = [];
  let stateIndex = 0;
  const hooks = { ...React, useState(initial) {
    const index = stateIndex++;
    if (!(index in values)) values[index] = initial;
    return [values[index], (value) => { values[index] = typeof value === 'function' ? value(values[index]) : value; }];
  } };
  const icon = { Check: (props) => React.createElement('svg', props) };
  const mocks = {
    react: hooks,
    'next/link': Object.assign((props) => React.createElement('a', props), {}),
    '@phosphor-icons/react/dist/ssr/Check': icon,
    '@phosphor-icons/react/dist/csr/Check': icon,
  };
  mocks['next/link'].default = mocks['next/link'];
  const { PricingBillingProvider, PricingBillingToggle } = loadTs('src/app/pricing/PricingPlansClient.tsx', mocks);
  const cards = loadTs('src/app/pricing/PricingPlanCards.tsx', mocks);
  return {
    cards,
    markup({ checkoutOpen = false, earlyRemaining = null } = {}) {
      stateIndex = 0;
      return renderToStaticMarkup(React.createElement(PricingBillingProvider, {
        proMonthlyPrice: formatUsdCents(PRICE_CENTS.proMonthly),
        proAnnualPrice: formatUsdCents(PRICE_CENTS.proAnnual),
        earlyAnnualPrice: formatUsdCents(PRICE_CENTS.proAnnualEarly),
        earlyCap: EARLY_CUSTOMER_CAP,
        earlyRemaining,
        proFeatures: PRICING_CATALOG.proAnnual.features.filter(feature => feature !== 'Traffic analytics'),
        checkoutOpen,
        afterTrial: React.createElement(cards.AfterTrialCard, { templateCount: 20, offer: { checkoutOpen, analyticsAvailable: false, freeLinkLimit: checkoutOpen ? 5 : 15, freeSubscriberLimit: checkoutOpen ? 5 : 25 } }),
        header: React.createElement(PricingBillingToggle),
      }));
    },
    setBillingCycle(cycle) { values[0] = cycle; },
  };
}

test('pricing shows current Free and upcoming Pro without a lifetime or founder offer', () => {
  const { markup, cards } = harness();
  assert.equal(cards.FreePlanCard, undefined);
  assert.equal(cards.LifetimePlanCard, undefined);
  const html = markup();
  assert.match(html, /\$48/);
  assert.doesNotMatch(html, /Lifetime|founder|\$99|\$199|\$29|Coming later|preview-only/i);
  assert.equal((html.match(/<h2/g) ?? []).length, 2);
  assert.match(html, /Coming soon/);
  assert.match(html, /Checkout opens when live payments are on/);
  assert.match(html, /15 links/);
  assert.match(html, /25 subscribers/);
  assert.match(html, /All 20 templates and customization/);
  assert.doesNotMatch(html, /14-day trial|no card/i);
});

test('the monthly toggle shows the monthly price', () => {
  const { markup, setBillingCycle } = harness();
  assert.match(markup(), /\$48/);
  setBillingCycle('monthly');
  const html = markup();
  assert.match(html, />\$6<\/p>/);
  assert.match(html, /\/ month/);
});

test('the early price and its remaining count come only from the status value', () => {
  const { markup } = harness();
  const early = markup({ checkoutOpen: true, earlyRemaining: 37 });
  assert.match(early, />\$36<\/p>/);
  assert.match(early, /37 of 100/);
  assert.match(early, /\$48/);
  assert.match(early, /keep/i);
  const gone = markup({ checkoutOpen: true, earlyRemaining: 0 });
  assert.doesNotMatch(gone, /\$36/);
  assert.match(gone, />\$48<\/p>/);
  const unknown = markup({ checkoutOpen: true, earlyRemaining: null });
  assert.match(unknown, />\$48<\/p>/);
  assert.doesNotMatch(unknown, /\d+ of 100|\d+ left/);
  const monthly = harness();
  monthly.setBillingCycle('monthly');
  assert.doesNotMatch(monthly.markup({ checkoutOpen: true, earlyRemaining: 37 }), /\$36/);
});

test('open checkout sends both billing periods to their Studio product and nothing else', () => {
  const { markup, setBillingCycle } = harness();
  assert.match(markup({ checkoutOpen: true, earlyRemaining: 5 }), /href="\/studio\?checkout=proAnnual"/);
  setBillingCycle('monthly');
  const html = markup({ checkoutOpen: true });
  assert.match(html, /href="\/studio\?checkout=proMonthly"/);
  assert.doesNotMatch(html, /founderLifetime|checkout=lifetime/);
});

test('the after-trial card says what stays and what locks, without a price', () => {
  const { markup } = harness();
  const html = markup({ checkoutOpen: true });
  assert.match(html, /14-day trial/);
  assert.match(html, /no card/i);
  assert.match(html, /Made with Flought/);
  assert.match(html, /stays live/i);
  assert.match(html, /export/i);
  assert.match(html, /5 links/);
  assert.match(html, /Keep your chosen template and appearance/);
  assert.doesNotMatch(html, /All 20 templates and customization/);
  assert.match(html, /Linktree import/);
});

test('pricing metadata and page copy no longer describe a Free plan or lifetime pass', () => {
  for (const file of ['src/app/pricing/layout.tsx', 'src/app/pricing/page.tsx', 'src/app/pricing/PricingPlanCards.tsx', 'src/app/pricing/PricingPlansClient.tsx']) {
    const source = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    assert.doesNotMatch(source, /FOUNDER_CAP|founderLifetime|Lifetime Pass|Your page starts free|Compare Free|Free publishing/, file);
  }
});
