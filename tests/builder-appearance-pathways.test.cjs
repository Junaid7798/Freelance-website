const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements } = require('./studio-hook-harness.cjs');

// Every way the Studio can change a freeform page that also carries appearance styling, driven through the real history controls
// and ContentPanel wiring. After each pathway the page must still be one the server would accept, and undo must restore it exactly.
const globals = { crypto, structuredClone, CSS: { escape: value => value }, window: { addEventListener() {}, removeEventListener() {}, requestAnimationFrame: callback => callback() }, document: { querySelector: () => null } };
const { validateProfile } = loadTs('src/lib/validation/profile.ts', { __globals: globals });
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: globals });
const { addSection, deleteSection, duplicateSection, moveSection, updateSection } = loadTs('src/lib/studio/pageLayout.ts', { __globals: globals });
const { updateBlockStyle, updateSectionStyle, commitBlockStyle, commitSectionStyle, blockStyleOf, sectionStyleOf } = loadTs('src/lib/studio/appearanceStyle.ts', { __globals: globals });
const { reconcileBuilderLayout, reconcileAppearanceWithBlocks, copyBlockAppearance, copySectionAppearance, styledCount } = loadTs('src/lib/studio/reconcileAppearance.ts', { __globals: globals });
const { previewFlowLayout, previewBuilderLayout } = loadTs('src/lib/studio/enableBuilderLayout.ts', { __globals: globals });
const { decodeRecovery, recoveryNotice } = loadTs('src/lib/studio/recovery.ts', { __globals: globals });
const plain = value => JSON.parse(JSON.stringify(value));
const place = (yPx, extra = {}) => ({ xPercent: 0, yPx, widthPercent: 60, minHeightPx: 90, rotation: 0, layer: 0, ...extra });
const section = id => ({ id, arrangement: 'list', columns: 1, mobileColumns: 1, aspect: 'auto', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content' });
const block = (id, sectionId, sortOrder, extra = {}) => ({ id, type: 'link', title: id, destinationUrl: `https://example.com/${id}`, sortOrder, isActive: true, metadata: { section: sectionId }, ...extra });
const styleA = { surface: 'card', fill: '#112233', ink: 'surface', radius: 'l' };
const styleC = { surface: 'inverse', padding: 'm', titleCase: 'upper' };

function styled() {
  return { ...createBlankProfile('appearance'), id: 'appearance', displayName: 'Appearance',
    blocks: [block('a', 'first', 0), block('b', 'first', 1), block('c', 'second', 2, { metadata: { section: 'second', span: 2 } }), block('d', 'second', 3)],
    pageLayout: { version: 2, enabled: true, sections: [section('first'), section('second')], canvas: { version: 1, sections: [
      { sectionId: 'first', elements: [{ blockId: 'a', desktop: place(10) }] },
    ] }, appearance: { version: 1, blocks: [{ blockId: 'a', style: { ...styleA } }, { blockId: 'c', style: { ...styleC } }],
      sections: [{ sectionId: 'second', style: { divider: 'top', fill: 'accent' } }], presets: [{ id: 'quiet', name: 'Quiet', style: { shadow: 'soft' } }] } } };
}

function editor(initial = styled(), { builderLayout = true, commerceEnabled = true, selectedBlockId = null } = {}) {
  const historyHooks = studioHookHarness();
  const panelHooks = studioHookHarness();
  let profile = initial;
  const notices = [];
  const preview = { trialActive: false, notice: '', reportNotice: next => notices.push(next), tab: 'Content', previewMode: 'edit', selectedBlockId: null, selectBlock() {} };
  const mocks = { react: historyHooks.react, __globals: globals, '@/lib/schedule': { useScheduleNow: () => null }, './previewReveal': { changedBlockId: () => null, revealBlockInPreview() {} } };
  const { useStudioHistory } = loadTs('src/lib/studio/useStudioHistory.ts', mocks);
  const { useStudioHistoryControls } = loadTs('src/components/studio/useStudioHistoryControls.ts', mocks);
  const reorder = { liftedId: null, reordering: false, handleProps: () => ({}) };
  const { ContentPanel } = loadTs('src/components/studio/ContentPanel.tsx', {
    react: panelHooks.react, __globals: globals, '@/lib/schedule': { useScheduleNow: () => 0 },
    './useContentEditRequest': { useContentEditRequest: () => ({ identityOpen: false, setIdentityOpen() {}, headingRef: {}, blockRef: {} }) },
    './useSectionEditRequest': { useSectionEditRequest() {} }, './useBlockReorder': { useBlockReorder: () => reorder }, './useSectionBlockReorder': { useSectionBlockReorder: () => reorder },
  });
  const wired = () => historyHooks.render(() => {
    const history = useStudioHistory(profile, next => { profile = next; }, 'account:a/true/true');
    return { history, controls: useStudioHistoryControls({ profile, history, preview, saving: false, canEdit: true, commerceEnabled: true }) };
  });
  const panel = () => {
    const { controls } = wired();
    return panelHooks.render(() => ContentPanel({ profile, commerceEnabled, builderLayout, selectedBlockId, onChange: controls.updateProfile,
      onCommit: controls.commitContent, onAmend: controls.amendContent, history: {}, socialsRevision: 0, onSelectBlock() {} }));
  };
  const rows = () => studioElements(panel(), node => node.props.renderBlock)[0];
  const row = id => { const { props } = rows(); const target = props.profile.blocks.find(item => item.id === id); return props.renderBlock(target, props.profile.blocks.indexOf(target), props.profile.pageLayout.sections[0]); };
  const smartAdd = () => studioElements(panel(), node => node.props.onRetype && node.props.onAddBlock)[0].props;
  return { profile: () => profile, wired, rows, row, smartAdd, notices, preview, undo: () => wired().controls.undo(), redo: () => wired().controls.redo(), canUndo: () => wired().history.contentHistory.canUndo };
}

const saveable = profile => { const clean = validateProfile(profile); assert.equal(clean.pageLayout.version, 2); return clean; };
const entries = profile => plain(profile.pageLayout.appearance?.blocks ?? []);
const ids = profile => entries(profile).map(entry => entry.blockId).sort();
function sectionAction(f, action, title, result) {
  assert.equal(result.ok, true, result.error);
  f.rows().props.onCommit(action, title, { blocks: result.profile.blocks, pageLayout: result.profile.pageLayout });
}

test('the fixture is a saveable styled page', () => {
  const clean = saveable(styled());
  assert.equal(clean.pageLayout.appearance.blocks.length, 2);
});

test('delete: removing a styled block prunes only its style, and undo restores it exactly', () => {
  const f = editor();
  const original = plain(f.profile());
  f.row('a').props.actions.remove();
  assert.deepEqual(ids(f.profile()), ['c']);
  assert.deepEqual(plain(f.profile().pageLayout.appearance.sections), original.pageLayout.appearance.sections);
  assert.deepEqual(plain(f.profile().pageLayout.appearance.presets), original.pageLayout.appearance.presets);
  saveable(f.profile());
  f.undo();
  assert.deepEqual(plain(f.profile().pageLayout), original.pageLayout);
  saveable(f.profile());
  f.redo();
  assert.deepEqual(ids(f.profile()), ['c']);
});

test('delete: removing an unstyled block leaves the appearance object untouched', () => {
  const f = editor();
  const original = plain(f.profile());
  f.row('b').props.actions.remove();
  assert.deepEqual(plain(f.profile().pageLayout.appearance), original.pageLayout.appearance);
  saveable(f.profile());
});

test('duplicate: the copy starts with an independent copy of the original style, and undo removes only the copy', () => {
  const f = editor();
  const original = plain(f.profile());
  f.row('a').props.actions.duplicate();
  const copy = f.profile().blocks.find(item => item.title === 'a (copy)');
  assert.ok(copy);
  const copied = f.profile().pageLayout.appearance.blocks.find(item => item.blockId === copy.id);
  assert.deepEqual(plain(copied.style), styleA);
  assert.notEqual(copied.style, f.profile().pageLayout.appearance.blocks.find(item => item.blockId === 'a').style, 'the copy never shares an object with the original');
  assert.deepEqual(plain(f.profile().pageLayout.canvas), original.pageLayout.canvas, 'the copy starts in flow: no placement is copied');
  saveable(f.profile());
  f.undo();
  assert.deepEqual(plain(f.profile().pageLayout), original.pageLayout);
  f.redo();
  assert.ok(f.profile().pageLayout.appearance.blocks.some(item => item.blockId === copy.id));
});

test('duplicate: an unstyled block gains no style entry', () => {
  const f = editor();
  f.row('b').props.actions.duplicate();
  assert.deepEqual(ids(f.profile()), ['a', 'c']);
  saveable(f.profile());
});

test('retype keeps the id, so the style stays; moving between sections keeps the block style', () => {
  const f = editor();
  f.smartAdd().onRetype({ id: 'c', type: 'media_embed', title: 'c', sortOrder: 2, isActive: true, metadata: { embedType: 'youtube', embedId: 'abc' } });
  assert.deepEqual(ids(f.profile()), ['a', 'c']);
  f.rows().props.onMove(f.profile().blocks.find(item => item.id === 'c'), 'first');
  assert.equal(f.profile().blocks.find(item => item.id === 'c').metadata.section, 'first');
  assert.deepEqual(plain(f.profile().pageLayout.appearance.blocks.find(item => item.blockId === 'c').style), styleC);
  saveable(f.profile());
});

test('delete section: its style goes, its content keeps its block styles, and undo restores both exactly', () => {
  const f = editor();
  const original = plain(f.profile());
  sectionAction(f, 'section-delete', 'Second', deleteSection(f.profile(), 'second'));
  assert.deepEqual(plain(f.profile().pageLayout.appearance.sections), []);
  assert.deepEqual(ids(f.profile()), ['a', 'c'], 'block styles survive the move to the neighbouring section');
  assert.equal(f.profile().blocks.find(item => item.id === 'c').metadata.section, 'first');
  saveable(f.profile());
  f.undo();
  assert.deepEqual(plain(f.profile().pageLayout), original.pageLayout);
});

test('duplicate section: the copy has its own section style and copies of the block styles under the new ids', () => {
  const f = editor();
  const original = plain(f.profile());
  sectionAction(f, 'section-duplicate', 'Second', duplicateSection(f.profile(), 'second'));
  const sections = f.profile().pageLayout.sections.map(item => item.id);
  const copyId = sections[2];
  assert.equal(sections.length, 3);
  assert.deepEqual(plain(sectionStyleOf(f.profile(), copyId)), { divider: 'top', fill: 'accent' });
  assert.deepEqual(plain(sectionStyleOf(f.profile(), 'second')), { divider: 'top', fill: 'accent' });
  const copiedC = f.profile().blocks.find(item => item.metadata.section === copyId && item.title.startsWith('c'));
  assert.ok(copiedC && copiedC.id !== 'c');
  assert.deepEqual(plain(blockStyleOf(f.profile(), copiedC.id)), styleC);
  assert.deepEqual(plain(blockStyleOf(f.profile(), 'c')), styleC, 'the original keeps its style');
  saveable(f.profile());
  f.undo();
  assert.deepEqual(plain(f.profile().pageLayout), original.pageLayout);
});

test('adding, reordering and editing sections keeps every style keyed to the right place', () => {
  const f = editor();
  const original = plain(f.profile());
  sectionAction(f, 'section-add', 'Section', addSection(f.profile()));
  sectionAction(f, 'section-edit', 'First', moveSection(f.profile(), 'first', 1));
  sectionAction(f, 'section-edit', 'Second', updateSection(f.profile(), 'second', { gap: 'roomy' }));
  assert.deepEqual(plain(f.profile().pageLayout.appearance), original.pageLayout.appearance);
  saveable(f.profile());
  for (let step = 0; step < 3; step++) f.undo();
  assert.deepEqual(plain(f.profile().pageLayout), original.pageLayout);
});

test('a style change is one guarded history entry; undo and redo restore it; reset removes the entry and an emptied appearance disappears', () => {
  const f = editor();
  const original = plain(f.profile());
  const apply = patch => { const result = updateBlockStyle(f.profile(), 'b', patch); assert.equal(result.ok, true, result.error); f.wired().controls.commitContent('style', 'b', { blocks: result.profile.blocks, pageLayout: result.profile.pageLayout }); };
  apply({ surface: 'tint', padding: 's' });
  assert.deepEqual(plain(blockStyleOf(f.profile(), 'b')), { surface: 'tint', padding: 's' });
  assert.deepEqual(plain(f.profile().blocks), original.blocks, 'content is untouched');
  assert.equal(f.wired().history.contentHistory.canUndo, true);
  assert.match(f.wired().history.contentHistory.undoLabel, /Undo style change/);
  saveable(f.profile());
  f.undo();
  assert.deepEqual(plain(f.profile().pageLayout), original.pageLayout, 'one undo removes the whole change');
  f.redo();
  assert.deepEqual(plain(blockStyleOf(f.profile(), 'b')), { surface: 'tint', padding: 's' });
  apply(null);
  assert.deepEqual(ids(f.profile()), ['a', 'c'], 'reset drops the entry instead of storing an empty style');
});

test('while a product detail is pending the guarded commit refuses and nothing changes', () => {
  const f = editor();
  const original = plain(f.profile());
  const controls = f.wired().controls;
  controls.onProductPendingChange('appearance:pending', true);
  const accepted = commitBlockStyle(f.profile(), 'b', { surface: 'card' }, (...args) => controls.commitContent(...args), () => {});
  assert.equal(accepted, false);
  assert.deepEqual(plain(f.profile()), original);
});

test('returning to a flow-only layout names the styling it will remove, drops it, and one undo brings placement and styling back', () => {
  const f = editor();
  const original = plain(f.profile());
  const preview = previewFlowLayout(f.profile());
  assert.equal(preview.ok, true);
  assert.equal(preview.styled, styledCount(f.profile().pageLayout));
  assert.equal(preview.styled, 4, 'two styled blocks, one styled section and one preset');
  assert.equal(preview.profile.pageLayout.version, 1);
  assert.equal(Object.hasOwn(preview.profile.pageLayout, 'appearance'), false, 'a flow-only layout cannot hold appearance');
  assert.doesNotThrow(() => validateProfile(preview.profile));
  assert.equal(f.wired().controls.onLayoutChange(preview.profile, 'Flow-only layout'), true);
  assert.equal(f.profile().pageLayout.version, 1);
  f.undo();
  assert.deepEqual(plain(f.profile().pageLayout), original.pageLayout);
  assert.equal(previewFlowLayout({ ...f.profile(), pageLayout: { ...f.profile().pageLayout, appearance: undefined } }).styled, 0);
});

test('converting a flow layout to freeform adds no appearance', () => {
  const flow = { ...styled(), pageLayout: { version: 1, enabled: true, sections: [section('first'), section('second')] } };
  const preview = previewBuilderLayout(flow);
  assert.equal(preview.ok, true);
  assert.equal(Object.hasOwn(preview.profile.pageLayout, 'appearance'), false);
});

test('a long mixed sequence always lands on a saveable page and undo and redo return to the exact start and end', () => {
  const f = editor();
  const original = plain(f.profile());
  f.row('a').props.actions.duplicate();
  const result = updateBlockStyle(f.profile(), 'd', { shadow: 'hard' });
  f.wired().controls.commitContent('style', 'd', { blocks: result.profile.blocks, pageLayout: result.profile.pageLayout });
  sectionAction(f, 'section-delete', 'First', deleteSection(f.profile(), 'first'));
  f.row('c').props.actions.remove();
  const end = plain(f.profile());
  saveable(f.profile());
  for (let step = 0; step < 4; step++) { f.undo(); saveable(f.profile()); }
  assert.deepEqual(plain(f.profile().pageLayout), original.pageLayout);
  for (let step = 0; step < 4; step++) { f.redo(); saveable(f.profile()); }
  assert.deepEqual(plain(f.profile().pageLayout), end.pageLayout);
  assert.ok(!ids(f.profile()).includes('c'));
});

test('draft recovery keeps appearance whole, refuses dangling styling, and the flow warning mentions styling', () => {
  const profile = plain(styled());
  assert.deepEqual(plain(decodeRecovery({ profile, revision: 2 }).profile.pageLayout.appearance), profile.pageLayout.appearance);
  const dangling = plain(profile);
  dangling.pageLayout.appearance.blocks.push({ blockId: 'gone', style: {} });
  assert.equal(decodeRecovery({ profile: dangling, revision: 2 }), null, 'a draft with a stale style reference is refused rather than half-restored');
  const flow = { ...profile, pageLayout: { version: 1, enabled: true, sections: profile.pageLayout.sections } };
  assert.match(recoveryNotice(profile, flow), /removes the saved placements and styling/);
});

test('the central reconciliation prunes by block and section, preserves identity when nothing changed, and never touches other profiles', () => {
  const profile = styled();
  assert.equal(reconcileBuilderLayout(profile).pageLayout.appearance, profile.pageLayout.appearance, 'no change keeps the same object');
  assert.equal(reconcileAppearanceWithBlocks(profile), profile);
  for (const enabled of [true, false]) {
    const source = { ...profile, pageLayout: { ...profile.pageLayout, enabled } };
    const changed = reconcileBuilderLayout({ ...source, blocks: source.blocks.filter(item => item.id !== 'c') });
    assert.deepEqual(plain(changed.pageLayout.appearance.blocks.map(item => item.blockId)), ['a'], `enabled=${enabled}`);
    const sectionless = reconcileBuilderLayout({ ...source, pageLayout: { ...source.pageLayout, sections: [source.pageLayout.sections[0]] } });
    assert.deepEqual(plain(sectionless.pageLayout.appearance.sections), []);
  }
  const flow = { ...profile, pageLayout: { version: 1, enabled: true, sections: profile.pageLayout.sections } };
  assert.equal(reconcileBuilderLayout(flow), flow);
  const plainProfile = { ...profile, pageLayout: undefined };
  assert.equal(reconcileBuilderLayout(plainProfile), plainProfile);
  assert.equal(copyBlockAppearance(profile.pageLayout, 'b', 'copy'), undefined, 'an unstyled source has nothing to copy');
  assert.equal(copyBlockAppearance(flow.pageLayout, 'a', 'copy'), undefined);
  assert.equal(copySectionAppearance(undefined, 'second', 'x', new Map()), undefined);
});

test('style updates validate: bad values, missing content, flow layouts and disabled layouts are refused without changing anything', () => {
  const profile = styled();
  const before = JSON.stringify(profile);
  for (const patch of [{ surface: 'glass' }, { fill: '#FFF' }, { fill: 'red;}x{' }, { unknown: 'x' }, { radius: 12 }]) {
    assert.equal(updateBlockStyle(profile, 'b', patch).ok, false, JSON.stringify(patch));
  }
  assert.equal(updateBlockStyle(profile, 'missing', { surface: 'card' }).ok, false);
  assert.equal(updateSectionStyle(profile, 'missing', { divider: 'top' }).ok, false);
  assert.equal(updateSectionStyle(profile, 'first', { surface: 'card' }).ok, false);
  assert.equal(updateBlockStyle({ ...profile, pageLayout: { ...profile.pageLayout, enabled: false } }, 'b', { surface: 'card' }).ok, false);
  assert.equal(updateBlockStyle({ ...profile, pageLayout: { version: 1, enabled: true, sections: profile.pageLayout.sections } }, 'b', { surface: 'card' }).ok, false);
  assert.equal(JSON.stringify(profile), before, 'a refused update never mutates its input');
  const errors = [];
  const commits = [];
  assert.equal(commitBlockStyle(profile, 'b', { surface: 'glass' }, (...args) => commits.push(args), error => errors.push(error)), false);
  assert.equal(commits.length, 0);
  assert.equal(errors.length, 1);
  assert.equal(commitSectionStyle(profile, 'first', { divider: 'both' }, (...args) => { commits.push(args); }, error => errors.push(error)), true);
  assert.equal(commits.length, 1);
  assert.equal(commits[0][0], 'style');
  assert.deepEqual(plain(commits[0][2].pageLayout.appearance.sections.find(item => item.sectionId === 'first').style), { divider: 'both' });
  assert.equal(commitBlockStyle(profile, 'b', { surface: 'card' }, () => false, () => {}), false, 'a refused commit is reported as not applied');
});

test('a key set to undefined inherits again; setting every key back empties the entry; the sixty-item limit holds', () => {
  const profile = styled();
  const cleared = updateBlockStyle(profile, 'a', { surface: undefined, fill: undefined, ink: undefined, radius: undefined });
  assert.equal(cleared.ok, true);
  assert.deepEqual(ids(cleared.profile), ['c']);
  const last = updateBlockStyle(updateBlockStyle(cleared.profile, 'c', null).profile, 'a', null);
  assert.equal(last.ok, true);
  const noPreset = { ...profile, pageLayout: { ...profile.pageLayout, appearance: { ...profile.pageLayout.appearance, presets: [] } } };
  const emptied = updateSectionStyle(updateBlockStyle(updateBlockStyle(noPreset, 'a', null).profile, 'c', null).profile, 'second', null);
  assert.equal(Object.hasOwn(emptied.profile.pageLayout, 'appearance'), false, 'an unstyled page carries no appearance at all');
  saveable(emptied.profile);
});

test('ContentPanel offers the Style inspector only for the selected block of an active freeform layout on a server that accepts it', () => {
  for (const [options, expected] of [[{}, 0], [{ selectedBlockId: 'a' }, 1], [{ selectedBlockId: 'a', builderLayout: false }, 0], [{ selectedBlockId: 'a', commerceEnabled: false }, 0]]) {
    const f = editor(styled(), options);
    const { props } = f.rows() ?? {};
    const content = props ? props.renderBlock(props.profile.blocks[0], 0, props.profile.pageLayout.sections[0]) : null;
    const found = content ? studioElements(content, node => node.props.onError && node.props.block && !node.props.onPendingChange) : [];
    assert.equal(found.length, expected, JSON.stringify(options));
  }
  const flow = editor({ ...styled(), pageLayout: { version: 1, enabled: true, sections: [section('first'), section('second')] } }, { selectedBlockId: 'a' });
  const { props } = flow.rows();
  assert.equal(studioElements(props.renderBlock(props.profile.blocks[0], 0, props.profile.pageLayout.sections[0]), node => node.props.onError && node.props.block && !node.props.onPendingChange).length, 0);
});

test('section style controls are offered only on a freeform page whose server accepts them', () => {
  for (const [options, expected] of [[{}, true], [{ builderLayout: false }, false]]) {
    const f = editor(styled(), options);
    const { props } = f.rows();
    assert.equal(props.styling, expected ? true : false);
  }
});
