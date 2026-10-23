const assert = require('node:assert/strict');
const test = require('node:test');
const { loadTs } = require('./helpers.cjs');

const { PRICE_CENTS, EARLY_CUSTOMER_CAP, PRICING_CATALOG, formatUsdCents } = loadTs('src/lib/pricing/catalog.ts');

test('shared catalog stores canonical USD minor units and one Pro feature set', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(PRICE_CENTS)), {
    proMonthly: 600,
    proAnnual: 4800,
    proAnnualEarly: 3600,
  });
  assert.equal(EARLY_CUSTOMER_CAP, 100);
  assert.equal(formatUsdCents(PRICE_CENTS.proMonthly), '$6');
  assert.equal(formatUsdCents(PRICE_CENTS.proAnnual), '$48');
  assert.equal(formatUsdCents(PRICE_CENTS.proAnnualEarly), '$36');
  assert.deepEqual(PRICING_CATALOG.proMonthly.features, PRICING_CATALOG.proAnnual.features);
  assert.deepEqual(PRICING_CATALOG.proAnnual.features, PRICING_CATALOG.proAnnualEarly.features);
  assert.equal(PRICING_CATALOG.proMonthly.interval, 'month');
  assert.equal(PRICING_CATALOG.proAnnual.interval, 'year');
  assert.equal(PRICING_CATALOG.proAnnualEarly.interval, 'year');
  assert.equal(PRICING_CATALOG.founderLifetime, undefined);
  assert.equal(PRICING_CATALOG.lifetime, undefined);
});

test('only monthly and annual are user-selectable price keys', () => {
  const { isPriceKey, isSelectablePriceKey, SELECTABLE_PRICE_KEYS } = loadTs('src/lib/pricing/catalog.ts');
  assert.deepEqual([...SELECTABLE_PRICE_KEYS], ['proMonthly', 'proAnnual']);
  assert.equal(isSelectablePriceKey('proAnnual'), true);
  for (const key of ['proAnnualEarly', 'founderLifetime', 'lifetime', '', null]) assert.equal(isSelectablePriceKey(key), false);
  assert.equal(isPriceKey('proAnnualEarly'), true);
  assert.equal(isPriceKey('founderLifetime'), false);
});
