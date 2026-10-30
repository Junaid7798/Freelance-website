const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');

const globals = { crypto, structuredClone };
const { describeHandleInput } = loadTs('src/lib/handles.ts');
const { pickerHex, normalizePickerHex } = loadTs('src/lib/studio/colorInput.ts');
const { pushThemeHistory, popThemeHistory } = loadTs('src/lib/studio/themeHistory.ts', { __globals: globals });
const { themeContrastWarnings } = loadTs('src/lib/studio/contrast.ts');
const reactStub = { useState: initial => [initial, () => {}], useEffect: () => {}, useRef: initial => ({ current: initial }), useMemo: fn => fn(), useCallback: fn => fn };
const { publishHandleReason } = loadTs('src/components/studio/HandleField.tsx', { react: reactStub });
const { themeHistoryOnProfileChange } = loadTs('src/lib/studio/themeHistoryReset.ts');
const { studioStatusChip } = loadTs('src/lib/studio/statusChip.ts');
const { safeFreshPrefillHandle } = loadTs('src/lib/studio/freshDraftHandle.ts');
const { createBlankProfile } = loadTs('src/lib/studio/model.ts');
const { studioHookHarness, studioElements } = require('./studio-hook-harness.cjs');

test('handle validation explains reserved and invalid handles', () => {
  assert.equal(describeHandleInput('').error, 'Add a handle before publishing.');
  assert.equal(describeHandleInput('bad handle').error, 'Use letters, numbers, dots, underscores or hyphens.');
  assert.equal(describeHandleInput('studio').error, 'That handle is reserved. Choose another.');
  assert.equal(describeHandleInput('good-name').handle, 'good-name');
});

test('publish stays blocked until the handle is saved and available', () => {
  assert.match(publishHandleReason('new-name', 'old-name', 'available', null), /Save your handle/);
  assert.match(publishHandleReason('new-name', 'new-name', 'taken', null), /available handle/);
  assert.match(publishHandleReason('new-name', 'new-name', 'error', null), /verify handle availability/);
  assert.match(publishHandleReason('new-name', 'new-name', 'checking', null), /Waiting/);
  assert.equal(publishHandleReason('new-name', 'new-name', 'available', null), null);
});

test('publish allows republish without Settings when the saved handle is unchanged', () => {
  assert.equal(publishHandleReason('saved-handle', 'saved-handle', 'idle', null), null);
  assert.match(publishHandleReason('bad handle', 'saved-handle', 'idle', null), /letters, numbers/);
  assert.match(publishHandleReason('unsaved-name', 'saved-handle', 'idle', null), /Save your handle/);
});

test('theme undo history clears when the profile identity changes', () => {
  const prior = [{ bgColor: '#111111' }];
  assert.equal(themeHistoryOnProfileChange('profile-a', 'profile-b', prior).length, 0);
  assert.equal(themeHistoryOnProfileChange('profile-b', 'profile-b', prior), prior);
  assert.equal(themeHistoryOnProfileChange(null, 'profile-c', prior).length, 0);
});

test('studio status chip maps save states to one label', () => {
  const base = { canEdit: true, published: false, liveHandle: '', dirty: false, saveConflict: false, lastSaveAttempt: null };
  assert.equal(studioStatusChip({ ...base, status: 'Draft saved' }).label, 'Draft saved');
  assert.equal(studioStatusChip({ ...base, status: 'Draft saved', published: true, liveHandle: 'live', lastSaveAttempt: 'draft' }).label, 'Draft saved');
  assert.equal(studioStatusChip({ ...base, status: 'Unsaved changes', published: true, liveHandle: 'live', dirty: true }).label, 'Unsaved changes');
  assert.equal(studioStatusChip({ ...base, status: 'Published', published: true, liveHandle: 'live' }).label, 'Published');
  assert.equal(studioStatusChip({ ...base, status: 'Could not save', dirty: true, lastSaveAttempt: 'draft' }).label, "Couldn't save draft");
  assert.equal(studioStatusChip({ ...base, status: 'Could not save', dirty: true, lastSaveAttempt: 'publish' }).label, 'Publish failed');
  assert.equal(studioStatusChip({ ...base, status: 'Could not save', dirty: true, saveConflict: true, lastSaveAttempt: 'publish' }).label, 'Newer version on server');
  assert.equal(studioStatusChip({ ...base, status: 'Published', published: true, liveHandle: 'live', saveConflict: true }).label, 'Published');
  assert.equal(studioStatusChip({ ...base, status: 'Draft saved', saveConflict: true }).label, 'Draft saved');
  assert.equal(studioStatusChip({ ...base, status: 'Unsaved changes', dirty: true, saveConflict: true }).label, 'Newer version on server');
  assert.equal(studioStatusChip({ ...base, status: 'Could not save', dirty: true, lastSaveAttempt: 'publish' }).live, true);
  assert.equal(studioStatusChip({ ...base, status: 'Draft saved' }).live, false);
});

