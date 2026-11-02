const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements, studioExpand } = require('./studio-hook-harness.cjs');
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: { crypto, structuredClone } });

function fixture(commerceEnabled = true) {
  const hooks = studioHookHarness();
  const saves = [];
  const Content = () => null;
  const Appearance = () => null;
  const Settings = () => null;
  const Toolbar = () => null;
  const Preview = () => null;
  let profile = { ...createBlankProfile('mine'), id: 'mine', displayName: 'Mine',
    blocks: [{ id: 'own', type: 'link', title: 'Own', sortOrder: 0, isActive: true, metadata: { section: 'first', price: '$5' } }],
    pageLayout: { version: 1, enabled: true, sections: [{ id: 'first', arrangement: 'list', columns: 1, mobileColumns: 1, aspect: 'auto',
      gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content' }] } };
  let status = 'Unsaved changes';
  let canEdit = true;
  const globals = { crypto, structuredClone,
    window: { matchMedia: () => ({ matches: false }), addEventListener() {}, removeEventListener() {}, requestAnimationFrame: callback => callback(), scrollTo() {}, scrollY: 0 },
    document: { querySelector: () => null, getElementById: () => null } };
  const mocks = { react: hooks.react, __globals: globals,
    'next/navigation': { useSearchParams: () => new URLSearchParams('handle=mine'), useRouter: () => ({ replace() {}, push() {} }) },
    '@/components/studio/ContentPanel': { ContentPanel: Content }, '@/components/studio/AppearancePanel': { AppearancePanel: Appearance },
    '@/components/studio/SettingsPanel': { SettingsPanel: Settings }, '@/components/studio/StudioToolbar': { StudioToolbar: Toolbar },
    '@/components/studio/StudioPreview': { StudioPreview: Preview },
    '@/components/studio/TemplatePicker': { TemplatePicker: () => null, readPickerDone: () => true },
    '@/lib/studio/useStudioToolbarHeight': { useStudioToolbarHeight: () => ({ current: null }) },
    '@/lib/funnelClient': { reportFunnel() {} }, '@/lib/switcherProfiles': { getSwitcherProfiles: () => [] },
    '@/lib/schedule': { useScheduleNow: () => null }, './previewReveal': { changedBlockId: () => null, revealBlockInPreview() {} },
    '@/components/studio/useStudioProfile': { useStudioProfile: () => ({
      state: { profile, recoveryScope: 'account:a', canEdit, layoutCommerceWritesEnabled: commerceEnabled, status, error: '',
        savedUsername: 'mine', liveHandle: 'mine', revision: 1, published: false, reloadRequired: false, notice: '', recovery: null },
      update: next => { profile = next; }, save: async publish => { saves.push(publish); status = 'Could not save'; return false; },
      recover() {}, createNew() {}, reload() {}, reloadLatest: async () => {}, reloadPage() {},
    }) } };
  const { default: StudioPage } = loadTs('src/app/studio/page.tsx', mocks);
  const PageContent = StudioPage().props.children.type;
  // The page is split into hook-free pieces (notices, editor column, preview pane); expanding them gives one tree, as before the split.
  const render = () => studioExpand(hooks.render(() => PageContent()), ['StudioNotices', 'EditorColumn', 'PreviewPane']);
  const element = (tree, type) => studioElements(tree, item => item.type === type)[0];
  return { render, profile: () => profile, saves, capability: value => { commerceEnabled = value; }, ownership: value => { canEdit = value; },
    content: tree => element(tree, Content)?.props, appearance: tree => element(tree, Appearance)?.props,
    settings: tree => element(tree, Settings)?.props, toolbar: tree => element(tree, Toolbar).props,
    preview: tree => element(tree, Preview).props,
    tab: name => { const button = studioElements(render(), item => item.type === 'button' && item.props['aria-pressed'] !== undefined && [item.props.children].flat().includes(name === 'Appearance' ? 'Design' : name))[0]; button.props.onClick(); },
  };
}

test('page wiring makes template + layout one undo step and blocks Save/Publish while trying', async () => {
  const f = fixture();
  f.tab('Appearance');
  f.appearance(f.render()).onTryTemplate('frame');
  const trying = f.render();
  assert.equal(f.preview(trying).customLayoutActive, true);
  f.toolbar(trying).onSaveDraft(); f.toolbar(trying).onPublish();
  assert.deepEqual(f.saves, []);
  f.tab('Content');
  f.content(f.render()).onChange({ ...f.profile(), bio: 'Latest trial bio', blocks: [{ ...f.profile().blocks[0], title: 'Latest product' }] });
  f.preview(f.render()).onApply();
  assert.equal(f.profile().pageLayout.enabled, false);
  f.content(f.render()).history.onUndo();
  assert.equal(f.profile().pageLayout.enabled, true);
  assert.equal(f.profile().bio, 'Latest trial bio');
  assert.equal(f.profile().blocks[0].title, 'Latest product');
  assert.equal(f.content(f.render()).history.canUndo, false);
  f.content(f.render()).history.onRedo();
  assert.equal(f.profile().pageLayout.enabled, false);
  f.toolbar(f.render()).onSaveDraft();
  await Promise.resolve();
  assert.deepEqual(f.saves, [false]);
  assert.equal(f.profile().pageLayout.enabled, false);
  assert.equal(f.profile().blocks[0].title, 'Latest product');
});

test('ownership and writer capability changes discard protected undo history and stale callbacks', () => {
  for (const changeScope of ['capability', 'ownership']) {
    const f = fixture();
    f.tab('Appearance');
    f.appearance(f.render()).onTryTemplate('frame');
    f.preview(f.render()).onApply();
    f.tab('Content');
    const before = f.content(f.render()).history;
    assert.equal(before.canUndo, true);
    f[changeScope](false);
    f.render();
    before.onUndo();
    assert.equal(f.profile().pageLayout.enabled, false);
    f[changeScope](true);
    assert.equal(f.content(f.render()).history.canUndo, false);
  }
});

test('page passes the paused writer capability through template preview and style-only Apply', () => {
  const f = fixture(false);
  const layout = f.profile().pageLayout;
  f.tab('Appearance');
  f.appearance(f.render()).onTryTemplate('frame');
  assert.equal(f.preview(f.render()).layoutWritesEnabled, false);
  assert.equal(f.preview(f.render()).layoutChoice, 'keep');
  assert.equal(f.preview(f.render()).profile.pageLayout, layout);
  f.preview(f.render()).onApply();
  assert.equal(f.profile().pageLayout, layout);
  assert.equal(f.profile().themeConfig.themePresetId, 'template-frame');
});

test('page preserves product pending guards and capability props across its panels', () => {
  const f = fixture();
  assert.equal(f.content(f.render()).commerceEnabled, true);
  f.content(f.render()).onProductPendingChange('mine:own', true);
  f.toolbar(f.render()).onSaveDraft(); f.toolbar(f.render()).onPublish();
  assert.deepEqual(f.saves, []);
  f.content(f.render()).onProductPendingChange('mine:own', false);
  f.tab('Appearance');
  assert.equal(f.appearance(f.render()).commerceEnabled, true);
  assert.equal(typeof f.appearance(f.render()).onLayoutChange, 'function');
  f.tab('Settings');
  assert.equal(f.settings(f.render()).commerceEnabled, true);
});
