const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness } = require('./studio-hook-harness.cjs');
const globals = { crypto, structuredClone, window: { addEventListener() {}, removeEventListener() {}, requestAnimationFrame: callback => callback() },
  document: { querySelector: () => null } };
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: globals });

function fixture() {
  const hooks = studioHookHarness();
  const notices = [];
  let profile = { ...createBlankProfile('my-page'), id: 'mine', blocks: [{ id: 'own', type: 'link', title: 'Own', sortOrder: 0, isActive: true }],
    pageLayout: { version: 1, enabled: true, sections: [{ id: 'first', arrangement: 'list', columns: 1, mobileColumns: 1, aspect: 'auto',
      gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content' }] } };
  const options = { saving: false, canEdit: true, commerceEnabled: true };
  const preview = { trialActive: false, notice: '', reportNotice: next => notices.push(next), tab: 'Content', previewMode: 'edit', selectedBlockId: null, selectBlock() {} };
  const update = next => { profile = next; };
  const mocks = { react: hooks.react, __globals: globals, '@/lib/schedule': { useScheduleNow: () => null },
    './previewReveal': { changedBlockId: () => null, revealBlockInPreview() {} } };
  const { useStudioHistory } = loadTs('src/lib/studio/useStudioHistory.ts', mocks);
  const { useStudioHistoryControls } = loadTs('src/components/studio/useStudioHistoryControls.ts', mocks);
  return { render: () => hooks.render(() => {
    const history = useStudioHistory(profile, update, `account:a/${options.canEdit}/${options.commerceEnabled}`);
    return { history, controls: useStudioHistoryControls({ profile, update, history, preview, ...options }) };
  }), profile: () => profile, replace: next => { profile = next; }, preview, options, notices };
}

test('layout change commits once and the shared undo notice describes the actual template action', () => {
  const f = fixture();
  f.render().controls.onLayoutChange({ ...f.profile(), pageLayout: { ...f.profile().pageLayout, enabled: false } }, 'Use template layout');
  assert.equal(f.profile().pageLayout.enabled, false);
  f.render().controls.undo();
  assert.equal(f.profile().pageLayout.enabled, true);
  assert.equal(f.render().history.contentHistory.canUndo, false);
  f.render().history.applyTemplateTransaction({ archetypeId: f.profile().archetypeId, themeConfig: { ...f.profile().themeConfig, bgColor: '#123456' } }, 'template');
  f.render().controls.undo();
  assert.match(f.notices.at(-1), /Undone: template change/);
  assert.doesNotMatch(f.notices.at(-1), /content is unchanged/);
  f.render().controls.redo();
  assert.match(f.notices.at(-1), /Redone: template change/);
});

test('direct content edits and add amendments reject callbacks from prior capability and recovery generations', () => {
  const f = fixture();
  const oldProfile = f.profile();
  const stale = f.render().controls;
  f.options.commerceEnabled = false;
  f.render();
  stale.updateProfile({ ...oldProfile, displayName: 'Stale capability edit' });
  assert.equal(f.profile().displayName, oldProfile.displayName);
  assert.equal(f.profile().blocks[0].metadata?.section, undefined);
  f.options.commerceEnabled = true;
  const previous = f.render().controls;
  previous.resetHistories();
  f.replace({ ...f.profile(), displayName: 'Recovered name' });
  f.render();
  previous.updateProfile({ ...oldProfile, displayName: 'Old name' });
  previous.amendContent({ blocks: [], socials: [] });
  assert.equal(f.profile().displayName, 'Recovered name');
  assert.equal(f.profile().blocks.length, 1);
  f.render().controls.updateProfile({ ...f.profile(), displayName: 'Current edit' });
  assert.equal(f.profile().displayName, 'Current edit');
});

test('pending product details block structural undo and layout changes until details are applied', () => {
  const f = fixture();
  f.render().history.appearance.applyTheme({ ...f.profile().themeConfig, bgColor: '#123456' });
  f.render().controls.onProductPendingChange('mine:own', true);
  assert.equal(f.render().controls.canUndo, false);
  assert.equal(f.render().controls.undo(), false);
  f.render().controls.onLayoutChange({ ...f.profile(), pageLayout: { ...f.profile().pageLayout, enabled: false } });
  assert.equal(f.profile().pageLayout.enabled, true);
  assert.match(f.notices.at(-1), /pending product details/);
  f.render().controls.onProductPendingChange('mine:own', false);
  assert.equal(f.render().controls.canUndo, true);
  f.render().controls.undo();
  assert.notEqual(f.profile().themeConfig.bgColor, '#123456');
});

test('writer capability and trial locks protect layout while content can still be edited during trial', () => {
  const f = fixture();
  f.options.commerceEnabled = false;
  f.render().controls.onLayoutChange({ ...f.profile(), pageLayout: { ...f.profile().pageLayout, enabled: false } });
  assert.equal(f.profile().pageLayout.enabled, true);
  f.options.commerceEnabled = true;
  f.preview.trialActive = true;
  f.render().controls.onLayoutChange({ ...f.profile(), pageLayout: { ...f.profile().pageLayout, enabled: false } });
  assert.equal(f.profile().pageLayout.enabled, true);
  f.render().controls.commitContent('hide', 'Own', { blocks: [{ ...f.profile().blocks[0], isActive: false }] });
  assert.equal(f.profile().blocks[0].isActive, false);
  assert.equal(f.render().controls.undo(), false);
});
