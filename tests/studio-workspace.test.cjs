const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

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

test('Quick style applies a curated palette or type pair on top of the current theme and never replaces the detailed controls', () => {
  const { QuickStyle } = loadTs('src/components/studio/QuickStyle.tsx', { react: { ...React, useMemo: factory => factory(), useState: initial => [initial, () => {}], useSyncExternalStore: (_subscribe, _client, server) => server() } });
  const { buildTemplatePreview } = loadTs('src/lib/templates/model.ts');
  const theme = buildTemplatePreview('persona').themeConfig;
  const applied = [];
  const tree = QuickStyle({ theme, applyTheme: next => applied.push(next) });
  const colorRow = find(tree, node => node.props?.['aria-label'] === 'Colour schemes')[0];
  const schemes = find(colorRow, node => node.type === 'button');
  assert.ok(schemes.length >= 3, "the template's own colours plus two recipes");
  assert.equal(schemes[0].props['aria-pressed'], true, "the page starts on the template's own colours");
  schemes[1].props.onClick();
  assert.notEqual(applied[0].bgColor, theme.bgColor);
  assert.equal(applied[0].titleFontFamily, theme.titleFontFamily, 'colors never touch the fonts');
  const fontRow = find(tree, node => node.props?.['aria-label'] === 'Type pairings')[0];
  const pairs = find(fontRow, node => node.type === 'button');
  pairs[1].props.onClick();
  assert.equal(applied[1].bgColor, theme.bgColor, 'type never touches the colors');
  assert.notEqual(applied[1].fontFamily + applied[1].titleFontFamily, theme.fontFamily + theme.titleFontFamily);
  assert.equal(QuickStyle({ theme: { ...theme, composition: undefined, themePresetId: 'flought-light' }, applyTheme() {} }), null, 'a page that is not on a template shows no Quick style');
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

test('Quick style offers a one-colour palette and applies it on top of the current theme', () => {
  const source = fs.readFileSync('src/components/studio/QuickStyle.tsx', 'utf8');
  assert.match(source, /Start from one colour/);
  assert.match(source, /applyTheme\(\{ \.\.\.theme, \.\.\.generated \}\)/);
  assert.match(source, /useSyncExternalStore/, 'the screen picker appears only where the browser supports it, without a hydration mismatch');
});
