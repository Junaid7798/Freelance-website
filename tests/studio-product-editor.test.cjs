const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

const globals = { __globals: { crypto, structuredClone } };
const plain = value => JSON.parse(JSON.stringify(value));
const model = loadTs('src/lib/studio/model.ts', globals);
const productBlock = extra => ({ id: 'item', type: 'link', title: 'My item', sortOrder: 0, isActive: false,
  destinationUrl: 'https://shop.test/item', metadata: { product: { v: 1, relationship: 'own' }, badgeText: 'New', layout: 'half' }, ...extra });

test('manual Product creates an isolated inactive link without example data', () => {
  assert.equal(typeof model.createProductBlock, 'function');
  const first = model.createProductBlock(3, 'own');
  const second = model.createProductBlock(0, 'affiliate');
  assert.equal(first.type, 'link');
  assert.equal(first.title, 'Product');
  assert.equal(first.sortOrder, 3);
  assert.equal(first.isActive, false);
  assert.deepEqual(plain(first.metadata), { product: { v: 1, relationship: 'own' } });
  assert.equal(first.destinationUrl, undefined);
  assert.notEqual(first.id, second.id);
  first.metadata.product.merchant = 'My shop';
  assert.equal(second.metadata.product.merchant, undefined);
  assert.equal(second.metadata.product.relationship, 'affiliate');
  assert.equal(model.createProductBlock(0, 'sponsored').metadata.product.relationship, 'sponsored');
  assert.throws(() => model.createProductBlock(0), /relationship/i);
  assert.equal(model.createBlock('link', 0).title, 'Link');
  assert.equal(model.createBlock('link', 0).metadata.product, undefined);
});

test('applied details parse prices, clear mirrors, and preserve unrelated metadata', () => {
  const { productDetailsDraft, applyProductDetails } = loadTs('src/components/studio/product/productEditor.ts');
  const block = productBlock();
  const draft = { ...productDetailsDraft(block), amount: '12.34', compareAmount: '20', currency: 'USD' };
  const result = applyProductDetails(block, draft);
  assert.equal(result.error, undefined);
  assert.deepEqual(plain(result.metadata.product.price), { amount: 1234, currency: 'USD' });
  assert.equal(result.metadata.price, '$12.34');
  assert.equal(result.metadata.layout, 'half');
  assert.equal(result.metadata.badgeText, 'New');
  assert.equal(result.metadata.product.compareAt.amount, 2000);
  assert.equal(applyProductDetails(block, { ...draft, showPrice: false }).metadata.price, undefined);
  const cleared = applyProductDetails({ ...block, metadata: result.metadata }, { ...draft, amount: '', compareAmount: '' });
  assert.equal(cleared.metadata.product.price, undefined);
  assert.equal(cleared.metadata.price, undefined);
});

test('invalid pending amounts and currency changes cannot commit stale prices', () => {
  const { productDetailsDraft, applyProductDetails } = loadTs('src/components/studio/product/productEditor.ts');
  const block = productBlock({ metadata: { product: { v: 1, relationship: 'affiliate', price: { amount: 1234, currency: 'USD' } } } });
  const draft = productDetailsDraft(block);
  for (const patch of [{ amount: '1.' }, { amount: 'NaN' }, { currency: 'JPY' }, { compareAmount: '12' }, { amount: '', compareAmount: '20' }]) {
    const result = applyProductDetails(block, { ...draft, ...patch });
    assert.ok(result.error, JSON.stringify(patch));
    assert.equal(result.metadata, undefined);
    assert.equal(block.metadata.product.price.amount, 1234);
  }
  const yen = applyProductDetails(block, { ...draft, currency: 'JPY', amount: '12' });
  assert.equal(yen.metadata.product.price.amount, 12);
  assert.equal(yen.metadata.product.price.currency, 'JPY');
});

test('show-price defaults honor known Amazon hosts without matching impostors', () => {
  const { productDetailsDraft, applyProductDetails } = loadTs('src/components/studio/product/productEditor.ts');
  for (const url of ['https://amazon.com/dp/B000000001', 'https://amzn.to/abc', 'https://amazon.co.uk/dp/B000000001']) {
    const block = productBlock({ destinationUrl: url });
    assert.equal(productDetailsDraft(block).showPrice, undefined);
    assert.equal(applyProductDetails(block, { ...productDetailsDraft(block), amount: '10' }).metadata.price, undefined);
  }
  const impostor = productBlock({ destinationUrl: 'https://amazon.com.evil.test/item' });
  assert.equal(applyProductDetails(impostor, { ...productDetailsDraft(impostor), amount: '10' }).metadata.price, '$10.00');
});

test('gallery validation preserves uploads pending required alt and caps four images', () => {
  const { productDetailsDraft, applyProductDetails } = loadTs('src/components/studio/product/productEditor.ts');
  const block = productBlock({ thumbnailUrl: 'https://images.test/thumb.jpg' });
  const draft = productDetailsDraft(block);
  const image = { url: 'https://images.test/creator.jpg', alt: '' };
  const missingAlt = applyProductDetails(block, { ...draft, images: [image] });
  assert.match(missingAlt.error, /description/i);
  assert.equal(missingAlt.metadata, undefined);
  assert.equal(image.url, 'https://images.test/creator.jpg');
  assert.ok(applyProductDetails(block, { ...draft, images: [{ ...image, alt: 'x'.repeat(151) }] }).error);
  assert.ok(applyProductDetails(block, { ...draft, images: [{ url: 'javascript:bad', alt: 'My item' }] }).error);
  const images = Array.from({ length: 4 }, (_, i) => ({ ...image, alt: `My item ${i}` }));
  assert.equal(applyProductDetails(block, { ...draft, images }).metadata.product.images.length, 4);
  assert.ok(applyProductDetails(block, { ...draft, images: [...images, images[0]] }).error);
  assert.equal(block.thumbnailUrl, 'https://images.test/thumb.jpg');
});

test('capability-off editor hides product writers and legacy card price controls', () => {
  const { BlockEditor } = loadTs('src/components/studio/BlockEditor.tsx');
  const block = productBlock({ type: 'bento_card' });
  const html = renderToStaticMarkup(React.createElement(BlockEditor, { block, timezone: 'UTC', onChange() {} }));
  assert.doesNotMatch(html, /How do you earn|Apply details|Was price|Show price/);
  assert.doesNotMatch(html, />Price</);
  assert.equal(block.metadata.product.relationship, 'own');
});
