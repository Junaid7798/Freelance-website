const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const React = require('react');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements } = require('./studio-hook-harness.cjs');

const globals = { crypto, structuredClone };
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: globals });
const { getTemplateDefinition, restyleWithTemplate } = loadTs('src/lib/templates/model.ts', { __globals: globals });
const { COMPOSITIONS } = loadTs('src/lib/templates/composition.ts');
const { appearanceScope, isBlankAppearance } = loadTs('src/lib/studio/appearanceScope.ts', { __globals: globals });
const { arrangementOptions } = loadTs('src/lib/studio/arrangements.ts', { __globals: globals });
const { parseThemeColor, parseThemeGradient } = loadTs('src/lib/studio/colorInput.ts');
const { validateTheme, BG_BLUR_MAX, BG_OVERLAY_MAX } = loadTs('src/lib/validation/theme.ts');
const { themeContrastIssues, themeContrastWarnings, fixThemeContrast } = loadTs('src/lib/studio/contrast.ts');
const { resetThemeSection, resetToTemplateLook, canResetToTemplateLook } = loadTs('src/lib/studio/themeReset.ts', { __globals: globals });

const updatedTheme = id => getTemplateDefinition(id).themeConfig;
const find = (tree, predicate) => studioElements(tree, predicate);
const labels = tree => find(tree, node => typeof node.props?.label === 'string').map(node => node.props.label);
const plain = value => JSON.parse(JSON.stringify(value));
const noImage = { './ImageUpload': { ImageUpload: () => null } };

test('controls the updated renderer ignores are hidden, while older pages keep every control', () => {
  const frame = updatedTheme('frame');
  assert.equal(frame.composition, 'frame:v2');
  assert.deepEqual(plain(appearanceScope({ themePresetId: 'template-canvas' })), { updated: false, motion: true, buttons: true, photo: true, blockShapes: true });
  const bare = appearanceScope(frame, { blocks: [{ type: 'link' }], avatarUrl: '' });
  assert.deepEqual(plain(bare), { updated: true, motion: false, buttons: false, photo: false, blockShapes: false });
  assert.equal(appearanceScope(frame, { blocks: [{ type: 'link', isSpotlight: true }] }).buttons, true);
  assert.equal(appearanceScope(frame, { blocks: [{ type: 'lead_capture' }] }).buttons, true);
  assert.equal(appearanceScope(frame, { avatarUrl: 'https://example.com/me.webp' }).photo, true);

  const { SpacingControls, LinkControls, HeaderControls } = loadTs('src/components/studio/ThemeControls.tsx', noImage);
  const legacySpacing = SpacingControls({ theme: {}, onChange() {} });
  assert.ok(labels(legacySpacing).includes('Visual effect'));
  assert.equal(find(legacySpacing, node => node.props?.label === 'Animate page entrance').length, 1);
  const updatedSpacing = SpacingControls({ theme: frame, onChange() {}, scope: bare });
  assert.ok(!labels(updatedSpacing).includes('Visual effect'));
  assert.ok(!labels(updatedSpacing).includes('Animate page entrance'));

  const hidden = LinkControls({ theme: frame, onChange() {}, scope: bare });
  assert.equal(find(hidden, node => node.props?.label).length, 0);
  const featured = LinkControls({ theme: frame, onChange() {}, scope: { ...bare, buttons: true } });
  assert.ok(labels(featured).includes('Button style') && labels(featured).includes('Button corners'));
  assert.ok(!labels(featured).includes('Link style') && !labels(featured).includes('Accent'));
  assert.ok(labels(LinkControls({ theme: {}, onChange() {} })).includes('Link style'));

  const noPhoto = HeaderControls({ theme: frame, onChange() {}, scope: bare });
  assert.ok(labels(noPhoto).includes('Cover photo'));
  assert.ok(!labels(noPhoto).includes('Photo shape') && !labels(noPhoto).includes('Photo size'));
  assert.ok(labels(HeaderControls({ theme: frame, onChange() {}, scope: { ...bare, photo: true } })).includes('Photo shape'));
});

