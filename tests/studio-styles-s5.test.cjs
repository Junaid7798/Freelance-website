const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const React = require('react');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements } = require('./studio-hook-harness.cjs');

const globals = { crypto, structuredClone };
const noImage = { './ImageUpload': { ImageUpload: () => null } };
const registry = loadTs('src/lib/studio/styleRegistry.ts');
const { STYLE_SETTINGS, STYLE_GROUPS, STYLE_REASONS, styleSetting, settingsOf, groupResetKeys, searchStyleSettings, foldText, unavailableRows, isStyleVisible, hasAdvanced, hasEssential } = registry;
const { getTemplateDefinition } = loadTs('src/lib/templates/model.ts', { __globals: globals });
const { appearanceScope } = loadTs('src/lib/studio/appearanceScope.ts', { __globals: globals });
const { resetThemeSection } = loadTs('src/lib/studio/themeReset.ts', { __globals: globals });
const { groupPreviewText, settingCount } = loadTs('src/lib/studio/styleSummary.ts');
const controls = loadTs('src/components/studio/ThemeControls.tsx', noImage);
const { BackgroundControls } = loadTs('src/components/studio/BackgroundControls.tsx', noImage);
const { LayoutControls } = loadTs('src/components/studio/LayoutControls.tsx');
const bodies = loadTs('src/components/studio/StyleGroupBodies.tsx', noImage);
const { ShopDisplayControls } = loadTs('src/components/studio/ShopDisplayControls.tsx');
const mesh = loadTs('src/components/studio/MeshControls.tsx', noImage);
const tools = { locks: {}, harmony: null, onToggleLock() {}, onToggleMeshLock() {}, onRandomize() {} };

const find = studioElements;
const plain = value => JSON.parse(JSON.stringify(value));
const legacyTheme = { themePresetId: 'template-canvas' };
const frame = getTemplateDefinition('frame').themeConfig;
const bareScope = appearanceScope(frame, { blocks: [{ type: 'link' }], avatarUrl: '' });
const fullScope = appearanceScope(legacyTheme);
const ctx = { canHideBadge: true };

function dataIds(tree) {
  return new Set(find(tree, node => node.props?.['data-style-id']).map(node => node.props['data-style-id']));
}
function allControls(theme, scope) {
  const props = { theme, onChange() {}, scope };
  const shop = ShopDisplayControls({ theme, applyTheme() {} });
  return [
    controls.HeaderControls({ ...props, avatarUrl: 'https://example.com/me.webp' }), controls.ColorControls(props), controls.TypographyControls(props),
    controls.LinkControls(props), controls.SocialControls(props), controls.SpacingControls(props), LayoutControls(props),
    BackgroundControls(props), mesh.MeshControls({ ...props, tools }), mesh.MeshAdvancedControls(props),
    bodies.GroupBody({ group: 'colors', profile: { themeConfig: theme }, scope, visible: () => true, applyTheme() {}, beginAppearanceEdit() {}, endAppearanceEdit() {}, tools }),
    bodies.GroupBody({ group: 'fonts', profile: { themeConfig: theme }, scope, visible: () => true, applyTheme() {}, beginAppearanceEdit() {}, endAppearanceEdit() {} }),
    bodies.GroupBody({ group: 'layout', profile: { themeConfig: theme }, scope, visible: () => true, applyTheme() {}, beginAppearanceEdit() {}, endAppearanceEdit() {}, layoutControls: shop }),
    shop,
    bodies.StartOver({ theme, applyTheme() {} }),
  ];
}

test('the registry has unique ids, real groups and a control for every setting', () => {
  const ids = STYLE_SETTINGS.map(item => item.id);
  assert.equal(new Set(ids).size, ids.length);
  const groups = new Set(STYLE_GROUPS.map(group => group.id));
  assert.equal(STYLE_GROUPS.length, 8);
  for (const item of STYLE_SETTINGS) {
    assert.ok(groups.has(item.group), item.id);
    assert.ok(item.id.startsWith(`${item.group}-`) || item.id === 'background-type', item.id);
    assert.ok(item.label && Array.isArray(item.keywords) && typeof item.available === 'function', item.id);
    if (item.focusInstead) assert.ok(styleSetting(item.focusInstead), item.id);
  }
  const rendered = new Set();
  for (const theme of [{ ...legacyTheme, bgStyle: 'solid' }, { ...legacyTheme, bgStyle: 'gradient' }, { ...legacyTheme, bgStyle: 'image' }, { ...legacyTheme, bgStyle: 'blur' }]) {
    for (const tree of allControls(theme, fullScope)) for (const id of dataIds(tree)) rendered.add(id);
  }
  for (const tree of allControls(frame, { ...bareScope, buttons: true, photo: true })) for (const id of dataIds(tree)) rendered.add(id);
  const missing = ids.filter(id => !rendered.has(id));
  assert.deepEqual(plain(missing), []);
});

