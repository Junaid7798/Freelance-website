const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness } = require('./studio-hook-harness.cjs');
const plain = value => JSON.parse(JSON.stringify(value));
const section = id => ({ id, arrangement: 'grid', columns: 4, mobileColumns: 2, aspect: 'auto', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content' });
const source = () => ({ id: 'profile', themeConfig: { fontFamily: 'serif', composition: 'canvas-v2' }, pageLayout: { version: 1, enabled: true, sections: ['a', 'empty', 'b'].map(section) }, blocks: [{ id: 'one', type: 'link', title: 'One', sortOrder: 0, metadata: { section: 'a', span: 4, layout: 'half' } }, { id: 'two', type: 'link', title: 'Two', sortOrder: 1, metadata: { section: 'b' } }] });
function elements(tree, predicate) {
  if (!tree || typeof tree !== 'object') return [];
  return [...(predicate(tree) ? [tree] : []), ...React.Children.toArray(tree.props?.children).flatMap(child => elements(child, predicate))];
}
test('custom layout controls keep stored sections when returning to template and re-enabling', () => {
  const { CustomLayoutControls } = loadTs('src/components/studio/CustomLayoutControls.tsx', { __globals: { crypto, structuredClone } });
  const profile = source(); const changes = [];
  const tree = CustomLayoutControls({ profile, onChange: next => changes.push(next) });
  elements(tree, node => node.type === 'button' && node.props.children === 'Template layout')[0].props.onClick();
  assert.equal(changes[0].pageLayout.enabled, false);
  assert.deepEqual(plain(changes[0].pageLayout.sections), plain(profile.pageLayout.sections));
  const dormant = CustomLayoutControls({ profile: changes[0], onChange: next => changes.push(next) });
  elements(dormant, node => node.type === 'button' && node.props.children === 'Custom layout')[0].props.onClick();
  assert.deepEqual(plain(changes[1].blocks), plain(profile.blocks));
  assert.equal(changes[1].themeConfig, profile.themeConfig);
});
test('start blank puts all existing blocks in one list section', () => {
  const { CustomLayoutControls } = loadTs('src/components/studio/CustomLayoutControls.tsx', { __globals: { crypto, structuredClone } });
  let changed; const profile = source();
  const tree = CustomLayoutControls({ profile, onChange: next => { changed = next; } });
  elements(tree, node => node.type === 'button' && node.props.children === 'Start blank')[0].props.onClick();
  assert.equal(changed.pageLayout.sections.length, 1);
  assert.equal(changed.pageLayout.sections[0].arrangement, 'list');
  assert.deepEqual(plain(changed.blocks.map(block => block.id)), ['one', 'two']);
  assert.equal(changed.blocks[0].metadata.span, 4);
  assert.equal(changed.blocks[0].metadata.layout, 'half');
});
test('custom layout appearance scope wins over the saved template composition', () => {
  const { appearanceScope } = loadTs('src/lib/studio/appearanceScope.ts');
  assert.deepEqual(plain(appearanceScope(source().themeConfig, source())), { updated: false, motion: true, buttons: true, photo: true, blockShapes: false });
});
test('section reorder anchors reach empty sections and describe the final position', () => {
  const { sectionDropTargets, sectionMoveAnnouncement } = loadTs('src/lib/studio/sectionReorder.ts');
  const targets = sectionDropTargets(source(), 'one');
  assert.deepEqual(plain(targets.map(target => [target.sectionId, target.position])), [['a', 0], ['empty', 0], ['b', 0], ['b', 1]]);
  assert.equal(sectionMoveAnnouncement(targets[1]), 'Moved to Section 2, position 1');
});
test('section settings expose essentials and all advanced choices without changing stored span', () => {
  const hooks = studioHookHarness();
  const { SectionSettings } = loadTs('src/components/studio/SectionSettings.tsx', { react: hooks.react });
  const changes = []; const edits = [];
  const tree = hooks.render(() => SectionSettings({ section: section('a'), onChange: patch => changes.push(patch), beginEdit: () => edits.push('begin'), endEdit: () => edits.push('end') }));
  const controls = elements(tree, node => typeof node.props.label === 'string');
  assert.deepEqual(controls.map(node => node.props.label), ['Section name', 'Arrangement', 'Desktop columns', 'Mobile columns', 'Image aspect', 'Gap', 'Space above', 'Alignment', 'Surface', 'Width']);
  controls.find(node => node.props.label === 'Desktop columns').props.onChange('2');
  assert.deepEqual(plain(changes[0]), { columns: 2 });
  const name = controls.find(node => node.props.label === 'Section name');
  name.props.onFocus(); name.props.onChange('Work'); name.props.onBlur();
  assert.deepEqual(edits, ['begin', 'end']);
  assert.deepEqual(plain(changes[1]), { name: 'Work' });
});

test('section starting points apply a single layout change without replacing content or imagery', () => {
  const hooks = studioHookHarness();
  const { SectionSettings } = loadTs('src/components/studio/SectionSettings.tsx', { react: hooks.react });
  const changes = [];
  const tree = hooks.render(() => SectionSettings({ section: section('a'), onChange: patch => changes.push(patch) }));
  elements(tree, node => node.type === 'button' && node.props.children === 'Two-column grid')[0].props.onClick();
  assert.equal(changes.length, 1);
  assert.deepEqual(plain(changes[0]), { arrangement: 'grid', columns: 2, mobileColumns: 1, gap: 'normal', surface: 'none', width: 'content' });
});

test('section names keep spaces while typing and follow stored names after blur or undo', () => {
  const hooks = studioHookHarness();
  const { SectionSettings } = loadTs('src/components/studio/SectionSettings.tsx', { react: hooks.react });
  let current = { ...section('a'), name: 'My' };
  const render = () => elements(hooks.render(() => SectionSettings({ section: current,
    onChange: patch => { current = { ...current, name: patch.name.trim() }; } })), node => node.props.label === 'Section name')[0];
  render().props.onFocus();
  render().props.onChange('My ');
  assert.equal(render().props.value, 'My ');
  render().props.onChange('My work');
  assert.equal(current.name, 'My work');
  render().props.onBlur();
  current = { ...current, name: 'Restored name' };
  assert.equal(render().props.value, 'Restored name');
});

