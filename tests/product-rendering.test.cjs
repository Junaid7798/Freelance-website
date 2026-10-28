const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
const { createBlankProfile } = loadTs('src/lib/studio/model.ts');
const { LinkCard } = loadTs('src/components/profile/LinkCard.tsx');
const { EngineLinkCard } = loadTs('src/components/profile/engine/EngineLinkCard.tsx');
const profile = { ...createBlankProfile('shop'), seoConfig: { appendUtmParams: true } };
const product = { v: 1, relationship: 'affiliate', merchant: 'Maker shop', price: { amount: 2400, currency: 'USD' },
  compareAt: { amount: 3000, currency: 'USD' }, images: [{ url: 'https://shop.test/front.webp', alt: 'Front view' }, { url: 'https://shop.test/back.webp', alt: 'Back view' }] };
const block = (details = product, extra = {}) => ({ id: 'item', type: 'link', title: 'Handmade vessel', destinationUrl: 'https://shop.test/item?ref=exact%20value', sortOrder: 0, isActive: true, metadata: { price: '$999 legacy', product: details }, ...extra });
const render = (Component, item = block(), extra = {}) => renderToStaticMarkup(React.createElement(Component, { profile, block: item, template: 'frame', firstVisual: true, ordinal: 1, ...extra }));

for (const [name, Component] of [['legacy', LinkCard], ['engine', EngineLinkCard]]) {
  test(`${name} products expose price, merchant, relationship and one protected outbound link`, () => {
    const html = render(Component);
    assert.match(html, /data-product="true"/);
    assert.match(html, /Maker shop/);
    assert.match(html, /Affiliate link/);
    assert.match(html, /\$24\.00/);
    assert.match(html, /<s[^>]*>\$30\.00<\/s>/);
    assert.match(html, /alt="Front view"/);
    assert.equal((html.match(/class="product-gallery-image"/g) || []).length, 2);
    assert.match(html, /rel="sponsored noopener noreferrer"/);
    assert.match(html, /href="https:\/\/shop.test\/item\?ref=exact%20value"/);
    assert.equal((html.match(/<a\b/g) || []).length, 1);
    assert.doesNotMatch(html, /<a\b[^>]*>[\s\S]*<button[\s\S]*<\/a>/);
    assert.doesNotMatch(html, /\$999/);
  });
  test(`${name} preview suppresses visitor actions and gallery controls`, () => {
    const html = render(Component, block(), { preview: true });
    assert.doesNotMatch(html, /<a\b|<button\b/);
    assert.match(html, /Front view/);
    assert.match(render(Component, block(), { preview: true, interactivePreview: true }), /<a\b/);
  });
  test(`${name} sold-out products have visible status and no navigation`, () => {
    const html = render(Component, block({ ...product, availability: 'sold_out' }));
    assert.match(html, /Sold out/);
    assert.doesNotMatch(html, /<a\b/);
  });
  test(`${name} own products retain ordinary link semantics and product text without images`, () => {
    const html = render(Component, block({ v: 1, relationship: 'own', cta: 'See the collection' }));
    assert.match(html, /utm_source=flought/);
    assert.match(html, /See the collection/);
    assert.doesNotMatch(html, /sponsored|Affiliate link|<img|product-media|\$999/);
  });
  test(`${name} hidden and Amazon-default prices never leak compare-at or legacy prices`, () => {
    for (const item of [block({ ...product, showPrice: false }), block(product, { destinationUrl: 'https://amzn.to/owned' })]) {
      assert.doesNotMatch(render(Component, item), /\$24|\$30|\$999/);
    }
  });
  test(`${name} sponsored labels remain visible with sparse optional metadata`, () => {
    const html = render(Component, block({ v: 1, relationship: 'sponsored' }));
    assert.match(html, /Sponsored/);
    assert.match(html, /rel="sponsored noopener noreferrer"/);
  });
  test(`${name} provided badges coexist with relationship and explicit availability`, () => {
    const html = render(Component, block({ ...product, availability: 'in_stock' }, {
      metadata: { badgeText: 'Creator pick', product: { ...product, availability: 'in_stock' } },
    }));
    assert.match(html, /Creator pick/);
    assert.match(html, /Affiliate link/);
    assert.match(html, /In stock/);
    assert.doesNotMatch(render(Component), /In stock/);
  });
  test(`${name} untitled products use a generic heading and image description`, () => {
    const html = render(Component, block({ v: 1, relationship: 'own' }, { title: '', thumbnailUrl: 'https://shop.test/item.webp' }));
    assert.match(html, /<h2 class="product-title">Product<\/h2>/);
    assert.match(html, /alt="Product"/);
  });
}

test('product opt-in applies only to link and bento blocks', () => {
  assert.doesNotMatch(render(LinkCard, block(product, { type: 'tour_date' })), /data-product/);
});