test('arrangements offered for each updated template keep its signature cards; older pages keep all five', () => {
  for (const composition of COMPOSITIONS) {
    const theme = updatedTheme(composition.templateId);
    const options = arrangementOptions(theme);
    const designed = options.filter(option => option.designed);
    assert.equal(designed.length, 1, composition.id);
    assert.equal(designed[0].value, theme.contentLayout || 'stack');
    assert.match(designed[0].label, /^Designed layout/);
    assert.ok(options.length >= 2 && options.length <= 5);
    for (const option of options) assert.doesNotMatch(`${option.label} ${option.description}`, /composition|directory|agenda|editorial/i);
  }
  const frame = arrangementOptions(updatedTheme('frame')).map(option => option.value);
  assert.ok(!frame.includes('directory') && !frame.includes('agenda'));
  assert.ok(arrangementOptions(updatedTheme('gather')).some(option => option.value === 'agenda'));
  assert.ok(arrangementOptions(updatedTheme('table')).some(option => option.value === 'directory'));
  assert.ok(!arrangementOptions(updatedTheme('table')).some(option => option.value === 'agenda'));
  const plain = arrangementOptions({ ...updatedTheme('persona'), contentLayout: 'directory' });
  assert.equal(plain.find(option => option.value === 'directory').label, 'Tidy list (plain rows)');
  assert.equal(arrangementOptions({ themePresetId: 'template-canvas' }).length, 5);
  assert.equal(arrangementOptions({}).length, 5);
});

test('typed colors stay a local draft until complete; the swatch picker saves immediately', () => {
  for (const good of ['#abc', '#aabbcc', '#aabbccdd', 'rgb(1, 2, 3)', 'rgba(1,2,3,0.5)', 'transparent', ' #123456 ']) assert.ok(parseThemeColor(good), good);
  for (const bad of ['', '#', '#1', '#12', '#12345', '#1234567', '#gggggg', 'red', 'rgb(1,2', 'url(x)']) assert.equal(parseThemeColor(bad), null, bad);
  // Anything the helper accepts is something the theme validator accepts.
  for (const full of ['#aabbcc', 'rgba(10, 20, 30, 0.5)', '#abcd']) {
    for (let end = 0; end <= full.length; end++) {
      const prefix = full.slice(0, end);
      if (parseThemeColor(prefix)) assert.doesNotThrow(() => validateTheme({ bgColor: parseThemeColor(prefix) }), prefix);
    }
  }
  assert.throws(() => validateTheme({ bgColor: '#12' }));
  assert.ok(parseThemeGradient('linear-gradient(135deg, #101114, #123c35)'));
  for (const bad of ['linear-gradient(135deg, #12', 'linear-gradient(', 'radial-gradient((#fff)', 'blue']) assert.equal(parseThemeGradient(bad), null, bad);

  const hooks = studioHookHarness();
  const { ColorField } = loadTs('src/components/studio/ThemeControls.tsx', { react: hooks.react, ...noImage });
  const saved = [];
  const render = () => hooks.render(() => ColorField({ label: 'Accent', value: '#112233', fallback: '#000000', onChange: color => saved.push(color) }));
  const inputs = () => find(render(), node => node.type === 'input');
  inputs()[1].props.onChange({ target: { value: '#12' } });
  assert.deepEqual(plain(saved), []);
  let tree = render();
  assert.equal(find(tree, node => node.type === 'input')[1].props.value, '#12');
  assert.equal(find(tree, node => node.type === 'input')[1].props['aria-invalid'], true);
  assert.equal(find(tree, node => node.props?.role === 'alert').length, 1);
  inputs()[1].props.onChange({ target: { value: '#123456' } });
  assert.deepEqual(plain(saved), ['#123456']);
  inputs()[1].props.onChange({ target: { value: '#12' } });
  inputs()[1].props.onBlur();
  tree = render();
  assert.equal(find(tree, node => node.type === 'input')[1].props.value, '#112233');
  assert.equal(find(tree, node => node.props?.role === 'alert').length, 0);
  inputs()[0].props.onChange({ target: { value: '#445566' } });
  assert.equal(saved.at(-1), '#445566');
});

