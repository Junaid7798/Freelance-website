const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const React = require('react');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements } = require('./studio-hook-harness.cjs');
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: { crypto, structuredClone } });

function controllerFixture(mobile = true, width = null) {
  const hooks = studioHookHarness();
  const focus = [];
  const scroll = [];
  let profile = { ...createBlankProfile('my-page'), displayName: 'My identity', bio: 'My content' };
  let writes = 0;
  const options = { scope: 'account:a', canEdit: true, saving: false, initialSettings: false, endAppearanceEdit() {}, applyAppearance(next) { writes++; profile = { ...profile, ...next }; } };
  const { useStudioPreviewController } = loadTs('src/components/studio/useStudioPreviewController.ts', { react: hooks.react, __globals: {
    crypto, structuredClone, window: { matchMedia: query => ({ matches: width === null ? mobile : Number(/max-width:\s*(\d+)px/.exec(query)?.[1] ?? 0) >= width }), scrollY: 123, scrollTo: value => scroll.push(value.top), requestAnimationFrame: callback => callback() },
    document: { getElementById: id => ({ focus: () => focus.push(id) }), querySelector: () => ({ focus: () => focus.push('template-card') }) },
  } });
  return { render: () => hooks.render(() => useStudioPreviewController({ ...options, profile })), options, focus, scroll, profile: () => profile, replace: value => { profile = value; }, writes: () => writes };
}

test('template trial uses one staged look with latest content; compare and Cancel never write', () => {
  const fixture = controllerFixture();
  const original = fixture.profile();
  fixture.render().tryTemplate('frame');
  assert.equal(fixture.render().mobileView, 'preview');
  assert.equal(fixture.render().trialActive, true);
  assert.equal(fixture.writes(), 0);
  fixture.replace({ ...fixture.profile(), bio: 'Changed during trial' });
  assert.equal(fixture.render().previewProfile.bio, 'Changed during trial');
  fixture.render().setCompareCurrent(true);
  assert.equal(fixture.render().previewProfile.themeConfig.themePresetId, original.themeConfig.themePresetId);
  fixture.render().setCompareCurrent(false);
  assert.equal(fixture.render().previewProfile.themeConfig.themePresetId, 'template-frame');
  fixture.render().cancelTrial();
  assert.equal(fixture.render().trialActive, false);
  assert.equal(fixture.render().mobileView, 'edit');
  assert.equal(fixture.profile().bio, 'Changed during trial');
  assert.equal(fixture.writes(), 0);
  assert.ok(fixture.focus.includes('template-card'));
});

test('the dock and the view switching share one breakpoint, so Preview works wherever the editor is one pane (under 960px)', () => {
  const fs = require('node:fs');
  const hook = fs.readFileSync('src/components/studio/useStudioPreviewController.ts', 'utf8');
  const css = fs.readFileSync('src/components/studio/studio-workspace.css', 'utf8').replace(/\r\n/g, '\n');
  const query = /DOCK_MEDIA = '\(max-width: (\d+)px\)'/.exec(hook);
  assert.ok(query, 'the controller names the dock breakpoint once');
  assert.ok(css.includes(`@media(min-width:${Number(query[1]) + 1}px){\n  .studio-dock{display:none}`), 'the dock hides exactly one pixel above the switching breakpoint');
  for (const width of [320, 375, 800, 900, 959]) {
    const fixture = controllerFixture(true, width);
    fixture.render().changeView('preview');
    assert.equal(fixture.render().mobileView, 'preview', `Preview shows at ${width}px`);
    fixture.render().changeView('edit', false);
    assert.equal(fixture.render().mobileView, 'edit', `Content and Design switch back at ${width}px`);
  }
  const desktop = controllerFixture(true, 960);
  desktop.render().changeView('preview');
  assert.equal(desktop.render().mobileView, 'edit', 'both panes are on screen from 960px, so there is nothing to switch');
});

