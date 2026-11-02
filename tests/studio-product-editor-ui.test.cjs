const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements } = require('./studio-hook-harness.cjs');
const { hooksHarness } = require('./starter-image-harness.cjs');
const globals = { __globals: { crypto, structuredClone } };
const block = () => ({ id: 'item', type: 'link', title: 'My item', destinationUrl: 'https://shop.test/item', sortOrder: 0,
  isActive: false, metadata: { product: { v: 1, relationship: 'own' }, layout: 'half' } });
const find = (tree, predicate) => studioElements(tree, predicate)[0];

test('enabled product editor offers all relationships and collapsed optional details', () => {
  const { ProductFields } = loadTs('src/components/studio/product/ProductFields.tsx');
  const html = renderToStaticMarkup(React.createElement(ProductFields, { block: block(), profileId: 'profile', onChange() {} }));
  assert.match(html, /How do you earn from this link\?/);
  for (const label of ['None', 'Affiliate commission', 'Paid or gifted', 'FTC', 'ASA\/CAP', 'Price amount', 'Was price', 'Apply details', 'Discard changes']) assert.ok(html.includes(label), label);
  assert.match(html, /<details class="studio-disclosure studio-product-details">/);
  assert.equal((html.match(/<option value="[A-Z]{3}"/g) || []).length, 20);
});

test('relationship edits commit immediately and preserve gallery and price', () => {
  const harness = studioHookHarness();
  const { ProductFields } = loadTs('src/components/studio/product/ProductFields.tsx', { react: harness.react });
  let current = block();
  current.metadata.product.price = { amount: 1500, currency: 'USD' };
  current.metadata.product.images = [{ url: 'https://images.test/item.jpg', alt: 'My item' }];
  const render = () => harness.render(() => ProductFields({ block: current, profileId: 'profile', onChange: patch => { current = { ...current, ...patch }; } }));
  for (const relationship of ['affiliate', 'sponsored', 'own']) {
    find(render(), element => element.props.label === 'How do you earn from this link?').props.onChange(relationship);
    assert.equal(current.metadata.product.relationship, relationship);
    assert.equal(current.metadata.product.price.amount, 1500);
    assert.equal(current.metadata.product.images[0].alt, 'My item');
    assert.equal(current.metadata.price, '$15.00');
  }
});

test('pending invalid details and incomplete uploads block saves until apply or discard', () => {
  const harness = studioHookHarness();
  const { ProductFields } = loadTs('src/components/studio/product/ProductFields.tsx', { react: harness.react });
  let current = block();
  const pending = [];
  const props = { profileId: 'profile', onChange: patch => { current = { ...current, ...patch }; }, onPendingChange: (scope, value) => pending.push([scope, value]) };
  const render = () => harness.render(() => ProductFields({ ...props, block: current }));
  const details = tree => find(tree, element => Boolean(element.props.draft));
  let tree = render();
  details(tree).props.onChange({ ...details(tree).props.draft, amount: '12.' });
  tree = render();
  assert.deepEqual(pending.at(-1), ['profile:item', true]);
  find(tree, element => element.props.children === 'Apply details').props.onClick();
  tree = render();
  assert.equal(current.metadata.product.price, undefined);
  assert.ok(find(tree, element => element.props.role === 'alert'));
  details(tree).props.onChange({ ...details(tree).props.draft, amount: '12.50', images: [{ url: 'https://images.test/item.jpg', alt: '' }] });
  tree = render();
  find(tree, element => element.props.children === 'Apply details').props.onClick();
  tree = render();
  assert.equal(current.metadata.product.images, undefined);
  assert.equal(details(tree).props.draft.images[0].url, 'https://images.test/item.jpg');
  details(tree).props.onChange({ ...details(tree).props.draft, images: [{ url: 'https://images.test/item.jpg', alt: 'My item' }] });
  tree = render();
  find(tree, element => element.props.children === 'Apply details').props.onClick();
  render();
  assert.equal(current.metadata.product.price.amount, 1250);
  assert.equal(current.metadata.product.images[0].alt, 'My item');
  assert.deepEqual(pending.at(-1), ['profile:item', false]);
});

