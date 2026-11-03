const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const React = require('react');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements, studioExpand } = require('./studio-hook-harness.cjs');

const globals = { structuredClone };
const noImage = { './ImageUpload': { ImageUpload: () => null } };
const sectionsModule = loadTs('src/components/studio/inspector/sections.ts');
const { INSPECTOR_SECTIONS, isInspectorSectionId, sectionOfGroup, inspectorSectionDomId, pickActiveSection } = sectionsModule;
const { STYLE_GROUPS } = loadTs('src/lib/studio/styleRegistry.ts');
const { getTemplateDefinition } = loadTs('src/lib/templates/model.ts', { __globals: globals });
const { appearanceScope } = loadTs('src/lib/studio/appearanceScope.ts', { __globals: globals });
const visuals = loadTs('src/components/studio/inspector/InspectorVisuals.tsx');
const find = studioElements;
const plain = value => JSON.parse(JSON.stringify(value));
const text = node => React.Children.toArray(node.props.children).join('');
const legacyTheme = { themePresetId: 'template-canvas' };

test('the six sections are in order and every registry group has exactly one home', () => {
  assert.deepEqual(plain(INSPECTOR_SECTIONS.map(section => section.label)), ['Template', 'Colour', 'Type', 'Background', 'Layout', 'Links & icons']);
  assert.deepEqual(plain(INSPECTOR_SECTIONS.map(section => section.id)), ['style', 'colour', 'type', 'background', 'layout', 'buttons']);
  const homes = INSPECTOR_SECTIONS.flatMap(section => section.groups);
  assert.deepEqual(plain([...homes].sort()), plain(STYLE_GROUPS.map(group => group.id).sort()), 'no group is lost and none is listed twice');
  assert.equal(sectionOfGroup('colors'), 'colour');
  assert.equal(sectionOfGroup('fonts'), 'type');
  assert.equal(sectionOfGroup('header'), 'layout');
  assert.equal(sectionOfGroup('layout'), 'layout');
  assert.equal(sectionOfGroup('effects'), 'style');
  assert.equal(sectionOfGroup('buttons'), 'buttons');
  assert.equal(isInspectorSectionId('colour'), true);
  assert.equal(isInspectorSectionId('colors'), false);
  assert.equal(inspectorSectionDomId('type'), 'studio-inspector-type');
});

test('the section wrappers ask the panel for exactly the groups the sections own', () => {
  const wrappers = loadTs('src/components/studio/inspector/InspectorSections.tsx');
  const theme = getTemplateDefinition('canvas').themeConfig;
  const requested = {};
  const base = { theme, scope: appearanceScope(theme), group: (id, heading) => { (requested.current ??= []).push([id, heading ?? null]); return null; }, styleSlot: null };
  const byId = { style: 'InspectorStyle', colour: 'InspectorColour', type: 'InspectorType', background: 'InspectorBackground', layout: 'InspectorLayout', buttons: 'InspectorButtons' };
  for (const section of INSPECTOR_SECTIONS) {
    requested.current = [];
    const element = wrappers[byId[section.id]](base);
    assert.deepEqual(plain(requested.current.map(([id]) => id)), plain(section.groups), section.id);
    assert.equal(element.props.id, section.id);
  }
  // Sections that hold more than one block name them; single-block sections do not repeat their own title.
  requested.current = [];
  wrappers.InspectorLayout(base);
  assert.deepEqual(plain(requested.current), [['header', 'Header'], ['layout', 'Page layout']]);
  requested.current = [];
  wrappers.InspectorColour(base);
  assert.deepEqual(plain(requested.current), [['colors', null]]);
});

test('the active section is the last one whose top has passed the line, and the last at the end of the pane', () => {
  const offsets = (...tops) => INSPECTOR_SECTIONS.map((section, index) => ({ id: section.id, top: tops[index] }));
  assert.equal(pickActiveSection(offsets(10, 400, 800, 1200, 1600, 2000), 100, false), 'style');
  assert.equal(pickActiveSection(offsets(-300, 60, 500, 900, 1300, 1700), 100, false), 'colour');
  assert.equal(pickActiveSection(offsets(-900, -600, -300, 90, 400, 700), 100, false), 'background');
  assert.equal(pickActiveSection(offsets(-1700, -1400, -1100, -800, -500, 120), 100, false), 'layout', 'a section below the line is not reached yet');
  assert.equal(pickActiveSection(offsets(-1700, -1400, -1100, -800, -500, 120), 100, true), 'buttons', 'the end of the pane wins');
  assert.equal(pickActiveSection(offsets(500, 600, 700, 800, 900, 1000), 100, false), 'style', 'above everything falls back to the first');
  assert.equal(pickActiveSection([], 100, false), 'style');
});

