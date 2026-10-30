const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { canvasReferencesMatchProfile } = loadTs('src/lib/validation/canvasReferences.ts');
const { mobileCanvasElements } = loadTs('src/lib/studio/canvasMobile.ts');

const position = { xPercent: 1, yPx: 2, widthPercent: 90, minHeightPx: 50, rotation: 0, layer: 1 };
const canvas = { version: 1, sections: [{ sectionId: 'first', elements: [{ blockId: 'one', desktop: position }] }] };
const profile = () => ({ pageLayout: { enabled: true, sections: [{ id: 'first' }, { id: 'second' }] }, blocks: [{ id: 'one', metadata: {} }] });

test('canvas references must match existing blocks and their effective sections', () => {
  assert.equal(canvasReferencesMatchProfile(canvas, profile()), true);
  const moved = profile();
  moved.blocks[0].metadata.section = 'second';
  assert.equal(canvasReferencesMatchProfile(canvas, moved), false);
  assert.equal(canvasReferencesMatchProfile(canvas, { ...profile(), blocks: [] }), false);
  assert.equal(canvasReferencesMatchProfile(canvas, { ...profile(), pageLayout: { enabled: false, sections: [{ id: 'first' }] } }), false);
  assert.equal(canvasReferencesMatchProfile({ ...canvas, sections: [{ sectionId: 'missing', elements: [] }] }, profile()), false);
});

test('mobile keeps source order and defaults to natural flow until explicitly positioned', () => {
  const result = mobileCanvasElements([{ blockId: 'one', desktop: position }, { blockId: 'two', desktop: position, mobile: position }]);
  assert.equal(result[0].mode, 'flow');
  assert.equal(result[1].mode, 'positioned');
  assert.equal(result[1].placement.widthPercent, 90);
  assert.notEqual(result[1].placement, position);
});
