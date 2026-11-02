const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements } = require('./studio-hook-harness.cjs');

const globals = { structuredClone };
const contrast = loadTs('src/lib/studio/contrast.ts');
const colour = loadTs('src/lib/studio/colorContrast.ts');
const codes = loadTs('src/lib/studio/colorCodes.ts');
const roles = loadTs('src/lib/studio/colourRoles.ts');
const registry = loadTs('src/lib/studio/styleRegistry.ts');
const { getButtonInlineStyle } = loadTs('src/lib/themePresets.ts');
const find = studioElements;
const plain = value => JSON.parse(JSON.stringify(value));
const text = node => React.Children.toArray(node.props.children).join('');

/** The dark palette from the bug report: dark Title and Button on a near-black page, with a dark label drawn on the button. */
const dark = { bgStyle: 'solid', bgColor: '#0f1115', titleColor: '#312a23', bioColor: '#eceae4', accentColor: '#c8ff5a', buttonColor: '#312a23', buttonTextColor: '#3d352c', buttonStyle: 'fill' };
const light = { bgStyle: 'solid', bgColor: '#f5f1e8', titleColor: '#312a23', bioColor: '#6b6258', accentColor: '#8a3f2d', buttonColor: '#312a23', buttonTextColor: '#f5f1e8', socialIconColor: '#8a3f2d', buttonStyle: 'fill' };

test('the link label is read the way the renderer picks it, so the checked pair is the drawn pair', () => {
  const variants = [{}, { buttonColor: '#ffffff' }, { buttonColor: '#f5d142' }, { buttonStyle: 'soft-shadow', buttonColor: undefined }, { buttonStyle: 'glass', buttonColor: undefined }, { buttonColor: undefined, accentColor: '#101820' }, { buttonStyle: 'hard-shadow', buttonColor: '#7a7a7a' }];
  for (const patch of variants) {
    const theme = { ...dark, buttonTextColor: undefined, ...patch };
    const pair = contrast.linkLabelPair(theme);
    assert.equal(pair.derived, true);
    assert.equal(pair.label, getButtonInlineStyle(theme).color, JSON.stringify(patch));
  }
  const own = contrast.linkLabelPair(dark);
  assert.equal(own.derived, false);
  assert.equal(own.label, '#3d352c');
  assert.equal(own.surface, '#312a23');
  assert.equal(contrast.linkLabelPair({ ...dark, buttonStyle: 'outline' }), null, 'outline buttons have no fill to judge');
  assert.equal(contrast.linkLabelPair(dark, '#ffffff').surface, '#ffffff', 'a colour being tried replaces the fill');
});

test('a dark label on a dark button fails the Button pair; a label left to the renderer does not', () => {
  const issue = contrast.themeContrastIssues(dark).find(item => item.key === 'buttonTextColor');
  assert.ok(issue, 'the pair is reported');
  assert.ok(issue.ratio < 1.5 && issue.required === 4.5);
  assert.equal(contrast.themeContrastIssues({ ...dark, buttonTextColor: undefined }).some(item => item.key === 'buttonTextColor'), false, 'the derived white label reads on #312a23');
  assert.equal(contrast.themeContrastIssues(dark, { linkButtons: false }).some(item => item.key === 'buttonTextColor'), false, 'not judged where button colours are not shown');
});

test('the Button role judges the same pair and names it Link label on button', () => {
  const result = roles.roleContrast(dark, 'buttonColor', '#312a23');
  assert.equal(result.pass, false);
  assert.equal(result.required, 4.5);
  assert.equal(roles.LINK_LABEL_ON_BUTTON, 'Link label on button');
  assert.equal(roles.roleContrast(light, 'buttonColor', '#312a23').pass, true);
  assert.match(roles.roleContrast({ ...dark, buttonStyle: 'outline' }, 'buttonColor', '#312a23').note, /Outline/);
  // With the label left to the renderer, a candidate button colour is judged with the label it would get.
  assert.equal(roles.roleContrast({ ...dark, buttonTextColor: undefined }, 'buttonColor', '#ffffff').pass, true);
});

test('the Button tile shows the failing ratio as text with an icon, and a passing palette stays quiet', () => {
  const harness = studioHookHarness();
  const { ColourRoles } = loadTs('src/components/studio/inspector/ColourRoles.tsx', { react: harness.react });
  const tile = (theme, props = {}) => find(harness.render(() => ColourRoles({ theme, ...props })), node => node.props?.['data-role'] === 'buttonColor')[0];
  const failing = tile(dark);
  assert.equal(failing.props['data-flag'], 'fail');
  const flag = find(failing, node => node.props?.className === 'studio-role-flag')[0];
  assert.match(text(flag).replace(/[^\d.:]/g, ''), /^1\.\d:1/);
  assert.equal(find(flag, node => node.type?.name === 'WarnIcon').length, 1, 'an icon, so colour is not the only signal');
  assert.equal(tile(light).props['data-flag'], undefined);
  assert.equal(tile(dark, { linkButtons: false }).props['data-flag'], undefined);
});

