const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements } = require('./studio-hook-harness.cjs');

const globals = { crypto, structuredClone };
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: globals });
const contrast = loadTs('src/components/studio/appearanceContrast.ts', { __globals: globals });
const { ProfilePage } = loadTs('src/components/profile/ProfilePage.tsx');
const plain = value => JSON.parse(JSON.stringify(value));
const section = id => ({ id, arrangement: 'list', columns: 1, mobileColumns: 1, aspect: 'auto', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content' });
function profile(appearance, layout = {}) {
  return { ...createBlankProfile('studio'), id: 'studio', blocks: [{ id: 'one', type: 'link', title: 'One', destinationUrl: 'https://example.com', sortOrder: 0, isActive: true, metadata: { section: 'first' } }],
    pageLayout: { version: 2, enabled: true, sections: [section('first')], canvas: { version: 1, sections: [] }, ...(appearance ? { appearance } : {}), ...layout } };
}
const appearance = style => ({ version: 1, blocks: [{ blockId: 'one', style }], sections: [], presets: [] });

function load() {
  const hooks = studioHookHarness();
  const react = { ...hooks.react, useId: () => 'id' };
  const mocks = { react, __globals: globals };
  return { hooks, ...loadTs('src/components/studio/BlockStyleControls.tsx', mocks), ...loadTs('src/components/studio/AppearanceColorControl.tsx', mocks), ...loadTs('src/components/studio/SectionSettings.tsx', mocks) };
}

test('page colour tokens come from the same function the public renderer uses', () => {
  const value = profile();
  const colors = contrast.tokenColors(value);
  const html = renderToStaticMarkup(React.createElement(ProfilePage, { profile: { ...value, pageLayout: { ...value.pageLayout, enabled: true } }, layout: 'bento' }));
  for (const [token, variable] of [['ink', '--profile-ink'], ['muted', '--profile-muted'], ['accent', '--profile-accent'], ['surface', '--profile-surface'], ['line', '--profile-line']]) {
    assert.ok(html.includes(`${variable}:${colors[token]}`), `${token} ${colors[token]}`);
  }
  assert.ok(html.includes(`background-color:${colors.page}`));
});

test('contrast is judged against 4.5:1 using the resolved text and background, and only when a style changes either', () => {
  const value = profile();
  assert.equal(contrast.blockContrast(value, {}), null);
  assert.equal(contrast.blockContrast(value, { radius: 'm', padding: 's', shadow: 'soft' }), null, 'shape alone changes neither text nor background');
  assert.equal(contrast.contrastWarning(value, { fill: 'ink', ink: 'ink' }) !== null, true);
  assert.match(contrast.contrastWarning(value, { fill: 'ink', ink: 'ink' }), /1:1/);
  assert.equal(contrast.contrastRatio('#000000', '#ffffff'), 21);
  assert.equal(contrast.contrastWarning(value, { fill: '#ffffff', ink: '#777777' }) !== null, true, '#777777 on white is 4.48:1');
  assert.equal(contrast.contrastWarning(value, { fill: '#ffffff', ink: '#767676' }), null, '#767676 on white is 4.54:1');
  assert.equal(contrast.contrastWarning(value, { surface: 'inverse' }), null, 'inverse flips text and background together');
  assert.equal(contrast.contrastWarning(value, { surface: 'card' }), null);
  const colors = contrast.tokenColors(value);
  assert.equal(contrast.blockContrast(value, { fill: 'accent', ink: 'accent' }).ratio, 1);
  assert.equal(contrast.blockContrast(value, { surface: 'tint' }).background.length, 7, 'a tint is estimated as an opaque colour');
  assert.equal(contrast.resolveColor('muted', colors), colors.muted);
  assert.equal(contrast.resolveColor('#abcdef', colors), '#abcdef');
  assert.equal(contrast.resolveColor('red', colors), undefined);
});

test('the Style inspector is offered only for an active version 2 layout and shows the contrast warning without blocking', () => {
  const t = load();
  const commits = [];
  const errors = [];
  const render = value => t.BlockStyleControls({ profile: value, block: value.blocks[0], onCommit: (...args) => { commits.push(args); }, onError: error => errors.push(error) });
  assert.equal(render(profile(null, { enabled: false })), null);
  assert.equal(render({ ...profile(), pageLayout: { version: 1, enabled: true, sections: [section('first')] } }), null);
  const tree = render(profile());
  assert.ok(tree);
  const field = label => studioElements(tree, node => node.props.label === label)[0];
  for (const label of ['Surface', 'Fill', 'Text colour', 'Corner radius', 'Padding']) assert.ok(field(label), label);
  field('Surface').props.onChange('card');
  field('Corner radius').props.onChange('');
  assert.equal(commits.length, 2);
  assert.equal(commits[0][0], 'style');
  assert.deepEqual(plain(commits[0][2].pageLayout.appearance.blocks[0]), { blockId: 'one', style: { surface: 'card' } });
  assert.deepEqual(plain(commits[0][2].blocks), plain(profile().blocks), 'content is not touched');
  assert.equal(studioElements(tree, node => node.props.className === 'studio-contrast-warning').length, 0);
  const reset = studioElements(tree, node => node.type === 'button')[0];
  assert.equal(reset.props.disabled, true, 'nothing to reset yet');

  const low = render(profile(appearance({ fill: 'ink', ink: 'ink', radius: 's' })));
  const warning = studioElements(low, node => String(node.props.className).includes('studio-contrast-warning'))[0];
  assert.match(warning.props.children, /Low contrast.*1:1.*You can still keep it/);
  const resetLow = studioElements(low, node => node.type === 'button')[0];
  assert.equal(resetLow.props.disabled, false);
  resetLow.props.onClick();
  assert.equal(commits.length, 3);
  assert.equal(Object.hasOwn(commits[2][2].pageLayout, 'appearance'), false, 'resetting the only style leaves a layout with no appearance');
  assert.equal(errors.length, 0);
});

test('a custom colour is only ever applied as lowercase six-digit hex, by an explicit button', () => {
  const t = load();
  const changes = [];
  const draw = value => t.hooks.render(() => t.AppearanceColorControl({ label: 'Fill', value, onChange: next => changes.push(next) }));
  let tree = draw(undefined);
  const select = () => studioElements(tree, node => node.type === 'select')[0];
  select().props.onChange({ target: { value: 'accent' } });
  select().props.onChange({ target: { value: '' } });
  assert.deepEqual(changes, ['accent', undefined]);
  select().props.onChange({ target: { value: 'custom' } });
  tree = draw(undefined);
  assert.equal(changes.length, 2, 'choosing Custom colour does not change anything yet');
  const input = studioElements(tree, node => node.type === 'input' && node.props.type === 'color')[0];
  input.props.onChange({ target: { value: '#ABCDEF' } });
  tree = draw(undefined);
  const apply = studioElements(tree, node => node.type === 'button')[0];
  assert.equal(apply.props.disabled, false);
  apply.props.onClick();
  assert.deepEqual(changes.slice(2), ['#abcdef']);
  tree = draw('#abcdef');
  assert.equal(studioElements(tree, node => node.type === 'select')[0].props.value, 'custom');
  assert.equal(studioElements(tree, node => node.type === 'button')[0].props.disabled, true, 'nothing new to apply');
});

test('section settings offer fill, divider and accent rule only when styling is available, each as one change', () => {
  const t = load();
  const changes = [];
  const draw = extra => t.SectionSettings({ section: section('first'), onChange() {}, ...extra });
  const withoutStyling = draw({});
  assert.equal(studioElements(withoutStyling, node => node.props['data-section-style']).length, 0);
  const tree = draw({ appearance: { style: { divider: 'top' }, onChange: patch => changes.push(patch) } });
  const details = studioElements(tree, node => node.props['data-section-style'] === 'first')[0];
  assert.ok(details);
  studioElements(details, node => node.props.label === 'Divider')[0].props.onChange('both');
  studioElements(details, node => node.props.label === 'Divider')[0].props.onChange('');
  studioElements(details, node => node.props.label === 'Accent rule above the heading')[0].props.onChange(true);
  studioElements(details, node => node.props.label === 'Accent rule above the heading')[0].props.onChange(false);
  studioElements(details, node => node.props.label === 'Section fill')[0].props.onChange('#ffeecc');
  studioElements(details, node => node.type === 'button')[0].props.onClick();
  assert.deepEqual(plain(changes), [{ divider: 'both' }, {}, { accentRule: true }, {}, { fill: '#ffeecc' }, null]);
});
