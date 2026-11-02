const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness } = require('./studio-hook-harness.cjs');
const { TEMPLATES } = loadTs('src/lib/templates/catalog.ts');
const { getTemplateDefinition } = loadTs('src/lib/templates/model.ts', { __globals: { structuredClone } });
const { recommendedPalettes, recommendedFontPairs, currentTemplate } = loadTs('src/lib/studio/quickStyle.ts', { __globals: { structuredClone } });

function elements(tree, predicate) {
  if (!tree || typeof tree !== 'object') return [];
  return [...(predicate(tree) ? [tree] : []), ...React.Children.toArray(tree.props?.children).flatMap(child => elements(child, predicate))];
}
function hookState() {
  const slots = [];
  let index = 0;
  let effects = [];
  const hooks = { ...React, useState(initial) {
    const slot = index++;
    if (!(slot in slots)) slots[slot] = initial;
    return [slots[slot], value => { slots[slot] = value; }];
  }, useEffect(effect) { effects.push(effect); }, useRef: () => ({ current: null }) };
  return { hooks, render(callback) { index = 0; effects = []; const tree = callback(); effects.forEach(effect => effect()); return tree; } };
}

test('each template recommends three color palettes and font pairs that preserve unrelated appearance', () => {
  for (const template of TEMPLATES) {
    const theme = { ...getTemplateDefinition(template.id).themeConfig, bgStyle: 'image', bgImageUrl: 'https://example.com/background.webp', coverImageUrl: 'https://example.com/cover.webp', logoUrl: 'https://example.com/logo.webp', density: 'compact', buttonShape: 'pill' };
    const original = JSON.stringify(theme);
    const palettes = recommendedPalettes(template.id);
    const pairs = recommendedFontPairs(template.id);
    assert.equal(palettes.length, 3);
    assert.equal(pairs.length, 3);
    for (const { patch } of [...palettes, ...pairs]) {
      const next = { ...theme, ...patch };
      for (const key of ['bgStyle', 'bgImageUrl', 'coverImageUrl', 'logoUrl', 'density', 'buttonShape']) assert.equal(next[key], theme[key]);
    }
    for (const { patch } of pairs) assert.deepEqual(Object.keys(patch).sort(), ['fontFamily', 'titleFontFamily']);
    for (const { patch } of palettes) assert.ok(Object.keys(patch).every(key => /Color$/.test(key)));
    assert.equal(JSON.stringify(theme), original);
  }
});

test('current template remains identifiable after customization and preserves private image choices', () => {
  const theme = getTemplateDefinition('canvas').themeConfig;
  assert.equal(currentTemplate(theme).id, 'canvas');
  assert.equal(currentTemplate(theme).customized, false);
  assert.equal(currentTemplate({ ...theme, titleColor: '#123456' }).customized, true);
  assert.equal(currentTemplate({ ...theme, coverImageUrl: 'https://example.com/mine.webp' }).customized, false);
  assert.equal(currentTemplate({ themePresetId: 'unknown' }).id, null);
});

test('the Fonts group offers the template pairings and a pairing emits a two-key patch', () => {
  const changes = [];
  const { FontPairings } = loadTs('src/components/studio/StyleGroupBodies.tsx', { __globals: { structuredClone } });
  const theme = getTemplateDefinition('canvas').themeConfig;
  const options = elements(FontPairings({ theme, onChange: patch => changes.push(patch) }), node => node.props.className === 'studio-font-pairs')[0];
  const buttons = elements(options, node => node.type === 'button');
  assert.equal(buttons.length, 3);
  buttons[1].props.onClick();
  assert.deepEqual(Object.keys(changes[0]).sort(), ['fontFamily', 'titleFontFamily']);
});

