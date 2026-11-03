const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const React = require('react');
const { loadTs } = require('./helpers.cjs');
const { studioElements: find } = require('./studio-hook-harness.cjs');

const globals = { structuredClone };
const options = loadTs('src/lib/studio/layoutOptions.ts', { __globals: globals });
const { getTemplateDefinition } = loadTs('src/lib/templates/model.ts', { __globals: globals });
const { appearanceScope } = loadTs('src/lib/studio/appearanceScope.ts', { __globals: globals });
const { validateTheme } = loadTs('src/lib/validation/theme.ts', { __globals: globals });
const registry = loadTs('src/lib/studio/styleRegistry.ts');
const pickers = loadTs('src/components/studio/inspector/LayoutPickers.tsx', { __globals: globals });
const sliders = loadTs('src/components/studio/inspector/LayoutSliders.tsx', { __globals: globals });
const thumbs = loadTs('src/components/studio/inspector/LayoutThumbs.tsx');
const visuals = loadTs('src/components/studio/inspector/InspectorVisuals.tsx', { __globals: globals });

const plain = value => JSON.parse(JSON.stringify(value));
const text = node => React.Children.toArray(node.props.children).join('');
const legacy = { themePresetId: 'template-canvas' };
const legacyScope = appearanceScope(legacy);
const plainTheme = { themePresetId: 'flought-light' };
const updatedTheme = getTemplateDefinition('gather').themeConfig;
const updatedScope = appearanceScope(updatedTheme, { blocks: [{ type: 'link' }], avatarUrl: '' });

test('the pickers offer only values the theme validator accepts, and name the ones the engine lacks', () => {
  const header = options.headerStyleOptions(false).map(option => option.value);
  assert.deepEqual(plain(header), ['classic', 'hero', 'banner']);
  assert.deepEqual(plain(options.ALIGNMENT_OPTIONS.map(option => option.value)), ['centered', 'left-aligned', 'card']);
  for (const value of header) assert.equal(validateTheme({ headerLayout: value }).headerLayout, value);
  for (const option of options.ALIGNMENT_OPTIONS) assert.equal(validateTheme({ profileLayout: option.value }).profileLayout, option.value);
  // There is no split header: the validator rejects it, so it must never be offered.
  assert.throws(() => validateTheme({ headerLayout: 'split' }), /unsupported option/);
  assert.equal(options.headerStyleOptions(true)[0].label, 'No cover image');
  assert.equal(options.headerStyleOptions(false)[0].label, 'Avatar on top');
  const picks = options.arrangementPicks(legacy).map(pick => pick.value);
  assert.deepEqual(plain(picks), ['stack', 'grid', 'editorial', 'directory', 'agenda']);
  for (const value of picks) assert.equal(validateTheme({ contentLayout: value }).contentLayout, value);
});

test('an updated template only offers the arrangements it can keep, and a saved plain-row layout stays visible', () => {
  const frame = getTemplateDefinition('frame').themeConfig;
  assert.deepEqual(plain(options.arrangementPicks(frame).map(pick => pick.value)), ['stack', 'grid', 'editorial']);
  const withPlain = options.arrangementPicks({ ...frame, contentLayout: 'directory' });
  const last = withPlain.at(-1);
  assert.equal(last.value, 'directory');
  assert.equal(last.plain, true);
  assert.equal(options.arrangementPicks(frame).some(pick => pick.designed), true, 'the template own arrangement is marked');
});

test('the header resolves the same cover the controls always did, and says so when there is none', () => {
  const none = options.resolveHeader({ headerLayout: 'hero' }, '');
  assert.deepEqual(plain(none), { header: 'hero', cover: '', hasCover: false });
  assert.equal(options.coverHint(none), 'Add a cover photo to see this.');
  assert.equal(options.shownHeader(none), 'classic');
  const fromPhoto = options.resolveHeader({ headerLayout: 'banner' }, 'https://example.com/me.webp');
  assert.equal(fromPhoto.hasCover, true, 'an older page falls back to the profile photo');
  assert.equal(options.coverHint(fromPhoto), null);
  const cleared = options.resolveHeader({ headerLayout: 'hero', coverImageUrl: '', bgImageUrl: 'https://example.com/bg.webp' }, 'https://example.com/me.webp');
  assert.equal(cleared.hasCover, false, 'an empty cover url clears the cover, it does not fall back');
  assert.equal(options.coverHint(options.resolveHeader({ headerLayout: 'classic' }, '')), null, 'a plain header needs no cover');
  assert.equal(options.resolveHeader({}, '', 'editorial').header, 'hero', 'the editorial archetype defaults to a cover');
});

test('the header summary names the chosen cover and says when its photo is missing', () => {
  const updated = { ...updatedScope };
  assert.equal(options.headerSummary({ headerLayout: 'hero', profileLayout: 'left-aligned' }, legacyScope, ''), 'Large cover (add a photo to see it) · Left aligned');
  assert.equal(options.headerSummary({ headerLayout: 'hero', coverImageUrl: 'https://example.com/c.webp' }, legacyScope, ''), 'Large cover · Centered');
  assert.equal(options.headerSummary({ headerLayout: 'classic' }, updated, ''), 'No cover image · Centered');
  assert.equal(options.headerSummary({}, legacyScope, ''), 'Avatar on top · Centered');
});

