const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements } = require('./studio-hook-harness.cjs');

// Every way the Studio can change a freeform (version 2) page, driven through the real history controls and ContentPanel wiring.
// After each pathway the page must still be something the server would accept, with no stale or dropped canvas reference.
const globals = { crypto, structuredClone, CSS: { escape: value => value }, window: { addEventListener() {}, removeEventListener() {}, requestAnimationFrame: callback => callback() }, document: { querySelector: () => null } };
const { validateProfile } = loadTs('src/lib/validation/profile.ts', { __globals: globals });
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: globals });
const { addSection, deleteSection, duplicateSection, moveSection, updateSection } = loadTs('src/lib/studio/pageLayout.ts', { __globals: globals });
const { updateCanvasPlacement } = loadTs('src/lib/studio/canvasPlacement.ts', { __globals: globals });
const { decodeRecovery, recoveryNotice } = loadTs('src/lib/studio/recovery.ts', { __globals: globals });
const plain = value => JSON.parse(JSON.stringify(value));
const place = (yPx, extra = {}) => ({ xPercent: 0, yPx, widthPercent: 60, minHeightPx: 90, rotation: 0, layer: 0, ...extra });
const section = id => ({ id, arrangement: 'list', columns: 1, mobileColumns: 1, aspect: 'auto', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content' });
const block = (id, sectionId, sortOrder, extra = {}) => ({ id, type: 'link', title: id, destinationUrl: `https://example.com/${id}`, sortOrder, isActive: true, metadata: { section: sectionId }, ...extra });

function freeform() {
  return { ...createBlankProfile('pathways'), id: 'pathways', displayName: 'Pathways',
    blocks: [block('a', 'first', 0), block('b', 'first', 1), block('c', 'second', 2, { metadata: { section: 'second', span: 2 } }), block('d', 'second', 3)],
    pageLayout: { version: 2, enabled: true, sections: [section('first'), section('second')], canvas: { version: 1, sections: [
      { sectionId: 'first', elements: [{ blockId: 'a', desktop: place(10), mobile: place(0, { widthPercent: 100 }) }] },
      { sectionId: 'second', elements: [{ blockId: 'c', desktop: place(40, { rotation: 5, layer: 2 }) }] },
    ] } } };
}

function editor(initial = freeform()) {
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
    return panelHooks.render(() => ContentPanel({ profile, commerceEnabled: true, builderLayout: true, selectedBlockId: null, onChange: controls.updateProfile,
      onCommit: controls.commitContent, onAmend: controls.amendContent, history: {}, socialsRevision: 0, onSelectBlock() {} }));
  };
  const rows = () => studioElements(panel(), node => node.props.renderBlock)[0];
  const row = id => { const { props } = rows(); const target = props.profile.blocks.find(item => item.id === id); return props.renderBlock(target, props.profile.blocks.indexOf(target), props.profile.pageLayout.sections[0]); };
  const smartAdd = () => studioElements(panel(), node => node.props.onRetype && node.props.onAddBlock)[0].props;
  return { profile: () => profile, wired, rows, row, smartAdd, notices, preview, undo: () => wired().controls.undo(), redo: () => wired().controls.redo(), canUndo: () => wired().history.contentHistory.canUndo };
}

const elementsOf = (profile, sectionId) => plain(profile.pageLayout.canvas.sections.find(item => item.sectionId === sectionId)?.elements ?? []);
const placed = profile => plain(profile.pageLayout.canvas.sections.flatMap(item => item.elements.map(element => [item.sectionId, element.blockId])).sort());
/** The server would accept this page: every canvas reference points at a block that is in that section. */
const saveable = profile => { const clean = validateProfile(profile); assert.equal(clean.pageLayout.version, 2); return clean; };

test('add: a new block joins the first section in flow, nothing already placed moves, and undo removes only it', () => {
  const f = editor();
  const original = plain(f.profile());
  f.smartAdd().onAddBlock(block('new', undefined, 0, { metadata: undefined }), false);
  const added = f.profile();
  assert.equal(added.blocks.find(item => item.id === 'new').metadata.section, 'first');
  assert.deepEqual(placed(added), placed(original), 'a new block starts in normal flow');
  saveable(added);
  f.undo();
  assert.deepEqual(plain(f.profile().pageLayout), original.pageLayout);
  assert.equal(f.profile().blocks.some(item => item.id === 'new'), false);
});

test('delete: removing a placed block removes only its placement, and undo restores block and exact geometry', () => {
  const f = editor();
  const original = plain(f.profile());
  f.row('a').props.actions.remove();
  assert.deepEqual(placed(f.profile()), [['second', 'c']]);
  saveable(f.profile());
  f.undo();
  assert.deepEqual(plain(f.profile().pageLayout), original.pageLayout, 'desktop and mobile placement are back exactly');
  assert.deepEqual(plain(f.profile().blocks.map(item => item.id)), ['a', 'b', 'c', 'd']);
  saveable(f.profile());
});

test('delete: removing an unplaced block leaves every placement untouched', () => {
  const f = editor();
  const original = plain(f.profile());
  f.row('b').props.actions.remove();
  assert.deepEqual(plain(f.profile().pageLayout.canvas), original.pageLayout.canvas);
  saveable(f.profile());
});

test('retype: a retyped block keeps its id, section, span and saved placement', () => {
  const f = editor();
  const original = plain(f.profile());
  // SmartAdd rebuilds the block from a draft, which carries no section or span.
  f.smartAdd().onRetype({ id: 'c', type: 'media_embed', title: 'c', sortOrder: 2, isActive: true, metadata: { embedType: 'youtube', embedId: 'abc' } });
  const retyped = f.profile().blocks.find(item => item.id === 'c');
  assert.equal(retyped.type, 'media_embed');
  assert.equal(retyped.metadata.section, 'second', 'a retype must not send the block to the first section');
  assert.equal(retyped.metadata.span, 2);
  assert.deepEqual(elementsOf(f.profile(), 'second'), elementsOf(original, 'second'));
  assert.deepEqual(placed(f.profile()), placed(original));
  saveable(f.profile());
});

test('retype: a block that has no placement or section data is unaffected', () => {
  const f = editor();
  f.smartAdd().onRetype({ id: 'd', type: 'media_embed', title: 'd', sortOrder: 3, isActive: true, metadata: { embedType: 'youtube', embedId: 'x' } });
  assert.equal(f.profile().blocks.find(item => item.id === 'd').metadata.section, 'second');
  assert.deepEqual(placed(f.profile()), placed(freeform()));
  saveable(f.profile());
});

test('move between sections: placement travels with the block and one undo moves both back', () => {
  const f = editor();
  const original = plain(f.profile());
  f.rows().props.onMove(f.profile().blocks.find(item => item.id === 'c'), 'first');
  assert.equal(f.profile().blocks.find(item => item.id === 'c').metadata.section, 'first');
  assert.deepEqual(placed(f.profile()), [['first', 'a'], ['first', 'c']]);
  assert.deepEqual(elementsOf(f.profile(), 'first').find(item => item.blockId === 'c').desktop, place(40, { rotation: 5, layer: 2 }));
  saveable(f.profile());
  f.undo();
  assert.deepEqual(plain(f.profile().pageLayout), original.pageLayout);
  assert.equal(f.profile().blocks.find(item => item.id === 'c').metadata.section, 'second');
});

test('duplicate: the copy starts in flow in the same section, the original keeps its placement, and undo removes only the copy', () => {
  const f = editor();
  const original = plain(f.profile());
  f.row('a').props.actions.duplicate();
  const copy = f.profile().blocks.find(item => item.title === 'a (copy)');
  assert.ok(copy);
  assert.notEqual(copy.id, 'a');
  assert.equal(copy.metadata.section, 'first');
  assert.deepEqual(placed(f.profile()), placed(original), 'the copy is not positioned; Position on canvas is the explicit step');
  saveable(f.profile());
  f.undo();
  assert.equal(f.profile().blocks.length, original.blocks.length);
  assert.deepEqual(plain(f.profile().pageLayout), original.pageLayout);
});

test('visibility: hiding and showing a placed block keeps its placement', () => {
  const f = editor();
  const original = plain(f.profile());
  f.row('a').props.actions.toggleVisible();
  assert.equal(f.profile().blocks.find(item => item.id === 'a').isActive, false);
  assert.deepEqual(plain(f.profile().pageLayout), original.pageLayout);
  saveable(f.profile());
});

test('typing in a block never touches the canvas', () => {
  const f = editor();
  const before = plain(f.profile().pageLayout);
  const { controls } = f.wired();
  controls.updateProfile({ ...f.profile(), blocks: f.profile().blocks.map(item => item.id === 'a' ? { ...item, title: 'Typed words' } : item) });
  assert.equal(f.profile().blocks[0].title, 'Typed words');
  assert.deepEqual(plain(f.profile().pageLayout), before);
  assert.equal(f.canUndo(), false, 'typing is not an undo step');
});

test('a social icon turned into a link joins the first section in flow without disturbing placements', () => {
  const f = editor();
  const original = plain(f.profile());
  f.smartAdd().onSocialToLink({ platform: 'instagram', url: 'https://instagram.com/x' }, block('from-social', undefined, 0, { metadata: undefined }));
  const after = f.profile();
  assert.equal(after.blocks.find(item => item.id === 'from-social').metadata.section, 'first');
  assert.deepEqual(placed(after), placed(original));
  saveable(after);
});

function sectionAction(f, action, title, result) {
  assert.equal(result.ok, true, result.error);
  f.rows().props.onCommit(action, title, { blocks: result.profile.blocks, pageLayout: result.profile.pageLayout });
}

test('delete section: its content and placements join the neighbouring section, and undo restores both sections exactly', () => {
  const f = editor();
  const original = plain(f.profile());
  sectionAction(f, 'section-delete', 'First', deleteSection(f.profile(), 'first'));
  assert.deepEqual(plain(f.profile().pageLayout.sections.map(item => item.id)), ['second']);
  assert.ok(f.profile().blocks.every(item => item.metadata.section === 'second'));
  assert.deepEqual(placed(f.profile()), [['second', 'a'], ['second', 'c']], 'no placement is dropped');
  assert.deepEqual(elementsOf(f.profile(), 'second').find(item => item.blockId === 'a').mobile, place(0, { widthPercent: 100 }));
  saveable(f.profile());
  f.undo();
  assert.deepEqual(plain(f.profile().pageLayout), original.pageLayout);
  assert.deepEqual(plain(f.profile().blocks.map(item => item.metadata.section)), plain(original.blocks.map(item => item.metadata.section)));
});

test('duplicate section: copied blocks have new ids and their own copied placements, and the original is unchanged', () => {
  const f = editor();
  const original = plain(f.profile());
  sectionAction(f, 'section-duplicate', 'First', duplicateSection(f.profile(), 'first'));
  const sections = f.profile().pageLayout.sections.map(item => item.id);
  assert.equal(sections.length, 3);
  const copyId = sections[1];
  assert.equal(f.profile().blocks.filter(item => item.metadata.section === copyId).length, 2);
  const copied = elementsOf(f.profile(), copyId);
  assert.equal(copied.length, 1);
  assert.notEqual(copied[0].blockId, 'a');
  assert.deepEqual(copied[0].desktop, place(10));
  assert.deepEqual(elementsOf(f.profile(), 'first'), elementsOf(original, 'first'));
  saveable(f.profile());
  f.undo();
  assert.deepEqual(plain(f.profile().pageLayout), original.pageLayout);
});

test('add, reorder and edit sections keep every placement keyed to the right section', () => {
  const f = editor();
  const original = plain(f.profile());
  sectionAction(f, 'section-add', 'Section', addSection(f.profile()));
  assert.equal(f.profile().pageLayout.sections.length, 3);
  assert.deepEqual(placed(f.profile()), placed(original));
  saveable(f.profile());
  sectionAction(f, 'section-edit', 'Second', moveSection(f.profile(), 'second', -1));
  assert.deepEqual(plain(f.profile().pageLayout.sections.slice(0, 2).map(item => item.id)), ['second', 'first']);
  assert.deepEqual(placed(f.profile()), placed(original));
  assert.deepEqual(plain(f.profile().blocks.map(item => item.id)), ['c', 'd', 'a', 'b'], 'canonical order follows the sections');
  saveable(f.profile());
  sectionAction(f, 'section-edit', 'Second', updateSection(f.profile(), 'second', { name: 'Shop', surface: 'card' }));
  assert.equal(f.profile().pageLayout.sections[0].name, 'Shop');
  assert.deepEqual(placed(f.profile()), placed(original));
  saveable(f.profile());
  f.undo(); f.undo(); f.undo();
  assert.deepEqual(plain(f.profile().pageLayout), original.pageLayout);
});

test('mobile reset: removing the mobile placement keeps desktop, and undo brings the mobile placement back', () => {
  const f = editor();
  const original = plain(f.profile());
  const result = updateCanvasPlacement(f.profile(), 'a', 'mobile', null);
  assert.equal(result.ok, true);
  f.wired().controls.commitContent('layout', 'a', { blocks: result.profile.blocks, pageLayout: result.profile.pageLayout });
  const element = elementsOf(f.profile(), 'first')[0];
  assert.equal(element.mobile, undefined);
  assert.deepEqual(element.desktop, place(10));
  saveable(f.profile());
  f.undo();
  assert.deepEqual(plain(f.profile().pageLayout), original.pageLayout);
});

test('undo and redo through a long mixed sequence always land on a saveable page and return to the exact start and end', () => {
  const f = editor();
  const original = plain(f.profile());
  f.smartAdd().onAddBlock(block('new', undefined, 0, { metadata: undefined }), false);
  f.row('a').props.actions.duplicate();
  f.rows().props.onMove(f.profile().blocks.find(item => item.id === 'c'), 'first');
  sectionAction(f, 'section-delete', 'Second', deleteSection(f.profile(), 'second'));
  f.row('b').props.actions.remove();
  const end = plain(f.profile());
  saveable(f.profile());
  for (let step = 0; step < 5; step++) { f.undo(); saveable(f.profile()); }
  assert.deepEqual(plain(f.profile().pageLayout), original.pageLayout);
  assert.deepEqual(plain(f.profile().blocks.map(item => item.id)), ['a', 'b', 'c', 'd']);
  for (let step = 0; step < 5; step++) { f.redo(); saveable(f.profile()); }
  assert.deepEqual(plain(f.profile().pageLayout), end.pageLayout);
  assert.deepEqual(plain(f.profile().blocks.map(item => item.id)), end.blocks.map(item => item.id));
});

test('draft recovery keeps a freeform page whole, drops nothing, and warns before it would replace one with a flow draft', () => {
  const profile = plain(freeform());
  const recovered = decodeRecovery({ profile, revision: 3 });
  assert.deepEqual(plain(recovered.profile.pageLayout), profile.pageLayout);
  assert.equal(decodeRecovery({ profile: { ...profile, pageLayout: { ...profile.pageLayout, canvas: { version: 1, sections: [{ sectionId: 'first', elements: [{ blockId: 'gone', desktop: place(0) }] }] } } }, revision: 3 }), null,
    'a draft with a stale canvas reference is refused rather than half-restored');
  const flow = { ...profile, pageLayout: { version: 1, enabled: true, sections: profile.pageLayout.sections } };
  assert.match(recoveryNotice(profile, flow), /removes the saved placements/);
  assert.doesNotMatch(recoveryNotice(profile, profile), /removes the saved placements/);
  assert.doesNotMatch(recoveryNotice(flow, flow), /placements/);
  assert.doesNotMatch(recoveryNotice(null, flow), /placements/);
});

test('profile switching and the starter flow cannot carry a canvas across profiles', () => {
  const f = editor();
  f.smartAdd().onAddBlock(block('new', undefined, 0, { metadata: undefined }), false);
  assert.equal(f.canUndo(), true);
  // A different profile id resets history, so a step recorded for one page can never be applied to another.
  const other = { ...createBlankProfile('other'), id: 'other', displayName: 'Other', blocks: [], pageLayout: undefined };
  f.wired();
  const switched = editor(other);
  assert.equal(switched.canUndo(), false);
  const fs = require('node:fs');
  const page = fs.readFileSync('src/app/studio/page.tsx', 'utf8');
  assert.match(page, /update\(reconcileBuilderLayout\(next\)\)/, 'starter application is reconciled (placement and styling) like every other write');
  assert.match(page, /builderLayout=\{state\.builderLayout\}/);
});