test('every ThemeConfig key that has a control, and every former GROUP_KEYS key, belongs to a setting', () => {
  const source = fs.readFileSync('src/lib/themeTypes.ts', 'utf8');
  const body = source.slice(source.indexOf('export interface ThemeConfig'));
  const keys = [...body.matchAll(/^\s{2}(\w+)\??:/gm)].map(match => match[1]);
  assert.ok(keys.length > 40);
  // Set by templates and renderers, with no control of their own.
  const noControl = new Set(['composition', 'presentation', 'glassmorphism', 'designRevision', 'reduceEffects']);
  const owned = new Set(STYLE_SETTINGS.flatMap(item => item.themeKeys));
  assert.deepEqual(plain(keys.filter(key => !noControl.has(key) && !owned.has(key))), []);
  const former = {
    Header: ['headerLayout', 'profileLayout', 'avatarShape', 'avatarSize', 'avatarBorderColor', 'logoUrl', 'coverImageUrl', 'showTitle', 'showBio', 'showVerifiedBadge'],
    Background: ['bgStyle', 'bgColor', 'bgGradient', 'bgImageUrl', 'bgFromBrand', 'bgBlur', 'bgOverlayOpacity', 'bgPosition'],
    ColorsAndFonts: ['bgColor', 'accentColor', 'titleColor', 'bioColor', 'fontFamily', 'titleFontFamily', 'textSize'],
    LinksAndSocials: ['buttonStyle', 'buttonShape', 'buttonColor', 'buttonTextColor', 'buttonBorderColor', 'socialIconStyle', 'socialIconColor', 'socialPosition'],
    LayoutAndExtras: ['density', 'contentWidth', 'contentLayout', 'visualEffect', 'animateEntrance', 'badgeEnabled', 'productView', 'catalogImageMode', 'catalogDensity', 'catalogPosition'],
  };
  const homes = { Header: ['header'], Background: ['background'], ColorsAndFonts: ['colors', 'fonts'], LinksAndSocials: ['buttons'], LayoutAndExtras: ['layout', 'effects'] };
  for (const [name, list] of Object.entries(former)) {
    const reachable = new Set(homes[name].flatMap(group => groupResetKeys(group)));
    assert.deepEqual(plain(list.filter(key => !reachable.has(key))), [], name);
  }
});

test('section reset keys come from the registry, include the mesh fields, and keep uploaded pictures', () => {
  const background = groupResetKeys('background');
  for (const key of ['bgStyle', 'bgColor', 'bgGradient', 'bgImageUrl', 'bgFromBrand', 'bgBlur', 'bgOverlayOpacity', 'bgPosition', 'bgMeshColors', 'bgMeshVariant', 'bgMeshScale', 'bgMeshIntensity', 'bgMeshMotion', 'bgMeshSeed']) assert.ok(background.includes(key), key);
  assert.deepEqual(plain(groupResetKeys('colors').sort()), ['accentColor', 'bgColor', 'bioColor', 'titleColor']);
  assert.deepEqual(plain(groupResetKeys('layout').sort()), ['catalogDensity', 'catalogImageMode', 'catalogPosition', 'contentLayout', 'contentWidth', 'density', 'productView']);
  assert.ok(STYLE_GROUPS.filter(group => group.resettable).every(group => groupResetKeys(group.id).length > 0));
  const mesh = { bgStyle: 'mesh', bgColor: '#123456', bgMeshColors: '#aa0000,#00aa00', bgMeshVariant: 'haze', bgMeshScale: 1.5, bgMeshIntensity: 0.5, bgMeshMotion: 'settle', bgMeshSeed: 12 };
  const theme = { ...getTemplateDefinition('canvas').themeConfig, ...mesh, bgImageUrl: 'https://example.com/bg.webp' };
  const reset = resetThemeSection(theme, groupResetKeys('background'));
  assert.equal(reset.bgImageUrl, 'https://example.com/bg.webp');
  for (const key of Object.keys(mesh)) assert.notEqual(reset[key], mesh[key], key);
  assert.equal(reset.bgMeshColors, undefined);
  assert.equal(reset.bgMeshSeed, undefined);
});

