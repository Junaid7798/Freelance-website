const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness } = require('./studio-hook-harness.cjs');
const { buildTemplatePreview } = loadTs('src/lib/templates/model.ts', { __globals: { structuredClone } });
const { appearanceScope } = loadTs('src/lib/studio/appearanceScope.ts', { __globals: { structuredClone } });
const { searchStyleSettings } = loadTs('src/lib/studio/styleRegistry.ts');

function find(node, predicate) {
  if (!node || typeof node !== 'object') return [];
  return [...(predicate(node) ? [node] : []), ...React.Children.toArray(node.props?.children).flatMap(child => find(child, predicate))];
}

const toolbarState = { canEdit: true, status: 'Unsaved changes', published: false, liveHandle: '', saveConflict: false, lastSaveAttempt: null };
const toolbarBase = { state: toolbarState, dirty: true, saving: false, publishReason: null, trialActive: false, view: 'edit', onChangeView() {}, toolbarRef: { current: null },
  profiles: [], currentKnown: false, profileUsername: 'mine', profileLabel: 'Mine', onSwitch() {}, onSaveDraft() {}, onPublish() {} };

test('the toolbar offers one Undo and Redo for the whole page when it is given history', () => {
  const { StudioToolbar } = loadTs('src/components/studio/StudioToolbar.tsx', { 'next/link': props => React.createElement('a', props) });
  const calls = [];
  const history = { canUndo: true, canRedo: false, undoLabel: 'Undo: color', redoLabel: 'Redo', onUndo: () => calls.push('undo'), onRedo: () => calls.push('redo') };
  const tree = StudioToolbar({ ...toolbarBase, history });
  const group = find(tree, node => node.props?.className === 'studio-toolbar-history')[0];
  assert.ok(group);
  const [undo, redo] = find(group, node => node.type === 'button');
  assert.equal(undo.props.disabled, false);
  assert.equal(redo.props.disabled, true, 'nothing to redo yet');
  assert.equal(undo.props['aria-label'], 'Undo: color');
  undo.props.onClick();
  assert.deepEqual(calls, ['undo']);
  assert.equal(find(StudioToolbar(toolbarBase), node => node.props?.className === 'studio-toolbar-history').length, 0, 'no history, no group');
  const locked = StudioToolbar({ ...toolbarBase, trialActive: true, history });
  assert.ok(find(locked, node => node.props?.className === 'studio-toolbar-history')[0].props.children.every(button => button.props.disabled), 'history waits while a template is being tried');
});

test('the dock names the sections plainly and switches view without losing the tab', () => {
  const { StudioDock, TAB_LABELS } = loadTs('src/components/studio/StudioDock.tsx', { '@phosphor-icons/react/dist/csr/Eye': { Eye: () => null }, '@phosphor-icons/react/dist/csr/GearSix': { GearSix: () => null },
    '@phosphor-icons/react/dist/csr/Palette': { Palette: () => null }, '@phosphor-icons/react/dist/csr/PencilSimple': { PencilSimple: () => null } });
  assert.equal(JSON.stringify(TAB_LABELS), JSON.stringify({ Content: 'Content', Appearance: 'Design', Settings: 'Settings' }));
  const tabs = []; const views = [];
  const html = renderToStaticMarkup(React.createElement(StudioDock, { tab: 'Appearance', view: 'edit', onTab: tab => tabs.push(tab), onView: view => views.push(view) }));
  for (const label of ['Content', 'Design', 'Settings', 'Preview']) assert.match(html, new RegExp(`<span>${label}</span>`));
  assert.equal((html.match(/aria-pressed="true"/g) ?? []).length, 1, 'only the open section is pressed');
  const tree = StudioDock({ tab: 'Content', view: 'preview', onTab: tab => tabs.push(tab), onView: view => views.push(view) });
  const buttons = find(tree, node => node.type === 'button');
  assert.equal(buttons.filter(button => button.props['aria-pressed']).length, 1);
  buttons[1].props.onClick();
  assert.equal(JSON.stringify(tabs), JSON.stringify(['Appearance']));
  assert.equal(JSON.stringify(views), JSON.stringify(['edit']));
});

function loadColourFromOne(canPick = false) {
  const harness = studioHookHarness();
  const { ColourFromOne } = loadTs('src/components/studio/inspector/ColourFromOne.tsx', { react: { ...harness.react, useSyncExternalStore: () => canPick } });
  return { harness, ColourFromOne };
}