test('creator font variables use expected css tokens', () => {
  const { creatorFontVariables } = loadTs('src/lib/fonts.ts');
  for (const token of ['--font-inter', '--font-outfit', '--font-space-grotesk', '--font-playfair', '--font-dm-serif', '--font-crimson', '--font-jetbrains']) {
    assert.match(creatorFontVariables, new RegExp(token.replace(/-/g, '\\-')));
  }
});

test('studio editor panels remount when profile id changes', () => {
  const source = require('node:fs').readFileSync('src/app/studio/page.tsx', 'utf8');
  assert.match(source, /ContentPanel key=\{profile\.id\}/);
  assert.match(source, /AppearancePanel key=\{profile\.id\}/);
  assert.match(source, /SettingsPanel key=\{profile\.id\}/);
});

test('social row focus moves after delete', () => {
  const { socialFocusAfterRemove, applySocialFocusTarget } = loadTs('src/lib/studio/socialEditorFocus.ts');
  assert.equal(socialFocusAfterRemove(0, 3), 0);
  assert.equal(socialFocusAfterRemove(2, 3), 1);
  assert.equal(socialFocusAfterRemove(0, 1), 'add');
  const calls = [];
  const rowInputs = [{ focus: () => calls.push('row-0') }, { focus: () => calls.push('row-1') }];
  const addInput = { focus: () => calls.push('add') };
  applySocialFocusTarget(1, rowInputs, addInput);
  applySocialFocusTarget('add', rowInputs, addInput);
  assert.deepEqual(calls, ['row-1', 'add']);
});

test('social editor rejects empty add URLs', () => {
  const React = require('react');
  let socials = [];
  const values = [];
  let index = 0;
  const hooks = { ...React, useState: initial => {
    const key = index++;
    if (!(key in values)) values[key] = initial;
    return [values[key], next => { values[key] = typeof next === 'function' ? next(values[key]) : next; }];
  }, useEffect: () => {}, useRef: initial => ({ current: initial }) };
  const { SocialEditor } = loadTs('src/components/SocialEditor.tsx', { react: hooks, '@/components/SocialIcon': { SocialIcon: () => null }, __globals: { crypto } });
  const render = () => { index = 0; return SocialEditor({ socials, profileId: 'p1', socialsRevision: 0, onChange: next => { socials = next; } }); };
  const addRow = render().props.children[1];
  addRow.props.children[2].props.onClick();
  const alert = render().props.children[2];
  assert.match(alert.props.children, /before adding/);
  assert.equal(socials.length, 0);
});

test('fresh drafts reject flagship prefills', () => {
  const { FLAGSHIP_PROFILES } = loadTs('src/lib/mockData.ts');
  assert.equal(safeFreshPrefillHandle(FLAGSHIP_PROFILES.kavinsky.username), '');
  assert.equal(safeFreshPrefillHandle('ui-review-20261020b'), 'ui-review-20261020b');
});

test('profile switcher omits demo flagship pages from stored drafts', () => {
  const { FLAGSHIP_PROFILES } = loadTs('src/lib/mockData.ts');
  const { getSwitcherProfiles } = loadTs('src/lib/switcherProfiles.ts', {
    __globals: { window: {}, localStorage: { getItem: () => JSON.stringify({
      [FLAGSHIP_PROFILES.kavinsky.username]: FLAGSHIP_PROFILES.kavinsky,
      mydraft: { ...createBlankProfile('my-draft'), displayName: 'Mine' },
    }), setItem() {} } },
  });
  const listed = getSwitcherProfiles('legacy');
  assert.equal(listed.some(item => item.username === FLAGSHIP_PROFILES.kavinsky.username), false);
  assert.equal(listed.some(item => item.username === 'my-draft'), true);
});

