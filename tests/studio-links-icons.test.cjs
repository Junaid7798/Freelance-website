const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { studioElements, studioExpand } = require('./studio-hook-harness.cjs');

const { SegmentedChoice } = loadTs('src/components/studio/inspector/SegmentedChoice.tsx');
const { ICON_STYLE_OPTIONS, ICON_PLACEMENT_OPTIONS, CORNER_OPTIONS } = loadTs('src/components/studio/inspector/linkChoices.tsx');
const controls = loadTs('src/components/studio/ThemeControls.tsx', { './ImageUpload': { ImageUpload: () => null } });
const { searchStyleSettings, styleGroup } = loadTs('src/lib/studio/styleRegistry.ts');
const find = studioElements;
const plain = value => JSON.parse(JSON.stringify(value));

const options = [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }, { value: 'c', label: 'Gamma' }];
const radios = tree => find(tree, node => node.props?.role === 'radio');

test('SegmentedChoice is a named radio group with one tab stop on the chosen segment', () => {
  const tree = SegmentedChoice({ label: 'Icon style', value: 'b', options, onChange() {} });
  const group = find(tree, node => node.props?.role === 'radiogroup')[0];
  const label = find(tree, node => node.props?.id === group.props['aria-labelledby'])[0];
  assert.equal(label.props.children, 'Icon style', 'the visible heading names the group');
  assert.deepEqual(radios(tree).map(radio => radio.props['aria-checked']), [false, true, false]);
  assert.deepEqual(radios(tree).map(radio => radio.props.tabIndex), [-1, 0, -1]);
  assert.equal(find(tree, node => node.type === 'select').length, 0);
  const unset = SegmentedChoice({ label: 'Icon style', value: 'zzz', options, onChange() {} });
  assert.deepEqual(radios(unset).map(radio => radio.props.tabIndex), [0, -1, -1], 'an unknown value still leaves a tab stop');
});

function press(tree, key, from) {
  const group = find(tree, node => node.props?.role === 'radiogroup')[0];
  const focused = [];
  let prevented = false;
  group.props.onKeyDown({ key, target: { dataset: { value: from } }, preventDefault() { prevented = true; }, currentTarget: { querySelectorAll: () => options.map((_, index) => ({ focus: () => focused.push(index) })) } });
  return { focused, prevented };
}

test('SegmentedChoice moves with the arrow keys, wraps, and ignores other keys', () => {
  const picked = [];
  const tree = SegmentedChoice({ label: 'Corners', value: 'b', options, onChange: value => picked.push(value) });
  assert.deepEqual(press(tree, 'ArrowRight', 'b'), { focused: [2], prevented: true });
  assert.deepEqual(press(tree, 'ArrowLeft', 'b'), { focused: [0], prevented: true });
  press(tree, 'End', 'b');
  press(tree, 'Home', 'b');
  press(tree, 'ArrowDown', 'c');
  assert.deepEqual(picked, ['c', 'a', 'c', 'a', 'a'], 'the choice follows the focus, and wraps at the ends');
  const other = press(tree, 'x', 'b');
  assert.equal(other.prevented, false);
  assert.equal(picked.length, 5);
  radios(tree)[0].props.onClick();
  radios(tree)[1].props.onClick();
  assert.deepEqual(picked.slice(5), ['a'], 'clicking the chosen segment changes nothing');
});

test('Icon style, Icon placement and Corners keep their values and use segmented radios, not drop-downs', () => {
  assert.deepEqual(plain(ICON_STYLE_OPTIONS.map(item => item.value)), ['minimal', 'circle', 'pill', 'colored']);
  assert.deepEqual(plain(ICON_STYLE_OPTIONS.map(item => item.label)), ['Minimal', 'Circle', 'Pill', 'Platform colours']);
  assert.deepEqual(plain(ICON_PLACEMENT_OPTIONS.map(item => item.value)), ['above', 'below']);
  assert.deepEqual(plain(CORNER_OPTIONS.map(item => item.value)), ['pill', 'rounded', 'rounded-lg', 'square']);
  const changes = [];
  const props = { theme: {}, onChange: patch => changes.push(patch), scope: { updated: true, motion: false, buttons: true, photo: false, blockShapes: false } };
  const trees = [controls.SocialControls(props), controls.LinkControls(props)].map(tree => studioExpand(tree, ['SegmentedChoice']));
  for (const tree of trees) assert.equal(find(tree, node => node.type === 'select').length, 0, 'no native drop-down is left');
  const labelled = label => trees.flatMap(tree => find(tree, node => node.props?.role === 'radiogroup')).filter(group => group.props['aria-labelledby'] === `studio-seg-${label.replace(/\W+/g, '-').toLowerCase()}`);
  for (const label of ['Icon style', 'Icon placement', 'Button corners']) assert.equal(labelled(label).length, 1, label);
  const style = find(trees[0], node => node.props?.['data-value'] === 'colored')[0];
  style.props.onClick();
  const below = find(trees[0], node => node.props?.['data-value'] === 'below')[0];
  below.props.onClick();
  const square = find(trees[1], node => node.props?.['data-value'] === 'square')[0];
  square.props.onClick();
  assert.deepEqual(plain(changes), [{ socialIconStyle: 'colored' }, { socialPosition: 'below' }, { buttonShape: 'square' }]);
});

test('the section is found as Links & icons, and the old words still search', () => {
  assert.equal(styleGroup('buttons').name, 'Links & icons');
  for (const word of ['buttons', 'button', 'links', 'icons', 'social']) {
    const ids = searchStyleSettings(word).map(match => match.setting.id);
    assert.ok(ids.includes('buttons-icon-style'), `${word} finds the icon settings`);
    assert.ok(ids.includes('buttons-style'), `${word} finds the button style`);
  }
});
