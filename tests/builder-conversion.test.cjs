const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements } = require('./studio-hook-harness.cjs');
const { builderProfile } = require('./builder-profile-fixture.cjs');
const globals = { crypto, structuredClone, window: { addEventListener() {}, removeEventListener() {}, requestAnimationFrame: callback => callback() }, document: { querySelector: () => null } };
const { previewBuilderLayout, previewFlowLayout } = loadTs('src/lib/studio/enableBuilderLayout.ts', { __globals: globals });
const { validateProfile } = loadTs('src/lib/validation/profile.ts', { __globals: globals });
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: globals });
const plain = value => JSON.parse(JSON.stringify(value));
const section = id => ({ id, arrangement: 'list', columns: 1, mobileColumns: 1, aspect: 'auto', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content' });
const block = (id, sectionId, sortOrder) => ({ id, type: 'link', title: id, destinationUrl: `https://example.com/${id}`, sortOrder, isActive: true, ...(sectionId ? { metadata: { section: sectionId } } : {}) });
function flowProfile(extra = {}) {
  return { ...createBlankProfile('flow-page'), id: 'flow', displayName: 'Flow', blocks: [block('a', 'first', 0), block('b', 'second', 1), block('c', 'second', 2)],
    pageLayout: { version: 1, enabled: true, sections: [section('first'), section('second')] }, ...extra };
}

test('preview describes the switch without touching the profile, and the result is a valid saveable page', () => {
  const profile = flowProfile({ blocks: [block('a', 'first', 0), block('b', 'second', 1), block('c', 'gone', 2), block('d', undefined, 3)] });
  const before = JSON.stringify(profile);
  const preview = previewBuilderLayout(profile);
  assert.equal(JSON.stringify(profile), before, 'nothing is mutated');
  assert.equal(preview.ok, true);
  assert.deepEqual([preview.sections, preview.blocks, preview.reassigned, preview.reordered], [2, 4, 2, true]);
  assert.equal(preview.profile.pageLayout.version, 2);
  assert.deepEqual(plain(preview.profile.pageLayout.canvas), { version: 1, sections: [] });
  assert.deepEqual(plain(preview.profile.blocks.map(item => item.id)), ['a', 'c', 'd', 'b']);
  assert.equal(validateProfile(preview.profile).pageLayout.version, 2);
});

test('a clean flow page previews no reassignment and keeps content, order and theme', () => {
  const profile = flowProfile();
  const preview = previewBuilderLayout(profile);
  assert.equal(preview.reassigned, 0);
  assert.equal(preview.reordered, false);
  assert.deepEqual(plain(preview.profile.blocks.map(item => item.id)), ['a', 'b', 'c']);
  assert.equal(preview.profile.themeConfig, profile.themeConfig);
  assert.deepEqual(plain(preview.profile.pageLayout.sections), plain(profile.pageLayout.sections));
});

test('conversion is only offered where it can be saved', () => {
  assert.equal(previewBuilderLayout(flowProfile({ pageLayout: undefined })).ok, false);
  assert.equal(previewBuilderLayout(flowProfile({ pageLayout: { version: 1, enabled: false, sections: [section('first')] } })).ok, false, 'a dormant layout is not converted');
  assert.equal(previewBuilderLayout(builderProfile()).ok, false, 'already freeform');
  const padded = previewBuilderLayout(flowProfile({ blocks: [{ ...block('a', 'first', 0), id: ' a ' }] }));
  assert.equal(padded.ok, false);
  assert.match(padded.reason, /identifier|section/);
});

test('return to flow keeps every block, section and order and only removes saved positions', () => {
  const profile = builderProfile();
  const before = JSON.stringify(profile);
  const preview = previewFlowLayout(profile);
  assert.equal(JSON.stringify(profile), before);
  assert.equal(preview.ok, true);
  assert.deepEqual([preview.placed, preview.mobile], [1, 1]);
  assert.deepEqual(plain(preview.profile.blocks), plain(profile.blocks));
  assert.deepEqual(plain(preview.profile.pageLayout), { version: 1, enabled: true, sections: plain(profile.pageLayout.sections) });
  assert.equal(validateProfile(preview.profile).pageLayout.version, 1);
  const dormant = previewFlowLayout({ ...profile, pageLayout: { ...profile.pageLayout, enabled: false } });
  assert.equal(dormant.profile.pageLayout.enabled, false, 'a template layout choice is kept');
  assert.equal(previewFlowLayout(flowProfile()).ok, false);
});

test('there and back: a flow page that is converted and returned has its original layout and content', () => {
  const profile = flowProfile();
  const there = previewBuilderLayout(profile);
  const back = previewFlowLayout(there.profile);
  assert.deepEqual(plain(back.profile.pageLayout), plain(profile.pageLayout));
  assert.deepEqual(plain(back.profile.blocks), plain(profile.blocks));
});

function fixture(initial, options = {}) {
  const hooks = studioHookHarness();
  const notices = [];
  let profile = initial;
  const settings = { saving: false, canEdit: true, commerceEnabled: true, ...options };
  const preview = { trialActive: false, notice: '', reportNotice: next => notices.push(next), tab: 'Content', previewMode: 'edit', selectedBlockId: null, selectBlock() {} };
  const mocks = { react: hooks.react, __globals: globals, '@/lib/schedule': { useScheduleNow: () => null }, './previewReveal': { changedBlockId: () => null, revealBlockInPreview() {} } };
  const { useStudioHistory } = loadTs('src/lib/studio/useStudioHistory.ts', mocks);
  const { useStudioHistoryControls } = loadTs('src/components/studio/useStudioHistoryControls.ts', mocks);
  const render = () => hooks.render(() => {
    const history = useStudioHistory(profile, next => { profile = next; }, 'account:a/true/true');
    return { history, controls: useStudioHistoryControls({ profile, history, preview, ...settings }) };
  });
  return { render, profile: () => profile, preview, notices, settings };
}

test('applying the switch is one history step and undo returns to the exact flow layout, redo to the empty canvas', () => {
  const original = flowProfile({ blocks: [block('a', 'first', 0), block('b', 'second', 1), block('c', 'gone', 2)] });
  const f = fixture(original);
  const snapshot = plain(original);
  const next = previewBuilderLayout(f.profile()).profile;
  assert.equal(f.render().controls.onLayoutChange(next, 'Freeform placement'), true);
  assert.equal(f.profile().pageLayout.version, 2);
  assert.equal(f.profile().blocks.find(item => item.id === 'c').metadata.section, 'first');
  const afterApply = plain(f.profile());
  assert.equal(f.render().history.contentHistory.canUndo, true);
  f.render().controls.undo();
  assert.deepEqual(plain(f.profile().pageLayout), snapshot.pageLayout, 'exactly the previous responsive layout');
  assert.deepEqual(plain(f.profile().blocks), snapshot.blocks, 'including the stale section reference it had');
  assert.equal(f.render().history.contentHistory.canUndo, false, 'one undo step was enough');
  f.render().controls.redo();
  assert.deepEqual(plain(f.profile()), afterApply);
});

test('returning to flow is one step and undo restores desktop and mobile placements exactly', () => {
  const original = builderProfile();
  const f = fixture(original);
  const flow = previewFlowLayout(f.profile()).profile;
  assert.equal(f.render().controls.onLayoutChange(flow, 'Flow-only layout'), true);
  assert.equal(f.profile().pageLayout.version, 1);
  assert.equal(f.profile().blocks.length, original.blocks.length);
  f.render().controls.undo();
  assert.deepEqual(plain(f.profile().pageLayout), plain(original.pageLayout));
  assert.equal(f.render().history.contentHistory.canUndo, false);
});

test('the switch is refused, with no change and no history, during a trial, while saving, when read-only or with pending details', () => {
  for (const [options, mutate] of [[{ saving: true }, () => {}], [{ canEdit: false }, () => {}], [{ commerceEnabled: false }, () => {}], [{}, f => { f.preview.trialActive = true; }]]) {
    const f = fixture(flowProfile(), options);
    mutate(f);
    const before = JSON.stringify(f.profile());
    assert.equal(f.render().controls.onLayoutChange(previewBuilderLayout(f.profile()).profile, 'Freeform placement'), false);
    assert.equal(JSON.stringify(f.profile()), before);
    assert.equal(f.render().history.contentHistory.canUndo, false);
  }
  const pending = fixture(flowProfile());
  pending.render().controls.onProductPendingChange(`${pending.profile().id}:b`, true);
  assert.equal(pending.render().controls.onLayoutChange(previewBuilderLayout(pending.profile()).profile, 'Freeform placement'), false);
  assert.equal(pending.profile().pageLayout.version, 1);
});

function controlsHarness(profile, { builderLayout = true, accept = true } = {}) {
  const hooks = studioHookHarness();
  const calls = [], notices = [];
  const { FreeformLayoutControls } = loadTs('src/components/studio/FreeformLayoutControls.tsx', { react: { ...hooks.react, useId: () => 'freeform-heading' } });
  const render = () => hooks.render(() => FreeformLayoutControls({ profile, builderLayout, onChange: (...args) => { calls.push(args); return accept; }, onNotice: notice => notices.push(notice) }));
  const button = label => studioElements(render(), node => node.type === 'button' && node.props.children === label)[0];
  return { render, calls, notices, button };
}

test('conversion controls exist only with the capability and an enabled flow layout, or a freeform page', () => {
  assert.equal(controlsHarness(flowProfile(), { builderLayout: false }).render(), null);
  assert.equal(controlsHarness(builderProfile(), { builderLayout: false }).render(), null);
  assert.equal(controlsHarness(flowProfile({ pageLayout: undefined })).render(), null);
  assert.equal(controlsHarness(flowProfile({ pageLayout: { version: 1, enabled: false, sections: [section('first')] } })).render(), null);
  assert.notEqual(controlsHarness(flowProfile()).render(), null);
  assert.notEqual(controlsHarness(builderProfile()).render(), null);
});

test('switching previews first, applies only on confirmation, and never converts on its own', () => {
  const view = controlsHarness(flowProfile());
  view.render();
  assert.equal(view.calls.length, 0, 'rendering never converts');
  view.button('Switch to freeform placement').props.onClick();
  assert.equal(view.calls.length, 0, 'opening the preview changes nothing');
  assert.ok(view.button('Apply freeform placement'));
  view.button('Cancel').props.onClick();
  assert.equal(view.calls.length, 0);
  assert.ok(view.button('Switch to freeform placement'), 'cancel returns to the closed state');
  view.button('Switch to freeform placement').props.onClick();
  view.button('Apply freeform placement').props.onClick();
  assert.equal(view.calls.length, 1);
  assert.equal(view.calls[0][1], 'Freeform placement');
  assert.equal(view.calls[0][0].pageLayout.version, 2);
  assert.match(view.notices.at(-1), /Undo is available/);
});

test('the preview says order and look are kept only when nothing is regrouped, and says so when it is', () => {
  const clean = controlsHarness(flowProfile());
  clean.button('Switch to freeform placement').props.onClick();
  const cleanText = JSON.stringify(clean.render());
  assert.match(cleanText, /keep their content, order and look/);
  assert.doesNotMatch(cleanText, /regrouped/);
  const regrouped = flowProfile({ blocks: [block('a', 'first', 0), block('b', 'second', 1), block('c', 'first', 2)] });
  assert.equal(previewBuilderLayout(regrouped).reordered, true);
  const view = controlsHarness(regrouped);
  view.button('Switch to freeform placement').props.onClick();
  const text = JSON.stringify(view.render());
  assert.match(text, /regrouped to follow their sections/);
  assert.match(text, /Order within each section is kept/);
  assert.doesNotMatch(text, /order and look/);
});

test('a refused apply keeps the preview open and tells the creator why', () => {
  const view = controlsHarness(flowProfile(), { accept: false });
  view.button('Switch to freeform placement').props.onClick();
  view.button('Apply freeform placement').props.onClick();
  assert.equal(view.calls.length, 1);
  assert.match(view.notices.at(-1), /pending details/);
  assert.ok(view.button('Apply freeform placement'), 'still previewing');
});

test('returning to flow shows what is removed first and then applies one change', () => {
  const view = controlsHarness(builderProfile());
  view.button('Return to flow-only layout').props.onClick();
  const text = JSON.stringify(view.render());
  assert.match(text, /1 saved position/);
  assert.match(text, /1 mobile placement/);
  assert.equal(view.calls.length, 0);
  view.button('Apply flow-only layout').props.onClick();
  assert.equal(view.calls.length, 1);
  assert.equal(view.calls[0][1], 'Flow-only layout');
  assert.equal(view.calls[0][0].pageLayout.version, 1);
});

test('an unconvertible page explains why instead of offering a conversion that cannot be saved', () => {
  const view = controlsHarness(flowProfile({ blocks: [{ ...block('a', 'first', 0), id: ' a ' }] }));
  view.button('Switch to freeform placement').props.onClick();
  assert.equal(view.button('Apply freeform placement'), undefined);
  assert.match(JSON.stringify(view.render()), /cannot keep|identifier/);
  assert.equal(view.calls.length, 0);
});

test('the client treats a missing or malformed capability as off and never infers it from anything else', async () => {
  for (const [body, expected] of [[{}, false], [{ builderLayout: 'true' }, false], [{ builderLayout: 1 }, false], [{ builderLayout: true }, true], [{ layoutCommerceWritesEnabled: true }, false]]) {
    const api = loadTs('src/lib/profileApi.ts', { __globals: { fetch: async () => Response.json({ profile: null, revision: 0, canEdit: true, ...body }) } });
    assert.equal((await api.loadEditorProfile()).builderLayout, expected, JSON.stringify(body));
  }
  const { INITIAL_EDITOR } = loadTs('src/lib/studio/editorState.ts');
  assert.equal(INITIAL_EDITOR.builderLayout, false);
});

test('the writer version is two, and the conversion is wired to the capability only', () => {
  const { STUDIO_WRITER_VERSION, BUILDER_LAYOUT_WRITER_VERSION } = loadTs('src/lib/studioWriter.ts');
  assert.equal(STUDIO_WRITER_VERSION, 2);
  assert.equal(BUILDER_LAYOUT_WRITER_VERSION, 2);
  const fs = require('node:fs');
  const page = fs.readFileSync('src/app/studio/page.tsx', 'utf8');
  assert.match(page, /AppearancePanel[^]*builderLayout=\{state\.builderLayout\}/);
  assert.match(page, /ContentPanel[^]*builderLayout=\{state\.builderLayout\}/);
  assert.match(page, /studioCanvasEditing\(\{[^}]*builderLayout: state\.builderLayout/);
  const env = fs.readFileSync('.env.example', 'utf8');
  assert.match(env, /# BUILDER_LAYOUT_WRITES_ENABLED=false/, 'documented and off by default');
});