test('Start from one colour lives in Colour, is labelled, and applies its palette on top of the current theme', () => {
  const { harness, ColourFromOne } = loadColourFromOne();
  const { paletteFromAccent } = loadTs('src/lib/studio/accentPalette.ts');
  const theme = { bgColor: '#101114', titleColor: '#ffffff', fontFamily: 'inter', titleFontFamily: 'inter', coverImageUrl: 'https://example.com/cover.webp' };
  const applied = [];
  const render = () => harness.render(() => ColourFromOne({ theme, applyTheme: next => applied.push(next) }));
  let tree = render();
  assert.deepEqual(find(tree, node => node.type === 'h4').map(node => node.props.children), ['Start from one colour']);
  assert.equal(find(tree, node => node.type === 'input')[0].props['aria-label'], 'Your colour');
  const swatch = find(tree, node => node.type === 'i')[0];
  assert.equal(swatch.props.role, 'img', 'the preview swatch has a text alternative');
  assert.match(swatch.props['aria-label'], /light page/);
  assert.equal(find(tree, node => node.type === 'button' && node.props.children === 'Pick from screen').length, 0, 'no screen picker where the browser lacks EyeDropper');
  find(tree, node => node.type === 'button' && node.props.children === 'Dark')[0].props.onClick();
  tree = render();
  assert.equal(find(tree, node => node.type === 'button' && node.props.children === 'Dark')[0].props['aria-pressed'], true);
  find(tree, node => node.type === 'button' && node.props.children === 'Use this')[0].props.onClick();
  assert.equal(JSON.stringify(applied[0]), JSON.stringify({ ...theme, ...paletteFromAccent('#3155e7', 'dark') }));
  assert.equal(applied[0].coverImageUrl, theme.coverImageUrl, 'images and fonts stay as they are');
  const withPicker = loadColourFromOne(true);
  const pickerTree = withPicker.harness.render(() => withPicker.ColourFromOne({ theme, applyTheme() {} }));
  assert.equal(find(pickerTree, node => node.type === 'button' && node.props.children === 'Pick from screen').length, 1);
});

test('Quick style is gone: palettes live in Colour once, pairings in Type once, and the generator follows the palettes', () => {
  assert.equal(fs.existsSync('src/components/studio/QuickStyle.tsx'), false);
  const { GroupBody } = loadTs('src/components/studio/StyleGroupBodies.tsx', { __globals: { structuredClone }, './ImageUpload': { ImageUpload: () => null } });
  const theme = buildTemplatePreview('persona').themeConfig;
  const props = { profile: { themeConfig: theme, blocks: [] }, scope: appearanceScope(theme, { blocks: [] }), visible: () => true, applyTheme() {}, beginAppearanceEdit() {}, endAppearanceEdit() {}, tools: { locks: {}, harmony: null, onToggleLock() {}, onToggleMeshLock() {}, onRandomize() {} } };
  const order = group => find(GroupBody({ ...props, group }), node => node.props?.['data-style-id']).map(node => node.props['data-style-id']);
  const colour = order('colors');
  assert.deepEqual(colour.slice(0, 3), ['colors-suggestions', 'colors-randomize', 'colors-from-one'], 'palettes, Randomise, then Start from one colour');
  assert.equal(colour.filter(id => id === 'colors-suggestions').length, 1, 'one palette row');
  assert.equal(order('fonts').filter(id => id === 'fonts-pairings').length, 1, 'one pairing row');
  const { InspectorStyle } = loadTs('src/components/studio/inspector/InspectorSections.tsx', { './InspectorVisuals': {} });
  const styleSection = InspectorStyle({ group: (id, heading) => React.createElement('div', { 'data-group': id }, heading), styleSlot: React.createElement('card') });
  assert.deepEqual(find(styleSection, node => node.props?.['data-group']).map(node => node.props['data-group']), ['effects', 'start-over']);
  assert.equal(styleSection.props.title, 'Template');
  assert.equal(styleSection.props.id, 'style', 'the internal id is unchanged');
  assert.ok(searchStyleSettings('palette').some(match => match.setting.group === 'colors'));
  assert.ok(searchStyleSettings('pairings').every(match => match.setting.group !== 'effects'));
  assert.equal(searchStyleSettings('pairings')[0].setting.id, 'fonts-pairings');
  assert.equal(searchStyleSettings('one colour')[0].setting.id, 'colors-from-one');
});