test('search folds accents, matches word starts and ranks label over keyword over group', () => {
  assert.equal(foldText('Café & Co.'), 'cafe and co');
  const top = (query, count = 1) => searchStyleSettings(query).slice(0, count).map(match => match.setting.id);
  assert.deepEqual(plain(top('cover')), ['header-cover']);
  assert.equal(top('cover', 2)[1], 'header-style');
  assert.deepEqual(plain(searchStyleSettings('Cöver').map(match => match.setting.id)), plain(searchStyleSettings('cover').map(match => match.setting.id)));
  assert.deepEqual(plain(searchStyleSettings('  COVER  ').map(match => match.setting.id)), plain(searchStyleSettings('cover').map(match => match.setting.id)));
  assert.deepEqual(plain(top('avatar')), ['header-photo-shape']);
  assert.ok(searchStyleSettings('avatar').some(match => match.setting.id === 'header-photo-size'));
  const colour = searchStyleSettings('colour');
  assert.equal(colour[0].setting.group, 'colors');
  assert.ok(['colors-background', 'colors-title', 'colors-text', 'colors-accent'].every(id => colour.some(match => match.setting.id === id)));
  assert.equal(top('font')[0], 'fonts-pairings');
  assert.deepEqual(plain(top('text size')), ['fonts-size']);
  assert.ok(searchStyleSettings('bor').map(match => match.setting.id).includes('buttons-border'));
  assert.ok(searchStyleSettings('radius').some(match => match.setting.id === 'buttons-corners'));
  assert.ok(searchStyleSettings('socials').some(match => match.setting.id === 'buttons-icon-style'));
  assert.ok(searchStyleSettings('animation').some(match => match.setting.id === 'effects-visual'));
  assert.ok(searchStyleSettings('wallpaper').some(match => match.setting.id === 'background-type'));
  assert.deepEqual(plain(searchStyleSettings('zzzz')), []);
  assert.deepEqual(plain(searchStyleSettings('   ')), []);
  assert.deepEqual(plain(searchStyleSettings('cover zzzz')), []);
  // A label hit outranks a keyword hit, and a keyword hit outranks a group-only hit.
  const labelHit = searchStyleSettings('blur').find(match => match.setting.id === 'background-blur').score;
  const keywordHit = searchStyleSettings('soften').find(match => match.setting.id === 'background-blur').score;
  assert.ok(labelHit > keywordHit);
  const groupOnly = searchStyleSettings('backdrop').find(match => match.setting.id === 'background-gradient-presets').score;
  assert.ok(searchStyleSettings('background').find(match => match.setting.id === 'background-gradient-presets').score <= keywordHit + 3);
  assert.ok(groupOnly >= 1);
  // Equal scores list essential settings first.
  const all = searchStyleSettings('colour');
  for (let index = 1; index < all.length; index++) {
    if (all[index - 1].score === all[index].score) assert.ok(!(all[index - 1].setting.depth === 'advanced' && all[index].setting.depth === 'essential'));
  }
});