test('InspectorNav is a labelled nav of buttons and marks only the current section', () => {
  const harness = studioHookHarness();
  const { InspectorNav } = loadTs('src/components/studio/inspector/InspectorNav.tsx', { react: harness.react });
  const picked = [];
  const tree = harness.render(() => InspectorNav({ active: 'type', onSelect: id => picked.push(id) }));
  assert.equal(tree.type, 'nav');
  assert.equal(tree.props['aria-label'], 'Design sections');
  const chips = find(tree, node => node.type === 'button');
  assert.deepEqual(plain(chips.map(text)), ['Template', 'Colour', 'Type', 'Background', 'Layout', 'Links & icons']);
  assert.ok(chips.every(chip => chip.props.type === 'button'));
  assert.deepEqual(chips.map(chip => chip.props['aria-current']), [undefined, undefined, 'location', undefined, undefined, undefined]);
  assert.deepEqual(plain(chips.map(chip => chip.props['aria-controls'])), plain(INSPECTOR_SECTIONS.map(section => inspectorSectionDomId(section.id))));
  chips[4].props.onClick();
  assert.deepEqual(picked, ['layout']);
  assert.doesNotThrow(() => InspectorNav({}), 'default props render without a handler');
});

test('InspectorNav keeps the current chip inside the sideways scroll', () => {
  const listeners = {};
  const row = { scrollLeft: 0, clientWidth: 200, scrollWidth: 560, dataset: {}, querySelector: () => chip, addEventListener: (name, run) => { listeners[name] = run; }, removeEventListener() {} };
  const chip = { offsetLeft: 420, offsetWidth: 90 };
  const probe = studioHookHarness();
  const { InspectorNav: Probe } = loadTs('src/components/studio/inspector/InspectorNav.tsx', { react: { ...probe.react, useRef: () => ({ current: row }) } });
  probe.render(() => Probe({ active: 'buttons' }));
  assert.equal(row.scrollLeft, 420 + 90 - 200 + 48, "the chip is brought in clear of the 44px end fade");
  chip.offsetLeft = 2;
  probe.render(() => Probe({ active: 'style' }));
  assert.equal(row.scrollLeft, 0);
  listeners.scroll();
  // The edge fade follows the scroll position through a data attribute, so a scroll never re-renders the nav.
  assert.equal(row.dataset.fade, 'end');
  row.scrollLeft = 150;
  listeners.scroll();
  assert.equal(row.dataset.fade, 'both');
  row.scrollLeft = 360;
  listeners.scroll();
  assert.equal(row.dataset.fade, 'start');
});

test('chipFadeState fades only an edge the chip row can still scroll toward', () => {
  const { chipFadeState } = loadTs('src/components/studio/inspector/chipFade.ts');
  assert.equal(chipFadeState(0, 375, 375), 'none', 'a row that fits is never faded');
  assert.equal(chipFadeState(0, 375, 376), 'none', 'a pixel of overflow is not worth a fade');
  assert.equal(chipFadeState(0, 300, 520), 'end');
  assert.equal(chipFadeState(100, 300, 520), 'both');
  assert.equal(chipFadeState(220, 300, 520), 'start', 'scrolled to the end: only the start fades');
  assert.equal(chipFadeState(219.4, 300, 520), 'start', 'sub-pixel positions still count as the end');
  assert.equal(chipFadeState(1.5, 300, 520), 'end', 'sub-pixel positions still count as the start');
});

