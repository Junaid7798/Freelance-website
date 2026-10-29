const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
const { createBlankProfile } = loadTs('src/lib/studio/model.ts');
const { validateTheme } = loadTs('src/lib/validation/theme.ts');
const { descriptionOverflows } = loadTs('src/lib/shop/presentation.ts');
const { LinkCard } = loadTs('src/components/profile/LinkCard.tsx');
const { EngineLinkCard } = loadTs('src/components/profile/engine/EngineLinkCard.tsx');
const { COMMERCE_DEFINITIONS } = loadTs('src/lib/templates/commerceDefinitions.ts');

const profile = { ...createBlankProfile('shop'), seoConfig: { appendUtmParams: true } };
const product = { v: 1, relationship: 'affiliate', merchant: 'Maker shop', price: { amount: 2400, currency: 'USD' },
  compareAt: { amount: 3000, currency: 'USD' }, images: [{ url: 'https://shop.test/front.webp', alt: 'Front view' }, { url: 'https://shop.test/back.webp', alt: 'Back view' }] };
const block = (details = product, extra = {}) => ({ id: 'item', type: 'link', title: 'Handmade vessel', destinationUrl: 'https://shop.test/item?ref=exact%20value', sortOrder: 0, isActive: true,
  metadata: { price: '$999 legacy', product: details }, subtitle: 'Soft glaze with a steady line.', ...extra });
const render = (Component, item = block(), extra = {}) => renderToStaticMarkup(React.createElement(Component, { profile, block: item, template: 'frame', firstVisual: true, ordinal: 1, ...extra }));

test('validateTheme keeps valid shop fields and omits absent ones', () => {
  const parsed = validateTheme({ fontFamily: 'geist', productView: 'compact', catalogDensity: 'compact' });
  assert.equal(parsed.productView, 'compact');
  assert.equal(parsed.catalogDensity, 'compact');
  assert.equal(parsed.catalogImageMode, undefined);
  assert.equal(validateTheme({ fontFamily: 'geist' }).productView, undefined);
  assert.throws(() => validateTheme({ fontFamily: 'geist', productView: 'shelf' }));
});

test('default product markup still includes imagery without shop attributes', () => {
  const html = render(LinkCard);
  assert.doesNotMatch(html, /data-shop-view/);
  assert.match(html, /<img/);
  assert.match(html, /product-media/);
});

test('compact view shows one primary image and no gallery thumbnails', () => {
  const themed = { ...profile, themeConfig: { ...profile.themeConfig, productView: 'compact', catalogImageMode: 'auto' } };
  const html = renderToStaticMarkup(React.createElement(LinkCard, { profile: themed, block: block(), template: 'frame', firstVisual: true, ordinal: 1 }));
  assert.match(html, /data-shop-view="compact"/);
  assert.match(html, /<img/);
  assert.doesNotMatch(html, /product-gallery-image/);
  assert.doesNotMatch(html, /product-gallery-choice/);
});

for (const [label, themePatch] of [['price-list', { productView: 'price-list' }], ['images hide', { catalogImageMode: 'hide' }]]) {
  test(`${label} emits no img tags or product media`, () => {
    const themed = { ...profile, themeConfig: { ...profile.themeConfig, ...themePatch } };
    const html = renderToStaticMarkup(React.createElement(EngineLinkCard, { profile: themed, block: block(), template: 'frame', firstVisual: true, ordinal: 1 }));
    assert.doesNotMatch(html, /<img\b/);
    assert.doesNotMatch(html, /product-media/);
  });
}

test('price-list Auto shows an available thumbnail without changing legacy or hidden pages', () => {
  const themed = { ...profile, themeConfig: { ...profile.themeConfig, productView: 'price-list', catalogImageMode: 'auto' } };
  const html = renderToStaticMarkup(React.createElement(EngineLinkCard, { profile: themed, block: block(), template: 'frame', firstVisual: true, ordinal: 1 }));
  assert.match(html, /product-image-compact/);
  assert.match(html, /front\.webp/);
  const empty = renderToStaticMarkup(React.createElement(EngineLinkCard, { profile: themed, block: block({ v: 1, relationship: 'own' }), template: 'frame', firstVisual: true, ordinal: 1 }));
  assert.doesNotMatch(empty, /<img\b|product-media/);
});