test('background sliders never exceed what validation keeps', () => {
  assert.equal(BG_OVERLAY_MAX, 0.9);
  assert.equal(BG_BLUR_MAX, 30);
  assert.equal(validateTheme({ bgOverlayOpacity: 5, bgBlur: 99 }).bgOverlayOpacity, BG_OVERLAY_MAX);
  assert.equal(validateTheme({ bgOverlayOpacity: 5, bgBlur: 99 }).bgBlur, BG_BLUR_MAX);
  const { BackgroundControls } = loadTs('src/components/studio/BackgroundControls.tsx', noImage);
  const ranges = find(BackgroundControls({ theme: { bgStyle: 'blur', bgOverlayOpacity: 1, bgBlur: 32 }, onChange() {} }), node => node.props?.type === 'range');
  assert.equal(ranges.length, 2);
  assert.equal(Number(ranges[0].props.max), BG_OVERLAY_MAX);
  assert.equal(Number(ranges[1].props.max), BG_BLUR_MAX);
  assert.ok(ranges[0].props.value <= BG_OVERLAY_MAX && ranges[1].props.value <= BG_BLUR_MAX);
  // An unsaved overlay is rendered at 42%, so the slider must say so.
  const unsaved = find(BackgroundControls({ theme: { bgStyle: 'image' }, onChange() {} }), node => node.props?.type === 'range')[0];
  assert.equal(unsaved.props.value, 0.42);
  assert.ok(!labels(BackgroundControls({ theme: { bgStyle: 'solid' }, onChange() {} })).includes('Base colour'));
});

test('section reset keeps uploaded pictures; whole-page reset keeps content and pictures', () => {
  const images = { logoUrl: 'https://example.com/logo.webp', coverImageUrl: 'https://example.com/cover.webp', bgImageUrl: 'https://example.com/bg.webp' };
  const theme = { ...updatedTheme('journal'), ...images, headerLayout: 'banner', bgColor: '#123456', bgStyle: 'image', accentColor: '#ff0000' };
  const header = resetThemeSection(theme, ['headerLayout', 'coverImageUrl', 'logoUrl']);
  assert.equal(header.coverImageUrl, images.coverImageUrl);
  assert.equal(header.logoUrl, images.logoUrl);
  assert.equal(header.headerLayout, updatedTheme('journal').headerLayout);
  const background = resetThemeSection(theme, ['bgStyle', 'bgColor', 'bgImageUrl']);
  assert.equal(background.bgImageUrl, images.bgImageUrl);
  assert.equal(background.bgColor, updatedTheme('journal').bgColor);
  assert.equal(resetThemeSection({ ...theme, coverImageUrl: '' }, ['coverImageUrl']).coverImageUrl, '');
  assert.equal(resetThemeSection({ ...updatedTheme('frame') }, ['coverImageUrl']).coverImageUrl, updatedTheme('frame').coverImageUrl);

  const reset = resetToTemplateLook({ ...theme, badgeEnabled: false });
  assert.equal(reset.composition, 'journal:v2');
  assert.equal(reset.accentColor, validateTheme(updatedTheme('journal')).accentColor);
  assert.equal(reset.bgColor, validateTheme(updatedTheme('journal')).bgColor);
  assert.equal(reset.bgStyle, 'image', 'a creator-owned background photo stays visible');
  assert.deepEqual(plain({ logo: reset.logoUrl, cover: reset.coverImageUrl, bg: reset.bgImageUrl, badge: reset.badgeEnabled }), { logo: images.logoUrl, cover: images.coverImageUrl, bg: images.bgImageUrl, badge: false });
  assert.equal(theme.accentColor, '#ff0000');
  assert.equal(canResetToTemplateLook({ themePresetId: 'flought-light' }), false);
  assert.equal(resetToTemplateLook({ themePresetId: 'flought-light' }), null);
});