test('gallery uploads are scoped to profile block and slot and preserve separate thumbnails', () => {
  const { ProductGalleryFields } = loadTs('src/components/studio/product/ProductGalleryFields.tsx');
  const images = [{ url: 'https://images.test/a.jpg', alt: 'My item' }];
  const tree = ProductGalleryFields({ images, scope: 'profile:item', busy: false, onChange() {}, onBusyChange() {} });
  const upload = find(tree, element => element.props.operationKey);
  assert.equal(upload.props.operationKey, 'profile:item:image:0');
  assert.equal(upload.props.value, images[0].url);
  assert.equal(find(tree, element => element.props.label === 'Image 1 description').props.maxLength, 150);
});

test('manual Product choice requires capability and uses the existing block limit', () => {
  const { SmartAdd } = loadTs('src/components/studio/SmartAdd.tsx', globals);
  const base = { blocks: [], socials: [], limit: 60, onAddBlock() {}, onAddSocial() {}, onRetype() {}, onSocialToLink() {} };
  const html = props => renderToStaticMarkup(React.createElement(SmartAdd, { ...base, ...props }));
  assert.doesNotMatch(html({}), />Product</);
  assert.match(html({ commerceEnabled: true }), />Product</);
  assert.match(html({ commerceEnabled: true, blocks: Array.from({ length: 60 }, (_, i) => ({ ...block(), id: String(i) })) }), /disabled=""[^>]*>Product</);
});

test('Product add requires an explicit relationship, supports cancellation, and refuses a full page', () => {
  const state = studioHookHarness();
  const { SmartAdd } = loadTs('src/components/studio/SmartAdd.tsx', { ...globals, react: state.react });
  const { countLinkBlocks } = loadTs('src/lib/studio/funnelSignals.ts');
  const added = [];
  const props = { blocks: [], socials: [], limit: 60, commerceEnabled: true, onAddBlock: (...args) => added.push(args), onAddSocial() {}, onRetype() {}, onSocialToLink() {} };
  const render = () => state.render(() => SmartAdd(props));
  find(render(), element => element.props.children === 'Product').props.onClick();
  assert.equal(added.length, 0);
  find(render(), element => element.props.children === 'Cancel').props.onClick();
  assert.equal(added.length, 0);
  assert.equal(find(render(), element => element.type === 'fieldset'), undefined);
  for (const [label, relationship] of [['My own product', 'own'], ['Affiliate commission', 'affiliate'], ['Paid or gifted', 'sponsored']]) {
    find(render(), element => element.props.children === 'Product').props.onClick();
    find(render(), element => element.props.children === label).props.onClick();
    assert.equal(added.at(-1)[0].metadata.product.relationship, relationship);
    assert.equal(added.at(-1)[0].isActive, false);
    assert.equal(find(render(), element => element.type === 'fieldset'), undefined);
  }
  assert.equal(added[0][1], false);
  assert.equal(countLinkBlocks([added[0][0]]), 1);
  find(render(), element => element.props.children === 'Product').props.onClick();
  find(render(), element => element.type === 'fieldset').props.onKeyDown({ key: 'Escape', preventDefault() {} });
  assert.equal(find(render(), element => element.type === 'fieldset'), undefined);
  find(render(), element => element.props.children === 'Product').props.onClick();
  props.blocks = Array.from({ length: 60 }, block);
  assert.equal(find(render(), element => element.type === 'fieldset'), undefined);
  find(render(), element => element.props.children === 'Product').props.onClick();
  assert.equal(added.length, 3);
});

test('discard and unmount unregister pending product transactions', () => {
  const state = hooksHarness();
  const pending = [];
  const { ProductFields } = loadTs('src/components/studio/product/ProductFields.tsx', { react: state.hooks });
  const props = { block: block(), profileId: 'profile', onChange() {}, onPendingChange: (...values) => pending.push(values) };
  const render = () => state.render(() => ProductFields(props));
  let tree = render();
  let details = find(tree, element => Boolean(element.props.draft));
  details.props.onChange({ ...details.props.draft, amount: 'bad' });
  tree = render();
  assert.deepEqual(pending.at(-1), ['profile:item', true]);
  find(tree, element => element.props.children === 'Discard changes').props.onClick();
  tree = render();
  assert.deepEqual(pending.at(-1), ['profile:item', false]);
  details = find(tree, element => Boolean(element.props.draft));
  details.props.onBusyChange(0, 'uploading');
  render();
  assert.deepEqual(pending.at(-1), ['profile:item', true]);
  state.unmount();
  assert.deepEqual(pending.at(-1), ['profile:item', false]);
});