test('settings this page cannot use give the exact reason, and rows group by reason', () => {
  const reasons = id => styleSetting(id).available(bareScope, frame, ctx);
  assert.equal(reasons('buttons-style'), 'Your template styles ordinary links. Mark a link as featured or add a sign-up form to use this.');
  assert.equal(reasons('header-photo-shape'), 'Add a profile photo in Content first.');
  assert.equal(reasons('effects-visual'), 'This template handles its own motion.');
  assert.equal(reasons('start-over-themes'), "Older themes replace this template's design. Use Change template instead.");
  assert.equal(styleSetting('effects-badge').available(bareScope, frame, { canHideBadge: false, planGrant: 'gift' }), 'A gift year keeps the Flought name on the page.');
  assert.equal(styleSetting('effects-badge').available(bareScope, frame, { canHideBadge: false }), 'Hiding the Flought name needs a paid subscription.');
  assert.equal(styleSetting('effects-badge').available(bareScope, frame, ctx), true);
  const solid = { ...legacyTheme, bgStyle: 'solid' };
  assert.equal(styleSetting('background-gradient').available(fullScope, solid, ctx), 'Choose Gradient as the background type first.');
  assert.equal(styleSetting('background-image').available(fullScope, solid, ctx), 'Choose Image or Blurred image first.');
  assert.equal(styleSetting('background-blur').available(fullScope, { ...solid, bgStyle: 'image' }, ctx), 'Choose Blurred image first.');
  assert.equal(styleSetting('background-blur').available(fullScope, { ...solid, bgStyle: 'blur' }, ctx), true);
  for (const id of ['background-gradient', 'background-image', 'background-position', 'background-overlay', 'background-blur']) assert.equal(styleSetting(id).focusInstead, 'background-type', id);
  // Older pages keep everything.
  for (const item of STYLE_SETTINGS.filter(candidate => !candidate.focusInstead && candidate.group !== 'start-over')) assert.equal(item.available(fullScope, legacyTheme, ctx), true, item.id);
  const header = unavailableRows('header', true, bareScope, frame, ctx);
  assert.equal(header.length, 1);
  assert.deepEqual(plain(header[0].labels), ['Photo shape', 'Photo size', 'Photo border']);
  const effects = unavailableRows('effects', false, bareScope, frame, { canHideBadge: false });
  assert.equal(effects.length, 2);
  assert.deepEqual(plain(effects.find(row => row.reason === STYLE_REASONS.motion).labels), ['Visual effect', 'Animate page entrance']);
  assert.equal(unavailableRows('start-over', false, bareScope, frame, ctx).length, 1);
  assert.equal(unavailableRows('start-over', false, fullScope, legacyTheme, ctx).length, 0);
  // Settings that only depend on another setting are not listed as unavailable rows.
  assert.equal(unavailableRows('background', true, fullScope, { ...legacyTheme, bgStyle: 'solid' }, ctx).length, 0);
});

test('visibility follows group, depth and availability', () => {
  const visible = (id, group, expanded, scope = fullScope, theme = legacyTheme) => isStyleVisible(id, group, expanded, scope, theme, ctx);
  assert.equal(visible('header-cover', 'header', false), true);
  assert.equal(visible('header-photo-shape', 'header', false), false);
  assert.equal(visible('header-photo-shape', 'header', true), true);
  assert.equal(visible('header-cover', 'colors', true), false);
  assert.equal(visible('header-photo-shape', 'header', true, bareScope, frame), false);
  assert.equal(visible('effects-visual', 'effects', false), true, 'a group with no essentials opens with its advanced settings');
  assert.equal(hasEssential('effects'), false);
  assert.equal(hasAdvanced('colors'), false);
  const only = id => id === 'header-cover';
  const header = controls.HeaderControls({ theme: legacyTheme, onChange() {}, visible: only });
  assert.deepEqual([...dataIds(header)], ['header-cover']);
  assert.equal(find(header, node => node.props?.label === 'Photo shape').length, 0);
  assert.equal(controls.LinkControls({ theme: frame, onChange() {}, scope: bareScope, visible: () => false }), null);
  assert.equal(LayoutControls({ theme: legacyTheme, onChange() {}, visible: id => id.startsWith('effects') }), null);
});