test('InspectorFocusProvider turns focusSection into a pending request that is cleared once handled', () => {
  const harness = studioHookHarness();
  const opened = [];
  const { InspectorFocusProvider } = loadTs('src/components/studio/inspector/InspectorFocus.tsx', { react: harness.react });
  const render = () => harness.render(() => InspectorFocusProvider({ onOpenDesign: () => opened.push('design'), children: null }));
  let value = render().props.value;
  assert.equal(value.pending, null);
  value.focusSection('type');
  assert.deepEqual(opened, ['design'], 'the Design tab is opened first');
  value = render().props.value;
  assert.deepEqual(plain(value.pending), { section: 'type', turn: 1 });
  value.focusSection('layout');
  value = render().props.value;
  assert.deepEqual(plain(value.pending), { section: 'layout', turn: 2 }, 'a newer request replaces the one not yet handled');
  value.acknowledge(1);
  assert.equal(render().props.value.pending.turn, 2, 'a stale acknowledgement leaves the newest request');
  value.acknowledge(2);
  assert.equal(render().props.value.pending, null, 'handled requests are dropped so reopening the tab never replays them');
  assert.doesNotThrow(() => InspectorFocusProvider({}), 'default props');
});

test('useInspectorFocus exposes only focusSection and does nothing outside a provider', () => {
  const calls = [];
  const live = { focusSection: id => calls.push(id), pending: { section: 'colour', turn: 3 }, acknowledge: turn => calls.push(`ack${turn}`) };
  const inside = loadTs('src/components/studio/inspector/InspectorFocus.tsx', { react: { ...React, useContext: () => live } });
  const hook = inside.useInspectorFocus();
  assert.deepEqual(Object.keys(hook), ['focusSection']);
  hook.focusSection('background');
  const request = inside.useInspectorFocusRequest();
  assert.deepEqual(plain(request.pending), { section: 'colour', turn: 3 });
  request.acknowledge(3);
  assert.deepEqual(calls, ['background', 'ack3']);
  const outside = loadTs('src/components/studio/inspector/InspectorFocus.tsx', { react: { ...React, useContext: context => context._currentValue } });
  assert.doesNotThrow(() => outside.useInspectorFocus().focusSection('type'));
  assert.equal(outside.useInspectorFocusRequest().pending, null);
});

test('the panel scrolls to a requested section once, focuses it, and waits while a search is open', () => {
  const scrolled = [];
  const acknowledged = [];
  let pending = { section: 'type', turn: 7 };
  const acknowledge = turn => acknowledged.push(turn);
  const harness = studioHookHarness();
  const { InspectorPanel } = loadTs('src/components/studio/inspector/InspectorPanel.tsx', { react: harness.react, ...noImage,
    './InspectorFocus': { useInspectorFocusRequest: () => ({ pending, acknowledge }) },
    './reveal': { revealControl() {}, scrollToSection: (_root, id, options) => scrolled.push([id, options]), calmMotion: () => true, isScrolledToEnd: () => false, scrollingParent: () => null } });
  const props = { profile: { id: 'mine', themeConfig: legacyTheme, blocks: [], avatarUrl: '', planStatus: 'free' }, applyTheme() {}, beginAppearanceEdit() {}, endAppearanceEdit() {} };
  harness.render(() => InspectorPanel(props));
  assert.deepEqual(plain(scrolled), [['type', { focus: true }]]);
  assert.deepEqual(acknowledged, [7]);
  harness.render(() => InspectorPanel(props));
  assert.equal(scrolled.length, 1, 'the same request is not replayed on a later render');
  pending = null;
  const tree = harness.render(() => InspectorPanel(props));
  const nav = find(tree, node => node.type?.name === 'InspectorNav')[0];
  nav.props.onSelect('layout');
  assert.equal(scrolled.at(-1)[0], 'layout');
  assert.equal(scrolled.at(-1)[1], undefined, 'a nav tap scrolls without moving focus');
  assert.equal(find(harness.render(() => InspectorPanel(props)), node => node.type?.name === 'InspectorNav')[0].props.active, 'layout');
});

