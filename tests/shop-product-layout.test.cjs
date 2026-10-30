const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
const { ProductCard } = loadTs('src/components/profile/product/ProductCard.tsx');
const { createBlankProfile } = loadTs('src/lib/studio/model.ts');

const product = { v: 1, relationship: 'own', cta: 'View piece', price: { amount: 2400, currency: 'USD' },
  compareAt: { amount: 3000, currency: 'USD' }, images: [{ url: 'https://shop.test/vessel.webp', alt: 'Vessel' }] };
const block = { id: 'vessel', type: 'link', title: 'Handmade vessel', subtitle: 'Soft glaze.', destinationUrl: 'https://shop.test/item', isActive: true, sortOrder: 0 };

function render(view, overrides = {}) {
  const profile = createBlankProfile('shop');
  profile.themeConfig = { ...profile.themeConfig, ...(view ? { productView: view } : {}) };
  return renderToStaticMarkup(React.createElement(ProductCard, { profile, block: { ...block, ...overrides }, product }));
}

test('compact shop copy and action share the main region beside media', () => {
  const html = render('compact');
  assert.match(html, /product-shop-main[\s\S]*product-title[\s\S]*product-description-wrap[\s\S]*product-shop-action/);
  assert.equal((html.match(/class="product-content/g) || []).length, 1);
  assert.doesNotMatch(html, /product-content-trailing/);
  assert.match(html, /aria-label="View piece: Handmade vessel"/);
  assert.match(render('compact', { title: 'Printed study' }), /aria-label="View piece: Printed study"/);
  assert.doesNotMatch(html, /<a\b[^>]*>[\s\S]*product-description-wrap[\s\S]*<\/a>/);
});

test('Ledger retains compare-at price and hides imagery', () => {
  const html = render('price-list');
  assert.match(html, /class="product-price">\$24\.00/);
  assert.match(html, /<s class="product-compare-price">\$30\.00<\/s>/);
  assert.doesNotMatch(html, /<img\b/);
});

test('legacy products keep their existing linked content without shop wrappers', () => {
  const html = render();
  assert.doesNotMatch(html, /product-shop-main|product-shop-action|data-shop-view/);
  assert.match(html, /<a[^>]+class="product-content"[\s\S]*product-title[\s\S]*product-description/);
});