test('the Button popover lists Link label on button with its ratio and Fix for me changes the button colour by lightness only', () => {
  const harness = studioHookHarness();
  const { ColourPopover } = loadTs('src/components/studio/inspector/ColourPopover.tsx', { react: harness.react });
  const committed = [];
  let undone = 0;
  const props = { roleKey: 'buttonColor', theme: dark, onCommit: hex => committed.push(hex), onUndo: () => { undone += 1; } };
  let tree = harness.render(() => ColourPopover(props));
  const rows = find(tree, node => node.type === 'li' && node.props?.['data-pass'] !== undefined);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].props['data-pass'], 'false');
  assert.equal(text(find(rows[0], node => node.type === 'b')[0]), 'Link label on button');
  assert.match(text(find(rows[0], node => node.props?.className === 'studio-contrast-badge')[0]), /^1\.\d:1 · Fail$/);
  find(tree, node => node.props?.className === 'studio-colour-fix')[0].props.onClick();
  assert.equal(committed.length, 1);
  assert.ok(colour.contrastBetween(committed[0], '#3d352c') >= 4.5, 'the label now reads on the button');
  assert.ok(Math.abs(codes.hslParts(committed[0]).h - codes.hslParts('#312a23').h) <= 2, 'hue stays (give or take hex rounding)');
  // Only the button role is written; the label colour is the theme's own and is not part of the commit.
  assert.equal(roles.withRoleColour(dark, 'buttonColor', committed[0]).buttonTextColor, '#3d352c');
  tree = harness.render(() => ColourPopover(props));
  find(tree, node => node.props?.className === 'studio-colour-undo')[0].props.onClick();
  assert.equal(undone, 1, 'Undo goes through the existing mechanism');
  // A palette that already passes offers no fix.
  tree = harness.render(() => ColourPopover({ ...props, theme: light }));
  assert.equal(find(tree, node => node.props?.className === 'studio-colour-fix').length, 0);
});

test('the social icon colour has a lightness-only fix and unrelated colours are left alone', () => {
  const theme = { ...light, bgColor: '#0f1115', titleColor: '#f5f1e8', bioColor: '#eceae4', accentColor: '#c8ff5a', buttonColor: '#312a23', buttonTextColor: '#ffffff', socialIconColor: '#8a3f2d' };
  const issue = contrast.themeContrastIssues(theme).find(item => item.key === 'socialIconColor');
  assert.ok(issue && issue.ratio < 3 && issue.fixable);
  assert.match(issue.message, /^Social icon contrast is 2\.\d:1/);
  const { theme: fixed, fixed: names } = contrast.fixThemeContrast(theme);
  assert.deepEqual(plain(names), ['Social icon']);
  assert.ok(colour.contrastBetween(fixed.socialIconColor, '#0f1115') >= 3);
  const before = codes.hslParts('#8a3f2d');
  const after = codes.hslParts(fixed.socialIconColor);
  assert.ok(Math.abs(after.h - before.h) <= 2 && Math.abs(after.s - before.s) <= 3, `hue and saturation stay, got ${JSON.stringify(after)}`);
  assert.ok(after.l > before.l);
  assert.deepEqual(plain({ ...fixed, socialIconColor: theme.socialIconColor }), plain(theme));
});

test('a passing light palette raises no readability warning and fixing it changes nothing', () => {
  assert.deepEqual(plain(contrast.themeContrastIssues(light)), []);
  assert.deepEqual(plain(contrast.themeContrastWarnings(light)), []);
  assert.equal(contrast.fixThemeContrast(light).theme, light);
});

test('the Readability card sends the icon line to the Icon colour control and the link line to the Button colour', () => {
  const { AppearancePanel } = loadTs('src/components/studio/AppearancePanel.tsx', { __globals: globals });
  const profile = { id: 'mine', themeConfig: { ...dark, socialIconColor: '#8a3f2d', contentLayout: 'stack' }, blocks: [] };
  const props = { profile, entry: 'styles', tryingTemplateId: null, appearanceLocked: false, canUndoTheme: false, onEntryChange() {}, onTryTemplate() {}, applyTheme() {}, applyAppearance() {}, undoTheme() {}, beginAppearanceEdit() {}, endAppearanceEdit() {} };
  const slot = find(AppearancePanel(props), node => node.type?.name === 'InspectorPanel')[0].props.readabilitySlot;
  const actions = find(slot, node => node.type?.name === 'ReadabilityAction').map(node => plain(node.props.target));
  assert.deepEqual(actions.map(action => action.label), ['Change icon colour', 'Open button colour']);
  assert.deepEqual(actions[0], { label: 'Change icon colour', section: 'buttons', options: { control: 'buttons-icon-color' } });
  assert.deepEqual(actions[1].options, { role: 'buttonColor' });
  const setting = registry.styleSetting('buttons-icon-color');
  assert.ok(setting, 'the control the line names exists');
  assert.equal(setting.group, 'buttons');
  // Nothing failing, nothing to send anyone to.
  const quiet = find(AppearancePanel({ ...props, profile: { ...profile, themeConfig: light } }), node => node.type?.name === 'InspectorPanel')[0].props.readabilitySlot;
  assert.equal(find(quiet, node => node.type?.name === 'ReadabilityAction').length, 0);
  assert.equal(find(quiet, node => node.type === 'button' && node.props.className === 'studio-fix-contrast').length, 0);
});