test('colour strip shows the theme roles and keeps Button for when it differs from the accent', () => {
  const theme = { bgColor: '#101114', titleColor: '#FFFFFF', bioColor: '#C9CCD3', accentColor: '#E9B86B' };
  const items = tree => find(tree, node => node.type === 'li');
  const labels = tree => items(tree).map(item => text(find(item, node => node.type === 'span')[0]));
  assert.deepEqual(plain(labels(visuals.ColourStrip({ theme }))), ['Background', 'Title', 'Text', 'Accent']);
  const swatches = find(visuals.ColourStrip({ theme }), node => node.type === 'i');
  assert.deepEqual(plain(swatches.map(node => node.props.style.background)), ['#101114', '#FFFFFF', '#C9CCD3', '#E9B86B']);
  assert.deepEqual(plain(labels(visuals.ColourStrip({ theme: { ...theme, buttonColor: '#E9B86B' } }))), ['Background', 'Title', 'Text', 'Accent']);
  assert.deepEqual(plain(labels(visuals.ColourStrip({ theme: { ...theme, buttonColor: '#2244CC' } }))), ['Background', 'Title', 'Text', 'Accent', 'Button']);
  const blank = find(visuals.ColourStrip({ theme: {} }), node => node.type === 'i');
  assert.ok(blank.every(node => node.props['data-empty'] === 'true' && node.props.style === undefined), 'a role the template leaves unset is shown as such');
});

test('the type specimen renders Aa and the font names in the selected heading and body typefaces', () => {
  const { FONT_OPTIONS } = loadTs('src/lib/themePresets.ts');
  const family = id => FONT_OPTIONS.find(font => font.id === id).cssFamily;
  const mixed = visuals.TypeSpecimen({ theme: { titleFontFamily: 'playfair', fontFamily: 'inter' } });
  const aa = find(mixed, node => node.props?.className === 'studio-inspector-aa')[0];
  assert.equal(text(aa), 'Aa');
  assert.equal(aa.props.style.fontFamily, family('playfair'));
  const [name, body] = find(mixed, node => node.props?.className === 'studio-inspector-fonts')[0].props.children;
  assert.equal(text(name), 'Playfair Display');
  assert.equal(name.props.style.fontFamily, family('playfair'));
  assert.equal(text(body), 'Inter for body text');
  assert.equal(body.props.style.fontFamily, family('inter'));
  const same = find(visuals.TypeSpecimen({ theme: { fontFamily: 'inter' } }), node => node.props?.className === 'studio-inspector-fonts')[0].props.children;
  assert.equal(text(same[1]), 'Headings and body');
});

test('the layout thumbnail is a schematic that follows the header and arrangement choices', () => {
  const draw = props => visuals.LayoutThumb(props);
  const blocks = tree => find(tree, node => node.props?.className === 'studio-thumb-blocks')[0];
  for (const layout of ['stack', 'grid', 'editorial', 'directory', 'agenda']) {
    const tree = draw({ contentLayout: layout });
    assert.equal(tree.type, 'svg');
    assert.equal(tree.props['aria-hidden'], 'true');
    assert.equal(tree.props['data-content'], layout);
    assert.ok(React.Children.count(blocks(tree).props.children) > 0, layout);
  }
  assert.equal(find(draw({ headerLayout: 'hero' }), node => node.props?.className === 'studio-thumb-cover').length, 1);
  assert.equal(find(draw({ headerLayout: 'banner' }), node => node.props?.className === 'studio-thumb-cover').length, 1);
  assert.equal(find(draw({ headerLayout: 'classic' }), node => node.props?.className === 'studio-thumb-cover').length, 0);
  assert.equal(find(draw({ profileLayout: 'card' }), node => node.props?.className === 'studio-thumb-card').length, 1);
  const avatar = props => find(draw(props), node => node.props?.className === 'studio-thumb-avatar')[0].props.cx;
  assert.ok(avatar({ profileLayout: 'left-aligned' }) < avatar({ profileLayout: 'centered' }), 'left-aligned moves the photo to the left');
  const cover = 'https://example.com/cover.webp';
  const preview = visuals.LayoutPreview({ theme: { headerLayout: 'hero', coverImageUrl: cover, profileLayout: 'centered', contentLayout: 'grid', density: 'compact' }, scope: appearanceScope(legacyTheme) });
  assert.equal(find(preview, node => node.type?.name === 'LayoutThumb')[0].props.contentLayout, 'grid');
  assert.equal(find(preview, node => node.type?.name === 'LayoutThumb')[0].props.headerLayout, 'hero');
  assert.deepEqual(plain(find(preview, node => node.type === 'small').map(text)), ['Grid · Tight']);
  assert.deepEqual(plain(find(preview, node => node.type === 'strong').map(text)), ['Large cover · Centered']);
  // A cover style with no cover image draws and says the plain header, never a cover that is not there.
  const bare = visuals.LayoutPreview({ theme: { headerLayout: 'hero', profileLayout: 'left-aligned' }, scope: appearanceScope(legacyTheme) });
  assert.equal(find(bare, node => node.type?.name === 'LayoutThumb')[0].props.headerLayout, 'classic');
  assert.deepEqual(plain(find(bare, node => node.type === 'strong').map(text)), ['Large cover (add a photo to see it) · Left aligned']);
});

