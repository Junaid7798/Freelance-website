const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { reconcileCanvasWithBlocks } = loadTs('src/lib/studio/reconcileCanvas.ts');
const position = { xPercent: 0, yPx: 0, widthPercent: 100, minHeightPx: 50, rotation: 0, layer: 0 };
const profile = enabled => ({ blocks: [{ id: 'one', metadata: { section: 'a' } }, { id: 'two', metadata: { section: 'a' } }],
  pageLayout: { version: 2, enabled, sections: [{ id: 'a' }, { id: 'b' }], canvas: { version: 1, sections: [{ sectionId: 'a', elements: [
    { blockId: 'one', desktop: position }, { blockId: 'two', desktop: position },
  ] }] } } });

test('deletion removes only the deleted placement even with a disabled layout', () => {
  for (const enabled of [true, false]) {
    const source = profile(enabled);
    const changed = reconcileCanvasWithBlocks({ ...source, blocks: [source.blocks[1]] });
    assert.equal(changed.pageLayout.canvas.sections[0].elements.length, 1);
    assert.equal(changed.pageLayout.canvas.sections[0].elements[0].blockId, 'two');
    assert.equal(source.pageLayout.canvas.sections[0].elements.length, 2);
  }
});

test('moving a block retains placement in its new section', () => {
  const source = profile(true);
  const changed = reconcileCanvasWithBlocks({ ...source, blocks: [{ ...source.blocks[0], metadata: { section: 'b' } }, source.blocks[1]] });
  assert.equal(changed.pageLayout.canvas.sections.find(section => section.sectionId === 'a').elements[0].blockId, 'two');
  assert.equal(changed.pageLayout.canvas.sections.find(section => section.sectionId === 'b').elements[0].blockId, 'one');
});
