const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { loadTs } = require('./helpers.cjs');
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

test('Quick style opens only the selected chooser and fonts emit a two-key patch', () => {
  const state = hookState();
  const changes = [];
  const { QuickStylePanel } = loadTs('src/components/studio/QuickStylePanel.tsx', { react: state.hooks, __globals: { structuredClone } });
  const theme = getTemplateDefinition('canvas').themeConfig;
  const render = () => state.render(() => QuickStylePanel({ theme, onChange: patch => changes.push(patch) }));
  assert.equal(elements(render(), node => node.props.id === 'quick-style-chooser').length, 0);
  elements(render(), node => node.type === 'button' && 'aria-expanded' in node.props)[0].props.onClick();
  assert.equal(elements(render(), node => node.props.className === 'studio-palette-options').length, 1);
  elements(render(), node => node.type === 'button' && 'aria-expanded' in node.props)[1].props.onClick();
  const tree = render();
  assert.equal(elements(tree, node => node.props.className === 'studio-palette-options').length, 0);
  const options = elements(tree, node => node.props.className === 'studio-font-pairs')[0];
  elements(options, node => node.type === 'button')[1].props.onClick();
  assert.deepEqual(Object.keys(changes[0]).sort(), ['fontFamily', 'titleFontFamily']);
});

test('Appearance keeps three entrypoints, allows trial switching, and disables other edits during a trial', () => {
  const { AppearancePanel } = loadTs('src/components/studio/AppearancePanel.tsx', { __globals: { structuredClone } });
  const props = { profile: { themeConfig: getTemplateDefinition('canvas').themeConfig }, entry: 'templates', tryingTemplateId: 'sound', appearanceLocked: true, canUndoTheme: true, onEntryChange() {}, onTryTemplate() {}, applyTheme() {}, applyAppearance() {}, undoTheme() {}, beginAppearanceEdit() {}, endAppearanceEdit() {} };
  const tree = AppearancePanel(props);
  const navigation = elements(tree, node => node.props['aria-label'] === 'Appearance sections')[0];
  const buttons = elements(navigation, node => node.type === 'button');
  assert.equal(buttons.length, 3);
  assert.equal(buttons[0].props.disabled, false);
  assert.equal(buttons[1].props.disabled, true);
  assert.equal(buttons[2].props.disabled, true);
  assert.equal(elements(tree, node => node.props.tryingTemplateId === 'sound')[0].props.disabled, false);
  assert.equal(elements(tree, node => node.props.className?.startsWith('studio-contrast-status')).length, 1);
});

test('More options starts closed and a cover edit request opens only Header', () => {
  const state = hookState();
  const { MoreAppearanceOptions } = loadTs('src/components/studio/MoreAppearanceOptions.tsx', { react: state.hooks });
  const props = { profile: { id: 'mine', themeConfig: {} }, applyTheme() {}, beginAppearanceEdit() {}, endAppearanceEdit() {} };
  const render = () => state.render(() => MoreAppearanceOptions(props));
  assert.equal(elements(render(), node => node.props.className === 'studio-appearance-accordion' && node.props.open).length, 0);
  props.editRequest = { profileId: 'mine', requestId: 1, target: { kind: 'cover' } };
  render();
  const open = elements(render(), node => node.props.className === 'studio-appearance-accordion' && node.props.open);
  assert.equal(open.length, 1);
  assert.equal(elements(open[0], node => node.type === 'summary')[0].props.children, 'Header');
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