test('the background and button visuals draw the current value', () => {
  const { getBackgroundStyle } = loadTs('src/lib/themePresets.ts');
  const solid = { bgStyle: 'solid', bgColor: '#223344' };
  const bg = visuals.BackgroundPreview({ theme: solid });
  assert.deepEqual(plain(find(bg, node => node.props?.className === 'studio-inspector-bgchip')[0].props.style), plain(getBackgroundStyle(solid, { swatch: true })));
  assert.equal(text(find(bg, node => node.type === 'strong')[0]), 'Solid');
  assert.equal(text(find(visuals.BackgroundPreview({ theme: { bgStyle: 'image' } }), node => node.type === 'small')[0]), 'No picture yet');
  const theme = { ...legacyTheme, bgColor: '#101114', accentColor: '#E9B86B', buttonStyle: 'outline', buttonShape: 'pill' };
  const sample = visuals.ButtonSample({ theme, scope: appearanceScope(legacyTheme) });
  const button = find(sample, node => node.props?.className === 'studio-inspector-samplebtn')[0];
  assert.equal(button.props.style.borderRadius, '999px');
  assert.equal(button.props.style.backgroundColor, 'transparent');
  assert.deepEqual(plain(find(sample, node => node.type === 'small').map(text)), ['Pill corners']);
  const frameTheme = getTemplateDefinition('frame').themeConfig;
  const quiet = visuals.ButtonSample({ theme: frameTheme, scope: appearanceScope(frameTheme, { blocks: [{ type: 'link' }] }) });
  assert.equal(find(quiet, node => node.props?.className === 'studio-inspector-samplebtn').length, 0, 'a template that styles its own links shows a note instead');
  assert.match(text(find(quiet, node => node.type === 'p')[0]), /This template styles ordinary links itself\. Featured links and sign-up forms use these colours\./);
  assert.equal(find(quiet, node => node.type === 'button').length, 0, 'no action without a way to reach the colour');
  const withAction = studioExpand(visuals.ButtonSample({ theme: { ...frameTheme, buttonColor: undefined }, scope: appearanceScope(frameTheme, { blocks: [{ type: 'link' }] }), onOpenColour() {} }), ['ButtonColourRow']);
  const row = find(withAction, node => node.type === 'button')[0];
  assert.equal(find(row, node => node.type === 'span').map(text).join(''), 'Button colour', 'a swatch row, not a text button');
  assert.equal(text(find(row, node => node.type === 'small')[0]), 'Template default', 'an unset colour says the template supplies it');
  assert.equal(find(row, node => node.type === 'i')[0].props['data-empty'], 'true');
  let opened = 0;
  const set = studioExpand(visuals.ButtonSample({ theme: { ...frameTheme, buttonColor: '#AA3355' }, scope: appearanceScope(frameTheme, { blocks: [{ type: 'link' }] }), onOpenColour() { opened += 1; } }), ['ButtonColourRow']);
  const setRow = find(set, node => node.type === 'button')[0];
  assert.equal(text(find(setRow, node => node.type === 'small')[0]), '#aa3355');
  assert.equal(find(setRow, node => node.type === 'i')[0].props.style.background, '#AA3355');
  setRow.props.onClick();
  assert.equal(opened, 1, 'the swatch opens the Button colour popover');
});

