const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const api = loadTs('src/lib/studio/pageLayout.ts', { __globals: { crypto, structuredClone } });
const plain = value => JSON.parse(JSON.stringify(value));
const section = id => ({ id, arrangement: 'grid', columns: 4, mobileColumns: 2, aspect: 'auto', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content' });
const block = (id, section) => ({ id, type: 'link', title: id, isActive: true, sortOrder: 99, metadata: { section, span: 4, product: { v: 1, relationship: 'sponsored' } } });
const source = () => ({ id: 'profile', pageLayout: { version: 1, enabled: true, sections: ['a', 'b', 'empty'].map(section) }, blocks: [block('a1', 'a'), block('a2', 'a'), block('a3', 'a'), block('b1', 'b'), block('b2', 'b')] });
const ids = value => plain(value.blocks.map(item => item.id));

test('moves to start, end and within another section including an empty section', () => {
  const original = source();
  const before = plain(original);
  assert.deepEqual(ids(api.moveToSection(original, 'a2', 'b', 'start')), ['a1', 'a3', 'a2', 'b1', 'b2']);
  assert.deepEqual(ids(api.moveToSection(original, 'a2', 'b', 'end')), ['a1', 'a3', 'b1', 'b2', 'a2']);
  assert.deepEqual(ids(api.moveToSection(original, 'a2', 'b', 1)), ['a1', 'a3', 'b1', 'a2', 'b2']);
  const empty = api.moveToSection(original, 'a2', 'empty', 0);
  assert.deepEqual(ids(empty), ['a1', 'a3', 'b1', 'b2', 'a2']);
  assert.equal(empty.blocks[4].metadata.section, 'empty');
  assert.equal(empty.blocks[4].metadata.span, 4);
  assert.deepEqual(plain(empty.blocks[4].metadata.product), { v: 1, relationship: 'sponsored' });
  assert.deepEqual(plain(original), before);
});

test('same section indexes refer to final positions after removal', () => {
  const original = source();
  assert.deepEqual(ids(api.moveToSection(original, 'a1', 'a', 2)), ['a2', 'a3', 'a1', 'b1', 'b2']);
  assert.deepEqual(ids(api.moveToSection(original, 'a3', 'a', 0)), ['a3', 'a1', 'a2', 'b1', 'b2']);
  assert.deepEqual(ids(api.moveToSection(original, 'a2', 'a', 99)), ['a1', 'a3', 'a2', 'b1', 'b2']);
  assert.deepEqual(ids(api.moveToSection(original, 'a2', 'a', -3)), ['a2', 'a1', 'a3', 'b1', 'b2']);
});

test('missing blocks/sections, invalid indexes and dormant custom layouts stay untouched', () => {
  const original = source();
  for (const args of [['missing', 'a', 0], ['a1', 'missing', 0], ['a1', 'a', NaN], ['a1', 'a', 1.5]]) assert.equal(api.moveToSection(original, ...args), original);
  const dormant = { ...original, pageLayout: { ...original.pageLayout, enabled: false } };
  assert.equal(api.moveToSection(dormant, 'a1', 'b', 'end'), dormant);
  assert.equal(api.addSection(dormant).profile, dormant);
  assert.equal(api.deleteSection(dormant, 'a').profile, dormant);
  assert.equal(api.duplicateSection(dormant, 'a').profile, dormant);
  assert.equal(api.updateSection(dormant, 'a', {}).profile, dormant);
  assert.equal(api.moveSection(dormant, 'a', 1).profile, dormant);
});

test('move section changes section and canonical block order without losing contents', () => {
  const original = source();
  const before = plain(original);
  const result = api.moveSection(original, 'b', -1);
  assert.equal(result.ok, true);
  assert.deepEqual(plain(result.profile.pageLayout.sections.map(item => item.id)), ['b', 'a', 'empty']);
  assert.deepEqual(ids(result.profile), ['b1', 'b2', 'a1', 'a2', 'a3']);
  assert.deepEqual(plain(result.profile.blocks.map(item => item.sortOrder)), [0, 1, 2, 3, 4]);
  for (const item of result.profile.blocks) {
    const initial = original.blocks.find(candidate => candidate.id === item.id);
    assert.deepEqual(plain({ ...item, sortOrder: initial.sortOrder }), plain(initial));
  }
  assert.deepEqual(plain(original), before);
  assert.equal(api.moveSection(original, 'a', -1).profile, original);
  assert.equal(api.moveSection(original, 'missing', 1).profile, original);
});