test('a new editor section starts at its top, and a preview click is not sent back to an old scroll position', () => {
  const fixture = controllerFixture(true, 800);
  fixture.render().setTab('Settings');
  assert.equal(fixture.render().tab, 'Settings');
  assert.deepEqual(fixture.scroll, [0], 'switching section scrolls the editor to the top');
  fixture.render().setTab('Settings');
  assert.deepEqual(fixture.scroll, [0], 'choosing the section already open does not move the page');

  const back = controllerFixture(true, 800);
  back.render().changeView('preview');
  back.render().changeView('edit');
  assert.ok(back.scroll.includes(123), 'the dock sends you back to where you were');
  const jump = controllerFixture(true, 800);
  jump.render().changeView('preview');
  jump.scroll.length = 0;
  jump.render().requestEdit({ kind: 'name' });
  assert.equal(jump.render().mobileView, 'edit');
  assert.equal(jump.render().tab, 'Content');
  assert.deepEqual(jump.scroll, [0], 'a preview click starts at the top, so the control can reveal itself instead of an old position hiding it');
});

test('revealUnderStickyBars lands a card clear of the toolbar and tab bar, and leaves a visible one alone', () => {
  const scrolled = [];
  const pane = { getBoundingClientRect: () => ({ bottom: 900 }), scrollBy: value => scrolled.push(['pane', value.top]) };
  const bar = bottom => ({ getClientRects: () => [{}], getBoundingClientRect: () => ({ bottom }) });
  const hidden = { getClientRects: () => [], getBoundingClientRect: () => ({ bottom: 999 }) };
  const make = (bars, scroller) => loadTs('src/components/studio/editorReveal.ts', {
    './inspector/reveal': { scrollingParent: () => scroller },
    __globals: { window: { innerHeight: 800, scrollBy: value => scrolled.push(['page', value.top]) }, document: { scrollingElement: 'page-element', documentElement: 'root', querySelectorAll: () => ({ forEach: callback => bars.forEach(callback) }) } },
  }).revealUnderStickyBars;
  const card = top => ({ getBoundingClientRect: () => ({ top }) });
  const wide = make([bar(60), bar(114), hidden], pane);
  wide(card(40));
  wide(card(500));
  wide(card(880));
  wide(card(100), { always: true });
  assert.deepEqual(scrolled, [['pane', 40 - 130], ['pane', 880 - 130], ['pane', 100 - 130]], 'the tallest bar plus a gap is the line; a card already below it and on screen stays put unless the jump is the point');
  scrolled.length = 0;
  make([bar(61)], 'page-element')(card(-300));
  assert.deepEqual(scrolled, [['page', -300 - 77]], 'a narrow window scrolls the page, not the shell');
  assert.doesNotThrow(() => wide(null));
});

test('visual system trials freeze revision and supported layout while using latest content', async () => {
  const fixture = controllerFixture(false);
  const controller = fixture.render();
  await controller.tryVisualDesign('signal:v1', 'stack');
  assert.equal(fixture.render().trialActive, true);
  assert.equal(fixture.render().tryingVisualDesignRevision, 'signal:v1');
  assert.equal(fixture.render().tryingVisualDesignLayout, 'stack');
  fixture.replace({ ...fixture.profile(), bio: 'Latest copy during preview' });
  assert.equal(fixture.render().previewProfile.bio, 'Latest copy during preview');
  assert.equal(fixture.render().previewProfile.themeConfig.designRevision, 'signal:v1');
  assert.equal(fixture.render().previewProfile.themeConfig.contentLayout, 'stack');
  fixture.render().setCompareCurrent(true);
  assert.equal(fixture.render().previewProfile.themeConfig.designRevision, undefined);
  fixture.render().setCompareCurrent(false);
  fixture.render().applyTrial();
  assert.equal(fixture.writes(), 1);
  assert.equal(fixture.profile().bio, 'Latest copy during preview');
  assert.equal(fixture.profile().themeConfig.designRevision, 'signal:v1');
  assert.equal(fixture.profile().themeConfig.contentLayout, 'stack');
});

