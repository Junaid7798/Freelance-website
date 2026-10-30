const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements } = require('./studio-hook-harness.cjs');

const AMAZON = 'https://www.amazon.com/dp/B000000001';
const SHOP = 'https://shop.test/item';
const find = (tree, predicate) => studioElements(tree, predicate)[0];

function fixture(destinationUrl = '') {
  const hooks = studioHookHarness();
  const { ProductFields } = loadTs('src/components/studio/product/ProductFields.tsx', { react: hooks.react });
  const { ProductDetailFields } = loadTs('src/components/studio/product/ProductDetailFields.tsx');
  let block = { id: 'item', type: 'link', title: 'Product', destinationUrl, isActive: false, sortOrder: 0,
    metadata: { product: { v: 1, relationship: 'own' } } };
  const pending = [];
  const render = () => hooks.render(() => ProductFields({ block, profileId: 'profile',
    onChange: patch => { block = { ...block, ...patch }; }, onPendingChange: (_scope, value) => pending.push(value) }));
  const details = () => find(render(), element => Boolean(element.props.draft));
  const fields = () => ProductDetailFields(details().props);
  const field = label => find(fields(), element => element.props.label === label);
  return { render, details, field, pending, get block() { return block; }, destination(value) { block = { ...block, destinationUrl: value }; },
    apply() { find(render(), element => element.props.children === 'Apply details').props.onClick(); render(); } };
}

test('an amount entered before an Amazon destination never becomes an explicit price opt-in', () => {
  const editor = fixture();
  editor.field('Price amount').props.onChange('12.50');
  editor.destination(AMAZON);
  assert.equal(editor.field('Show price on your page').props.checked, false);
  assert.equal(editor.details().props.draft.amount, '12.50');
  assert.equal(editor.pending.at(-1), true);
  editor.apply();
  assert.equal(editor.block.metadata.product.price.amount, 1250);
  assert.equal(editor.block.metadata.product.showPrice, undefined);
  assert.equal(editor.block.metadata.price, undefined);
});

test('implicit price visibility follows host changes while preserving pending gallery and upload state', () => {
  const editor = fixture(AMAZON);
  const details = editor.details();
  details.props.onChange({ ...details.props.draft, amount: '20', images: [{ url: 'https://images.test/item.jpg', alt: 'My item' }] });
  editor.details().props.onBusyChange(0, 'uploading');
  editor.destination(SHOP);
  assert.equal(editor.field('Show price on your page').props.checked, true);
  assert.equal(editor.details().props.busy, true);
  assert.equal(editor.details().props.draft.images[0].url, 'https://images.test/item.jpg');
  assert.equal(editor.pending.at(-1), true);
  editor.details().props.onBusyChange(0, 'idle');
  editor.apply();
  assert.equal(editor.block.metadata.product.showPrice, undefined);
  assert.equal(editor.block.metadata.price, '$20.00');
  editor.destination(AMAZON);
  assert.equal(editor.field('Show price on your page').props.checked, false);
});

test('explicit true and false price choices stay stable across host changes and apply', () => {
  for (const override of [true, false]) {
    const editor = fixture(override ? AMAZON : SHOP);
    editor.field('Price amount').props.onChange('10');
    editor.field('Show price on your page').props.onChange(override);
    for (const destination of [SHOP, AMAZON, SHOP, AMAZON]) {
      editor.destination(destination);
      assert.equal(editor.field('Show price on your page').props.checked, override);
    }
    editor.apply();
    assert.equal(editor.block.metadata.product.showPrice, override);
    assert.equal(editor.block.metadata.price, override ? '$10.00' : undefined);
    editor.destination(SHOP);
    assert.equal(editor.field('Show price on your page').props.checked, override);
    editor.destination(AMAZON);
    assert.equal(editor.field('Show price on your page').props.checked, override);
  }
});