test('going back to the default arrangement is offered only when it would change something, and can clear the key', () => {
  assert.equal(options.canReturnToDefaultArrangement(plainTheme), false, 'an unset arrangement already is the default');
  const chosen = { ...plainTheme, contentLayout: 'grid' };
  assert.equal(options.canReturnToDefaultArrangement(chosen), true);
  const back = options.defaultArrangementTheme(chosen);
  assert.equal(back.contentLayout, undefined, 'the older look has no contentLayout at all');
  assert.equal(back.themePresetId, 'flought-light');
  assert.equal(options.canReturnToDefaultArrangement(back), false);
  // A template page returns to the template's own arrangement instead (the older Canvas look is a grid).
  assert.equal(options.defaultArrangementTheme({ ...legacy, contentLayout: 'stack' }).contentLayout, 'grid');
  assert.equal(options.canReturnToDefaultArrangement({ ...legacy, contentLayout: 'grid' }), false);
});

test('radio navigation wraps and ignores other keys', () => {
  const next = options.nextRadioIndex;
  assert.equal(next('ArrowRight', 2, 3), 0);
  assert.equal(next('ArrowDown', 0, 3), 1);
  assert.equal(next('ArrowLeft', 0, 3), 2);
  assert.equal(next('ArrowUp', 2, 3), 1);
  assert.equal(next('Home', 2, 5), 0);
  assert.equal(next('End', 0, 5), 4);
  assert.equal(next('a', 0, 3), null);
  assert.equal(next('ArrowRight', -1, 3), null, 'a key from outside the tiles does nothing');
  assert.equal(next('ArrowRight', 0, 0), null);
});

test('the slider stops are the real field values, in order from small to large', () => {
  assert.deepEqual(plain(options.RADIUS_STOPS.map(stop => stop.value)), ['square', 'rounded-lg', 'rounded', 'pill']);
  assert.deepEqual(plain(options.SPACING_STOPS.map(stop => stop.value)), ['compact', 'comfortable']);
  assert.deepEqual(plain(options.SHADOW_STOPS.map(stop => stop.value)), ['fill', 'soft-shadow', 'hard-shadow']);
  for (const stop of options.RADIUS_STOPS) assert.equal(validateTheme({ buttonShape: stop.value }).buttonShape, stop.value);
  for (const stop of options.SPACING_STOPS) assert.equal(validateTheme({ density: stop.value }).density, stop.value);
  for (const stop of options.SHADOW_STOPS) assert.equal(validateTheme({ buttonStyle: stop.value }).buttonStyle, stop.value);
  const pixels = options.RADIUS_STOPS.map(stop => stop.px);
  assert.deepEqual(plain(pixels), [...pixels].sort((a, b) => a - b), 'radius grows along the slider');
  assert.equal(options.stopIndex(options.RADIUS_STOPS, undefined, 'rounded'), 2, 'an unset value reads as the field default');
  assert.equal(options.stopIndex(options.RADIUS_STOPS, 'pill', 'rounded'), 3);
  assert.equal(options.stopIndex(options.SHADOW_STOPS, 'outline', 'fill'), 0, 'a value with no stop falls back instead of throwing');
  assert.equal(options.stopAt(options.SPACING_STOPS, 9).value, 'comfortable');
  assert.equal(options.stopAt(options.SPACING_STOPS, -3).value, 'compact');
});

test('corner and shadow availability follows the Buttons rules and says why', () => {
  assert.equal(options.cornerUnavailable(legacyScope), null);
  assert.equal(options.cornerUnavailable(updatedScope), registry.STYLE_REASONS.buttons);
  assert.equal(options.shadowUnavailable({ buttonStyle: 'fill' }, legacyScope), null);
  assert.equal(options.shadowUnavailable({}, legacyScope), null);
  assert.equal(options.shadowUnavailable({ buttonStyle: 'soft-shadow' }, legacyScope), null);
  assert.equal(options.shadowUnavailable({ buttonStyle: 'outline' }, legacyScope), options.OUTLINE_SHADOW_HINT);
  assert.equal(options.shadowUnavailable({ buttonStyle: 'glass' }, legacyScope), options.OUTLINE_SHADOW_HINT);
  assert.equal(options.shadowUnavailable({ buttonStyle: 'fill' }, updatedScope), registry.STYLE_REASONS.buttons);
});

