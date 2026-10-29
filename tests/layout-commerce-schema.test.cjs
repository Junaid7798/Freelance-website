const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { validateBlocks } = loadTs('src/lib/validation/blocks.ts');
const { validateProfile } = loadTs('src/lib/validation/profile.ts');
const { FLAGSHIP_PROFILES } = loadTs('src/lib/mockData.ts');
const plain = value => JSON.parse(JSON.stringify(value));
const base = FLAGSHIP_PROFILES.alex;
const block = (type, extras = {}) => ({ id: 'p', type, title: 'Item', ...extras });
const section = (extras = {}) => ({ id: 'featured', ...extras });
const layout = (sections = [section()], extras = {}) => ({ version: 1, enabled: true, sections, ...extras });

test('future layout versions fail closed instead of being silently discarded', () => {
  assert.throws(() => validateProfile({ ...base, pageLayout: { version: 3, enabled: true, sections: [section()] } }), /newer layout/);
  assert.ok(validateProfile({ ...base, pageLayout: layout() }).pageLayout);
  assert.equal('pageLayout' in validateProfile(base), false);
});

test('builder layouts are retained only when their references and fields are valid', () => {
  const canvas = { version: 1, sections: [{ sectionId: 'featured', elements: [] }] };
  const pageLayout = { version: 2, enabled: true, sections: [section()], canvas };
  const result = validateProfile({ ...base, pageLayout });
  assert.equal(result.pageLayout.version, 2);
  assert.deepEqual(plain(result.pageLayout.canvas), canvas);
  assert.throws(() => validateProfile({ ...base, pageLayout: { ...pageLayout, canvas: { ...canvas, sections: [{ sectionId: 'missing', elements: [] }] } } }), /missing or moved/);
  assert.throws(() => validateProfile({ ...base, pageLayout: { ...pageLayout, sections: [section({ columns: 7 })] } }), /Invalid builder layout/);
  assert.throws(() => validateProfile({ ...base, pageLayout: { ...pageLayout, sections: [section({ unknownSetting: true })] } }), /Invalid builder layout/);
  assert.throws(() => validateProfile({ ...base, pageLayout: { ...pageLayout, version: 1 } }), /Invalid builder layout version/);
  assert.throws(() => validateProfile({ ...base, blocks: [block('link', { metadata: { section: 'bad id' } })], pageLayout }), /Invalid builder section reference/);
  assert.throws(() => validateProfile({ ...base, blocks: [block('link', { metadata: { section: 'missing' } })], pageLayout }), /Invalid builder section reference/);
  assert.throws(() => validateProfile({ ...base, blocks: [block('link', { id: ' one ' })], pageLayout }), /Invalid builder block identifier/);
  assert.throws(() => validateProfile({ ...base, blocks: [block('link', { id: 'x'.repeat(101) })], pageLayout }), /at most 100 characters/);
});