test('readability checks cover gradients, accent and icons, and one tap moves failing colors to passing ones', () => {
  assert.deepEqual(plain(themeContrastIssues({ bgColor: '#ffffff', titleColor: '#111111', bioColor: '#222222', accentColor: '#111111' })), []);
  const gradient = { bgStyle: 'gradient', bgColor: '#101010', bgGradient: 'linear-gradient(135deg, #101010, #f0f0f0)', titleColor: '#ffffff', bioColor: '#ffffff' };
  assert.ok(themeContrastIssues(gradient).some(issue => issue.key === 'titleColor'), 'the light stop must fail white text');
  const accent = themeContrastIssues({ bgColor: '#ffffff', titleColor: '#000000', bioColor: '#000000', accentColor: '#eeeeee', socialIconColor: '#f4f4f4' });
  assert.deepEqual(plain(accent.map(issue => issue.key).sort()), ['accentColor', 'socialIconColor']);
  assert.match(accent[0].message, /3:1/);
  assert.equal(themeContrastIssues({ bgColor: '#ffffff', titleColor: '#000000', bioColor: '#000000', socialIconStyle: 'colored', socialIconColor: '#f4f4f4' }).length, 0);
  const whiteButton = { bgColor: '#ffffff', titleColor: '#000000', bioColor: '#000000', buttonColor: '#ffffff', buttonTextColor: '#ffffff' };
  assert.equal(themeContrastIssues(whiteButton, { linkButtons: false }).length, 0);
  assert.equal(themeContrastIssues(whiteButton).length, 1);

  const poor = { bgColor: '#ffffff', titleColor: '#eeeeee', bioColor: '#dddddd', accentColor: '#f0f0f0', buttonColor: '#fafafa', buttonTextColor: '#ffffff' };
  const { theme: fixed, fixed: names } = fixThemeContrast(poor);
  assert.deepEqual(plain(names), ['Title', 'Text', 'Accent', 'Link text']);
  assert.deepEqual(plain(themeContrastIssues(fixed)), []);
  assert.equal(fixed.bgColor, poor.bgColor);
  assert.equal(poor.titleColor, '#eeeeee');
  const fine = { bgColor: '#101114', titleColor: '#ffffff', bioColor: '#cccccc' };
  assert.equal(fixThemeContrast(fine).theme, fine);
  assert.deepEqual(plain(fixThemeContrast(fine).fixed), []);
  // Black, grey and white stops leave no single readable text color: reported, never offered a fix.
  const split = { bgStyle: 'gradient', bgGradient: 'linear-gradient(135deg, #000000, #808080, #ffffff)', titleColor: '#808080', bioColor: '#808080' };
  assert.equal(themeContrastIssues(split).find(item => item.key === 'titleColor').fixable, false);
  assert.equal(fixThemeContrast(split).theme, split);
  assert.deepEqual(plain(fixThemeContrast(split).fixed), []);
  assert.deepEqual(plain(themeContrastWarnings({ bgStyle: 'image', bgColor: '#111114', bgOverlayOpacity: 0 })), ['Check readability on your photo. Adjust the overlay or text colours if needed.']);
});

test('the shipped template colors never trigger readability warnings', () => {
  const { TEMPLATES } = loadTs('src/lib/templates/catalog.ts');
  const { recommendedPalettes } = loadTs('src/lib/studio/quickStyle.ts', { __globals: globals });
  for (const template of TEMPLATES) {
    const theme = getTemplateDefinition(template.id).themeConfig;
    assert.deepEqual(plain(themeContrastWarnings(theme, { linkButtons: false })), [], template.id);
    for (const palette of recommendedPalettes(template.id)) assert.deepEqual(plain(themeContrastWarnings({ ...theme, ...palette.patch }, { linkButtons: false })), [], `${template.id} ${palette.id}`);
  }
});

