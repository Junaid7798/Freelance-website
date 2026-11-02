const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements } = require('./studio-hook-harness.cjs');
const plain = value => JSON.parse(JSON.stringify(value));
const placement = { xPercent: 0, yPx: 20, widthPercent: 50, minHeightPx: 100, rotation: 0, layer: 0 };
function profile(version = 2) {
  return { id: 'profile', socials: [], themeConfig: {}, blocks: ['one', 'two'].map((id, sortOrder) => ({ id, title: id, type: 'link', sortOrder, metadata: { section: 'section' } })),
    pageLayout: { version, enabled: true, sections: [{ id: 'section', arrangement: 'list', columns: 1, mobileColumns: 1, aspect: 'auto', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content' }],
      ...(version === 2 ? { canvas: { version: 1, sections: [{ sectionId: 'section', elements: [{ blockId: 'one', desktop: placement }] }] } } : {}) } };
}
function controls() {
  const hooks = studioHookHarness();
  const commits = [], errors = [];
  let current = profile();
  let id = 'two';
  const { CanvasBlockPlacementControls } = loadTs('src/components/studio/CanvasBlockPlacementControls.tsx', { react: hooks.react, __globals: { structuredClone } });
  const render = () => hooks.render(() => CanvasBlockPlacementControls({ profile: current, block: current.blocks.find(block => block.id === id),
    onCommit: (...args) => { commits.push(args); current = { ...current, ...args[2] }; }, onError: error => errors.push(error) }));
  const button = label => studioElements(render(), node => node.type === 'button' && node.props.children === label)[0];
  const inspector = () => studioElements(render(), node => node.props.placement)[0];
  const view = value => studioElements(render(), node => node.type === 'select')[0].props.onChange({ target: { value } });
  return { render, commits, errors, button, inspector, view, select: value => { id = value; }, setProfile: value => { current = value; }, get current() { return current; } };
}

test('desktop opt-in positions only the selected content and commits content plus layout once', () => {
  const editor = controls();
  const before = plain(editor.current.blocks);
  editor.button('Position on canvas').props.onClick();
  assert.equal(editor.commits.length, 1);
  assert.equal(editor.commits[0][0], 'layout');
  assert.deepEqual(plain(editor.commits[0][2].blocks), before);
  const elements = editor.current.pageLayout.canvas.sections[0].elements;
  assert.deepEqual(plain(elements[0].desktop), placement);
  assert.equal(elements[1].blockId, 'two');
  assert.equal(elements[1].desktop.yPx, 136);
  assert.equal(elements[1].desktop.widthPercent, 100);
});

test('desktop/mobile view selection creates no history and mobile reset preserves desktop and content', () => {
  const editor = controls();
  editor.select('one');
  editor.view('mobile');
  assert.equal(editor.commits.length, 0);
  assert.equal(editor.inspector(), undefined);
  editor.button('Customise mobile placement').props.onClick();
  assert.equal(editor.commits.length, 1);
  assert.equal(editor.inspector().props.viewport, 'mobile');
  editor.inspector().props.onChange({ ...placement, xPercent: 10, yPx: 8 });
  assert.equal(editor.commits.length, 2);
  editor.inspector().props.onResetMobile();
  assert.equal(editor.commits.length, 3);
  assert.equal(editor.current.pageLayout.canvas.sections[0].elements[0].mobile, undefined);
  assert.deepEqual(plain(editor.current.pageLayout.canvas.sections[0].elements[0].desktop), placement);
  editor.view('desktop');
  assert.equal(editor.inspector().props.viewport, 'desktop');
  assert.equal(editor.commits.length, 3);
});

test('ContentPanel offers placement only for the selected block in active v2 layouts', () => {
  for (const [version, commerceEnabled, selectedBlockId, expected, builderLayout = true] of [[2, true, 'one', 1], [2, true, null, 0], [1, true, 'one', 0], [2, false, 'one', 0], [2, true, 'one', 0, false]]) {
    const hooks = studioHookHarness();
    const reorder = { liftedId: null, reordering: false, handleProps: () => ({}) };
    const { ContentPanel } = loadTs('src/components/studio/ContentPanel.tsx', {
      react: hooks.react, '@/lib/schedule': { useScheduleNow: () => 0 },
      './useContentEditRequest': { useContentEditRequest: () => ({ identityOpen: false, setIdentityOpen() {}, headingRef: {}, blockRef: {} }) },
      './useSectionEditRequest': { useSectionEditRequest() {} }, './useBlockReorder': { useBlockReorder: () => reorder }, './useSectionBlockReorder': { useSectionBlockReorder: () => reorder },
    });
    const tree = hooks.render(() => ContentPanel({ profile: profile(version), commerceEnabled, builderLayout, selectedBlockId, onChange() {}, onCommit() {}, history: {}, socialsRevision: 0 }));
    const rows = studioElements(tree, node => node.props.renderBlock)[0];
    const content = rows ? rows.props.renderBlock(rows.props.profile.blocks[0], 0, rows.props.profile.pageLayout.sections[0]) : tree;
    assert.equal(studioElements(content, node => node.props.onError && node.props.block && node.props.onPendingChange).length, expected);
  }
});

test('invalid placement reports the mutation error and creates no history entry', () => {
  const editor = controls();
  editor.select('one');
  editor.inspector().props.onChange({ ...placement, widthPercent: Infinity });
  assert.equal(editor.commits.length, 0);
  assert.equal(editor.errors.length, 1);
  assert.deepEqual(plain(editor.current.pageLayout.canvas.sections[0].elements[0].desktop), placement);
});

test('blocks without a section use the first section canvas for placement editing', () => {
  const editor = controls();
  const current = profile();
  delete current.blocks[0].metadata.section;
  editor.setProfile(current);
  editor.select('one');
  assert.deepEqual(plain(editor.inspector().props.placement), placement);
  assert.equal(editor.inspector().props.pendingScope, 'profile:one:canvas:desktop');
  editor.inspector().props.onChange({ ...placement, yPx: 40 });
  assert.equal(editor.commits.length, 1);
  assert.equal(editor.current.pageLayout.canvas.sections[0].elements[0].desktop.yPx, 40);
});

test('return to responsive flow clears both placements in one history entry and waits for pending edits', () => {
  const editor = controls();
  editor.select('one');
  editor.view('mobile');
  editor.button('Customise mobile placement').props.onClick();
  const before = plain(editor.current);
  const scope = 'profile:one:canvas:mobile:instance';
  editor.inspector().props.onPendingChange(scope, true);
  assert.equal(studioElements(editor.render(), node => node.type === 'select')[0].props.disabled, true);
  editor.view('desktop');
  assert.equal(editor.inspector().props.viewport, 'mobile');
  assert.equal(editor.button('Return to responsive flow').props.disabled, true);
  editor.button('Return to responsive flow').props.onClick();
  assert.equal(editor.commits.length, 1);
  editor.inspector().props.onPendingChange(scope, false);
  editor.button('Return to responsive flow').props.onClick();
  assert.equal(editor.commits.length, 2);
  assert.equal(editor.commits[1][0], 'layout');
  assert.deepEqual(plain(editor.current.blocks), before.blocks);
  assert.equal(editor.current.pageLayout.canvas.sections[0].elements.length, 0);
  assert.equal(before.pageLayout.canvas.sections[0].elements[0].mobile.widthPercent, 100);
  assert.equal(editor.button('Position on canvas').props.disabled, undefined);
});

test('pending canvas edits block collapse and structural actions and survive external selected-block changes', () => {
  const hooks = studioHookHarness();
  const selected = [], commits = [];
  let selectedBlockId = 'one';
  const reorder = { liftedId: null, reordering: false, handleProps: () => ({}) };
  const { ContentPanel } = loadTs('src/components/studio/ContentPanel.tsx', {
    react: hooks.react, '@/lib/schedule': { useScheduleNow: () => 0 },
    './useContentEditRequest': { useContentEditRequest: () => ({ identityOpen: false, setIdentityOpen() {}, headingRef: {}, blockRef: {} }) },
    './useSectionEditRequest': { useSectionEditRequest() {} }, './useBlockReorder': { useBlockReorder: () => reorder }, './useSectionBlockReorder': { useSectionBlockReorder: () => reorder },
  });
  const current = profile();
  const row = id => {
    const tree = hooks.render(() => ContentPanel({ profile: current, commerceEnabled: true, builderLayout: true, selectedBlockId, onSelectBlock: id => selected.push(id),
      onChange() {}, onCommit: (...args) => commits.push(args), history: {}, socialsRevision: 0 }));
    const rows = studioElements(tree, node => node.props.renderBlock)[0];
    const block = current.blocks.find(block => block.id === id);
    return rows.props.renderBlock(block, current.blocks.indexOf(block), current.pageLayout.sections[0]);
  };
  const controls = () => studioElements(row('one'), node => node.props.onError && node.props.block)[0];
  const scope = 'profile:one:canvas:desktop:instance';
  controls().props.onPendingChange(scope, true);
  row('one').props.actions.toggleOpen();
  row('two').props.actions.toggleOpen();
  row('one').props.actions.remove();
  assert.equal(selected.length, 0);
  assert.equal(commits.length, 0);
  selectedBlockId = 'two';
  assert.equal(row('one').props.open, true);
  assert.equal(row('two').props.open, false);
  controls().props.onPendingChange(scope, false);
  assert.equal(row('two').props.open, true);
  row('two').props.actions.toggleOpen();
  assert.deepEqual(selected, [null]);
});

test('inspector clears its own pending scope before the real history guard and restores rejected drafts', () => {
  const historyHooks = studioHookHarness();
  const committed = [];
  let saving = false;
  const current = profile();
  const { useStudioHistoryControls } = loadTs('src/components/studio/useStudioHistoryControls.ts', {
    react: historyHooks.react, '@/lib/schedule': { useScheduleNow: () => 0 },
    './useStudioPreviewReveal': { useStudioPreviewReveal: () => ({ requestReveal() {} }) },
    __globals: { window: { addEventListener() {}, removeEventListener() {} }, structuredClone },
  });
  const history = { contentHistory: { canUndo: false, canRedo: false, stamp: 0, commit: (...args) => { committed.push(args); return committed.length; } } };
  const renderOuter = () => historyHooks.render(() => useStudioHistoryControls({ profile: current, history,
    preview: { selectedBlockId: null, reportNotice() {} }, saving, canEdit: true, commerceEnabled: true }));
  let outer = renderOuter();
  const hooks = studioHookHarness();
  const { CanvasPlacementInspector } = loadTs('src/components/studio/CanvasPlacementInspector.tsx', { react: { ...hooks.react, useId: () => 'instance' } });
  const { updateCanvasPlacement } = loadTs('src/lib/studio/canvasPlacement.ts', { __globals: { structuredClone } });
  const render = () => hooks.render(() => CanvasPlacementInspector({ placement, viewport: 'desktop', pendingScope: 'profile:one:canvas:desktop',
    onPendingChange: (scope, pending) => outer.onProductPendingChange(scope, pending), onResetMobile() {},
    onChange: next => {
      const result = updateCanvasPlacement(current, 'one', 'desktop', next);
      assert.equal(result.ok, true);
      return outer.commitContent('layout', 'one', { blocks: result.profile.blocks, pageLayout: result.profile.pageLayout });
    } }));
  const input = () => studioElements(render(), node => node.type === 'input')[4];
  input().props.onChange({ target: { value: '-15' } });
  assert.equal(outer.hasPendingProducts(), true);
  input().props.onKeyDown({ key: 'Enter', preventDefault() {} });
  assert.equal(committed.length, 1);
  assert.equal(committed[0][2].pageLayout.canvas.sections[0].elements[0].desktop.rotation, -15);
  assert.equal(outer.hasPendingProducts(), false);
  saving = true;
  outer = renderOuter();
  input().props.onChange({ target: { value: '-30' } });
  input().props.onBlur();
  assert.equal(committed.length, 1);
  assert.equal(input().props.value, '-30');
  assert.equal(outer.hasPendingProducts(), true);
});
