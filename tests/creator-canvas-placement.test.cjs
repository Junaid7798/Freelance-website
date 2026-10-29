const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { updateCanvasPlacement, clearCanvasPlacement } = loadTs('src/lib/studio/canvasPlacement.ts', { __globals: { structuredClone } });
const desktop = { xPercent: 10, yPx: 20, widthPercent: 80, minHeightPx: 120, rotation: 0, layer: 1 };
const profile = () => ({ blocks: [{ id: 'one', metadata: { section: 'first' } }], pageLayout: { version: 2, enabled: true,
  sections: [{ id: 'first' }], canvas: { version: 1, sections: [] } } });

test('desktop and mobile edits preserve content and reset mobile without changing desktop', () => {
  const original = profile();
  const first = updateCanvasPlacement(original, 'one', 'desktop', desktop);
  assert.equal(first.ok, true);
  assert.equal(original.pageLayout.canvas.sections.length, 0);
  const mobile = { ...desktop, xPercent: 0, widthPercent: 100 };
  const second = updateCanvasPlacement(first.profile, 'one', 'mobile', mobile);
  assert.equal(second.ok, true);
  const reset = updateCanvasPlacement(second.profile, 'one', 'mobile', null);
  assert.equal(reset.ok, true);
  const element = reset.profile.pageLayout.canvas.sections[0].elements[0];
  assert.deepEqual({ ...element.desktop }, desktop);
  assert.equal(element.mobile, undefined);
  assert.equal(reset.profile.blocks, original.blocks);
});

test('returning an item to flow removes both placements without changing its content', () => {
  const source = profile();
  const positioned = updateCanvasPlacement(source, 'one', 'desktop', desktop).profile;
  const mobile = updateCanvasPlacement(positioned, 'one', 'mobile', desktop).profile;
  const result = clearCanvasPlacement(mobile, 'one');
  assert.equal(result.ok, true);
  assert.equal(result.profile.pageLayout.canvas.sections[0].elements.length, 0);
  assert.equal(result.profile.blocks, source.blocks);
  assert.equal(mobile.pageLayout.canvas.sections[0].elements[0].mobile.widthPercent, 80);
});

test('invalid placements and missing blocks never mutate the profile', () => {
  const source = profile();
  assert.equal(updateCanvasPlacement(source, 'missing', 'desktop', desktop).ok, false);
  assert.equal(updateCanvasPlacement(source, 'one', 'mobile', desktop).ok, false);
  assert.equal(updateCanvasPlacement(source, 'one', 'desktop', { ...desktop, widthPercent: 200 }).ok, false);
  assert.equal(source.pageLayout.canvas.sections.length, 0);
});