test('theme history supports redo and a new change discards the redo branch', () => {
  const hooks = studioHookHarness();
  let profile = createBlankProfile('my-page');
  const { useStudioThemeHistory } = loadTs('src/lib/studio/useStudioThemeHistory.ts', { react: hooks.react, __globals: globals });
  const render = () => hooks.render(() => useStudioThemeHistory(profile, value => { profile = value; }));
  const original = profile.themeConfig.bgColor;
  assert.equal(render().canRedoTheme, false);
  render().applyTheme({ ...profile.themeConfig, bgColor: '#111111' });
  render().applyTheme({ ...profile.themeConfig, bgColor: '#222222' });
  profile = { ...profile, bio: 'kept' };
  render().undoTheme();
  assert.equal(profile.themeConfig.bgColor, '#111111');
  assert.equal(render().canRedoTheme, true);
  render().redoTheme();
  assert.equal(profile.themeConfig.bgColor, '#222222');
  assert.equal(profile.bio, 'kept');
  assert.equal(render().canRedoTheme, false);
  render().undoTheme(); render().undoTheme();
  assert.equal(profile.themeConfig.bgColor, original);
  render().redoTheme();
  assert.equal(profile.themeConfig.bgColor, '#111111');
  render().applyTheme({ ...profile.themeConfig, bgColor: '#333333' });
  assert.equal(render().canRedoTheme, false);
  render().undoTheme();
  assert.equal(profile.themeConfig.bgColor, '#111111');
  render().resetThemeHistory();
  assert.equal(render().canRedoTheme, false);
  assert.equal(render().canUndoTheme, false);
});

test('Appearance opens on Styles for existing designs and on Templates for untouched new pages', () => {
  assert.equal(isBlankAppearance(createBlankProfile('my-page').themeConfig), true);
  assert.equal(isBlankAppearance({ ...createBlankProfile('my-page').themeConfig, accentColor: '#ff0000' }), false);
  assert.equal(isBlankAppearance(updatedTheme('frame')), false);
  const make = profile => {
    const hooks = studioHookHarness();
    const { useStudioPreviewController } = loadTs('src/components/studio/useStudioPreviewController.ts', { react: hooks.react, __globals: { ...globals,
      window: { matchMedia: () => ({ matches: false }), scrollY: 0, scrollTo() {}, requestAnimationFrame: callback => callback() }, document: { getElementById: () => null, querySelector: () => null } } });
    const options = { scope: 'a', canEdit: true, saving: false, initialSettings: false, endAppearanceEdit() {}, applyAppearance() {} };
    return { render: () => hooks.render(() => useStudioPreviewController({ ...options, profile })) };
  };
  const blank = createBlankProfile('my-page');
  assert.equal(make(blank).render().entry, 'templates');
  const designed = restyleWithTemplate('frame', { ...blank, displayName: 'Mine' });
  const existing = make(designed);
  assert.equal(existing.render().entry, 'styles');
  existing.render().setEntry('templates');
  assert.equal(existing.render().entry, 'templates');
  existing.render().setEntry('styles');
  assert.equal(existing.render().entry, 'styles');
  existing.render().setEntry('templates');
  assert.equal(existing.render().entry, 'templates');
  const trial = make(designed);
  trial.render().tryTemplate('journal');
  assert.equal(trial.render().entry, 'templates');
  trial.render().cancelTrial();
  assert.equal(trial.render().entry, 'templates');
  const picked = make(blank);
  picked.render().setEntry('styles');
  assert.equal(picked.render().entry, 'styles');
});

