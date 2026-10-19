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

function findAll(element, predicate) {
  if (!element || typeof element !== 'object') return [];
  return [...(predicate(element) ? [element] : []), ...React.Children.toArray(element.props?.children).flatMap((child) => findAll(child, predicate))];
}

function pricingHarness() {
  const values = [];
  let stateIndex = 0;
  const hooks = { ...React, useState(initial) {
    const index = stateIndex++;
    if (!(index in values)) values[index] = initial;
    return [values[index], (value) => { values[index] = value; }];
  } };
  const { default: PricingPage } = loadTs('src/app/pricing/page.tsx', {
    react: hooks,
    'next/link': 'a',
    '@phosphor-icons/react': { Check: (props) => React.createElement('svg', props) },
    '@/components/Navbar': { Navbar: () => React.createElement('nav') },
    '@/components/Footer': { Footer: () => React.createElement('footer') },
  });
  return () => { stateIndex = 0; return PricingPage(); };
}

test('pricing page shows preview prices and every action goes to Studio', () => {
  const render = pricingHarness();
  const markup = renderToStaticMarkup(render());
  assert.match(markup, /\$49/);
  assert.match(markup, /\$99/);
  assert.match(markup, /\$199/);
  assert.match(markup, />\$99<\/p><p[^>]*>once · preview/);
  assert.match(markup, /first 100 creators/i);
  assert.match(markup, /\$99 once for the first 100 creators, then \$199 once/);
  assert.doesNotMatch(markup, /\$99 \/ 100 founder passes/i);
  assert.match(markup, /Coming later/);
  assert.match(markup, /Checkout is unavailable/);
  assert.doesNotMatch(markup, /\$29|\$6(?:<|\/)|\$39|Buy now|Subscribe now/i);
  assert.doesNotMatch(markup, /multiple domains|early feature access|free export|commercial/i);
  const tree = render();
  const actions = findAll(tree, (item) => item.type === 'a');
  assert.ok(actions.length > 0);
  assert.ok(actions.every((item) => item.props.href === '/studio'));
});

test('billing preview toggle selects canonical monthly and annual amounts', () => {
  const render = pricingHarness();
  let tree = render();
  const monthly = findAll(tree, (item) => item.type === 'button' && item.props.children === 'Monthly preview')[0];
  monthly.props.onClick();
  tree = render();
  assert.equal(findAll(tree, (item) => item.type === 'button' && item.props.children === 'Monthly preview')[0].props['aria-pressed'], true);
  assert.match(renderToStaticMarkup(tree), /\$5\.99/);
});
