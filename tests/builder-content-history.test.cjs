const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { fixture } = require('./studio-history-fixture.cjs');
const { builderProfile } = require('./builder-profile-fixture.cjs');
const { contentSnapshot } = loadTs('src/lib/studio/contentHistory.ts', { __globals: { structuredClone } });
const plain = value => JSON.parse(JSON.stringify(value));

test('v2 content snapshots own desktop/mobile geometry and retain disabled builder layouts', () => {
  const profile = builderProfile();
  profile.pageLayout.enabled = false;
  const snapshot = contentSnapshot(profile);
  const expected = plain(snapshot.pageLayout);
  profile.pageLayout.canvas.sections[0].elements[0].desktop.yPx = 999;
  profile.pageLayout.canvas.sections[0].elements[0].mobile.minHeightPx = 999;
  profile.pageLayout.sections[0].surface = 'inverse';
  assert.deepEqual(plain(snapshot.pageLayout), expected);
  assert.equal(snapshot.pageLayout.enabled, false);
});

test('v2 geometry undo/redo restores both breakpoints while preserving later words and product details', () => {
  const f = fixture();
  f.replace(builderProfile(f.profile()));
  const before = plain(f.profile().pageLayout);
  const changed = structuredClone(before);
  changed.canvas.sections[0].elements[0].desktop.yPx = 250;
  changed.canvas.sections[0].elements[0].mobile.rotation = 10;
  f.render().contentHistory.commit('layout', 'Move content', { blocks: f.profile().blocks, pageLayout: changed });
  f.replace({ ...f.profile(), blocks: [{ ...f.profile().blocks[0], title: 'Latest words',
    metadata: { ...f.profile().blocks[0].metadata, product: { v: 1, relationship: 'affiliate', price: { amount: 19, currency: 'USD' } } } }] });
  f.render().contentHistory.undo();
  assert.deepEqual(plain(f.profile().pageLayout), before);
  assert.equal(f.profile().blocks[0].title, 'Latest words');
  assert.equal(f.profile().blocks[0].metadata.product.relationship, 'affiliate');
  f.render().contentHistory.redo();
  assert.deepEqual(plain(f.profile().pageLayout), changed);
  assert.equal(f.profile().blocks[0].title, 'Latest words');
});

test('template transactions preserve hidden v2 geometry and restore it in one undo', () => {
  const f = fixture();
  f.replace(builderProfile(f.profile()));
  const baseline = plain(f.profile());
  f.render().applyTemplateTransaction({ archetypeId: baseline.archetypeId,
    themeConfig: { ...baseline.themeConfig, bgColor: '#123456' } }, 'template');
  assert.equal(f.profile().pageLayout.enabled, false);
  assert.deepEqual(plain(f.profile().pageLayout.canvas), baseline.pageLayout.canvas);
  f.render().contentHistory.undo();
  assert.deepEqual(plain(f.profile().pageLayout), baseline.pageLayout);
  assert.equal(f.profile().themeConfig.bgColor, baseline.themeConfig.bgColor);
  f.render().appearance.redoTheme();
  assert.equal(f.profile().pageLayout.enabled, false);
  assert.deepEqual(plain(f.profile().pageLayout.canvas), baseline.pageLayout.canvas);
});

test('account switches discard v2 history and stale geometry callbacks cannot cross accounts', () => {
  const f = fixture();
  f.replace(builderProfile(f.profile()));
  const stale = f.render();
  const changed = structuredClone(f.profile().pageLayout);
  changed.canvas.sections[0].elements[0].desktop.yPx = 400;
  stale.contentHistory.commit('layout', 'Move', { blocks: f.profile().blocks, pageLayout: changed });
  f.scope('account:b');
  f.render();
  const count = f.changes.length;
  stale.contentHistory.undo();
  stale.contentHistory.commit('layout', 'Stale move', { blocks: f.profile().blocks, pageLayout: changed });
  assert.equal(f.changes.length, count);
  assert.equal(f.render().contentHistory.canUndo, false);
});