test('no control label from the old Quick style and More options panels is lost', () => {
  const labels = new Set();
  const collect = tree => {
    for (const node of find(tree, element => typeof element.props?.label === 'string')) labels.add(node.props.label);
    // The background type drop-down became a labelled radio group of tiles.
    for (const node of find(tree, element => element.props?.role === 'radiogroup' && typeof element.props['aria-label'] === 'string')) labels.add(node.props['aria-label']);
    for (const node of find(tree, element => element.type === 'legend')) labels.add(node.props.children);
  };
  for (const theme of [{ ...legacyTheme, bgStyle: 'gradient' }, { ...legacyTheme, bgStyle: 'blur' }]) allControls(theme, fullScope).forEach(collect);
  allControls(frame, { ...bareScope, buttons: true, photo: true }).forEach(collect);
  const expected = ['Header style', 'Cover photo', 'Cover image', 'Alignment', 'Photo shape', 'Photo size', 'Photo border', 'Logo', 'Show display name', 'Show bio', 'Show verified badge when eligible',
    'Background', 'Title', 'Text', 'Accent', 'Heading font', 'Body font', 'Text size', 'Body text size', 'Link style', 'Button style', 'Corners', 'Button corners', 'Link background', 'Link text', 'Link border',
    'Icon style', 'Icon color', 'Icon placement', 'Page width', 'Spacing between items', 'Visual effect', 'Animate page entrance', 'Show Flought badge',
    'Background type', 'Fallback color', 'Color behind the image', 'Background image', 'Image focal point', 'How your items are arranged'];
  assert.deepEqual(plain(expected.filter(label => !labels.has(label))), []);
  assert.ok(fs.readFileSync('src/components/studio/BackgroundControls.tsx', 'utf8').includes('label="Custom gradient"'));
  assert.ok([...labels].some(label => label.startsWith('Dark overlay')) && [...labels].some(label => label.startsWith('Blur')));
  // Quick style's palettes, font pairs and three button tiles, and More options' older themes and reset all have homes.
  const patches = [];
  const palette = find(bodies.PaletteSuggestions({ theme: legacyTheme, onChange: patch => patches.push(patch) }), node => node.props.className === 'studio-palette-options')[0];
  assert.equal(find(palette, node => node.type === 'button').length, 3);
  const tiles = find(controls.ButtonStyleTiles({ label: 'Link style', theme: legacyTheme, featured: false, onChange: patch => patches.push(patch) }), node => node.type === 'button');
  assert.equal(tiles.length, 5);
  tiles[1].props.onClick();
  assert.deepEqual(plain(patches.at(-1)), { buttonStyle: 'outline' });
  const applied = [];
  const start = bodies.StartOver({ theme: legacyTheme, applyTheme: next => applied.push(next) });
  const presets = find(start, node => node.props?.className === 'studio-theme-grid')[0];
  assert.ok(find(presets, node => node.type === 'button').length >= 5);
  const reset = find(start, node => node.type === 'button' && node.props.children === 'Reset whole theme to Flought Light')[0];
  reset.props.onClick();
  assert.equal(applied[0].themePresetId, 'flought-light');
  assert.ok(find(start, node => node.props?.children === 'Replace the whole theme').length);
});

function panel(theme, extra = {}) {
  const hooks = studioHookHarness();
  const { StylesPanel } = loadTs('src/components/studio/StylesPanel.tsx', { react: hooks.react, ...noImage });
  const applied = [];
  const profile = { id: 'mine', themeConfig: theme, blocks: [], avatarUrl: '', planStatus: 'free', ...extra };
  const props = { profile, applyTheme: next => applied.push(next), beginAppearanceEdit() {}, endAppearanceEdit() {} };
  const render = () => hooks.render(() => StylesPanel(props));
  const summaries = () => find(render(), node => node.type === 'button' && node.props.className === 'studio-style-summary');
  const open = () => summaries().filter(node => node.props['aria-expanded']).map(node => node.props['data-style-group']);
  const type = value => find(render(), node => node.type === 'input')[0].props.onChange({ target: { value } });
  const status = () => find(render(), node => node.props?.role === 'status')[0];
  const text = node => React.Children.toArray(node.props.children).join('');
  const results = () => find(render(), node => node.type === 'button' && node.props.className === 'studio-style-result');
  const group = id => summaries().find(node => node.props['data-style-group'] === id);
  return { render, applied, summaries, open, type, status, text, results, group, props };
}