test('page layout normalizes defaults and retains unique valid sections only', () => {
  const result = validateProfile({ ...base, pageLayout: layout([section(), section({ name: 'duplicate' }), { id: 'bad id' }, section({ id: 'secondary' })]) });
  assert.deepEqual(plain(result.pageLayout), {
    version: 1, enabled: true, sections: [
      { id: 'featured', arrangement: 'list', columns: 1, mobileColumns: 1, aspect: 'auto', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content' },
      { id: 'secondary', arrangement: 'list', columns: 1, mobileColumns: 1, aspect: 'auto', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content' },
    ],
  });
});

test('page layout keeps optional name and unknown block section without mutating metadata', () => {
  const source = { ...base, pageLayout: layout([section({ name: '  Picks  ', arrangement: 'grid', columns: 4, mobileColumns: 2, aspect: 'portrait', gap: 'roomy', align: 'center', spaceAbove: 'l', surface: 'card', width: 'full-bleed' })]), blocks: [block('link', { metadata: { section: 'not-declared', span: 3 } })] };
  const result = validateProfile(source);
  assert.equal(result.pageLayout.sections[0].name, 'Picks');
  assert.equal(result.pageLayout.sections[0].columns, 4);
  assert.equal(result.blocks[0].metadata.section, 'not-declared');
  assert.equal(result.blocks[0].metadata.span, 3);
  assert.equal(source.blocks[0].metadata.section, 'not-declared');
});

test('page layout and section metadata cap, drop invalid, and omit absent keys', () => {
  assert.equal('pageLayout' in validateProfile(base), false);
  assert.equal('section' in validateBlocks([block('link')])[0].metadata, false);
  assert.equal('span' in validateBlocks([block('link')])[0].metadata, false);
  assert.equal('pageLayout' in validateProfile({ ...base, pageLayout: layout([]) }), false);
  const tooMany = Array.from({ length: 13 }, (_, index) => section({ id: 's-' + index }));
  assert.ok(validateProfile({ ...base, pageLayout: layout(tooMany) }).pageLayout.sections.length <= 12);
  assert.equal('section' in validateBlocks([block('link', { metadata: { section: 'Bad ID' } })])[0].metadata, false);
  assert.equal('span' in validateBlocks([block('link', { metadata: { span: 5 } })])[0].metadata, false);
  assert.equal('commerce' in validateProfile({ ...base, commerce: { disclosureText: 'x'.repeat(400) } }), false);
});

test('products are link and bento metadata only; malformed top level falls back safely', () => {
  for (const type of ['link', 'bento_card']) {
    const product = validateBlocks([block(type, { metadata: { product: { v: 1, relationship: 'own', showPrice: false } } })])[0].metadata.product;
    assert.deepEqual(plain(product), { v: 1, relationship: 'own', showPrice: false });
  }
  for (const type of ['media_embed', 'audio_track']) assert.equal('product' in validateBlocks([block(type, { metadata: { product: { v: 1, relationship: 'own' } } })])[0].metadata, false);
  for (const malformed of [null, 'bad', 7, [], {}]) {
    const product = validateBlocks([block('link', { metadata: { product: malformed } })])[0].metadata.product;
    assert.deepEqual(plain(product), { v: 1, relationship: 'affiliate' });
  }
  assert.deepEqual(plain(validateBlocks([block('link', { metadata: { product: { relationship: 'sponsored', merchant: 'kept' } } })])[0].metadata.product), { v: 1, relationship: 'sponsored', merchant: 'kept' });
});

test('product optional details isolate invalid fields and validate money and image ownership', () => {
  const product = validateBlocks([block('link', { metadata: { product: {
    v: 1, relationship: 'sponsored', price: { amount: 1250, currency: 'USD' }, compareAt: { amount: 2000, currency: 'USD' }, availability: 'low',
    merchant: 'x'.repeat(60), cta: 'Shop now', imageAlt: 'Cover', images: [
      { url: 'https://example.com/owned.jpg', alt: 'Owned' }, { url: 'javascript:alert(1)', alt: 'Bad' }, { url: 'https://example.com/no-alt.jpg' },
    ], showPrice: false,
  } } })])[0].metadata.product;
  assert.equal(product.relationship, 'sponsored');
  assert.deepEqual(plain(product.price), { amount: 1250, currency: 'USD' });
  assert.equal(product.compareAt.amount, 2000);
  assert.equal(product.merchant.length, 60);
  assert.equal(product.showPrice, false);
  assert.deepEqual(plain(product.images), [{ url: 'https://example.com/owned.jpg', alt: 'Owned' }]);
  const longText = validateBlocks([block('link', { metadata: { product: { v: 1, relationship: 'own', merchant: 'm'.repeat(61), cta: 'c'.repeat(25), imageAlt: 'a'.repeat(151) } } })])[0].metadata.product;
  assert.deepEqual(plain(longText), { v: 1, relationship: 'own' });
  const isolated = validateBlocks([block('link', { metadata: { product: { v: 1, relationship: 'bad', price: { amount: 1.2, currency: 'USD' }, compareAt: { amount: 9, currency: 'EUR' }, availability: 'unknown', cta: 5, images: 'bad' } } })])[0].metadata.product;
  assert.deepEqual(plain(isolated), { v: 1, relationship: 'affiliate' });
  const kept = validateBlocks([block('link', { metadata: { product: { v: 1, relationship: 'own', price: { amount: 0, currency: 'JPY' }, compareAt: { amount: 0, currency: 'JPY' } } } })])[0].metadata.product;
  assert.deepEqual(plain(kept.price), { amount: 0, currency: 'JPY' });
  assert.equal('compareAt' in kept, false);
});

test('product currency, bounds and disclosure survive malformed optional product data', () => {
  for (const amount of [-1, 100000001, 1.5, Number.MAX_SAFE_INTEGER + 1, '10']) {
    const result = validateBlocks([block('link', { metadata: { product: { v: 1, relationship: 'affiliate', price: { amount, currency: 'USD' } } } })])[0].metadata.product;
    assert.equal('price' in result, false);
  }
  for (const currency of ['XXX', 'US', '', 42]) {
    const result = validateBlocks([block('link', { metadata: { product: { v: 1, relationship: 'affiliate', price: { amount: 10, currency } } } })])[0].metadata.product;
    assert.equal('price' in result, false);
  }
  const profile = validateProfile({ ...base, commerce: { disclosureText: 'Paid placement' }, blocks: [block('link', { metadata: { product: null } })] });
  assert.equal(profile.commerce.disclosureText, 'Paid placement');
  assert.equal(profile.blocks[0].metadata.product.relationship, 'affiliate');
  const normalizedLegacy = validateProfile(base);
  assert.equal(JSON.stringify(validateProfile(normalizedLegacy)), JSON.stringify(normalizedLegacy));
});