test('fresh studio drafts prefill handle query without loading remote handle', async () => {
  const cache = new Map();
  const mocks = { '../profileApi': { loadEditorProfile: async () => ({ profile: null, revision: 0, published: false, isPublishedVersion: false, canEdit: true }) },
    __globals: { window: {}, localStorage: { getItem: () => null, setItem() {} }, crypto, structuredClone } };
  const { openStudioDraft } = loadTs('src/lib/studio/openDraft.ts', mocks, cache);
  const opened = await openStudioDraft({ requestedHandle: 'KAVINSKY', prefillHandle: 'ui-review-20261020b', fresh: true, scope: 'legacy' });
  assert.equal(opened.state.profile.username, 'ui-review-20261020b');
  assert.notEqual(opened.state.profile.username, 'kavinsky');
  const ignored = await openStudioDraft({ requestedHandle: '!!!', prefillHandle: null, fresh: true, scope: 'legacy' });
  assert.equal(ignored.state.profile.username, '');
  const { FLAGSHIP_PROFILES } = loadTs('src/lib/mockData.ts');
  const flagshipFresh = await openStudioDraft({ requestedHandle: FLAGSHIP_PROFILES.kavinsky.username, prefillHandle: FLAGSHIP_PROFILES.kavinsky.username, fresh: true, scope: 'legacy' });
  assert.equal(flagshipFresh.state.profile.username, '');
  assert.notEqual(flagshipFresh.state.profile.displayName, FLAGSHIP_PROFILES.kavinsky.displayName);
});

test('two theme undos restore the original theme', () => {
  const original = { bgColor: '#111111' };
  const first = { bgColor: '#222222' };
  const second = { bgColor: '#333333' };
  let history = [];
  let theme = original;
  const apply = (next) => { history = pushThemeHistory(history, theme); theme = next; };
  apply(first);
  apply(second);
  const once = popThemeHistory(history);
  history = once.history;
  theme = once.restored;
  assert.equal(theme.bgColor, '#222222');
  const twice = popThemeHistory(history);
  assert.equal(twice.restored.bgColor, '#111111');
});

test('brand-new draft headers hide empty handles', () => {
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const headerMocks = { '@/components/SafeImage': { SafeImage: () => null, BrandMark: () => null },
    '@phosphor-icons/react': new Proxy({}, { get: () => () => null }) };
  const { ProfileHeader } = loadTs('src/components/profile/ProfileHeader.tsx', headerMocks);
  const blank = createBlankProfile('');
  const html = renderToStaticMarkup(React.createElement(ProfileHeader, { profile: blank }));
  assert.doesNotMatch(html, /profile-handle/);
});

test('interactive preview newsletter stays local with preview-only feedback', async () => {
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  let leadCalls = 0;
  const values = [];
  let index = 0;
  const hooks = { ...React, useId: () => 'preview-lead', useState: initial => {
    const key = index++;
    if (!(key in values)) values[key] = initial;
    return [values[key], next => { values[key] = typeof next === 'function' ? next(values[key]) : next; }];
  } };
  const find = (element, type) => {
    if (!element || typeof element !== 'object') return undefined;
    if (element.type === type) return element;
    return React.Children.toArray(element.props?.children).map(child => find(child, type)).find(Boolean);
  };
  const icons = new Proxy({}, { get: (_, name) => () => React.createElement('svg', { 'data-icon': name }) });
  const view = loadTs('src/components/profile/LeadCapture.tsx', { react: hooks, '@phosphor-icons/react': icons, '@/lib/leads': { captureLead: async () => { leadCalls++; return { success: true }; } } }).LeadCapture;
  const leadProps = { profile: createBlankProfile('demo'), block: { id: '1', type: 'lead_capture', title: 'Join', isActive: true, sortOrder: 0, metadata: {} }, preview: true, interactivePreview: true };
  const renderLead = () => { index = 0; return view(leadProps); };
  await find(renderLead(), 'form').props.onSubmit({ preventDefault() {} });
  assert.equal(leadCalls, 0);
  assert.match(renderToStaticMarkup(renderLead()), /Preview only — not saved/);
});

test('colour pickers normalize short hex and rgb values for swatches', () => {
  assert.equal(normalizePickerHex('#fff'), '#ffffff');
  assert.equal(normalizePickerHex('rgb(255, 0, 0)'), '#ff0000');
  assert.equal(pickerHex('#fff', '#20251F'), '#ffffff');
  assert.equal(pickerHex('rgb(250, 250, 246)', '#000000'), '#fafaf6');
});

test('theme history keeps five undo steps', () => {
  let history = [];
  for (let step = 0; step < 6; step++) history = pushThemeHistory(history, { bgColor: `#${step}${step}${step}` });
  assert.equal(history.length, 5);
  const popped = popThemeHistory(history);
  assert.equal(popped.restored.bgColor, '#555');
});