test('shop display needs a product link, and the registry says so only when the page is known to have none', () => {
  assert.equal(options.hasProductBlocks(undefined), false);
  assert.equal(options.hasProductBlocks([]), false);
  assert.equal(options.hasProductBlocks([{ metadata: { price: '5' } }, { }]), false);
  assert.equal(options.hasProductBlocks([{ metadata: { product: { name: 'Mug' } } }]), true);
  const view = registry.styleSetting('layout-shop-view');
  assert.equal(registry.settingAvailability(view, legacyScope, legacy, { canHideBadge: true }), true, 'unknown keeps the control');
  assert.equal(registry.settingAvailability(view, legacyScope, legacy, { canHideBadge: true, hasProducts: true }), true);
  assert.equal(registry.settingAvailability(view, legacyScope, legacy, { canHideBadge: true, hasProducts: false }), registry.STYLE_REASONS.noProducts);
  for (const id of ['layout-shop-view', 'layout-shop-images', 'layout-shop-density']) {
    assert.equal(registry.isStyleVisible(id, 'layout', true, legacyScope, legacy, { canHideBadge: true, hasProducts: false }), false, id);
  }
  assert.equal(registry.styleSetting('layout-spacing').depth, 'essential', 'the spacing slider shows without opening more options');
  assert.deepEqual(plain(registry.groupResetKeys('layout').sort()), ['catalogDensity', 'catalogImageMode', 'contentLayout', 'contentWidth', 'density', 'productView'], 'a layout reset still restores the same keys');
});

const radios = tree => find(tree, node => node.props?.role === 'radio');

function picker(props) {
  return pickers.ThumbPicker({ label: 'Header style', value: 'hero', onPick() {}, tiles: [
    { value: 'classic', label: 'Avatar on top', hint: 'a', art: null }, { value: 'hero', label: 'Large cover', hint: 'b', art: null, tag: 'Designed for this template' }, { value: 'banner', label: 'Slim cover', hint: 'c', art: null },
  ], ...props });
}

test('a thumbnail picker is a labelled radio group with one tab stop and visible names', () => {
  const tree = picker();
  const group = find(tree, node => node.props?.role === 'radiogroup')[0];
  assert.ok(group.props['aria-labelledby'], 'the group is named by its visible heading');
  assert.equal(find(tree, node => node.props?.id === group.props['aria-labelledby'])[0].props.children, 'Header style');
  const tiles = radios(tree);
  assert.deepEqual(tiles.map(tile => tile.props['aria-checked']), [false, true, false]);
  assert.deepEqual(tiles.map(tile => tile.props.tabIndex), [-1, 0, -1], 'only the chosen tile is tabbable');
  assert.ok(tiles.every(tile => tile.type === 'button' && tile.props.type === 'button'));
  assert.deepEqual(plain(tiles.map(tile => text(find(tile, node => node.type === 'strong')[0]))), ['Avatar on top', 'Large cover', 'Slim cover']);
  assert.equal(text(find(tiles[1], node => node.props?.className === 'studio-pick-tag')[0]), 'Designed for this template');
  assert.equal(tiles[1].props['aria-describedby'], 'studio-pick-tag-header-style-hero', 'a remaining tag is still read as the radio description');
  assert.equal(tiles[0].props['aria-describedby'], undefined);
  assert.deepEqual(radios(picker({ value: 'unknown' })).map(tile => tile.props.tabIndex), [0, -1, -1], 'with no match the first tile stays reachable');
  assert.doesNotThrow(() => pickers.ThumbPicker({ label: 'Empty', tiles: [], value: 'x' }), 'defaults render');
});

test('picking a tile selects once, and arrow keys select and focus the neighbour', () => {
  const picked = [];
  const focused = [];
  const tree = picker({ onPick: value => picked.push(value) });
  const tiles = radios(tree);
  tiles[0].props.onClick();
  tiles[1].props.onClick();
  assert.deepEqual(picked, ['classic'], 'choosing the current tile is not a change');
  const group = find(tree, node => node.props?.role === 'radiogroup')[0];
  const dom = [0, 1, 2].map(index => ({ dataset: { value: ['classic', 'hero', 'banner'][index] }, focus: () => focused.push(index) }));
  const key = (name, from) => {
    let prevented = false;
    group.props.onKeyDown({ key: name, target: dom[from], preventDefault: () => { prevented = true; }, currentTarget: { querySelectorAll: () => dom } });
    return prevented;
  };
  assert.equal(key('ArrowRight', 1), true);
  assert.equal(key('ArrowLeft', 1), true);
  assert.equal(key('End', 1), true);
  assert.equal(key('Tab', 1), false, 'other keys are left alone');
  assert.deepEqual(picked, ['classic', 'banner', 'classic', 'banner']);
  assert.deepEqual(focused, [2, 0, 2], 'focus follows the choice');
});