test('only one group is open at a time and depth resets when it closes', () => {
  const ui = panel({ ...legacyTheme });
  const text = node => ui.text(node);
  assert.deepEqual(ui.open(), []);
  assert.equal(ui.summaries().length, 8);
  ui.group('colors').props.onClick();
  assert.deepEqual(ui.open(), ['colors']);
  ui.group('header').props.onClick();
  assert.deepEqual(ui.open(), ['header']);
  assert.equal(ui.group('header').props['aria-controls'], 'studio-style-group-header');
  const depth = () => find(ui.render(), node => node.type === 'button' && node.props.className === 'studio-style-depth')[0];
  assert.equal(depth().props['aria-expanded'], false);
    assert.equal(text(depth()), `Show all (${settingsOf('header').length})`);
  depth().props.onClick();
  assert.equal(depth().props['aria-expanded'], true);
  assert.equal(text(depth()), 'Show fewer');
  const body = () => find(ui.render(), node => node.props?.group === 'header')[0];
  assert.equal(isStyleVisible('header-photo-shape', 'header', true, fullScope, legacyTheme, ctx), true);
  assert.ok(body().props.visible('header-photo-shape'));
  ui.group('header').props.onClick();
  assert.deepEqual(ui.open(), []);
  ui.group('header').props.onClick();
  assert.equal(body().props.visible('header-photo-shape'), false, 'depth resets when the group closes');
  assert.equal(find(ui.render(), node => node.type === 'button' && node.props.className === 'studio-style-depth').length, 1);
  // Effects has no essentials, so it has nothing to expand and its settings show at once.
  ui.group('effects').props.onClick();
  assert.equal(find(ui.render(), node => node.props?.className === 'studio-style-depth').length, 0);
  assert.ok(find(ui.render(), node => node.props?.group === 'effects')[0].props.visible('effects-visual'));
});

test('Reset section restores exactly the group keys through the registry', () => {
  const theme = { ...getTemplateDefinition('canvas').themeConfig, accentColor: '#ff0000', titleColor: '#00ff00', fontFamily: 'playfair' };
  const ui = panel(theme);
  ui.group('colors').props.onClick();
  const reset = find(ui.render(), node => node.type === 'button' && node.props.className === 'studio-style-reset')[0];
  assert.equal(reset.props.title, "Restores this section's styling. Your uploaded pictures are kept.");
  reset.props.onClick();
  const original = getTemplateDefinition('canvas').themeConfig;
  assert.equal(ui.applied[0].accentColor, original.accentColor);
  assert.equal(ui.applied[0].titleColor, original.titleColor);
  assert.equal(ui.applied[0].fontFamily, 'playfair', 'fonts are another group');
  assert.equal(find(ui.render(), node => node.props?.className === 'studio-style-reset').length, 1);
  ui.group('start-over').props.onClick();
  assert.equal(find(ui.render(), node => node.props?.className === 'studio-style-reset').length, 0, 'Start over has its own full reset');
});