test('Appearance keeps Templates reachable, allows trial switching, and disables other edits during a trial', () => {
  const { AppearancePanel } = loadTs('src/components/studio/AppearancePanel.tsx', { __globals: { structuredClone } });
  const props = { profile: { themeConfig: getTemplateDefinition('canvas').themeConfig }, entry: 'templates', tryingTemplateId: 'sound', appearanceLocked: true, canUndoTheme: true, onEntryChange() {}, onTryTemplate() {}, applyTheme() {}, applyAppearance() {}, undoTheme() {}, beginAppearanceEdit() {}, endAppearanceEdit() {} };
  const tree = AppearancePanel(props);
  assert.equal(elements(tree, node => node.props['aria-label'] === 'Appearance sections').length, 0);
  assert.equal(elements(tree, node => node.type === 'button' && node.props.children === 'Back to styles').length, 0);
  assert.equal(elements(tree, node => node.props.tryingTemplateId === 'sound')[0].props.disabled, false);
  assert.equal(elements(tree, node => node.props.className?.startsWith('studio-contrast-status')).length, 0, 'the readability card belongs to the Colour section, which the templates view does not show');
  const styles = AppearancePanel({ ...props, entry: 'styles' });
  assert.equal(elements(styles, node => node.props.className === 'studio-appearance-fields')[0].props.disabled, true);
  const slot = elements(styles, node => node.type?.name === 'InspectorPanel')[0].props.readabilitySlot;
  assert.equal(elements(slot, node => node.props.className?.startsWith('studio-contrast-status')).length, 1, 'the card is handed to the inspector for the Colour section');
  const free = AppearancePanel({ ...props, entry: 'templates', appearanceLocked: false, tryingTemplateId: null });
  assert.equal(elements(free, node => node.type === 'button' && node.props.children === 'Back to styles').length, 1);
});

test('the inspector opens every section at once and a cover edit request scrolls to the cover control once', () => {
  const harness = studioHookHarness();
  const revealed = [];
  const { InspectorPanel } = loadTs('src/components/studio/inspector/InspectorPanel.tsx', { react: harness.react,
    './InspectorFocus': { useInspectorFocusRequest: () => ({ pending: null, acknowledge() {} }) },
    './reveal': { revealControl: (_root, id) => revealed.push(id), scrollToSection() {}, calmMotion: () => false, isScrolledToEnd: () => false, scrollingParent: () => null } });
  const props = { profile: { id: 'mine', themeConfig: {} }, applyTheme() {}, beginAppearanceEdit() {}, endAppearanceEdit() {} };
  const render = () => harness.render(() => InspectorPanel(props));
  const names = tree => elements(tree, node => /^Inspector(Style|Colour|Type|Background|Layout|Buttons)$/.test(node.type?.name ?? '')).map(node => node.type.name);
  assert.equal(names(render()).length, 6);
  assert.deepEqual(revealed, []);
  props.editRequest = { profileId: 'mine', requestId: 1, target: { kind: 'cover' } };
  render();
  render();
  assert.deepEqual(revealed, ['header-cover'], 'the cover control is revealed once per request');
  props.editRequest = { profileId: 'mine', requestId: 2, target: { kind: 'cover' } };
  render();
  assert.deepEqual(revealed, ['header-cover', 'header-cover']);
});

test('cover removal explicitly clears the cover and never removes the page background', () => {
  const changes = [];
  const { HeaderControls } = loadTs('src/components/studio/ThemeControls.tsx');
  const background = 'https://example.com/legacy.webp';
  const tree = HeaderControls({ theme: { headerLayout: 'hero', bgImageUrl: background }, onChange: patch => changes.push(patch) });
  const upload = elements(tree, node => node.props.label === 'Cover image')[0];
  assert.equal(upload.props.value, background);
  upload.props.onChange('');
  assert.equal(changes[0].coverImageUrl, '');
  assert.equal(Object.hasOwn(changes[0], 'bgImageUrl'), false);
});

test('color and range controls expose begin/end hooks for continuous edits', () => {
  const calls = [];
  const gesture = { beginAppearanceEdit: () => calls.push('begin'), endAppearanceEdit: () => calls.push('end') };
  const { ColorField } = loadTs('src/components/studio/ThemeControls.tsx', { react: hookState().hooks });
  const color = ColorField({ label: 'Accent', value: '#123456', fallback: '#000000', onChange() {}, ...gesture });
  const inputs = elements(color, node => node.type === 'input');
  inputs[0].props.onFocus(); inputs[0].props.onBlur();
  inputs[1].props.onFocus(); inputs[1].props.onBlur();
  const { BackgroundControls } = loadTs('src/components/studio/BackgroundControls.tsx');
  const background = BackgroundControls({ theme: { bgStyle: 'blur' }, onChange() {}, ...gesture });
  const range = elements(background, node => node.props.type === 'range')[0];
  range.props.onPointerDown(); range.props.onPointerCancel();
  range.props.onKeyDown(); range.props.onKeyUp();
  assert.deepEqual(calls, ['begin', 'end', 'begin', 'end', 'begin', 'end', 'begin', 'end']);
});