test('the header pickers write headerLayout and profileLayout through the one change path and explain a missing cover', () => {
  const patches = [];
  const render = (theme, scope = legacyScope, avatarUrl = '') => pickers.HeaderPickers({ theme, scope, avatarUrl, onChange: patch => patches.push(patch) });
  const tree = render({ headerLayout: 'hero', profileLayout: 'left-aligned' });
  const slots = find(tree, node => node.props?.['data-style-id']).map(node => node.props['data-style-id']);
  assert.deepEqual(slots, ['header-style', 'header-alignment'], 'search still finds both by their registry ids');
  const groups = find(tree, node => node.type === pickers.ThumbPicker).map(node => node.props);
  assert.deepEqual(plain(groups.map(group => group.label)), ['Header style', 'Alignment']);
  assert.equal(groups[0].value, 'hero');
  assert.equal(groups[1].value, 'left-aligned');
  groups[0].onPick('banner');
  groups[1].onPick('card');
  assert.deepEqual(plain(patches), [{ headerLayout: 'banner' }, { profileLayout: 'card' }]);
  const hintNode = find(tree, node => node.props?.id === 'studio-header-cover-hint')[0];
  assert.equal(text(hintNode), 'Add a cover photo to see this.');
  assert.equal(hintNode.props.role, 'status');
  assert.equal(groups[0].describedBy, 'studio-header-cover-hint');
  assert.deepEqual(plain(groups[0].tiles.map(tile => tile.tag ?? null)), [null, null, null], 'no tile says Pending or Needs a cover image');
  // A page with a cover has no hint, and a plain header never asks for one.
  const covered = render({ headerLayout: 'hero', coverImageUrl: 'https://example.com/c.webp' });
  assert.equal(find(covered, node => node.props?.id === 'studio-header-cover-hint').length, 0);
  assert.equal(find(render({ headerLayout: 'classic' }), node => node.props?.id === 'studio-header-cover-hint').length, 0);
  assert.equal(find(render({ headerLayout: 'hero', coverImageUrl: '' }), node => node.props?.id === 'studio-header-cover-hint').length, 1, 'a cleared cover is a missing cover');
  assert.equal(find(pickers.HeaderPickers({ theme: legacy, scope: legacyScope, visible: id => id === 'header-style', onChange() {} }), node => node.props?.['data-style-id']).length, 1, 'a hidden control is left out');
  const updatedGroups = find(render({ headerLayout: 'classic' }, updatedScope), node => node.type === pickers.ThumbPicker).map(node => node.props.label);
  assert.equal(updatedGroups[0], 'Cover photo');
});

test('the arrangement picker uses contentLayout, offers a way back to the default, and keeps the wide-screen hint honest', () => {
  const patches = [];
  const applied = [];
  const render = theme => pickers.ArrangementPicker({ theme, onChange: patch => patches.push(patch), applyTheme: next => applied.push(next) });
  const fresh = render(plainTheme);
  const group = find(fresh, node => node.type === pickers.ThumbPicker)[0].props;
  assert.equal(group.label, 'How your items are arranged');
  assert.equal(group.value, 'stack', 'an unset arrangement reads as the single column it renders as');
  group.onPick('agenda');
  assert.deepEqual(plain(patches), [{ contentLayout: 'agenda' }]);
  assert.equal(find(fresh, node => node.props?.className === 'studio-pick-default').length, 0, 'nothing to go back to');
  const chosen = render({ ...plainTheme, contentLayout: 'grid', contentWidth: 'comfortable' });
  const back = find(chosen, node => node.props?.className === 'studio-pick-default')[0];
  assert.match(text(back), /template/i);
  back.props.onClick();
  assert.equal(applied.length, 1);
  assert.equal(applied[0].contentLayout, undefined);
  assert.equal(applied[0].themePresetId, 'flought-light');
  // The wide hint is one sentence per screen: the Wide toggle exists only from 760px, and the phone sentence names no control.
  const hint = find(chosen, node => node.props?.className === 'studio-hint studio-pick-hint')[0];
  const spans = find(hint, node => node.type === 'span');
  assert.match(text(spans[0]), /Switch the preview to Wide/);
  assert.doesNotMatch(text(spans[1]), /Switch|toggle|preview/i);
  assert.equal(find(render({ ...plainTheme, contentLayout: 'directory' }), node => node.props?.className === 'studio-hint studio-pick-hint').length, 0, 'no hint when nothing needs a wide screen');
  assert.equal(find(pickers.ArrangementPicker({ theme: plainTheme, visible: () => false, onChange() {}, applyTheme() {} }), () => true).length, 0, 'hidden by the panel');
});

function slider(props) {
  return sliders.SteppedSlider({ id: 's', label: 'Spacing', stops: options.SPACING_STOPS, value: 'comfortable', fallback: 'comfortable', onPick() {}, sample: () => null, ...props });
}

test('a stepped slider is a native range over stop indexes with a live value, spoken text and labelled stops', () => {
  const tree = slider({ value: 'compact' });
  const input = find(tree, node => node.type === 'input')[0].props;
  assert.deepEqual(plain({ type: input.type, min: input.min, max: input.max, step: input.step, value: input.value }), { type: 'range', min: 0, max: 1, step: 1, value: 0 });
  assert.equal(input['aria-valuetext'], 'Tight');
  assert.equal(find(tree, node => node.type === 'label')[0].props.htmlFor, 's');
  assert.equal(text(find(tree, node => node.type === 'output')[0]), 'Tight', 'the live value is written out');
  assert.deepEqual(plain(find(tree, node => node.type === 'li').map(text)), ['Tight', 'Comfortable']);
  assert.equal(find(tree, node => node.type === 'li').filter(node => node.props['data-active']).length, 1);
  assert.equal(input.disabled, false);
});

