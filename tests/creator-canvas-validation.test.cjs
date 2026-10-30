const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

const { validateCreatorCanvas } = loadTs('src/lib/validation/creatorCanvas.ts');
const placement = { xPercent: 0, yPx: 0, widthPercent: 100, minHeightPx: 100, rotation: 0, layer: 1 };
const canvas = () => ({ version: 1, sections: [{ sectionId: 'section-1', elements: [{ blockId: 'block-1', desktop: { ...placement } }] }] });

test('canvas validation preserves optional mobile geometry and rejects unknown data', () => {
  const input = canvas();
  input.sections[0].elements[0].mobile = { ...placement, widthPercent: 90, injected: 'ignored' };
  assert.equal(validateCreatorCanvas(input), undefined);
  delete input.sections[0].elements[0].mobile.injected;
  assert.deepEqual({ ...validateCreatorCanvas(input).sections[0].elements[0].mobile }, { ...placement, widthPercent: 90 });
  assert.equal(validateCreatorCanvas(canvas()).sections[0].elements[0].mobile, undefined);
});

test('canvas validation rejects invalid geometry, duplicate references and future versions', () => {
  const invalid = canvas();
  invalid.sections[0].elements[0].desktop.widthPercent = Infinity;
  assert.equal(validateCreatorCanvas(invalid), undefined);
  const duplicate = canvas();
  duplicate.sections[0].elements.push({ ...duplicate.sections[0].elements[0] });
  assert.equal(validateCreatorCanvas(duplicate), undefined);
  assert.equal(validateCreatorCanvas({ ...canvas(), version: 2 }), undefined);
  const badMobile = canvas();
  badMobile.sections[0].elements[0].mobile = { ...placement, minHeightPx: 0 };
  assert.equal(validateCreatorCanvas(badMobile), undefined);
  const outside = canvas();
  outside.sections[0].elements[0].desktop.xPercent = 1;
  assert.equal(validateCreatorCanvas(outside), undefined);
});
