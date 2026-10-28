const test = require('node:test');
const assert = require('node:assert/strict');
const { fixture, createBlankProfile } = require('./studio-history-fixture.cjs');

test('standalone content hook patches optional layout and undo deletes a formerly absent property', () => {
  const f = fixture('content');
  const original = f.profile();
  f.replace({ ...original, pageLayout: undefined });
  f.render().commit('layout', 'Custom layout', { blocks: original.blocks, pageLayout: original.pageLayout });
  assert.equal(f.profile().pageLayout?.enabled, true);
  f.render().undo();
  assert.equal(Object.hasOwn(f.profile(), 'pageLayout'), false);
});

test('one template transaction disables Custom and restores both lanes with one undo and redo', () => {
  const f = fixture();
  const baseline = structuredClone(f.profile());
  const next = { archetypeId: 'creator', themeConfig: { ...baseline.themeConfig, bgColor: '#123456' } };
  f.render().applyTemplateTransaction(next, 'template');
  assert.equal(f.changes.length, 1);
  assert.equal(f.profile().pageLayout.enabled, false);
  assert.equal(f.profile().pageLayout.sections[0].id, 'first');
  assert.equal(f.render().contentHistory.undoLabel, 'Undo template change');
  f.replace({ ...f.profile(), bio: 'Latest', blocks: [{ ...f.profile().blocks[0], title: 'Latest product', metadata: { price: '$9' } }] });
  const entry = f.render().contentHistory.undo();
  assert.equal(entry.action, 'template-change');
  assert.equal(f.profile().pageLayout.enabled, true);
  assert.equal(f.profile().themeConfig.bgColor, baseline.themeConfig.bgColor);
  assert.equal(f.profile().blocks[0].title, 'Latest product');
  assert.equal(f.profile().blocks[0].metadata.price, '$9');
  assert.equal(f.profile().bio, 'Latest');
  assert.equal(f.render().contentHistory.canUndo, false);
  f.render().appearance.redoTheme();
  assert.equal(f.profile().pageLayout.enabled, false);
  assert.equal(f.profile().themeConfig.bgColor, '#123456');
  assert.equal(f.changes.length, 3);
});

test('keep layout changes only appearance and ordinary lanes share chronological order', () => {
  const f = fixture();
  const original = f.profile().themeConfig;
  f.render().applyTemplateTransaction({ archetypeId: f.profile().archetypeId, themeConfig: { ...original, bgColor: '#111111' } }, 'keep');
  assert.equal(f.profile().pageLayout.enabled, true);
  f.render().contentHistory.commit('hide', 'Old', { blocks: [{ ...f.profile().blocks[0], isActive: false }] });
  f.render().appearance.applyTheme({ ...f.profile().themeConfig, bgColor: '#222222' });
  assert.equal(f.render().contentHistory.undoLabel, 'Undo appearance change');
  f.render().contentHistory.undo();
  assert.equal(f.profile().themeConfig.bgColor, '#111111');
  assert.equal(f.profile().blocks[0].isActive, false);
  f.render().appearance.undoTheme();
  assert.equal(f.profile().blocks[0].isActive, true);
  f.render().appearance.undoTheme();
  assert.equal(f.profile().themeConfig.bgColor, original.bgColor);
  assert.equal(f.profile().pageLayout.enabled, true);
});

test('gestures group repeated changes and undo pending gesture once', () => {
  const f = fixture();
  const baseline = f.profile().themeConfig.bgColor;
  f.render().appearance.beginAppearanceEdit();
  for (const bgColor of ['#111111', '#222222', '#333333']) f.render().appearance.applyTheme({ ...f.profile().themeConfig, bgColor });
  f.render().contentHistory.undo();
  f.render().appearance.endAppearanceEdit();
  assert.equal(f.profile().themeConfig.bgColor, baseline);
  assert.equal(f.render().contentHistory.canUndo, false);
  f.render().beginContentEdit();
  for (const columns of [3, 4]) f.render().contentHistory.commit('section-edit', 'First', {
    blocks: f.profile().blocks, pageLayout: { ...f.profile().pageLayout, sections: [{ id: 'first', columns }] } });
  f.render().endContentEdit();
  f.render().contentHistory.undo();
  assert.equal(f.profile().pageLayout.sections[0].columns, 2);
  assert.equal(f.render().contentHistory.canUndo, false);
});