test('contrast assistant checks photo backgrounds against overlay blends', () => {
  const warnings = themeContrastWarnings({ bgStyle: 'image', bgColor: '#fafaf6', bgOverlayOpacity: 0.5, titleColor: '#ffffff', bioColor: '#ffffff' });
  assert.equal(warnings.some(item => item.includes('Title contrast')), true);
  const photo = themeContrastWarnings({ bgStyle: 'image', bgColor: '#111114', bgOverlayOpacity: 0, titleColor: '#ffffff' });
  assert.match(photo[0], /Check readability on your photo/);
});

test('handle availability respects owner profile id on sqlite', async () => {
  const fs = require('node:fs');
  const os = require('node:os');
  const path = require('node:path');
  const previous = process.env.FLOUGHT_DATA_DIR;
  process.env.FLOUGHT_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'flought-handle-'));
  const cache = new Map();
  const { sqliteProfiles } = loadTs('src/lib/server/repositories/sqliteProfiles.ts', {}, cache);
  const { asFreeProfile } = require('./freeProfile.cjs');
  const fixture = asFreeProfile({ ...loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex, username: 'mine-page', id: 'profile-a', blocks: [], socials: [], pixelConfig: {}, seoConfig: {} });
  const owner = 'owner-hash';
  await sqliteProfiles.saveEditorProfile(fixture, owner, false, 0);
  assert.equal(await sqliteProfiles.isUsernameAvailable('mine-page', owner, 'profile-a'), true);
  assert.equal(await sqliteProfiles.isUsernameAvailable('mine-page', owner, 'profile-b'), false);
  assert.equal(await sqliteProfiles.isUsernameAvailable('alexrivera', owner, 'profile-a'), false);
  assert.equal(await sqliteProfiles.isUsernameAvailable('fresh-handle', owner, 'profile-a'), true);
  if (previous == null) delete process.env.FLOUGHT_DATA_DIR;
  else process.env.FLOUGHT_DATA_DIR = previous;
});

function handleFieldHarness({ confirmResult = true } = {}) {
  const hooks = studioHookHarness();
  const confirms = [];
  const window = { setTimeout: fn => { fn(); return 1; }, clearTimeout() {}, confirm: message => { confirms.push(message); return confirmResult; } };
  const { HandleField } = loadTs('src/components/studio/HandleField.tsx', {
    react: hooks.react, '@/lib/profileApi': { checkHandleAvailability: async () => 'available' }, './Fields': { Field: () => null }, __globals: { window },
  });
  const saves = [];
  const onSave = async () => { saves.push('save'); return true; };
  const render = published => hooks.render(() => HandleField({ username: 'ale', profileId: 'p1', savedUsername: 'alexis', disabled: false, published,
    onChange() {}, onBlurSave: onSave, onSaveHandle: onSave }));
  const settle = async published => { let tree; for (let step = 0; step < 4; step++) { tree = render(published); await new Promise(setImmediate); } return tree; };
  return { saves, confirms, settle };
}

test('typing or leaving the handle field never renames the live address by itself', async () => {
  const view = handleFieldHarness();
  const tree = await view.settle(true);
  const [field] = studioElements(tree, element => typeof element.props?.onChange === 'function');
  field.props.onBlur?.();
  await new Promise(setImmediate);
  assert.equal(view.saves.length, 0);
});

test('an explicit Change address action saves the handle and names the old and new address on a live page', async () => {
  const view = handleFieldHarness();
  const tree = await view.settle(true);
  const [button] = studioElements(tree, element => element.type === 'button');
  assert.ok(button, 'an available changed handle offers Change address');
  button.props.onClick();
  await new Promise(setImmediate);
  assert.equal(view.saves.length, 1);
  assert.match(view.confirms[0], /\/alexis/);
  assert.match(view.confirms[0], /\/ale(?![a-z])/);
  const declined = handleFieldHarness({ confirmResult: false });
  const [no] = studioElements(await declined.settle(true), element => element.type === 'button');
  no.props.onClick();
  await new Promise(setImmediate);
  assert.equal(declined.saves.length, 0);
  const draft = handleFieldHarness();
  const [yes] = studioElements(await draft.settle(false), element => element.type === 'button');
  yes.props.onClick();
  await new Promise(setImmediate);
  assert.equal(draft.confirms.length, 0);
  assert.equal(draft.saves.length, 1);
});
