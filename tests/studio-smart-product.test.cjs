const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements } = require('./studio-hook-harness.cjs');
const globals = { __globals: { crypto, structuredClone, window: { requestAnimationFrame: callback => callback() } } };
const smart = loadTs('src/lib/studio/smartAdd.ts', globals);
const urls = [
  ['https://www.amazon.com/dp/B012345678?tag=creator-20&x=%2f+keep#offer', 'affiliate'],
  ['https://amzn.to/AbC123', 'affiliate'],
  ['https://www.etsy.com/listing/123456789/handmade-cup', 'own'],
  ['https://creator.myshopify.com/products/linen-shirt', 'own'],
  ['https://www.awin1.com/cread.php?awinmid=123&awinaffid=456', 'affiliate'],
  ['https://www.shareasale.com/r.cfm?b=123&u=456&m=789', 'affiliate'],
  ['https://brand.sjv.io/c/123/456/789', 'affiliate'],
  ['https://click.linksynergy.com/fs-bin/click?id=abc&offerid=123', 'affiliate'],
  ['https://liketk.it/abc123', 'affiliate'],
  ['https://go.shopmy.us/p-123456', 'affiliate'],
];

test('product detection is opt-in and exact merchant destinations survive block creation', () => {
  for (const [url, relationship] of urls) {
    assert.equal(smart.classifyInput(url).draft.product, undefined, url);
    const result = smart.classifyInput(url, [], { products: true });
    assert.equal(result.status, 'block', url);
    assert.equal(result.draft.type, 'link', url);
    assert.equal(result.draft.kind, 'product', url);
    assert.equal(result.draft.product.relationship, relationship, url);
    const block = smart.buildSmartBlock(result.draft, 0);
    assert.equal(block.destinationUrl, url);
    assert.equal(block.metadata.product.relationship, relationship);
    assert.equal(smart.buildSmartBlock(result.draft, 0, 'bento_card').metadata.product.relationship, relationship);
    if (relationship === 'affiliate') assert.match(result.draft.note, /affiliate/i);
  }
});

test('corporate homepages, spoofed hosts and ordinary social profiles remain ordinary', () => {
  for (const url of ['https://amazon.com', 'https://etsy.com', 'https://shop.myshopify.com', 'https://impact.com',
    'https://shareasale.com', 'https://go.shopmy.us', 'https://amazon.com.evil.test/dp/B012345678', 'https://instagram.com/creator']) {
    assert.equal(smart.classifyInput(url, [], { products: true }).draft.product, undefined, url);
  }
});

function fixture(commerceEnabled = true) {
  const state = studioHookHarness();
  const { SmartAdd } = loadTs('src/components/studio/SmartAdd.tsx', { ...globals, react: state.react });
  const props = { blocks: [], socials: [], limit: 60, commerceEnabled, onAddSocial() {}, onSocialToLink() {},
    onAddBlock: block => props.blocks.push(block), onRetype: block => { props.blocks = [block]; } };
  const render = () => state.render(() => SmartAdd(props));
  const find = (tree, predicate) => studioElements(tree, predicate)[0];
  const paste = url => find(render(), element => element.props.id === 'studio-smart-add-input').props.onPaste({ clipboardData: { getData: () => url }, preventDefault() {} });
  return { props, render, find, paste };
}

test('product paste offers an ordinary link that retains current title, uploads and user edits', () => {
  const f = fixture();
  f.paste(urls[0][0]);
  assert.equal(f.props.blocks[0].metadata.product.relationship, 'affiliate');
  f.props.blocks[0] = { ...f.props.blocks[0], title: 'My chosen title', subtitle: 'My words', thumbnailUrl: 'https://images.test/my-upload.jpg',
    metadata: { ...f.props.blocks[0].metadata, badge: 'My badge', section: 'collection' } };
  const menu = f.find(f.render(), element => Array.isArray(element.props.items));
  const ordinary = menu.props.items.find(item => /ordinary link/i.test(item.label));
  assert.ok(ordinary);
  ordinary.onSelect();
  const block = f.props.blocks[0];
  assert.equal(block.metadata.product, undefined);
  assert.equal(block.destinationUrl, urls[0][0]);
  assert.equal(block.title, 'My chosen title');
  assert.equal(block.subtitle, 'My words');
  assert.equal(block.thumbnailUrl, 'https://images.test/my-upload.jpg');
  assert.equal(block.metadata.badge, 'My badge');
  assert.equal(block.metadata.section, 'collection');
});

test('paste honors capability and the existing sixty-block limit', () => {
  const paused = fixture(false);
  paused.paste(urls[3][0]);
  const ordinaryChoice = paused.find(paused.render(), element => element.props.children === 'Add as link');
  ordinaryChoice?.props.onClick();
  assert.equal(paused.props.blocks[0].metadata?.product, undefined);
  const full = fixture();
  full.props.blocks = Array.from({ length: 60 }, (_, index) => ({ id: String(index) }));
  full.paste(urls[0][0]);
  assert.equal(full.props.blocks.length, 60);
});