test('moving the slider picks real values only once, and brackets a gesture so a drag is one undo step', () => {
  const picked = [];
  const events = [];
  const radius = sliders.SteppedSlider({ id: 'r', label: 'Corner radius', stops: options.RADIUS_STOPS, value: 'rounded', fallback: 'rounded', sample: () => null,
    onPick: value => picked.push(value), beginAppearanceEdit: () => events.push('begin'), endAppearanceEdit: () => events.push('end') });
  const input = find(radius, node => node.type === 'input')[0].props;
  assert.equal(input.max, 3);
  input.onPointerDown();
  input.onChange({ target: { value: '3' } });
  input.onChange({ target: { value: '2' } });
  input.onChange({ target: { value: '0' } });
  input.onPointerUp();
  assert.deepEqual(picked, ['pill', 'square'], 'staying on the current stop is not a change');
  assert.deepEqual(events, ['begin', 'end']);
  for (const name of ['onPointerDown', 'onKeyDown']) assert.equal(input[name], input.onPointerDown, `${name} begins`);
  for (const name of ['onPointerUp', 'onPointerCancel', 'onKeyUp', 'onBlur']) assert.equal(input[name], input.onPointerUp, `${name} ends`);
  assert.doesNotThrow(() => slider({}), 'gestures are optional');
  assert.equal(find(slider({ value: 'outline', stops: options.SHADOW_STOPS, fallback: 'fill' }), node => node.type === 'input')[0].props.value, 0);
});

test('an unavailable slider is disabled and points at its reason', () => {
  const tree = slider({ unavailable: 'Nope' });
  const input = find(tree, node => node.type === 'input')[0].props;
  assert.equal(input.disabled, true);
  assert.equal(find(tree, node => node.props?.id === input['aria-describedby'])[0].props.children, 'Nope');
});

test('the page layout controls map width, spacing, corners and shadow onto the real theme fields', () => {
  const patches = [];
  const tree = sliders.PageLayoutControls({ theme: { ...legacy, buttonShape: 'pill', buttonStyle: 'soft-shadow', density: 'compact' }, scope: legacyScope, onChange: patch => patches.push(patch) });
  const all = find(tree, node => node.type === sliders.SteppedSlider);
  assert.deepEqual(plain(all.map(node => node.props.label)), ['Spacing between items', 'Corner radius', 'Button shadow']);
  assert.deepEqual(plain(all.map(node => node.props.value)), ['compact', 'pill', 'soft-shadow']);
  all[0].props.onPick('comfortable');
  all[1].props.onPick('square');
  all[2].props.onPick('hard-shadow');
  assert.deepEqual(plain(patches), [{ density: 'comfortable' }, { buttonShape: 'square' }, { buttonStyle: 'hard-shadow' }]);
  const width = find(tree, node => node.props?.label === 'Page width')[0];
  width.props.onChange('wide');
  assert.deepEqual(plain(patches.at(-1)), { contentWidth: 'wide' });
  // Samples are drawn from the same stop the thumb is on.
  assert.doesNotThrow(() => all.forEach(node => node.props.sample(node.props.stops[0])));
  const bars = all[0].props.sample({ value: 'compact' });
  assert.equal(bars.props.gap, 3);
  assert.equal(all[1].props.sample({ value: 'pill' }).props.patch.buttonShape, 'pill');
});

test('on a template that styles its own links the corner and shadow sliders give way to one note', () => {
  const tree = sliders.PageLayoutControls({ theme: updatedTheme, scope: updatedScope, onChange() {} });
  const labels = find(tree, node => node.type === sliders.SteppedSlider).map(node => node.props.label);
  assert.deepEqual(plain(labels), ['Spacing between items']);
  assert.match(text(find(tree, node => node.props?.className === 'studio-hint')[0]), /styles ordinary links/);
  const outlined = sliders.PageLayoutControls({ theme: { ...legacy, buttonStyle: 'outline' }, scope: legacyScope, onChange() {} });
  const shadow = find(outlined, node => node.type === sliders.SteppedSlider).find(node => node.props.label === 'Button shadow');
  assert.equal(shadow.props.unavailable, options.OUTLINE_SHADOW_HINT);
  const hidden = sliders.PageLayoutControls({ theme: legacy, scope: legacyScope, visible: () => false, onChange() {} });
  assert.deepEqual(plain(find(hidden, node => node.type === sliders.SteppedSlider).map(node => node.props.label)), ['Corner radius', 'Button shadow'], 'width and spacing follow the panel, shape follows the Buttons rules');
});

test('every thumbnail shares one frame so neighbouring tiles line up', () => {
  const boxes = [
    ...['classic', 'hero', 'banner'].flatMap(style => ['centered', 'left-aligned', 'card'].map(align => thumbs.HeaderArt({ style, align }))),
    ...['stack', 'grid', 'editorial', 'directory', 'agenda'].map(layout => thumbs.ArrangementArt({ layout })),
  ].map(art => art.props.viewBox);
  assert.deepEqual([...new Set(boxes)], ['0 0 64 48']);
  const art = thumbs.HeaderArt({ style: 'hero', align: 'left-aligned' });
  assert.equal(art.props['aria-hidden'], 'true');
  assert.equal(art.props.focusable, 'false');
  assert.doesNotThrow(() => thumbs.HeaderArt({}));
  assert.doesNotThrow(() => thumbs.ArrangementArt({}));
});

