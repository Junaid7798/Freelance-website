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
function elementText(tree) {
  if (typeof tree === 'string') return tree;
  if (!tree || typeof tree !== 'object') return '';
  return React.Children.toArray(tree.props?.children).map(elementText).join('');
}
function hookState() {
  const slots = [];
  let index = 0;
  let effects = [];
  const hooks = { ...React, useState(initial) {
    const slot = index++;
    if (!(slot in slots)) slots[slot] = initial;
    return [slots[slot], value => { slots[slot] = value; }];
  }, useEffect(effect) { effects.push(effect); }, useRef(initial) { const slot = index++; if (!(slot in slots)) slots[slot] = { current: initial }; return slots[slot]; } };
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
  elements(render(), node => node.type === 'button' && node.props['aria-controls'])[0].props.onClick();
  assert.equal(elements(render(), node => node.props.className === 'studio-palette-options').length, 1);
  elements(render(), node => node.type === 'button' && node.props['aria-controls'])[1].props.onClick();
  const tree = render();
  assert.equal(elements(tree, node => node.props.className === 'studio-palette-options').length, 0);
  const options = elements(tree, node => node.props.className === 'studio-font-pairs')[0];
  elements(options, node => node.type === 'button')[1].props.onClick();
  assert.deepEqual(Object.keys(changes[0]).sort(), ['fontFamily', 'titleFontFamily']);
});

test('visual palettes replace every color while preserving user-selected non-color settings', async () => {
  const state = hookState();
  const { getVisualDesignDefinition } = loadTs('src/lib/visualDesigns/definitions.ts');
  const { QuickStylePanel } = loadTs('src/components/studio/QuickStylePanel.tsx', {
    react: state.hooks, '@/lib/visualDesigns/definitions': { getVisualDesignDefinition }, __globals: { structuredClone },
  });
  const theme = { designRevision: 'signal:v1', bgStyle: 'gradient', bgGradient: 'old gradient', buttonTextColor: '#111111', buttonBorderColor: '#111111', socialIconColor: '#111111', avatarBorderColor: '#111111', bgImageUrl: 'https://example.org/bg.webp', reduceEffects: true, fontFamily: 'outfit' };
  const patches = [];
  const render = () => state.render(() => QuickStylePanel({ theme, onChange: patch => patches.push(patch) }));
  render();
  await new Promise(resolve => setImmediate(resolve));
  let tree = render();
  elements(tree, node => node.type === 'button' && node.props['aria-controls'])[0].props.onClick();
  tree = render();
  const palette = elements(tree, node => node.type === 'button' && elementText(node).includes('Citrus'))[0];
  assert.ok(palette, elementText(tree));
  palette.props.onClick();
  assert.equal(patches[0].buttonTextColor, '#FFFFFF');
  assert.equal(patches[0].buttonBorderColor, undefined);
  assert.equal(patches[0].socialIconColor, '#17171A');
  assert.equal(patches[0].avatarBorderColor, '#5138E6');
  assert.match(patches[0].bgGradient, /#5138E6/);
  assert.equal(patches[0].bgImageUrl, undefined);
  assert.equal(patches[0].reduceEffects, undefined);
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

test('a delayed visual section reset cannot overwrite a newer profile edit', async () => {
  const state = hookState();
  let resolveReset;
  const resetModule = { resetVisualDesignSection: () => new Promise(resolve => { resolveReset = resolve; }) };
  const { MoreAppearanceOptions } = loadTs('src/components/studio/MoreAppearanceOptions.tsx', { react: state.hooks, '@/lib/visualDesigns/resetSection': resetModule });
  const profile = { id: 'mine', themeConfig: { designRevision: 'signal:v1', bgColor: '#111111' } };
  const writes = [];
  const props = { profile, applyTheme: theme => writes.push(theme), beginAppearanceEdit() {}, endAppearanceEdit() {} };
  const render = () => state.render(() => MoreAppearanceOptions(props));
  const reset = elements(render(), node => node.type === 'button' && node.props.children === 'Reset section')[2];
  reset.props.onClick();
  await new Promise(resolve => setImmediate(resolve));
  props.profile = { id: 'mine', themeConfig: { ...profile.themeConfig, bgColor: '#222222' } };
  render();
  resolveReset({ bgColor: '#ffffff' });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(writes.length, 0);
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
  const { ColorField } = loadTs('src/components/studio/ThemeControls.tsx');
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