test('pending product details keep structural actions from changing the selected editor', () => {
  const state = studioHookHarness();
  const { usePendingProductGuard } = loadTs('src/components/studio/usePendingProductGuard.ts', { react: state.react });
  let guard;
  const parentEvents = [];
  const render = () => state.render(() => { guard = usePendingProductGuard('profile', (...values) => parentEvents.push(values)); });
  let selected = 'product';
  const draft = { amount: '12.' };
  render();
  guard.onPendingChange('profile:product', true);
  render();
  for (const action of ['delete', 'move', 'duplicate', 'hide']) {
    let changed = false;
    assert.equal(guard.runIfClear(() => { selected = null; changed = true; }), false, action);
    assert.equal(changed, false, action);
  }
  assert.equal(selected, 'product');
  assert.deepEqual(draft, { amount: '12.' });
  assert.deepEqual(parentEvents, [['profile:product', true]]);
  guard.onPendingChange('profile:product', false);
  render();
  assert.equal(guard.runIfClear(() => { selected = null; }), true);
  assert.equal(selected, null);
});

test('pending product details disable the reorder handle with an accessible reason', () => {
  const { BlockRow } = loadTs('src/components/studio/BlockRow.tsx');
  const row = (reorderDisabled, customLayout) => renderToStaticMarkup(React.createElement(BlockRow, {
    block: { ...block(), metadata: { ...block().metadata, section: customLayout ? 'section' : undefined } },
    index: 0, count: 1, open: true, lifted: false, menuOpen: false, now: undefined, timezone: 'UTC', atLimit: false,
    reorderDisabled, handle: { onPointerDown() {}, onPointerMove() {}, onPointerUp() {}, onPointerCancel() {}, onKeyDown() {}, onBlur() {} },
    actions: { duplicate() {}, move() {}, remove() {}, toggleVisible() {}, toggleOpen() {} }, onMenuOpen() {}, onMenuClose() {},
  }));
  for (const customLayout of [false, true]) {
    const html = row(true, customLayout);
    assert.match(html, /class="studio-row-handle"[^>]*disabled=""/);
    assert.match(html, /aria-describedby="studio-reorder-hint studio-reorder-disabled-item"/);
    assert.match(html, /Apply or discard product details before reordering content\./);
  }
  assert.doesNotMatch(row(false, false), /studio-reorder-disabled/);
});

test('a product upload completing after a profile switch cannot attach to another product', async () => {
  const state = hooksHarness();
  let resolveUpload;
  const changes = [];
  const { ProductGalleryFields } = loadTs('src/components/studio/product/ProductGalleryFields.tsx');
  const { ImageUpload } = loadTs('src/components/studio/ImageUpload.tsx', { react: state.hooks,
    '@/lib/profileApi': { uploadImage: () => new Promise(resolve => { resolveUpload = resolve; }) },
    '@/lib/studio/prepareImage': { prepareImage: async file => file, checkDecodable: async () => {}, sizeError: () => '', MAX_IMAGE_EDGE: 1920, MAX_SOURCE_BYTES: 30 * 1024 * 1024 } });
  const gallery = scope => ProductGalleryFields({ images: [{ url: '', alt: 'My product' }], scope, busy: false,
    onChange: images => changes.push(images), onBusyChange() {} });
  let uploadProps = find(gallery('first:product'), element => element.props.operationKey).props;
  const render = () => state.render(() => ImageUpload(uploadProps));
  find(render(), element => element.type === 'input' && element.props.type === 'file').props.onChange({ target: { files: [new File(['image'], 'product.jpg', { type: 'image/jpeg' })], value: '' } });
  await new Promise(resolve => setImmediate(resolve));
  uploadProps = find(gallery('second:product'), element => element.props.operationKey).props;
  render();
  resolveUpload('/api/assets/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(changes, []);
});
