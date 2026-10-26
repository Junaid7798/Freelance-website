const test = require('node:test');
const assert = require('node:assert/strict');
const { block, profile, render } = require('./engine-render-harness.cjs');

const TEMPLATES = ['canvas', 'motion', 'press'];

const CARDS = { canvas: ['engine-tile"', 'engine-tile engine-tile-text'], motion: ['engine-still"', 'engine-credit"'], press: ['engine-clip"', 'engine-clip"'] };

test('each composition draws its own header and card from the creator’s content, with or without a picture', () => {
  for (const [template, [pictured, plain]] of Object.entries(CARDS)) {
    const owned = { ...profile(template), blocks: [block('Creator selected work', 'bento_card', { thumbnailUrl: 'https://example.com/work.webp', subtitle: 'An owned description' })] };
    const before = JSON.stringify(owned);
    const withPicture = render(owned);
    const order = [`data-template="${template}"`, `engine-${template}-header`, pictured].map(token => withPicture.indexOf(token));
    assert.ok(order.every(position => position >= 0) && order[0] < order[1] && order[1] < order[2], `${template} header precedes its cards`);
    for (const text of ['Creator selected work', 'An owned description', 'https://example.com/work.webp']) assert.ok(withPicture.includes(text), text);
    assert.equal(JSON.stringify(owned), before);

    const bare = render({ ...profile(template, { headerLayout: 'classic' }), blocks: [block('Only my destination')] });
    assert.ok(bare.includes(plain), plain);
    assert.match(bare, /href="https:\/\/example.com\/Only/);
    assert.doesNotMatch(bare, /<img|engine-cover|engine-avatar |engine-price|SOLD OUT|2026-/);
  }
});

test('long names are marked so each wordmark can scale, including very long ones', () => {
  for (const template of TEMPLATES) {
    const long = { ...profile(template), displayName: 'A creator with a rather long display name' };
    assert.match(render(long), /data-name-length="xlong"/);
    const medium = { ...profile(template), displayName: 'A creator with a long-ish name' };
    assert.match(render(medium), /data-name-length="long"/);
    assert.doesNotMatch(render(profile(template)), /data-name-length/);
  }
});

test('Press shows a spotlighted press kit as its own banner and leaves the kit out of clipping numbers', () => {
  const own = profile('press');
  own.blocks = [block('The press kit', 'link', { isSpotlight: true, sortOrder: 0 }), block('A feature', 'link', { sortOrder: 1 })];
  const html = render(own);
  assert.match(html, /engine-kit"/);
  assert.equal((html.match(/engine-clip"/g) || []).length, 1);
  assert.match(html, /engine-clip-number" aria-hidden="true"><\/span>/, 'numbers come from a CSS counter, not the block position');
});

test('plain-row arrangements fall back to the shared rows for the three compositions', () => {
  for (const template of TEMPLATES) {
    const own = profile(template, { contentLayout: 'directory' });
    own.blocks = [block('A destination', 'bento_card', { thumbnailUrl: 'https://example.com/work.webp' })];
    const html = render(own);
    assert.match(html, /engine-link-row/);
    assert.doesNotMatch(html, /engine-tile"|engine-still"|engine-clip"/);
  }
});
