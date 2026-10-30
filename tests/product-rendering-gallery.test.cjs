const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { loadTs } = require('./helpers.cjs');
const { hooksHarness, elements, content } = require('./starter-image-harness.cjs');
const images = [{ url: 'https://shop.test/a.webp', alt: 'First view' }, { url: 'https://shop.test/b.webp', alt: 'Second view' }];

function setup() {
  const harness = hooksHarness();
  const { useProductGallery } = loadTs('src/components/profile/product/useProductGallery.ts', { react: harness.hooks });
  return (product = { v: 1, relationship: 'own', images }, thumbnail) => harness.render(() => useProductGallery(product, thumbnail, 'Product'));
}

test('gallery selection is URL-bound and replacement returns to the first useful image', () => {
  const render = setup();
  let gallery = render();
  assert.equal(gallery.current.alt, 'First view');
  gallery.select(images[1].url);
  assert.equal(render().current.alt, 'Second view');
  gallery = render({ v: 1, relationship: 'own', images: [{ url: 'https://shop.test/new.webp', alt: 'Replacement' }] });
  assert.equal(gallery.current.alt, 'Replacement');
});

test('failed or cached-broken gallery images fall through useful images then separate thumbnail', () => {
  const render = setup();
  const product = { v: 1, relationship: 'own', images, imageAlt: 'Thumbnail view' };
  let gallery = render(product, 'https://shop.test/thumb.webp');
  gallery.imageRef({ complete: true, naturalWidth: 0 });
  gallery = render(product, 'https://shop.test/thumb.webp');
  assert.equal(gallery.current.url, images[1].url);
  assert.equal(gallery.images.length, 1);
  gallery.onError();
  gallery = render(product, 'https://shop.test/thumb.webp');
  assert.equal(gallery.current.alt, 'Thumbnail view');
  assert.equal(gallery.images.length, 0);
  gallery.onError();
  assert.equal(render(product, 'https://shop.test/thumb.webp').current, undefined);
});

test('stale error callbacks do not mark the current replacement URL as failed', () => {
  const render = setup();
  const previous = render();
  const replacement = { v: 1, relationship: 'own', images: [{ url: 'https://shop.test/new.webp', alt: 'New' }] };
  render(replacement);
  previous.onError();
  assert.equal(render(replacement).current.alt, 'New');
});

test('gallery rejects unsafe images without leaving empty media', () => {
  const render = setup();
  assert.equal(render({ v: 1, relationship: 'own', images: [{ url: 'javascript:alert(1)', alt: 'Unsafe' }] }, 'bad').current, undefined);
});

test('gallery buttons use normal keyboard buttons and never navigate or track', () => {
  const harness = hooksHarness();
  const { ProductMedia } = loadTs('src/components/profile/product/ProductMedia.tsx', { react: harness.hooks });
  const render = () => harness.render(() => ProductMedia({ product: { v: 1, relationship: 'own', images }, title: 'Vessel' }));
  let tree = render();
  const controls = elements(tree, item => item.type === 'button');
  assert.equal(controls.length, 2);
  assert.equal(controls[0].props['aria-pressed'], true);
  assert.equal(controls[1].props.type, 'button');
  assert.match(controls[1].props['aria-label'], /Second view/);
  controls[1].props.onClick();
  tree = render();
  assert.equal(elements(tree, item => item.props?.alt === 'Second view')[0].props.src, images[1].url);
  assert.equal(elements(tree, item => item.type === 'a').length, 0);
});

test('four image choices wrap at narrow card widths while retaining 44px targets', () => {
  const css = fs.readFileSync('src/components/profile/product-card.css', 'utf8');
  const galleryRule = css.match(/\.product-gallery \{([^}]+)\}/)?.[1];
  const buttonRule = css.match(/\.product-gallery-choice \{([^}]+)\}/)?.[1];
  assert.match(galleryRule, /flex-wrap:\s*wrap/);
  assert.match(buttonRule, /(?:width|min-width):\s*44px/);
  assert.match(buttonRule, /(?:height|min-height):\s*44px/);
  assert.doesNotMatch(buttonRule, /flex-shrink:\s*1/);
});

test('cached-broken chooser images become numeric fallbacks and URL replacement recovers', () => {
  const harness = hooksHarness();
  const { ProductGalleryThumbnail } = loadTs('src/components/profile/product/ProductGalleryThumbnail.tsx', { react: harness.hooks });
  const render = source => harness.render(() => ProductGalleryThumbnail({ source, ordinal: 2 }));
  const first = render(images[1].url);
  assert.equal(first.props.src, images[1].url);
  assert.equal(first.props.alt, '');
  first.props.imageRef({ complete: true, naturalWidth: 0 });
  assert.equal(content(render(images[1].url)), '02');
  assert.equal(render(images[0].url).props.src, images[0].url);
});