test('search shows a live count, opens the group of the chosen result and clears the query', () => {
  const ui = panel({ ...legacyTheme });
  ui.type('cover');
  assert.match(ui.text(ui.status()), /^\d+ settings match "cover"$/);
  assert.equal(ui.summaries().length, 0, 'results replace the groups');
  assert.equal(ui.results()[0].props['data-result-id'], 'header-cover');
  const crumbs = find(ui.render(), node => node.props?.className === 'studio-style-crumb').map(node => ui.text(node));
  assert.equal(crumbs[0], 'Header');
  ui.results()[0].props.onClick();
  assert.deepEqual(ui.open(), ['header']);
  assert.equal(find(ui.render(), node => node.type === 'input')[0].props.value, '');
  assert.equal(ui.text(ui.status()), '');
  ui.type('photo shape');
  assert.match(ui.text(ui.status()), /^\d+ settings? match(es)? "photo shape"$/);
  const advanced = ui.results().find(node => node.props['data-result-id'] === 'header-photo-shape');
  assert.ok(find(advanced, node => node.props?.className === 'studio-style-crumb').map(ui.text)[0].endsWith('More options'));
  advanced.props.onClick();
  const header = find(ui.render(), node => node.props?.group === 'header')[0];
  assert.equal(header.props.visible('header-photo-shape'), true, 'a result in More options expands the depth');
  ui.type('Cöver');
  assert.equal(ui.results()[0].props['data-result-id'], 'header-cover');
  const input = () => find(ui.render(), node => node.type === 'input')[0];
  let prevented = false;
  input().props.onKeyDown({ key: 'Escape', preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(input().props.value, '');
  assert.equal(ui.summaries().length, 8);
});

test('search explains empty results, caps the list at 12 and shows the rest on request', () => {
  const ui = panel({ ...legacyTheme });
  ui.type('zzzz');
  assert.equal(ui.text(ui.status()), 'No settings match "zzzz". Try color, font, cover or buttons.');
  const clear = find(ui.render(), node => node.type === 'button' && node.props.children === 'Clear search')[0];
  clear.props.onClick();
  assert.equal(ui.summaries().length, 8);
  ui.type('a');
  const total = searchStyleSettings('a').length;
  assert.ok(total > 12);
  assert.equal(ui.results().length, 12);
  const more = find(ui.render(), node => node.type === 'button' && node.props.className === 'studio-style-more-results')[0];
  assert.equal(ui.text(more), `Show all ${total} results`);
  more.props.onClick();
  assert.equal(ui.results().length, total);
});

test('results the template cannot use show their reason and stay inert, unless another setting enables them', () => {
  const ui = panel(frame);
  ui.type('avatar');
  const shape = ui.results().find(node => node.props['data-result-id'] === 'header-photo-shape');
  assert.equal(shape.props['aria-disabled'], true);
  assert.equal(shape.props['aria-describedby'], 'studio-style-reason-header-photo-shape');
  const reason = find(shape, node => node.props?.id === 'studio-style-reason-header-photo-shape')[0];
  assert.equal(React.Children.toArray(reason.props.children).join(''), 'Add a profile photo in Content first.');
  shape.props.onClick();
  assert.equal(ui.results().length > 0, true, 'an inert result leaves the search in place');
  assert.equal(ui.summaries().length, 0);
  ui.type('gradient');
  const custom = ui.results().find(node => node.props['data-result-id'] === 'background-gradient');
  assert.equal(custom.props['aria-disabled'], undefined);
  assert.equal(find(custom, node => node.props?.className === 'studio-style-reason').length, 1);
  custom.props.onClick();
  assert.deepEqual(ui.open(), ['background'], 'focuses Background type instead');
  const unavailable = find(ui.render(), node => node.props?.className === 'studio-style-unavailable-list');
  assert.equal(unavailable.length, 0);
  ui.group('header').props.onClick();
  const rows = find(ui.render(), node => node.props?.className === 'studio-style-unavailable');
  assert.equal(rows.length, 0, 'photo settings are advanced, so no row until the depth is expanded');
  find(ui.render(), node => node.props?.className === 'studio-style-depth')[0].props.onClick();
  const expandedRows = find(ui.render(), node => node.props?.className === 'studio-style-unavailable');
  assert.equal(expandedRows.length, 1);
  assert.equal(find(expandedRows[0], node => node.props?.['data-style-id'] === 'header-photo-shape').length, 1);
});

test('group summaries show the current value and the setting count', () => {
  assert.equal(settingCount(1), '1 setting');
  assert.equal(settingCount(7), '7 settings');
  const theme = { ...legacyTheme, titleFontFamily: 'fraunces', fontFamily: 'inter', headerLayout: 'hero', profileLayout: 'centered', contentLayout: 'stack', density: 'comfortable', visualEffect: 'sparkle' };
  assert.equal(groupPreviewText('fonts', theme, fullScope), 'Fraunces / Inter');
  assert.equal(groupPreviewText('header', theme, fullScope), 'Large cover · Centered');
  assert.equal(groupPreviewText('layout', theme, fullScope), 'Stack · Comfortable');
  assert.equal(groupPreviewText('effects', theme, fullScope), 'Sparkle · Badge shown');
  assert.equal(groupPreviewText('start-over', theme, fullScope), 'Older themes, full reset');
  assert.equal(groupPreviewText('background', { ...theme, bgStyle: 'blur' }, fullScope), 'Blurred image');
  assert.equal(groupPreviewText('buttons', frame, bareScope), 'Follows your template');
  const ui = panel(theme);
  const counts = find(ui.render(), node => node.props?.className === 'studio-style-count').map(node => React.Children.toArray(node.props.children).join(''));
  assert.deepEqual(plain(counts), plain(STYLE_GROUPS.map(group => settingCount(settingsOf(group.id).length))));
});