test('legacy price-list image control reports Hide until Auto is chosen', () => {
  const { ShopDisplayControls } = loadTs('src/components/studio/ShopDisplayControls.tsx');
  const html = renderToStaticMarkup(React.createElement(ShopDisplayControls, { theme: { productView: 'price-list' }, applyTheme() {} }));
  assert.match(html, /aria-pressed="true"[^>]*>Hide/);
  assert.match(html, /aria-pressed="false"[^>]*>Auto/);
});

test('missing price emits no empty price element', () => {
  const themed = { ...profile, themeConfig: { ...profile.themeConfig, productView: 'price-list' } };
  const html = renderToStaticMarkup(React.createElement(LinkCard, { profile: themed, block: block({ v: 1, relationship: 'own' }), template: 'frame', firstVisual: true, ordinal: 1 }));
  assert.doesNotMatch(html, /class="product-price"/);
});

test('long descriptions expose expansion outside the destination anchor', () => {
  const long = block(product, { subtitle: `${'Long descriptive copy for the shop presentation preview. '.repeat(6)}`.trim() });
  const themed = { ...profile, themeConfig: { ...profile.themeConfig, productView: 'showcase' } };
  const html = renderToStaticMarkup(React.createElement(LinkCard, { profile: themed, block: long, template: 'frame', firstVisual: true, ordinal: 1 }));
  assert.match(html, /product-description-expand/);
  assert.doesNotMatch(html, /<a\b[^>]*>[\s\S]*product-description-expand[\s\S]*<\/a>/);
  assert.equal((html.match(/<a\b/g) || []).length, 1);
  const shortHtml = renderToStaticMarkup(React.createElement(LinkCard, { profile: themed, block: block(product, { subtitle: 'Brief note.' }), template: 'frame', firstVisual: true, ordinal: 1 }));
  assert.doesNotMatch(shortHtml, /product-description-expand/);
  assert.match(shortHtml, /data-clamped="true"/);
  const wide = block(product, { subtitle: '字'.repeat(24) });
  const wideHtml = renderToStaticMarkup(React.createElement(LinkCard, { profile: themed, block: wide, template: 'frame', firstVisual: true, ordinal: 1 }));
  assert.match(wideHtml, /data-clamped="true"/);
  assert.doesNotMatch(wideHtml, /product-description-expand/);
});

test('description expansion follows rendered overflow, including short wide text', () => {
  assert.equal(descriptionOverflows({ scrollHeight: 48, clientHeight: 48 }), false);
  assert.equal(descriptionOverflows({ scrollHeight: 90, clientHeight: 48 }), true);
});

test('sold-out and edit preview modes still avoid outbound navigation', () => {
  const themed = { ...profile, themeConfig: { ...profile.themeConfig, productView: 'compact' } };
  assert.doesNotMatch(render(LinkCard, block({ ...product, availability: 'sold_out' }), { profile: themed }), /<a\b/);
  assert.doesNotMatch(render(LinkCard, block(), { profile: themed, preview: true }), /<a\b|<button\b/);
});

test('sponsored destinations keep rel and exact href', () => {
  const html = render(EngineLinkCard, block(), { profile: { ...profile, themeConfig: { ...profile.themeConfig, productView: 'showcase' } } });
  assert.match(html, /rel="sponsored noopener noreferrer"/);
  assert.match(html, /href="https:\/\/shop.test\/item\?ref=exact%20value"/);
});

test('preview profiles stay off homepage and template catalog imports', () => {
  const catalog = fs.readFileSync(path.join(__dirname, '../src/lib/templates/catalog.ts'), 'utf8');
  const home = fs.readFileSync(path.join(__dirname, '../src/app/page.tsx'), 'utf8');
  assert.doesNotMatch(catalog, /previewProfiles/);
  assert.doesNotMatch(home, /previewProfiles/);
});

test('Market commerce definition does not seed productView', () => {
  const market = COMMERCE_DEFINITIONS.find(item => item.id === 'market');
  assert.ok(market);
  assert.equal(market.themeConfig.productView, undefined);
});