test('the group bodies use the pickers and sliders, and keep every other header and layout control', () => {
  const bodies = loadTs('src/components/studio/StyleGroupBodies.tsx', { __globals: globals, './ImageUpload': { ImageUpload: () => null } });
  const props = { profile: { id: 'p', themeConfig: legacy, blocks: [], avatarUrl: 'https://example.com/me.webp' }, scope: legacyScope, visible: () => true, applyTheme() {}, beginAppearanceEdit() {}, endAppearanceEdit() {} };
  const header = bodies.GroupBody({ ...props, group: 'header' });
  const headerElements = find(header, node => typeof node.type === 'function').map(node => node.type.name);
  assert.deepEqual(plain(headerElements), ['HeaderPickers', 'HeaderControls']);
  const hc = find(header, node => node.type?.name === 'HeaderControls')[0].props;
  assert.equal(hc.visible('header-style'), false, 'the old select is replaced');
  assert.equal(hc.visible('header-alignment'), false);
  assert.equal(hc.visible('header-cover'), true, 'the cover upload and the rest stay');
  const controls = loadTs('src/components/studio/ThemeControls.tsx', { './ImageUpload': { ImageUpload: () => null } });
  const rest = controls.HeaderControls({ theme: legacy, onChange() {}, visible: hc.visible, avatarUrl: 'x' });
  const ids = find(rest, node => node.props?.['data-style-id']).map(node => node.props['data-style-id']);
  assert.ok(ids.includes('header-cover') && ids.includes('header-logo') && ids.includes('header-show-name'));
  assert.ok(!ids.includes('header-style') && !ids.includes('header-alignment'));
  const layout = bodies.GroupBody({ ...props, group: 'layout', layoutControls: React.createElement('section', { id: 'custom' }) });
  assert.deepEqual(plain(find(layout, node => typeof node.type === 'function' || node.props?.id === 'custom').map(node => node.type.name || node.props.id)), ['custom', 'ArrangementPicker', 'PageLayoutControls']);
  const custom = bodies.GroupBody({ ...props, group: 'layout', profile: { ...props.profile, pageLayout: { enabled: true } } });
  assert.equal(find(custom, node => typeof node.type === 'function').length, 0, 'a freeform page keeps its own spacing controls');
});