test('the published sheet gives the address, one-tap copy and a way back', () => {
  const dialogs = [];
  const { StudioPublishedDialog } = loadTs('src/components/studio/StudioPublishedDialog.tsx', {
    './StudioDialog': { StudioDialog: ({ title, children, className }) => { dialogs.push(title); return React.createElement('dialog', { className }, children); } },
    '@phosphor-icons/react/dist/csr/ArrowSquareOut': { ArrowSquareOut: () => null }, '@phosphor-icons/react/dist/csr/Check': { Check: () => null }, '@phosphor-icons/react/dist/csr/Copy': { Copy: () => null },
  });
  const html = renderToStaticMarkup(React.createElement(StudioPublishedDialog, { address: 'flought.com/maya', path: '/maya', copied: false, onCopy() {}, onClose() {} }));
  assert.deepEqual(dialogs, ['Your page is live']);
  assert.match(html, /flought\.com\/maya/);
  assert.match(html, /Copy link/);
  assert.match(html, /href="\/maya"[^>]*target="_blank"[^>]*rel="noopener"/);
  assert.match(html, /Back to editing/);
  assert.match(renderToStaticMarkup(React.createElement(StudioPublishedDialog, { address: 'flought.com/maya', path: '/maya', copied: true, onCopy() {}, onClose() {} })), /Copied/);
});

test('the published sheet appears only after a publish started in this session', () => {
  const page = fs.readFileSync('src/app/studio/page.tsx', 'utf8');
  assert.match(page, /const publishedSheet = publishRequested && state\.status === 'Published'/);
  assert.match(page, /setPublishRequested\(true\); void saveDraft\(true\)/);
  assert.match(page, /setPublishRequested\(false\); void saveDraft\(false\)/, 'saving a draft clears the request');
});

test('the workspace keeps both panes inside the window on desktop and one pane at a time below it', () => {
  const css = fs.readFileSync('src/components/studio/studio-workspace.css', 'utf8');
  assert.match(css, /@media\(min-width:1100px\)/);
  assert.match(css, /height:100svh/);
  assert.match(css, /\.studio-dock\{display:none\}/);
  assert.match(css, /data-mobile-view=preview\] \.studio-edit-column\{display:none\}/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.doesNotMatch(css, /!important/);
});

test('one colour becomes a whole page palette that always reads, in light and in dark', () => {
  const { paletteFromAccent, contrastRatio, isHexColor } = loadTs('src/lib/studio/accentPalette.ts');
  const accents = ['#3155e7', '#e63946', '#ffd60a', '#00ff00', '#0000ff', '#ff00ff', '#000000', '#ffffff', '#808080', '#8a4b2d', '#06d6a0', '#f4a261'];
  for (const accent of accents) {
    for (const mode of ['light', 'dark']) {
      const p = paletteFromAccent(accent, mode);
      for (const value of Object.values(p)) assert.ok(isHexColor(value), `${accent} ${mode} gives hex colours`);
      assert.ok(contrastRatio(p.titleColor, p.bgColor) >= 7, `${accent} ${mode}: title on page`);
      assert.ok(contrastRatio(p.bioColor, p.bgColor) >= 4.5, `${accent} ${mode}: text on page`);
      assert.ok(contrastRatio(p.accentColor, p.bgColor) >= 3, `${accent} ${mode}: accent on page`);
      assert.ok(contrastRatio(p.buttonTextColor, p.buttonColor) >= 4.5, `${accent} ${mode}: button text`);
    }
  }
  const light = paletteFromAccent('#3155e7', 'light');
  const dark = paletteFromAccent('#3155e7', 'dark');
  assert.ok(contrastRatio(light.bgColor, '#ffffff') < contrastRatio(dark.bgColor, '#ffffff'), 'dark is darker than light');
  assert.equal(JSON.stringify(paletteFromAccent('not a colour', 'light')), JSON.stringify(paletteFromAccent('#3155e7', 'light')), 'a bad value falls back instead of breaking the page');
});

test('the one-colour generator keeps its logic: the screen picker is feature-detected and the palette is built by paletteFromAccent', () => {
  const source = fs.readFileSync('src/components/studio/inspector/ColourFromOne.tsx', 'utf8');
  assert.match(source, /Start from one colour/);
  assert.match(source, /applyTheme\(\{ \.\.\.theme, \.\.\.generated \}\)/);
  assert.match(source, /paletteFromAccent\(accent, mode\)/);
  assert.match(source, /useSyncExternalStore/, 'the screen picker appears only where the browser supports it, without a hydration mismatch');
});