test('pending visual imports block trial actions and cannot restore a canceled or stale trial', async () => {
  const fixture = controllerFixture(false);
  const loaded = { restyleWithVisualDesign: (revision, profile, layout) => ({ ...profile, themeConfig: { ...profile.themeConfig, designRevision: revision, contentLayout: layout } }) };
  let resolveLoad;
  fixture.options.loadVisualRestyle = () => new Promise(resolve => { resolveLoad = resolve; });
  const pending = fixture.render().tryVisualDesign('signal:v1', 'stack');
  assert.equal(fixture.render().trialActive, true);
  assert.equal(fixture.render().visualDesignLoading, true);
  fixture.render().cancelTrial();
  assert.equal(fixture.render().trialActive, false);
  resolveLoad(loaded); await pending;
  assert.equal(fixture.render().trialActive, false);

  let resolveStaleLoad;
  fixture.options.loadVisualRestyle = () => new Promise(resolve => { resolveStaleLoad = resolve; });
  const stale = fixture.render().tryVisualDesign('relief:v1', 'stack');
  fixture.replace({ ...fixture.profile(), id: 'replacement-profile' });
  fixture.render();
  resolveStaleLoad(loaded); await stale;
  assert.equal(fixture.render().trialActive, false);
  assert.equal(fixture.writes(), 0);
});

test('content edit requests during a pending visual import do not strand the trial in Loading', async () => {
  const fixture = controllerFixture(false);
  const loaded = { restyleWithVisualDesign: (revision, profile, layout) => ({ ...profile, themeConfig: { ...profile.themeConfig, designRevision: revision, contentLayout: layout } }) };
  let resolveLoad;
  fixture.options.loadVisualRestyle = () => new Promise(resolve => { resolveLoad = resolve; });
  const pending = fixture.render().tryVisualDesign('signal:v1', 'stack');
  fixture.render().requestEdit({ kind: 'block', blockId: 'content-block' });
  resolveLoad(loaded); await pending;
  assert.equal(fixture.render().visualDesignLoading, false);
  assert.equal(fixture.render().previewProfile.themeConfig.designRevision, 'signal:v1');
  assert.equal(fixture.render().selectedBlockId, 'content-block');
});

test('Apply commits once, while tab changes, template switching and content targeting preserve the trial', () => {
  const fixture = controllerFixture(false);
  fixture.render().tryTemplate('frame');
  fixture.render().setTab('Content');
  fixture.render().tryTemplate('journal');
  fixture.render().setTab('Appearance');
  fixture.render().setEntry('styles');
  fixture.render().setMode('test');
  assert.equal(fixture.render().entry, 'templates');
  assert.equal(fixture.render().previewMode, 'edit');
  fixture.render().requestEdit({ kind: 'block', blockId: 'my-block' });
  assert.equal(fixture.render().selectedBlockId, 'my-block');
  assert.equal(fixture.render().selectedTarget.blockId, 'my-block');
  assert.equal(fixture.render().tab, 'Content');
  fixture.render().requestEdit({ kind: 'cover' });
  assert.equal(fixture.render().editRequest.target.kind, 'block');
  assert.match(fixture.render().notice, /Apply or cancel/);
  fixture.replace({ ...fixture.profile(), bio: 'Keep my dirty edits' });
  fixture.render().applyTrial();
  assert.equal(fixture.writes(), 1);
  assert.equal(fixture.profile().themeConfig.themePresetId, 'template-journal');
  assert.equal(fixture.profile().bio, 'Keep my dirty edits');
  assert.equal(fixture.render().trialActive, false);
  fixture.render().requestEdit({ kind: 'cover' });
  assert.equal(fixture.render().entry, 'styles');
  assert.equal(fixture.render().tab, 'Appearance');
});