test('the layout styles keep Studio button selectors specific enough and load only with the Layout section', () => {
  const css = fs.readFileSync('src/components/studio/inspector/inspector-layout.css', 'utf8').replace(/\/\*[^]*?\*\//g, '');
  for (const rule of css.match(/[^{}]+\{/g) ?? []) {
    if (/\bbutton\b/.test(rule) && !/@media|@keyframes/.test(rule)) assert.match(rule.trim(), /^\.studio-shell /, rule);
  }
  assert.match(css, /@media\(min-width:760px\)\{:where\(\.studio-pick-wide\)\{display:inline\}/, 'the Wide hint appears only where the Wide toggle exists');
  const pickersSource = fs.readFileSync('src/components/studio/inspector/LayoutPickers.tsx', 'utf8');
  assert.match(pickersSource, /import '\.\/inspector-layout\.css';/);
});

test('the layout schematics take their colours from the page, and stay readable on a dark one', () => {
  const dark = thumbs.thumbPalette({ bgColor: '#0f1115', titleColor: '#eceae4', accentColor: '#c8ff5a' });
  assert.deepEqual(plain(dark), { '--thumb-bg': '#0f1115', '--thumb-ink': '#eceae4', '--thumb-accent': '#c8ff5a' });
  const clash = thumbs.thumbPalette({ bgColor: '#0f1115', titleColor: '#14161a', accentColor: '#0f1116' });
  assert.equal(clash['--thumb-ink'], '#f4f4ef', 'ink that would vanish on the background is replaced by a readable one');
  assert.equal(clash['--thumb-accent'], clash['--thumb-ink'], 'an accent that vanishes falls back to the ink');
  assert.equal(thumbs.thumbPalette({})['--thumb-bg'], '#ffffff', 'a page with no colours draws on white');
  assert.equal(thumbs.mixHex('#000000', '#ffffff', 0.5), '#808080');
  assert.equal(thumbs.mixHex('#123456', 'red', 0.5), '#123456', 'anything but six-digit hex is left alone');
  const art = thumbs.HeaderArt({ style: 'hero', align: 'centered', palette: dark });
  assert.equal(art.props.style['--thumb-bg'], '#0f1115');
});

test('a cover style with no cover image stays a normal choice and offers one action that adds the cover', () => {
  const render = (theme, onAddCover) => pickers.HeaderPickers({ theme, scope: legacyScope, onChange() {}, onAddCover });
  const tiles = theme => find(render(theme), node => node.type === pickers.ThumbPicker)[0].props.tiles;
  assert.ok(tiles({ headerLayout: 'hero' }).every(tile => !tile.tag && !tile.inactive), 'no Pending, no Needs a cover image, no dashed state');
  const radio = find(pickers.ThumbPicker({ label: 'Header', value: 'hero', onPick() {}, tiles: tiles({ headerLayout: 'hero' }) }), node => node.props?.role === 'radio');
  assert.ok(radio.every(node => node.props['data-inactive'] === undefined && node.props['aria-describedby'] === undefined));
  assert.deepEqual(plain(radio.map(node => node.props['aria-checked'])), [false, true, false], 'the chosen tile is still announced as checked');
  let added = 0;
  const action = find(render({ headerLayout: 'banner' }, () => { added += 1; }), node => node.props?.className === 'studio-pick-add')[0];
  assert.equal(text(action), 'Add a cover photo');
  assert.equal(action.type, 'button');
  action.props.onClick();
  assert.equal(added, 1, 'the button runs the add-cover action');
  assert.equal(find(render({ headerLayout: 'hero', coverImageUrl: 'https://example.com/c.webp' }), node => node.props?.className === 'studio-pick-add').length, 0, 'a page with a cover has nothing to ask for');
  assert.equal(find(render({ headerLayout: 'classic' }), node => node.props?.className === 'studio-pick-add').length, 0, 'a plain header has nothing to ask for');
  const css = fs.readFileSync('src/components/studio/inspector/inspector-layout.css', 'utf8');
  const shared = fs.readFileSync('src/components/studio/inspector/inspector.css', 'utf8');
  assert.match(shared, /--studio-btn-h:44px/, 'secondary buttons keep a 44px touch target');
  assert.match(shared, /\.studio-pick-add[^{]*\{[^}]*min-height:var\(--studio-btn-h\)/, 'and the add-cover action is one of them');
  assert.doesNotMatch(css, /data-inactive/);
});

test('the remaining design tags still reach assistive technology through aria-describedby', () => {
  const tiles = pickers.ThumbPicker({ label: 'How your items are arranged', value: 'stack', onPick() {}, tiles: [
    { value: 'stack', label: 'List', hint: 'a', art: null, tag: 'Designed for this template' }, { value: 'grid', label: 'Grid', hint: 'b', art: null },
  ] });
  const radios2 = find(tiles, node => node.props?.role === 'radio');
  assert.equal(radios2[0].props['aria-describedby'], 'studio-pick-tag-how-your-items-are-arranged-stack');
  assert.equal(find(tiles, node => node.props?.id === radios2[0].props['aria-describedby'])[0].props['aria-hidden'], 'true');
  assert.equal(radios2[1].props['aria-describedby'], undefined);
});

test('the Layout summary picture draws on the page palette and is dashed when the chosen cover has no image', () => {
  const darkTheme = { bgColor: '#0f1115', titleColor: '#eceae4', accentColor: '#c8ff5a', profileLayout: 'centered', contentLayout: 'grid' };
  const preview = (theme, avatarUrl = '') => visuals.LayoutPreview({ theme, scope: legacyScope, avatarUrl });
  const wrapper = preview({ ...darkTheme, headerLayout: 'hero' });
  assert.equal(wrapper.props['data-inactive'], 'true', 'a large cover with no cover image is chosen but not showing');
  const thumb = find(wrapper, node => node.type?.name === 'LayoutThumb')[0];
  assert.equal(thumb.props.headerLayout, 'classic', 'and the picture draws the plain header');
  const svg = visuals.LayoutThumb(thumb.props);
  assert.deepEqual(plain(svg.props.style), plain(thumbs.thumbPalette(darkTheme)), 'the svg carries the page background, ink and accent');
  assert.equal(svg.props.style['--thumb-bg'], '#0f1115');
  assert.equal(preview({ ...darkTheme, headerLayout: 'hero', coverImageUrl: 'https://example.com/c.webp' }).props['data-inactive'], undefined, 'a cover that exists is not dashed');
  assert.equal(preview({ ...darkTheme, headerLayout: 'classic' }).props['data-inactive'], undefined, 'the plain header is never dashed');
  assert.equal(visuals.LayoutThumb({}).props.style, undefined, 'without a theme the neutral set applies');
  const css = fs.readFileSync('src/components/studio/inspector/inspector.css', 'utf8');
  assert.match(css, /\.studio-inspector-layoutpreview\[data-inactive\] \.studio-thumb-frame\{[^}]*stroke-dasharray/);
});

test('two-stop sliders mark each stop with a tick position', () => {
  const tree = sliders.SteppedSlider({ id: 's', label: 'Spacing', stops: options.SPACING_STOPS, value: 'comfortable', fallback: 'comfortable', onPick() {}, sample: () => null });
  assert.equal(find(tree, node => node.props?.['data-stops'])[0].props['data-stops'], 2);
  assert.deepEqual(plain(find(tree, node => node.type === 'li').map(node => node.props.style['--stop'])), [0, 1]);
});

test('the background tiles follow the page palette, and picking Gradient keeps the tile and the page the same', () => {
  const { BackgroundControls, paletteGradient } = loadTs('src/components/studio/BackgroundControls.tsx', { __globals: globals, './ImageUpload': { ImageUpload: () => null } });
  const darkTheme = { bgColor: '#0f1115', titleColor: '#eceae4', accentColor: '#c8ff5a', bgStyle: 'solid' };
  assert.match(paletteGradient(darkTheme), /^linear-gradient\(135deg, #0f1115, #[0-9a-f]{6}\)$/);
  assert.ok(validateTheme({ bgGradient: paletteGradient(darkTheme) }).bgGradient, 'the blend is a gradient the validator accepts');
  const patches = [];
  const tree = BackgroundControls({ theme: darkTheme, onChange: patch => patches.push(patch), onOpenColors() {} });
  const tiles = find(tree, node => node.props?.['data-bg-type']);
  const art = type => find(tiles.find(node => node.props['data-bg-type'] === type), node => node.type === 'span' && String(node.props.className).includes('tile-art'))[0].props;
  assert.equal(art('gradient').style.background, paletteGradient(darkTheme), 'the Gradient tile is the palette blend, not a fixed navy');
  assert.equal(art('image').style['--thumb-bg'], '#0f1115', 'the Image placeholder is tinted from the page, not striped');
  tiles.find(node => node.props['data-bg-type'] === 'gradient').props.onClick();
  assert.equal(patches[0].bgGradient, paletteGradient(darkTheme));
  assert.match(JSON.stringify(tree), /Open Colours/);
});

test('Image and Blur without a picture stay selectable and lead to the upload, but arrow keys only choose', () => {
  const { BackgroundControls } = loadTs('src/components/studio/BackgroundControls.tsx', { __globals: globals, './ImageUpload': { ImageUpload: () => null } });
  const patches = [];
  let added = 0;
  const render = theme => BackgroundControls({ theme, onChange: patch => patches.push(patch), onAddImage: () => { added += 1; } });
  const tile = (tree, type) => find(tree, node => node.props?.['data-bg-type'] === type)[0];
  const bare = render({ bgColor: '#0f1115', bgStyle: 'solid' });
  assert.ok(find(bare, node => node.props?.role === 'radio').every(node => node.props.disabled === undefined && node.props['aria-disabled'] === undefined), 'no tile is disabled');
  tile(bare, 'image').props.onClick();
  tile(bare, 'blur').props.onClick();
  assert.deepEqual(patches.map(patch => patch.bgStyle), ['image', 'blur'], 'the choice is still made');
  assert.equal(added, 2, 'and the missing step is offered each time');
  tile(bare, 'gradient').props.onClick();
  tile(bare, 'solid').props.onClick();
  assert.equal(added, 2, 'tiles that need no picture do not move focus');
  // Already on Image with no picture: clicking the tile again still leads to the upload.
  const chosen = render({ bgStyle: 'image' });
  tile(chosen, 'image').props.onClick();
  assert.equal(added, 3);
  // With a picture there is nothing to add.
  const withImage = render({ bgStyle: 'solid', bgImageUrl: 'https://example.com/bg.webp' });
  tile(withImage, 'image').props.onClick();
  assert.equal(added, 3);
  assert.equal(tile(withImage, 'image').props.children[0].props['data-placeholder'], undefined);
  // Arrow keys choose and focus without taking focus away to the upload.
  const group = find(bare, node => node.props?.role === 'radiogroup')[0];
  const dom = ['solid', 'gradient', 'image', 'blur', 'mesh'].map(type => ({ dataset: { bgType: type }, focus() {} }));
  group.props.onKeyDown({ key: 'ArrowRight', target: dom[1], preventDefault() {}, currentTarget: { querySelectorAll: () => dom } });
  assert.equal(added, 3, 'keyboard navigation through Image does not jump to the upload');
});

test('the background type tiles are one tab stop and arrow keys choose and focus the neighbour', () => {
  const { BackgroundControls } = loadTs('src/components/studio/BackgroundControls.tsx', { __globals: globals, './ImageUpload': { ImageUpload: () => null } });
  const patches = [];
  const tree = BackgroundControls({ theme: { bgColor: '#0f1115', bgStyle: 'gradient', bgGradient: 'linear-gradient(135deg, #101114, #123c35)' }, onChange: patch => patches.push(patch) });
  const group = find(tree, node => node.props?.role === 'radiogroup')[0];
  const tiles = radios(group);
  assert.deepEqual(tiles.map(tile => tile.props.tabIndex), [-1, 0, -1, -1, -1], 'only the chosen tile is tabbable');
  const types = ['solid', 'gradient', 'image', 'blur', 'mesh'];
  const focused = [];
  const dom = types.map((type, index) => ({ dataset: { bgType: type }, focus: () => focused.push(index) }));
  const key = (name, from) => {
    let prevented = false;
    group.props.onKeyDown({ key: name, target: dom[from], preventDefault: () => { prevented = true; }, currentTarget: { querySelectorAll: () => dom } });
    return prevented;
  };
  assert.equal(key('ArrowRight', 1), true);
  assert.equal(key('ArrowLeft', 1), true);
  assert.equal(key('Tab', 1), false);
  assert.deepEqual(patches.map(patch => patch.bgStyle), ['image', 'solid']);
  assert.deepEqual(focused, [2, 0]);
  const fresh = find(BackgroundControls({ theme: {}, onChange() {} }), node => node.props?.role === 'radiogroup')[0];
  assert.deepEqual(radios(fresh).map(tile => tile.props.tabIndex), [0, -1, -1, -1, -1], 'a page with no style starts on Solid');
});
