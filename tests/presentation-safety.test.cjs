const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements } = require('./studio-hook-harness.cjs');

const { PRESENTATIONS } = loadTs('src/lib/themeTypes.ts');
const { validateTheme } = loadTs('src/lib/validation/theme.ts');
const { createBlankProfile } = loadTs('src/lib/studio/model.ts');
const { applyThemePreset } = loadTs('src/lib/themePresets.ts');
const { resetThemeSection } = loadTs('src/lib/studio/themeReset.ts');
const { ProfilePage } = loadTs('src/components/profile/ProfilePage.tsx', { '@/lib/schedule': { useScheduleNow: () => Date.now() } });

function ownProfile(presentation) {
  return { ...createBlankProfile('own-page'), displayName: 'My own identity', bio: 'My latest introduction', avatarUrl: 'https://example.com/avatar.webp',
    themeConfig: { ...validateTheme({ presentation, coverImageUrl: '', bgImageUrl: 'https://example.com/background.webp' }), themePresetId: 'template-persona' },
    blocks: [{ id: 'own-work', type: 'bento_card', title: 'My own project', thumbnailUrl: 'https://example.com/work.webp', destinationUrl: 'https://example.com/work', sortOrder: 0, isActive: true }] };
}

function historyFixture(initial) {
  const hooks = studioHookHarness();
  const { useStudioThemeHistory } = loadTs('src/lib/studio/useStudioThemeHistory.ts', { react: hooks.react });
  let profile = initial;
  const render = () => hooks.render(() => useStudioThemeHistory(profile, next => { profile = next; }, 'account:a'));
  return { render, profile: () => profile, replace: next => { profile = next; } };
}

test('trial comparison, Apply and Undo preserve current content, cleared covers and previous designs together', () => {
  const history = historyFixture(ownProfile());
  const hooks = studioHookHarness();
  const { useStudioPreviewController } = loadTs('src/components/studio/useStudioPreviewController.ts', { react: hooks.react, __globals: {
    window: { matchMedia: () => ({ matches: false }), requestAnimationFrame: callback => callback() },
    document: { getElementById: () => null, querySelector: () => null },
  } });
  const options = { scope: 'account:a', canEdit: true, saving: false, initialSettings: false,
    endAppearanceEdit: () => history.render().endAppearanceEdit(), applyAppearance: next => history.render().applyAppearance(next) };
  const controller = () => hooks.render(() => useStudioPreviewController({ ...options, profile: history.profile() }));
  controller().tryTemplate('frame');
  assert.equal(controller().previewProfile.themeConfig.presentation, 'portfolio');
  assert.equal(controller().previewProfile.themeConfig.coverImageUrl, '');
  assert.equal(history.profile().themeConfig.presentation, undefined);
  controller().setCompareCurrent(true);
  assert.equal(controller().previewProfile.themeConfig.presentation, undefined);
  const blocks = history.profile().blocks.map(block => ({ ...block, title: 'Changed while comparing' }));
  history.replace({ ...history.profile(), blocks, bio: 'A new introduction during the trial' });
  controller().setCompareCurrent(false);
  assert.equal(controller().previewProfile.blocks[0].title, 'Changed while comparing');
  controller().applyTrial();
  assert.equal(history.profile().themeConfig.presentation, 'portfolio');
  assert.equal(history.profile().themeConfig.coverImageUrl, '');
  assert.equal(controller().trialActive, false);
  history.render().undoTheme();
  assert.equal(history.profile().themeConfig.presentation, undefined);
  assert.equal(history.profile().themeConfig.coverImageUrl, '');
  assert.equal(history.profile().themeConfig.bgImageUrl, 'https://example.com/background.webp');
  assert.equal(history.profile().blocks[0].id, 'own-work');
  assert.equal(history.profile().blocks[0].title, 'Changed while comparing');
  assert.equal(history.profile().bio, 'A new introduction during the trial');
  assert.equal(history.render().canUndoTheme, false);
  controller().tryTemplate('sound'); controller().cancelTrial();
  assert.equal(history.profile().themeConfig.presentation, undefined);
  assert.equal(history.render().canUndoTheme, false);
});