test('Design renders the inspector with only the template card in its Template slot, inside the locking fieldset', () => {
  const { AppearancePanel } = loadTs('src/components/studio/AppearancePanel.tsx', { __globals: globals });
  const props = { profile: { id: 'mine', themeConfig: getTemplateDefinition('canvas').themeConfig, blocks: [] }, entry: 'styles', tryingTemplateId: null, appearanceLocked: true, canUndoTheme: false, onEntryChange() {}, onTryTemplate() {}, applyTheme() {}, applyAppearance() {}, undoTheme() {}, beginAppearanceEdit() {}, endAppearanceEdit() {} };
  const tree = AppearancePanel(props);
  const fields = find(tree, node => node.props?.className === 'studio-appearance-fields')[0];
  assert.equal(fields.props.disabled, true);
  const inspector = find(fields, node => node.type?.name === 'InspectorPanel')[0];
  assert.ok(inspector, 'the inspector replaces the accordion list');
  assert.equal(find(tree, node => node.type?.name === 'StylesPanel').length, 0);
  const slot = find(inspector.props.styleSlot, node => ['StyleTemplateCard', 'QuickStyle'].includes(node.type?.name)).map(node => node.type.name);
  assert.deepEqual(plain(slot), ['StyleTemplateCard'], 'palettes and pairings live in Colour and Type, so there is no Quick style duplicate');
  assert.equal(inspector.props.layoutControls, undefined, 'shop controls only appear with commerce on');
  const shop = find(AppearancePanel({ ...props, commerceEnabled: true, onLayoutChange() {} }), node => node.type?.name === 'InspectorPanel')[0];
  assert.deepEqual(plain(find(shop.props.layoutControls, node => ['CustomLayoutControls', 'ShopDisplayControls'].includes(node.type?.name)).map(node => node.type.name)), ['CustomLayoutControls'], 'shop display waits for a product link');
  const stocked = { ...props, profile: { ...props.profile, blocks: [{ id: 'mug', type: 'link', metadata: { product: { name: 'Mug' } } }] }, commerceEnabled: true, onLayoutChange() {} };
  const withProducts = find(AppearancePanel(stocked), node => node.type?.name === 'InspectorPanel')[0];
  assert.deepEqual(plain(find(withProducts.props.layoutControls, node => ['CustomLayoutControls', 'ShopDisplayControls'].includes(node.type?.name)).map(node => node.type.name)), ['CustomLayoutControls', 'ShopDisplayControls']);
  assert.equal(find(inspector.props.readabilitySlot, node => node.props?.id === 'studio-appearance-status').length, 1, 'the readability note stays, now handed to the Colour section');
  assert.equal(find(tree, node => node.props?.id === 'studio-appearance-status').length, 0, 'and is no longer a block under the whole panel');
});

test('the inspector styles load before the workspace sheet and keep Studio button selectors low in specificity', () => {
  const page = fs.readFileSync('src/app/studio/page.tsx', 'utf8');
  const imports = [...page.matchAll(/import '(@\/components\/studio\/[^']+\.css)';/g)].map(match => match[1]);
  assert.equal(imports.at(-1), '@/components/studio/studio-workspace.css', 'studio-workspace.css stays the last stylesheet');
  const panel = fs.readFileSync('src/components/studio/inspector/InspectorPanel.tsx', 'utf8');
  assert.match(panel, /import '\.\/inspector\.css';/);
  assert.match(page, /<InspectorFocusProvider onOpenDesign=\{\(\) => \{[^]*?setTab\('Appearance'\)[^]*?\}\}><main/);
  const css = fs.readFileSync('src/components/studio/inspector/inspector.css', 'utf8');
  for (const rule of css.replace(/\/\*[^]*?\*\//g, '').match(/[^{}]+\{/g) ?? []) {
    if (/\bbutton\b|inspector-chip\b/.test(rule) && !/@media|@keyframes/.test(rule)) assert.match(rule.trim(), /^\.studio-shell /, rule);
  }
  const smooth = css.indexOf('scroll-behavior:smooth');
  assert.ok(smooth > css.lastIndexOf('@media(prefers-reduced-motion:no-preference)', smooth), 'smooth chip scrolling is opt-in for people who allow motion');
});
