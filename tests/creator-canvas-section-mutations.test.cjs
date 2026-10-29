const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { moveToSection, deleteSection, duplicateSection } = loadTs('src/lib/studio/pageLayout.ts', { __globals: { crypto, structuredClone } });
const { canvasReferencesMatchProfile } = loadTs('src/lib/validation/canvasReferences.ts');
const section = id => ({ id, arrangement: 'list', columns: 1, mobileColumns: 1, aspect: 'auto', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content' });
const placement = { xPercent: 0, yPx: 2, widthPercent: 100, minHeightPx: 50, rotation: 0, layer: 1 };
const profile = () => ({ blocks: [{ id: 'one', type: 'link', title: 'Owned', sortOrder: 0, metadata: { section: 'a' } }], pageLayout: { version: 2, enabled: true,
  sections: [section('a'), section('b')], canvas: { version: 1, sections: [{ sectionId: 'a', elements: [{ blockId: 'one', desktop: placement }] }] } } });

test('moving or deleting a section moves canvas references with its content', () => {
  for (const result of [moveToSection(profile(), 'one', 'b', 'end'), deleteSection(profile(), 'a').profile]) {
    assert.equal(result.pageLayout.version, 2);
    assert.equal(result.blocks[0].metadata.section, 'b');
    assert.equal(result.pageLayout.canvas.sections.find(item => item.sectionId === 'b').elements[0].blockId, 'one');
    assert.equal(canvasReferencesMatchProfile(result.pageLayout.canvas, result), true);
  }
});

test('duplicating a section gives copied placements the new block identity', () => {
  const original = profile();
  const result = duplicateSection(original, 'a');
  assert.equal(result.ok, true);
  const copy = result.profile.blocks.find(block => block.id !== 'one');
  const element = result.profile.pageLayout.canvas.sections.find(section => section.sectionId === result.sectionId).elements[0];
  assert.equal(element.blockId, copy.id);
  assert.equal(element.desktop.yPx, placement.yPx);
  assert.equal(canvasReferencesMatchProfile(result.profile.pageLayout.canvas, result.profile), true);
  assert.equal(original.blocks.length, 1);
});