test('all presentation families survive persistence and section resets, with full-preset Undo restoring them', () => {
  for (const presentation of PRESENTATIONS) {
    const fixture = historyFixture(ownProfile(presentation));
    const persisted = validateTheme(JSON.parse(JSON.stringify(fixture.profile().themeConfig)));
    assert.equal(persisted.presentation, presentation);
    assert.equal(persisted.coverImageUrl, '');
    const typography = resetThemeSection(persisted, ['fontFamily', 'titleFontFamily', 'textSize']);
    assert.equal(typography.presentation, presentation);
    assert.equal(typography.coverImageUrl, '');
    fixture.render().applyTheme(applyThemePreset(persisted, { id: 'legacy', config: { bgColor: '#ffffff' } }));
    assert.equal(fixture.profile().themeConfig.presentation, undefined);
    fixture.replace({ ...fixture.profile(), displayName: 'Updated identity after resetting' });
    fixture.render().undoTheme();
    assert.equal(fixture.profile().themeConfig.presentation, presentation);
    assert.equal(fixture.profile().themeConfig.coverImageUrl, '');
    assert.equal(fixture.profile().displayName, 'Updated identity after resetting');
  }
});

test('new presentation editing keeps forms, players and destinations inactive while Test links retains native controls', () => {
  const operational = [
    { id: 'lead', type: 'lead_capture', title: 'My letters' },
    { id: 'audio', type: 'audio_track', title: 'My recording', metadata: { audioUrl: 'https://example.com/audio.mp3' } },
    { id: 'film', type: 'media_embed', title: 'My film', metadata: { embedType: 'youtube', embedId: 'abcdefghi' } },
  ].map((block, index) => ({ ...block, sortOrder: index + 1, isActive: true }));
  const render = (profile, props) => renderToStaticMarkup(React.createElement(ProfilePage, { profile, layout: 'bento', editing: { onEdit() {} }, ...props }));
  for (const presentation of PRESENTATIONS) {
    const base = ownProfile(presentation);
    const profile = { ...base, blocks: [...base.blocks, ...operational] };
    const editing = render(profile, { preview: true });
    assert.match(editing, /Edit My letters/);
    assert.match(editing, /inert=""/);
    assert.match(editing, /type="submit" disabled=""/);
    assert.doesNotMatch(editing, /<iframe|<audio/);
    assert.doesNotMatch(editing, /<a[^>]*href="https:\/\/example.com\/work/);
    for (const mode of [{ preview: true, interactivePreview: true }, { preview: false }]) {
      const html = render(profile, mode);
      assert.match(html, /<audio[^>]*controls/);
      assert.match(html, /youtube-nocookie.com\/embed\/abcdefghi/);
      assert.match(html, /<a[^>]*href="https:\/\/example.com\/work/);
      assert.doesNotMatch(html, /profile-edit-button|type="submit" disabled=""/);
    }
  }
});

test('presentation newsletter test submissions never capture a lead while public submissions use the creator handle', async () => {
  for (const presentation of PRESENTATIONS) {
    const captured = [];
    for (const mode of [{ preview: true }, { preview: true, interactivePreview: true }, { preview: false }]) {
      const hooks = studioHookHarness();
      const { LeadCapture } = loadTs('src/components/profile/LeadCapture.tsx', { react: { ...hooks.react, useId: () => 'email-field' },
        '@/lib/leads': { captureLead: async (handle, email) => { captured.push({ handle, email }); return { success: true }; } } });
      const profile = ownProfile(presentation);
      const render = () => hooks.render(() => LeadCapture({ profile, block: { id: 'lead', title: 'My letters' }, ...mode }));
      studioElements(render(), node => node.type === 'input')[0].props.onChange({ target: { value: 'visitor@example.com' } });
      await studioElements(render(), node => node.type === 'form')[0].props.onSubmit({ preventDefault() {} });
      const html = renderToStaticMarkup(render());
      if (mode.preview && mode.interactivePreview) assert.match(html, /Preview only/);
      if (!mode.preview) assert.match(html, /You are subscribed/);
    }
    assert.deepEqual(captured, [{ handle: 'own-page', email: 'visitor@example.com' }]);
  }
});