test('button options that change nothing explain why, and the template card offers Change template', () => {
  const { styleSetting, unavailableRows } = loadTs('src/lib/studio/styleRegistry.ts');
  const theme = updatedTheme('frame');
  const ctx = { canHideBadge: true };
  const plain = appearanceScope(theme, { blocks: [{ type: 'link' }] });
  const featured = appearanceScope(theme, { blocks: [{ type: 'link', isSpotlight: true }] });
  const style = styleSetting('buttons-style');
  assert.match(style.available(plain, theme, ctx), /Mark a link as featured or add a sign-up form/);
  assert.equal(style.available(featured, theme, ctx), true);
  const rows = unavailableRows('buttons', true, plain, theme, ctx);
  assert.equal(rows.length, 1);
  assert.ok(rows[0].labels.includes('Button style') && rows[0].labels.includes('Corners'));
  assert.equal(unavailableRows('buttons', true, featured, theme, ctx).length, 0);
  // The tiles keep one aria-pressed state and carry the label the older control had.
  const { LinkControls } = loadTs('src/components/studio/ThemeControls.tsx', noImage);
  const tiles = find(LinkControls({ theme, onChange() {}, scope: featured }), node => node.props?.label === 'Button style');
  assert.equal(tiles.length, 1);
  const { StyleTemplateCard } = loadTs('src/components/studio/StyleTemplateCard.tsx', { __globals: globals });
  const card = StyleTemplateCard({ theme, onChangeTemplate() {}, onResetLook() {} });
  assert.equal(find(card, node => node.type === 'button' && node.props.children === 'Change template').length, 1);
  assert.equal(find(card, node => node.props?.['data-style-id'] === 'reset-template-look').length, 1);
  const none = StyleTemplateCard({ theme: { themePresetId: 'unknown' }, onChangeTemplate() {} });
  assert.equal(find(none, node => node.type === 'button' && node.props.children === 'Browse templates').length, 1);
  assert.equal(find(none, node => node.props?.['data-style-id'] === 'reset-template-look').length, 0);
});

test('Publish explains why it is unavailable to assistive technology', () => {
  const { StudioToolbar } = loadTs('src/components/studio/StudioToolbar.tsx', { 'next/link': props => React.createElement('a', props) });
  const base = { state: { canEdit: true, status: 'Unsaved changes', published: false, liveHandle: '', saveConflict: false, lastSaveAttempt: null }, dirty: true, saving: false, trialActive: false, toolbarRef: { current: null }, profiles: [], currentKnown: false, profileUsername: 'mine', profileLabel: 'Mine', onSwitch() {}, onSaveDraft() {}, onPublish() {} };
  const tree = StudioToolbar({ ...base, publishReason: 'Save your handle in Settings before publishing.' });
  const publish = find(tree, node => node.type === 'button' && node.props.className === 'studio-primary')[0];
  assert.equal(publish.props.disabled, true);
  assert.equal(publish.props['aria-describedby'], 'studio-publish-reason');
  const reason = find(tree, node => node.props?.id === 'studio-publish-reason')[0];
  assert.match(React.Children.toArray(reason.props.children).join(''), /Save your handle/);
  const free = find(StudioToolbar({ ...base, publishReason: null }), node => node.type === 'button' && node.props.className === 'studio-primary')[0];
  assert.equal(free.props['aria-describedby'], undefined);
});

test('the Phone / Wide preview toggle lays the page out wide and scales it to fit', () => {
  const hooks = studioHookHarness();
  const { PreviewViewport } = loadTs('src/components/studio/PreviewViewport.tsx', { react: hooks.react });
  const child = React.createElement('div', { id: 'page' });
  const render = () => hooks.render(() => PreviewViewport({ children: child }));
  let tree = render();
  assert.equal(find(tree, node => node.props?.['data-size'] === 'phone').length, 1);
  assert.equal(find(tree, node => node.props?.className === 'studio-preview-wide')[0].props.style, undefined);
  find(tree, node => node.type === 'button' && node.props.children === 'Wide')[0].props.onClick();
  tree = render();
  assert.equal(find(tree, node => node.props?.['data-size'] === 'wide').length, 1);
  const wide = find(tree, node => node.props?.className === 'studio-preview-wide')[0];
  assert.ok(wide.props.style.width >= 620, 'the wide layout must pass the 620px container breakpoint');
  assert.equal(find(tree, node => node.props?.id === 'page').length, 1);
});

test('whole-page reset keeps a creator-owned background photo visible', () => {
  const theme = { ...updatedTheme('frame'), bgStyle: 'image', bgImageUrl: '/api/assets/own-background', bgPosition: '30% 70%', bgOverlayOpacity: 0.5 };
  const reset = plain(resetToTemplateLook(theme));
  assert.equal(reset.bgImageUrl, '/api/assets/own-background');
  assert.equal(reset.bgStyle, 'image');
  assert.equal(reset.bgPosition, '30% 70%');
  assert.equal(reset.bgOverlayOpacity, 0.5);
});