test('identity changes, recovery reset and stale callbacks discard history and gestures', () => {
  const f = fixture();
  const stale = f.render();
  stale.appearance.beginAppearanceEdit();
  stale.appearance.applyTheme({ ...f.profile().themeConfig, bgColor: '#111111' });
  f.scope('account:b'); f.render();
  const count = f.changes.length;
  stale.applyTemplateTransaction({ archetypeId: 'creator', themeConfig: f.profile().themeConfig }, 'template');
  stale.appearance.endAppearanceEdit();
  assert.equal(f.changes.length, count);
  assert.equal(f.render().contentHistory.canUndo, false);
  f.scope('account:a'); f.render();
  stale.appearance.applyTheme({ ...f.profile().themeConfig, bgColor: '#222222' });
  assert.equal(f.changes.length, count);
  f.render().contentHistory.commit('hide', 'Old', { blocks: [{ ...f.profile().blocks[0], isActive: false }] });
  f.render().appearance.resetThemeHistory();
  assert.equal(f.render().contentHistory.canUndo, false);
  f.render().appearance.beginAppearanceEdit();
  f.replace({ ...createBlankProfile('other-page'), id: 'other' }); f.render();
  stale.appearance.applyTheme(stale.themeConfig);
  assert.equal(f.render().contentHistory.canUndo, false);
});

test('reload and recovery resets invalidate callbacks retained from the same profile generation', () => {
  const f = fixture();
  const stale = f.render();
  stale.contentHistory.reset();
  f.render();
  const count = f.changes.length;
  stale.appearance.applyTheme({ ...f.profile().themeConfig, bgColor: '#112233' });
  stale.contentHistory.commit('hide', 'Old', { blocks: [{ ...f.profile().blocks[0], isActive: false }] });
  stale.applyTemplateTransaction({ archetypeId: f.profile().archetypeId, themeConfig: { ...f.profile().themeConfig, bgColor: '#445566' } }, 'template');
  assert.equal(f.changes.length, count);
  f.render().appearance.applyTheme({ ...f.profile().themeConfig, bgColor: '#abcdef' });
  assert.equal(f.changes.length, count + 1);
});

test('latest optimistic profile supports sequential callbacks before onChange is rendered', () => {
  const f = fixture();
  f.delay();
  const api = f.render();
  api.contentHistory.commit('hide', 'Old', { blocks: [{ ...f.profile().blocks[0], isActive: false }] });
  f.render();
  api.appearance.applyTheme({ ...f.profile().themeConfig, bgColor: '#123456' });
  assert.equal(f.changes[1].blocks[0].isActive, false);
  api.contentHistory.undo();
  assert.equal(f.changes[2].blocks[0].isActive, false);
  assert.equal(f.changes[2].themeConfig.bgColor, f.profile().themeConfig.bgColor);
});

test('five appearance and twenty content entries stay bounded without orphaned compound halves', () => {
  const f = fixture();
  f.render().applyTemplateTransaction({ archetypeId: f.profile().archetypeId, themeConfig: { ...f.profile().themeConfig, bgColor: '#101010' } }, 'template');
  for (let index = 0; index < 5; index++) f.render().appearance.applyTheme({ ...f.profile().themeConfig, bgColor: `#00000${index}` });
  for (let index = 0; index < 5; index++) f.render().contentHistory.undo();
  assert.equal(f.render().contentHistory.canUndo, false);
  assert.equal(f.profile().pageLayout.enabled, false);
  f.render().contentHistory.reset();
  for (let index = 0; index < 21; index++) f.render().contentHistory.commit('move', 'Old', { blocks: [{ ...f.profile().blocks[0], sortOrder: index + 1 }] });
  for (let index = 0; index < 20; index++) f.render().appearance.undoTheme();
  assert.equal(f.profile().blocks[0].sortOrder, 1);
  assert.equal(f.render().contentHistory.canUndo, false);
});

