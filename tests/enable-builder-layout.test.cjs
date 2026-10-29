const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { enableBuilderLayout } = loadTs('src/lib/studio/enableBuilderLayout.ts');
const { validateProfile } = loadTs('src/lib/validation/profile.ts');
const source = loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex;
const section = { id: 'first', arrangement: 'list', columns: 1, mobileColumns: 1, aspect: 'auto', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content' };

test('builder conversion preserves content and appearance while keeping a responsive layout', () => {
  const profile = { ...source, blocks: [], pageLayout: { version: 1, enabled: true, sections: [section] } };
  const before = JSON.stringify(profile);
  const converted = enableBuilderLayout(profile);
  assert.equal(converted.pageLayout.version, 2);
  assert.equal(converted.pageLayout.canvas.sections.length, 0);
  assert.deepEqual(JSON.parse(JSON.stringify(converted.blocks)), JSON.parse(JSON.stringify(profile.blocks)));
  assert.equal(converted.themeConfig, profile.themeConfig);
  assert.equal(validateProfile(converted).pageLayout.version, 2);
  assert.equal(JSON.stringify(profile), before);
});

test('conversion assigns blocks with missing or stale section references to the first section', () => {
  const profile = { ...source, blocks: [{ ...source.blocks[0], metadata: { ...source.blocks[0].metadata, section: 'missing' } }], pageLayout: { version: 1, enabled: true, sections: [section] } };
  const converted = enableBuilderLayout(profile);
  assert.equal(converted.blocks[0].metadata.section, 'first');
  assert.equal(converted.blocks[0].id, profile.blocks[0].id);
  assert.equal(validateProfile(converted).pageLayout.version, 2);
});

test('template-only and dormant layouts are not silently converted', () => {
  assert.equal(enableBuilderLayout(source), null);
  assert.equal(enableBuilderLayout({ ...source, pageLayout: { version: 1, enabled: false, sections: [section] } }), null);
});