test('profile/account/ownership changes and reload clear staged state; saving blocks trial entry', () => {
  const fixture = controllerFixture();
  fixture.render().tryTemplate('sound');
  fixture.replace({ ...fixture.profile(), id: 'different-profile' });
  assert.equal(fixture.render().trialActive, false);
  fixture.render().tryTemplate('sound');
  fixture.options.scope = 'account:b';
  assert.equal(fixture.render().trialActive, false);
  fixture.render().tryTemplate('sound');
  fixture.options.canEdit = false;
  assert.equal(fixture.render().trialActive, false);
  fixture.options.canEdit = true;
  fixture.options.saving = true;
  fixture.render().tryTemplate('frame');
  assert.equal(fixture.render().trialActive, false);
  fixture.options.saving = false;
  fixture.render().tryTemplate('frame'); fixture.render().resetPreview();
  assert.equal(fixture.render().trialActive, false);
});

test('Studio renders a single preview instance and disables visitor test mode during a trial', () => {
  const View = () => null;
  const { StudioPreview } = loadTs('src/components/studio/StudioPreview.tsx', { './usePreviewDesignSelect': { usePreviewDesignSelect: ({ editing }) => ({ editing, surface: undefined, chip: null }) }, '@/components/ArchetypeView': { ArchetypeView: View } });
  const props = { profile: createBlankProfile('my-page'), templateId: 'frame', compareCurrent: false, mode: 'edit', editing: { onEdit() {} }, canUndo: false, saving: false, canEdit: true, onModeChange() {}, onCompare() {}, onApply() {}, onCancel() {}, onUndo() {} };
  const tree = StudioPreview(props);
  const views = studioElements(tree, element => element.type === View);
  assert.equal(views.length, 1);
  assert.equal(views[0].props.interactivePreview, false);
  assert.equal(views[0].props.editing, props.editing);
  const testButton = studioElements(tree, element => element.type === 'button' && element.props.children === 'Test links')[0];
  assert.equal(testButton.props.disabled, true);
  const testView = studioElements(StudioPreview({ ...props, templateId: null, mode: 'test' }), element => element.type === View)[0];
  assert.equal(testView.props.editing, undefined);
  assert.equal(testView.props.interactivePreview, true);
});

test('Save and Publish both remain disabled with an explanation during template preview', () => {
  const { StudioToolbar } = loadTs('src/components/studio/StudioToolbar.tsx', { 'next/link': props => React.createElement('a', props) });
  const viewChanges = [];
  const tree = StudioToolbar({ state: { canEdit: true, status: 'Unsaved changes', published: false, liveHandle: '', saveConflict: false, lastSaveAttempt: null }, dirty: true, saving: false, publishReason: null, trialActive: true, view: 'edit', onChangeView: view => viewChanges.push(view), toolbarRef: { current: null }, profiles: [], currentKnown: false, profileUsername: 'mine', profileLabel: 'Mine', onSwitch() {}, onSaveDraft() {}, onPublish() {} });
  const actions = studioElements(tree, element => element.type === 'button');
  assert.equal(actions.length, 4);
  assert.ok(actions.slice(0, 2).every(element => element.props.disabled && element.props['aria-describedby'] === 'studio-trial-save-hint'));
  const viewNav = studioElements(tree, element => element.type === 'nav' && element.props['aria-label'] === 'Studio view')[0];
  const viewButtons = studioElements(viewNav, element => element.type === 'button');
  assert.deepEqual(viewButtons.map(button => button.props.children), ['Edit', 'Preview']);
  assert.deepEqual(viewButtons.map(button => button.props['aria-pressed']), [true, false]);
  viewButtons[1].props.onClick();
  assert.deepEqual(viewChanges, ['preview']);
  assert.ok(studioElements(tree, element => element.props?.id === 'studio-trial-save-hint').length);
});
