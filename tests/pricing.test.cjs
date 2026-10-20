const assert = require('node:assert/strict');
const test = require('node:test');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

const { PRICE_CENTS, FOUNDER_CAP, PRICING_CATALOG, formatUsdCents } = loadTs('src/lib/pricing/catalog.ts');

test('shared catalog stores canonical USD minor units and one Pro feature set', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(PRICE_CENTS)), {
    proMonthly: 599,
    proAnnual: 4900,
    founderLifetime: 9900,
    lifetime: 19900,
  });
  assert.equal(FOUNDER_CAP, 100);
  assert.equal(formatUsdCents(PRICE_CENTS.proMonthly), '$5.99');
  assert.equal(formatUsdCents(PRICE_CENTS.proAnnual), '$49');
  assert.deepEqual(PRICING_CATALOG.proMonthly.features, PRICING_CATALOG.proAnnual.features);
  assert.deepEqual(PRICING_CATALOG.proAnnual.features, PRICING_CATALOG.founderLifetime.features);
  assert.deepEqual(PRICING_CATALOG.proAnnual.features, PRICING_CATALOG.lifetime.features);
  assert.equal(PRICING_CATALOG.proMonthly.interval, 'month');
  assert.equal(PRICING_CATALOG.proAnnual.interval, 'year');
});

function linkMock() {
  const Link = (props) => React.createElement('a', props);
  Link.default = Link;
  return Link;
}

function pricingHarness() {
  const values = [];
  let stateIndex = 0;
  const hooks = { ...React, useState(initial) {
    const index = stateIndex++;
    if (!(index in values)) values[index] = initial;
    return [values[index], (value) => { values[index] = typeof value === 'function' ? value(values[index]) : value; }];
  }, useContext: React.useContext, createContext: React.createContext };
  const phosphor = {
    '@phosphor-icons/react/dist/ssr/Check': { Check: (props) => React.createElement('svg', props) },
    '@phosphor-icons/react/dist/csr/Check': { Check: (props) => React.createElement('svg', props) },
  };
  const link = linkMock();
  const { PricingBillingProvider, PricingBillingToggle } = loadTs('src/app/pricing/PricingPlansClient.tsx', {
    react: hooks, 'next/link': link, ...phosphor,
  });
  const { FreePlanCard, LifetimePlanCard } = loadTs('src/app/pricing/PricingPlanCards.tsx', {
    react: hooks, 'next/link': link, ...phosphor, '@/lib/pricing/catalog': { PRICING_CATALOG },
  });
  const founderPrice = formatUsdCents(PRICE_CENTS.founderLifetime);
  const standardLifetimePrice = formatUsdCents(PRICE_CENTS.lifetime);
  const element = () => {
    stateIndex = 0;
    return React.createElement(PricingBillingProvider, {
      proMonthlyPrice: formatUsdCents(PRICE_CENTS.proMonthly),
      proAnnualPrice: formatUsdCents(PRICE_CENTS.proAnnual),
      proFeatures: PRICING_CATALOG.proAnnual.features,
      freePlan: React.createElement(FreePlanCard),
      lifetimePlan: React.createElement(LifetimePlanCard, { founderPrice, standardLifetimePrice, founderCap: FOUNDER_CAP }),
      header: React.createElement(PricingBillingToggle),
    });
  };
  return { markup: () => renderToStaticMarkup(element()), setBillingCycle: (cycle) => { values[0] = cycle; } };
}

test('pricing page shows preview prices and every action goes to Studio', () => {
  const { markup } = pricingHarness();
  const html = markup();
  assert.match(html, /\$49/);
  assert.match(html, /\$99/);
  assert.match(html, /\$199/);
  assert.match(html, />\$99<\/p><p[^>]*>once · first 100 · preview/);
  assert.match(html, /Coming later/);
  assert.match(html, /Checkout is unavailable/);
  assert.match(html, />Free</);
  assert.match(html, /Flought badge shown/);
  assert.match(html, /After founder pricing/);
  assert.doesNotMatch(html, /\$29|\$6(?:<|\/)|\$39|Buy now|Subscribe now/i);
  const studioLinks = html.match(/href="\/studio"/g) ?? [];
  assert.ok(studioLinks.length > 0);
});

test('billing preview toggle selects canonical monthly and annual amounts', () => {
  const { markup, setBillingCycle } = pricingHarness();
  assert.match(markup(), /\$49/);
  setBillingCycle('monthly');
  assert.match(markup(), /\$5\.99/);
});
