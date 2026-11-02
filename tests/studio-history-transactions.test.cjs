const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness } = require('./studio-hook-harness.cjs');
const globals = { crypto, structuredClone };
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: globals });

function historyFixture() {
  const hooks = studioHookHarness();
  let profile = createBlankProfile('my-page');
  const { useStudioThemeHistory } = loadTs('src/lib/studio/useStudioThemeHistory.ts', { react: hooks.react, __globals: globals });
  return { render: () => hooks.render(() => useStudioThemeHistory(profile, value => { profile = value; })), profile: () => profile, replace: value => { profile = value; } };
}

test('continuous appearance gestures create one undo entry and retain content changed during editing', () => {
  const fixture = historyFixture();
  const original = fixture.profile().themeConfig.bgColor;
  fixture.render().beginAppearanceEdit();
  for (const color of ['#111111', '#222222', '#333333']) fixture.render().applyTheme({ ...fixture.profile().themeConfig, bgColor: color });
  assert.equal(fixture.render().canUndoTheme, true);
  fixture.replace({ ...fixture.profile(), bio: 'New content during gesture' });
  fixture.render().endAppearanceEdit();
  assert.equal(fixture.render().canUndoTheme, true);
  fixture.render().undoTheme();
  assert.equal(fixture.profile().themeConfig.bgColor, original);
  assert.equal(fixture.profile().bio, 'New content during gesture');
  assert.equal(fixture.render().canUndoTheme, false);
});

test('no-op gestures do not evict history and repeated gesture ends do not duplicate entries', () => {
  const fixture = historyFixture();
  for (let step = 0; step < 5; step++) fixture.render().applyTheme({ ...fixture.profile().themeConfig, bgColor: `#00000${step}` });
  const baseline = structuredClone(fixture.profile().themeConfig);
  fixture.render().beginAppearanceEdit();
  fixture.render().applyTheme({ ...baseline, bgColor: '#ffffff' });
  fixture.render().applyTheme(baseline);
  fixture.render().endAppearanceEdit();
  fixture.render().endAppearanceEdit();
  for (let step = 0; step < 5; step++) fixture.render().undoTheme();
  assert.equal(fixture.render().canUndoTheme, false);
  assert.notEqual(fixture.profile().themeConfig.bgColor, '#000000');
});

test('transactions cannot cross profile changes or reload resets', () => {
  const fixture = historyFixture();
  fixture.render().beginAppearanceEdit();
  fixture.render().applyTheme({ ...fixture.profile().themeConfig, bgColor: '#111111' });
  fixture.replace({ ...createBlankProfile('other-page'), id: 'other-profile' });
  fixture.render().endAppearanceEdit();
  assert.equal(fixture.render().canUndoTheme, false);
  fixture.render().beginAppearanceEdit();
  fixture.render().applyTheme({ ...fixture.profile().themeConfig, bgColor: '#222222' });
  fixture.render().resetThemeHistory(); fixture.render().endAppearanceEdit();
  assert.equal(fixture.render().canUndoTheme, false);
});

test('explicit cleared covers survive validation, transaction history and undo', () => {
  const fixture = historyFixture();
  const { validateTheme } = loadTs('src/lib/validation/theme.ts');
  fixture.replace({ ...fixture.profile(), themeConfig: { ...fixture.profile().themeConfig, coverImageUrl: '' } });
  assert.equal(validateTheme(fixture.profile().themeConfig).coverImageUrl, '');
  fixture.render().beginAppearanceEdit();
  fixture.render().applyTheme({ ...fixture.profile().themeConfig, coverImageUrl: 'https://example.com/cover.webp' });
  fixture.render().endAppearanceEdit(); fixture.render().undoTheme();
  assert.equal(fixture.profile().themeConfig.coverImageUrl, '');
  assert.equal(validateTheme(fixture.profile().themeConfig).coverImageUrl, '');
  fixture.render().beginAppearanceEdit();
  fixture.render().applyTheme({ ...fixture.profile().themeConfig, contentLayout: 'grid' });
  fixture.render().endAppearanceEdit(); fixture.render().undoTheme();
  assert.equal(fixture.profile().themeConfig.contentLayout, undefined);
  assert.equal(fixture.profile().themeConfig.coverImageUrl, '');
});

test('Undo during an active transaction restores its appearance baseline once', () => {
  const fixture = historyFixture();
  const original = fixture.profile().themeConfig.bgColor;
  fixture.render().beginAppearanceEdit();
  fixture.render().applyTheme({ ...fixture.profile().themeConfig, bgColor: '#111111' });
  fixture.render().undoTheme(); fixture.render().endAppearanceEdit();
  assert.equal(fixture.profile().themeConfig.bgColor, original);
  assert.equal(fixture.render().canUndoTheme, false);
});

test('account scope changes reset history even when a profile id is retained', () => {
  const hooks = studioHookHarness();
  const { useStudioThemeHistory } = loadTs('src/lib/studio/useStudioThemeHistory.ts', { react: hooks.react, __globals: globals });
  let profile = createBlankProfile('my-page');
  let scope = 'account:a';
  const render = () => hooks.render(() => useStudioThemeHistory(profile, next => { profile = next; }, scope));
  render().applyTheme({ ...profile.themeConfig, bgColor: '#123456' });
  assert.equal(render().canUndoTheme, true);
  scope = 'account:b'; render();
  assert.equal(render().canUndoTheme, false);
});

test('content requests open the correct disclosure and focus once after commit', () => {
  const hooks = studioHookHarness();
  const { useContentEditRequest } = loadTs('src/components/studio/useContentEditRequest.ts', { react: hooks.react, './editorReveal': { revealUnderStickyBars: () => focus.push('reveal') } });
  let profile = { ...createBlankProfile('my-page'), displayName: 'My name', blocks: [{ id: 'block-1' }] };
  let request = { profileId: profile.id, requestId: 1, target: { kind: 'name' } };
  const focus = [];
  const notices = [];
  const mount = refs => {
    for (const key of ['name', 'bio', 'avatar', 'socials', 'block']) refs[`${key}Ref`].current = { querySelector: () => ({ focus: () => focus.push(key), closest: () => null }) };
    refs.headingRef.current = { focus: () => focus.push('heading') };
  };
  const notify = notice => notices.push(notice);
  const render = selected => hooks.render(() => useContentEditRequest(profile, selected, request, notify), mount);
  assert.equal(render(null).identityOpen, true);
  render(null);
  assert.deepEqual(focus, ['name', 'reveal'], 'the introduction card is revealed under the sticky bars after the focus');
  request = { ...request, requestId: 2, target: { kind: 'block', blockId: 'block-1' } };
  render('block-1');
  assert.equal(focus.at(-1), 'block', 'a block keeps the browser own scroll');
  profile = { ...profile, blocks: [] };
  render('block-1'); render('block-1');
  assert.equal(focus.at(-1), 'heading');
  assert.equal(notices.length, 1);
  request = { ...request, requestId: 3, profileId: 'another-profile', target: { kind: 'bio' } };
  render(null);
  assert.equal(focus.at(-1), 'heading');
});
