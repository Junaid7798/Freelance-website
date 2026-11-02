const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements, studioExpand } = require('./studio-hook-harness.cjs');
const expandPreview = tree => studioExpand(tree, ['TrialActions']);
const globals = { crypto, structuredClone, window: { matchMedia: () => ({ matches: false }), requestAnimationFrame: callback => callback() },
  document: { getElementById: () => null, querySelector: () => null } };
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: globals });

function fixture(commerceEnabled = true) {
  const hooks = studioHookHarness();
  let profile = { ...createBlankProfile('my-page'), blocks: [{ id: 'own', type: 'link', title: 'My product', sortOrder: 0, isActive: true,
    metadata: { section: 'first', product: { relationship: 'affiliate' }, price: '$5' } }],
    pageLayout: { version: 1, enabled: true, sections: [{ id: 'first', columns: 2 }] } };
  let scope = 'account:a';
  let writes = 0;
  const { useStudioHistory } = loadTs('src/lib/studio/useStudioHistory.ts', { react: hooks.react, __globals: globals });
  const { useStudioPreviewController } = loadTs('src/components/studio/useStudioPreviewController.ts', { react: hooks.react, __globals: globals });
  return { render: () => hooks.render(() => {
    const history = useStudioHistory(profile, next => { writes++; profile = next; }, scope);
    const preview = useStudioPreviewController({ profile, scope, canEdit: true, saving: false, initialSettings: false, commerceEnabled,
      applyAppearance: history.appearance.applyAppearance, endAppearanceEdit: history.appearance.endAppearanceEdit,
      applyTemplateTransaction: history.applyTemplateTransaction });
    return { history, preview };
  }), profile: () => profile, replace: next => { profile = next; }, scope: next => { scope = next; }, writes: () => writes };
}

test('paused layout writes keep the stored Custom layout through trial and Apply', () => {
  const f = fixture(false);
  const layout = f.profile().pageLayout;
  f.render().preview.tryTemplate('frame');
  assert.equal(f.render().preview.layoutChoice, 'keep');
  assert.equal(f.render().preview.previewProfile.pageLayout, layout);
  f.render().preview.setLayoutChoice('template');
  assert.equal(f.render().preview.layoutChoice, 'keep');
  f.render().preview.applyTrial();
  assert.equal(f.profile().pageLayout, layout);
  assert.equal(f.profile().themeConfig.themePresetId, 'template-frame');
  f.render().history.contentHistory.undo();
  assert.equal(f.profile().pageLayout, layout);
});

test('shop templates preserve custom layout and product contents through apply and undo', () => {
  for (const id of ['market', 'shelf', 'ledger']) {
    const f = fixture();
    const before = structuredClone(f.profile());
    f.render().preview.tryTemplate(id);
    assert.equal(f.render().preview.layoutChoice, 'keep');
    f.render().preview.setLayoutChoice('template');
    assert.equal(f.render().preview.layoutChoice, 'keep');
    f.render().preview.applyTrial();
    assert.deepEqual(f.profile().pageLayout, before.pageLayout);
    assert.deepEqual(f.profile().blocks, before.blocks);
    f.render().history.contentHistory.undo();
    assert.deepEqual(f.profile().pageLayout, before.pageLayout);
    assert.deepEqual(f.profile().blocks, before.blocks);
  }
});

test('Custom trial offers template/keep immediately without changing canonical content', () => {
  const f = fixture();
  const original = f.profile();
  f.render().preview.tryTemplate('frame');
  assert.equal(f.render().preview.layoutChoice, 'template');
  assert.equal(f.render().preview.customLayoutActive, true);
  assert.equal(f.render().preview.previewProfile.pageLayout.enabled, false);
  assert.equal(f.profile().pageLayout.enabled, true);
  assert.equal(f.render().preview.previewProfile.blocks, original.blocks);
  f.render().preview.setLayoutChoice('keep');
  assert.equal(f.render().preview.previewProfile.pageLayout.enabled, true);
  f.render().preview.tryTemplate('journal');
  assert.equal(f.render().preview.layoutChoice, 'keep');
  f.render().preview.setTab('Content');
  f.replace({ ...f.profile(), bio: 'Latest bio', blocks: [{ ...original.blocks[0], title: 'Latest product', metadata: { ...original.blocks[0].metadata, price: '$9' } }] });
  f.render().preview.setCompareCurrent(true);
  assert.equal(f.render().preview.previewProfile, f.profile());
  f.render().preview.setCompareCurrent(false);
  assert.equal(f.render().preview.previewProfile.blocks[0].title, 'Latest product');
  f.render().preview.cancelTrial();
  assert.equal(f.profile().bio, 'Latest bio');
  assert.equal(f.profile().blocks[0].metadata.price, '$9');
  assert.equal(f.writes(), 0);
  f.render().preview.tryTemplate('sound');
  assert.equal(f.render().preview.layoutChoice, 'template');
});

