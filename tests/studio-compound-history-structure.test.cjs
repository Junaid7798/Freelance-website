const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const history = loadTs('src/lib/studio/contentHistory.ts', { __globals: { structuredClone } });
const block = { id: 'one', type: 'link', title: 'Old', sortOrder: 0, isActive: true,
  metadata: { layout: 'wide', section: 'first', span: 2, price: '$1', product: { relationship: 'own' } } };
const layout = { version: 1, enabled: true, sections: [{ id: 'first', columns: 2 }] };

test('structural snapshots restore section, span and layout while preserving latest words and product', () => {
  const before = { blocks: [block], socials: [], pageLayout: layout };
  const state = history.recordContent(history.EMPTY_CONTENT_HISTORY, before, 'section-edit', 'First');
  const current = { ...before, pageLayout: { ...layout, enabled: false }, blocks: [{ ...block, title: 'New',
    metadata: { ...block.metadata, section: 'second', span: 4, price: '$9', product: { relationship: 'affiliate' } } }] };
  const restored = history.appliedContent(current, history.undoContent(state, current));
  assert.equal(restored.pageLayout.enabled, true);
  assert.equal(restored.blocks[0].metadata.section, 'first');
  assert.equal(restored.blocks[0].metadata.span, 2);
  assert.equal(restored.blocks[0].title, 'New');
  assert.equal(restored.blocks[0].metadata.price, '$9');
  assert.equal(restored.blocks[0].metadata.product.relationship, 'affiliate');
});

test('absent layout and section/span restore absence without adding legacy snapshot keys', () => {
  const before = { blocks: [{ ...block, metadata: { price: '$1' } }], socials: [] };
  assert.equal(Object.hasOwn(history.contentSnapshot(before), 'pageLayout'), false);
  const state = history.recordContent(history.EMPTY_CONTENT_HISTORY, before, 'layout', 'Custom layout');
  const current = { blocks: [block], socials: [], pageLayout: layout };
  const restored = history.appliedContent(current, history.undoContent(state, current));
  assert.equal(Object.hasOwn(restored, 'pageLayout'), false);
  assert.equal(Object.hasOwn(restored.blocks[0].metadata, 'section'), false);
  assert.equal(Object.hasOwn(restored.blocks[0].metadata, 'span'), false);
});

test('new actions describe undo and redo in ordinary words', () => {
  const expected = { layout: 'layout change', 'section-add': 'add section', 'section-delete': 'delete section',
    'section-duplicate': 'duplicate section', 'section-edit': 'section settings', 'move-to-section': 'move to section',
    span: 'block span', 'template-change': 'template change' };
  for (const [action, label] of Object.entries(expected)) assert.equal(history.contentActionText(action), label);
});

test('delete section is one step restoring settings and membership while latest surviving content stays', () => {
  const before = { blocks: [block, { ...block, id: 'two', metadata: { section: 'second', span: 3 } }], socials: [],
    pageLayout: { ...layout, sections: [{ id: 'first', columns: 2 }, { id: 'second', columns: 4, gap: 'roomy', surface: 'card' }] } };
  const state = history.recordContent(history.EMPTY_CONTENT_HISTORY, before, 'section-delete', 'Second');
  const current = { ...before, blocks: before.blocks.map((item, index) => ({ ...item, title: `Current ${index}`,
    thumbnailUrl: 'https://example.com/new.webp', destinationUrl: 'https://example.com/current',
    metadata: { ...item.metadata, section: 'first', price: '$99', badgeText: 'Latest', product: { relationship: 'affiliate' } } })), pageLayout: layout };
  const undone = history.undoContent(state, current);
  const restored = history.appliedContent(current, undone);
  assert.equal(undone.state.history.length, 0);
  assert.equal(restored.pageLayout.sections.length, 2);
  assert.equal(restored.pageLayout.sections[1].gap, 'roomy');
  assert.equal(restored.blocks[1].metadata.section, 'second');
  assert.equal(restored.blocks[1].metadata.span, 3);
  assert.equal(restored.blocks[1].title, 'Current 1');
  assert.equal(restored.blocks[1].destinationUrl, 'https://example.com/current');
  assert.equal(restored.blocks[1].thumbnailUrl, 'https://example.com/new.webp');
  assert.equal(restored.blocks[1].metadata.price, '$99');
  assert.equal(restored.blocks[1].metadata.badgeText, 'Latest');
  const redone = history.appliedContent(restored, history.redoContent(undone.state, restored));
  assert.equal(redone.pageLayout.sections.length, 1);
  assert.equal(redone.blocks[1].metadata.section, 'first');
  assert.equal(redone.blocks[1].title, 'Current 1');
});

test('duplicate section undo removes its copies once and redo restores their latest words', () => {
  const before = { blocks: [block], socials: [], pageLayout: layout };
  const state = history.recordContent(history.EMPTY_CONTENT_HISTORY, before, 'section-duplicate', 'First');
  const current = { ...before, blocks: [{ ...block, title: 'Latest original' }, { ...block, id: 'copy', title: 'Edited copy',
    sortOrder: 1, metadata: { section: 'copy-section', price: '$7' } }],
    pageLayout: { ...layout, sections: [...layout.sections, { id: 'copy-section', columns: 2 }] } };
  const undone = history.undoContent(state, current);
  const restored = history.appliedContent(current, undone);
  assert.equal(restored.blocks.length, 1);
  assert.equal(restored.blocks[0].title, 'Latest original');
  assert.equal(restored.pageLayout.sections.length, 1);
  const redone = history.appliedContent(restored, history.redoContent(undone.state, restored));
  assert.equal(redone.blocks.length, 2);
  assert.equal(redone.blocks[1].title, 'Edited copy');
  assert.equal(redone.blocks[1].metadata.price, '$7');
  assert.equal(redone.pageLayout.sections.length, 2);
});
