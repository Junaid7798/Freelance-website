const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

const { seedPageLayout, moveToSection, addSection, deleteSection, updateSection } = loadTs('src/lib/studio/pageLayout.ts', { __globals: { crypto, structuredClone } });
const profile = () => ({ blocks: [{ id: 'one', metadata: { section: 'first' } }], pageLayout: { version: 2, enabled: true,
  sections: [{ id: 'first', arrangement: 'list', columns: 1, mobileColumns: 1, aspect: 'auto', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content' }],
  canvas: { version: 1, sections: [{ sectionId: 'first', elements: [] }] } } });

test('section mutations preserve a builder document and blank reset cannot erase it', () => {
  const source = profile();
  const before = JSON.stringify(source);
  assert.equal(seedPageLayout(source).pageLayout.version, 2);
  assert.equal(seedPageLayout(source, 'blank'), source);
  assert.equal(moveToSection(source, 'one', 'first', 'start').pageLayout.version, 2);
  assert.equal(addSection(source).profile.pageLayout.version, 2);
  assert.equal(deleteSection(source, 'first').ok, false);
  assert.equal(updateSection(source, 'first', { columns: 2 }).profile.pageLayout.version, 2);
  assert.equal(JSON.stringify(source), before);
});