test('new edits clear all redo and switching lanes finishes pending gesture chronologically', () => {
  const f = fixture();
  const original = f.profile().themeConfig.bgColor;
  f.render().appearance.beginAppearanceEdit();
  f.render().appearance.applyTheme({ ...f.profile().themeConfig, bgColor: '#111111' });
  f.render().contentHistory.commit('hide', 'Old', { blocks: [{ ...f.profile().blocks[0], isActive: false }] });
  f.render().contentHistory.undo();
  assert.equal(f.profile().blocks[0].isActive, true);
  assert.equal(f.profile().themeConfig.bgColor, '#111111');
  f.render().contentHistory.undo();
  assert.equal(f.profile().themeConfig.bgColor, original);
  f.render().contentHistory.commit('span', 'Old', { blocks: [{ ...f.profile().blocks[0], metadata: { span: 2 } }] });
  assert.equal(f.render().appearance.canRedoTheme, false);
});

test('no-op gestures preserve history limits and disabled layout stays disabled after appearance undo', () => {
  const f = fixture();
  f.replace({ ...f.profile(), pageLayout: { ...f.profile().pageLayout, enabled: false } });
  for (let index = 0; index < 5; index++) f.render().appearance.applyTheme({ ...f.profile().themeConfig, bgColor: `#00000${index}` });
  const theme = f.profile().themeConfig;
  f.render().appearance.beginAppearanceEdit();
  f.render().appearance.applyTheme({ ...theme, bgColor: '#ffffff' });
  f.render().appearance.applyTheme(theme);
  f.render().appearance.endAppearanceEdit();
  f.render().appearance.endAppearanceEdit();
  for (let index = 0; index < 5; index++) f.render().appearance.undoTheme();
  assert.equal(f.render().appearance.canUndoTheme, false);
  assert.equal(f.profile().pageLayout.enabled, false);
});

test('capacity pruning cannot undo an earlier content snapshot across an evicted compound change', () => {
  const f = fixture();
  f.render().contentHistory.commit('hide', 'Old', { blocks: [{ ...f.profile().blocks[0], isActive: false }] });
  f.render().applyTemplateTransaction({ archetypeId: f.profile().archetypeId, themeConfig: { ...f.profile().themeConfig, bgColor: '#101010' } }, 'template');
  for (let index = 0; index < 5; index++) f.render().appearance.applyTheme({ ...f.profile().themeConfig, bgColor: `#00000${index}` });
  for (let index = 0; index < 5; index++) f.render().contentHistory.undo();
  assert.equal(f.render().contentHistory.canUndo, false);
  assert.equal(f.profile().pageLayout.enabled, false);
  assert.equal(f.profile().blocks[0].isActive, false);
});

test('an appearance blur cannot prematurely end an active content gesture', () => {
  const f = fixture();
  f.render().beginContentEdit();
  f.render().contentHistory.commit('section-edit', 'First', { blocks: f.profile().blocks,
    pageLayout: { ...f.profile().pageLayout, sections: [{ id: 'first', columns: 3 }] } });
  f.render().appearance.endAppearanceEdit();
  f.render().contentHistory.commit('section-edit', 'First', { blocks: f.profile().blocks,
    pageLayout: { ...f.profile().pageLayout, sections: [{ id: 'first', columns: 4 }] } });
  f.render().endContentEdit();
  f.render().contentHistory.undo();
  assert.equal(f.profile().pageLayout.sections[0].columns, 2);
});