test('compact cards stay readable in a narrow two-column layout and shop choices show a selected state', () => {
  const css = fs.readFileSync(path.join(__dirname, '../src/styles/shop-presentation.css'), 'utf8');
  assert.match(css, /flex-wrap:\s*wrap/);
  assert.match(css, /min-width:\s*min\(100%,\s*11rem\)/);
  assert.match(css, /min-width:\s*min\(100%,\s*8rem\)/);
  assert.match(css, /@container \(max-width:\s*640px\)/);
  assert.match(css, /grid-column:\s*1\s*\/\s*-1/);
  assert.match(css, /\[data-product="true"\]\[data-shop-density="compact"\]/);
  assert.match(css, /\.studio-shell \.studio-shop-row button\[aria-pressed="true"\]/);
  assert.match(css, /forced-colors:\s*active/);
});

function walk(tree, predicate) {
  if (!tree || typeof tree !== 'object') return [];
  return [...(predicate(tree) ? [tree] : []), ...React.Children.toArray(tree.props?.children).flatMap(child => walk(child, predicate))];
}

test('compact auto shows a thumbnail-only product and hide still suppresses it', () => {
  const thumbnail = block({ v: 1, relationship: 'own' }, { thumbnailUrl: 'https://shop.test/thumb.webp' });
  const auto = { ...profile, themeConfig: { ...profile.themeConfig, productView: 'compact', catalogImageMode: 'auto' } };
  const html = renderToStaticMarkup(React.createElement(LinkCard, { profile: auto, block: thumbnail, template: 'frame', firstVisual: true, ordinal: 1 }));
  assert.match(html, /src="https:\/\/shop.test\/thumb.webp"/);
  assert.doesNotMatch(html, /back\.webp|product-extra-image/);
  const hidden = { ...profile, themeConfig: { ...profile.themeConfig, productView: 'compact', catalogImageMode: 'hide' } };
  const hiddenHtml = renderToStaticMarkup(React.createElement(LinkCard, { profile: hidden, block: thumbnail, template: 'frame', firstVisual: true, ordinal: 1 }));
  assert.doesNotMatch(hiddenHtml, /<img\b/);
});

function mediaHarness() {
  const slots = [];
  let index = 0;
  const react = { ...React, useState(initial) {
    const slot = index++;
    if (!(slot in slots)) slots[slot] = typeof initial === 'function' ? initial() : initial;
    return [slots[slot], value => { slots[slot] = typeof value === 'function' ? value(slots[slot]) : value; }];
  }, useCallback: fn => fn };
  const { ProductMedia } = loadTs('src/components/profile/product/ProductMedia.tsx', { react });
  return { ProductMedia, render(props) { index = 0; return ProductMedia(props); } };
}

test('compact primary failure does not request the next gallery image', () => {
  const media = mediaHarness();
  const props = { product, title: 'Vessel', compactPrimary: true };
  const first = media.render(props);
  const image = walk(first, node => typeof node.props?.src === 'string')[0];
  assert.match(image.props.src, /front\.webp/);
  assert.doesNotMatch(image.props.src, /back\.webp/);
  image.props.onError();
  assert.equal(media.render(props), null);
});

test('a failed compact image reappears when the same card receives a new url', () => {
  const media = mediaHarness();
  let details = { v: 1, relationship: 'own', images: [{ url: 'https://shop.test/old.webp', alt: 'Old' }, { url: 'https://shop.test/back.webp', alt: 'Back' }] };
  const renderMedia = () => media.render({ product: details, title: 'Vessel', compactPrimary: true });
  const first = walk(renderMedia(), node => typeof node.props?.src === 'string')[0];
  assert.match(first.props.src, /old\.webp/);
  first.props.imageRef({ complete: true, naturalWidth: 0 });
  assert.equal(renderMedia(), null);
  details = { ...details, images: [{ url: 'https://shop.test/new.webp', alt: 'New' }, { url: 'https://shop.test/back.webp', alt: 'Back' }] };
  const replaced = renderMedia();
  const next = walk(replaced, node => typeof node.props?.src === 'string')[0];
  assert.match(next.props.src, /new\.webp/);
  assert.equal(JSON.stringify(replaced).includes('back.webp'), false);
});