test('Apply uses one compound transaction and Undo/Redo retain content edited during the trial', () => {
  const f = fixture();
  const theme = f.profile().themeConfig;
  f.render().preview.tryTemplate('frame');
  f.replace({ ...f.profile(), blocks: [{ ...f.profile().blocks[0], title: 'Edited during trial' }] });
  f.render().preview.applyTrial();
  assert.equal(f.writes(), 1);
  assert.equal(f.profile().pageLayout.enabled, false);
  assert.equal(f.profile().themeConfig.themePresetId, 'template-frame');
  f.render().history.contentHistory.undo();
  assert.equal(f.profile().pageLayout.enabled, true);
  assert.equal(f.profile().themeConfig.themePresetId, theme.themePresetId);
  assert.equal(f.profile().blocks[0].title, 'Edited during trial');
  assert.equal(f.render().history.contentHistory.canUndo, false);
  f.render().history.appearance.redoTheme();
  assert.equal(f.profile().pageLayout.enabled, false);
  assert.equal(f.profile().themeConfig.themePresetId, 'template-frame');
});

test('Keep applies only the appearance and account/reset changes discard the choice', () => {
  const f = fixture();
  f.render().preview.tryTemplate('frame');
  f.render().preview.setLayoutChoice('keep');
  f.render().preview.applyTrial();
  assert.equal(f.profile().pageLayout.enabled, true);
  f.render().history.contentHistory.undo();
  assert.equal(f.profile().pageLayout.enabled, true);
  f.render().preview.tryTemplate('frame');
  f.render().preview.setLayoutChoice('keep');
  f.render().preview.resetPreview();
  f.render().preview.tryTemplate('journal');
  assert.equal(f.render().preview.layoutChoice, 'template');
  f.render().preview.setLayoutChoice('keep');
  f.scope('account:b');
  assert.equal(f.render().preview.trialActive, false);
  f.render().preview.tryTemplate('sound');
  assert.equal(f.render().preview.layoutChoice, 'template');
});

test('section targets route to Content and missing targets stay explicit', () => {
  const f = fixture();
  f.render().preview.requestEdit({ kind: 'section', sectionId: 'first' });
  assert.equal(f.render().preview.tab, 'Content');
  assert.equal(f.render().preview.selectedTarget.sectionId, 'first');
  f.render().preview.requestEdit({ kind: 'section', sectionId: 'gone' });
  assert.equal(f.render().preview.tab, 'Content');
  assert.equal(f.render().preview.selectedTarget.sectionId, 'gone');
  assert.match(f.render().preview.notice, /section.*no longer|no longer.*section/i);
});

test('preview choice is a labelled radio group and both choices update the staged layout', () => {
  const { StudioPreview } = loadTs('src/components/studio/StudioPreview.tsx', { './usePreviewDesignSelect': { usePreviewDesignSelect: ({ editing }) => ({ editing, surface: undefined, chip: null }) }, '@/components/ArchetypeView': { ArchetypeView: () => null } });
  const changed = [];
  const tree = expandPreview(StudioPreview({ profile: fixture().profile(), templateId: 'frame', compareCurrent: false, mode: 'edit',
    canUndo: false, saving: false, canEdit: true, layoutChoice: 'template', customLayoutActive: true,
    onLayoutChoiceChange: next => changed.push(next), onModeChange() {}, onCompare() {}, onApply() {}, onCancel() {}, onUndo() {} }));
  const radios = studioElements(tree, element => element.type === 'input' && element.props.type === 'radio');
  assert.equal(radios.length, 2);
  assert.deepEqual(radios.map(radio => radio.props.checked), [true, false]);
  radios[1].props.onChange();
  assert.deepEqual(changed, ['keep']);
  assert.equal(studioElements(tree, element => element.type === 'legend' && /layout/i.test(element.props.children)).length, 1);
});

test('paused layout choice is disabled with an explicit style-only explanation', () => {
  const { StudioPreview } = loadTs('src/components/studio/StudioPreview.tsx', { './usePreviewDesignSelect': { usePreviewDesignSelect: ({ editing }) => ({ editing, surface: undefined, chip: null }) }, '@/components/ArchetypeView': { ArchetypeView: () => null } });
  const tree = expandPreview(StudioPreview({ profile: fixture().profile(), templateId: 'frame', mode: 'edit', canUndo: false,
    saving: false, canEdit: true, layoutChoice: 'keep', customLayoutActive: true, layoutWritesEnabled: false }));
  assert.equal(studioElements(tree, element => element.type === 'fieldset')[0].props.disabled, true);
  assert.ok(studioElements(tree, element => element.type === 'p' && /Layout changes are paused.*look changes to the template's style.*Undo is available/.test(element.props.children)).length);
});
