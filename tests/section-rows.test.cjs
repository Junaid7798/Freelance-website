const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements } = require('./studio-hook-harness.cjs');
const plain = value => JSON.parse(JSON.stringify(value));
const section = id => ({ id, arrangement: 'list', columns: 1, mobileColumns: 1, aspect: 'auto', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content' });
const block = (id, section) => ({ id, type: 'link', title: id, isActive: true, sortOrder: 0, metadata: { section, span: 4 } });

function fixture(sectionCount = 2, blocks = [block('one', 'a'), block('two', 'b')]) {
  const hooks = studioHookHarness(), commits = [], selected = [], moves = [], gestures = [];
  const { SectionRows } = loadTs('src/components/studio/SectionRows.tsx', { react: { ...hooks.react, useId: () => 'new-section-layout' },
    __globals: { crypto, structuredClone, requestAnimationFrame: callback => callback() } });
  const profile = { id: 'profile', blocks,
    pageLayout: { version: 1, enabled: true, sections: Array.from({ length: sectionCount }, (_, i) => section(String.fromCharCode(97 + i))) } };
  const tree = hooks.render(() => SectionRows({ profile,
    onCommit: (...args) => commits.push(args), onSelectSection: id => selected.push(id),
    onMove: (...args) => moves.push(args), beginEdit: () => gestures.push('begin'), endEdit: () => gestures.push('end'),
    renderBlock: (item, index, section, items) => React.createElement('li', { 'data-rendered-block': item.id, items, index }),
  }));
  const menus = studioElements(tree, node => node.props.items && node.props.blockId);
  const menu = (id, item) => menus.find(node => node.props.blockId === id).props.items.find(value => value.id === item);
  return { profile, tree, commits, selected, moves, gestures, menu };
}

test('section menu opens inline settings and settings dispatch one structural commit', () => {
  const f = fixture();
  const detail = studioElements(f.tree, node => node.props['data-section-settings'] === 'a')[0];
  let focused = 0;
  const target = { open: false, querySelector: () => ({ focus() { focused++; } }) };
  detail.props.ref(target);
  f.menu('a', 'settings').onSelect();
  assert.equal(target.open, true);
  assert.equal(focused, 1);
  const settings = studioElements(detail, node => node.props.section)[0];
  settings.props.beginEdit(); settings.props.onChange({ name: 'Work', arrangement: 'grid' }); settings.props.endEdit();
  assert.deepEqual(f.gestures, ['begin', 'end']);
  assert.equal(f.commits.length, 1);
  assert.equal(f.commits[0][0], 'section-edit');
  assert.equal(f.commits[0][2].pageLayout.sections[0].name, 'Work');
  assert.equal(f.commits[0][2].blocks[0].metadata.span, 4);
});

test('section menu deletion moves content without deleting blocks in one commit', () => {
  const f = fixture();
  f.menu('a', 'delete').onSelect();
  assert.equal(f.commits.length, 1);
  assert.equal(f.commits[0][0], 'section-delete');
  assert.deepEqual(plain(f.commits[0][2].blocks.map(item => [item.id, item.metadata.section])), [['one', 'b'], ['two', 'b']]);
  assert.deepEqual(plain(f.profile.blocks.map(item => item.metadata.section)), ['a', 'b']);
});

test('section UI explains the final-section and duplication limits', () => {
  const one = fixture(1, [block('one', 'a')]);
  assert.equal(one.menu('a', 'delete').disabled, true);
  assert.match(one.menu('a', 'delete').label, /A page needs at least one section/);
  const fullSections = fixture(12);
  assert.equal(fullSections.menu('a', 'duplicate').disabled, true);
  const fullBlocks = fixture(2, Array.from({ length: 60 }, (_, index) => block(`item-${index}`, 'a')));
  assert.equal(fullBlocks.menu('a', 'duplicate').disabled, true);
  assert.match(fullBlocks.menu('a', 'duplicate').label, /60 content blocks/);
});

test('each block gets a non-drag move action for every section', () => {
  const f = fixture(3);
  const row = studioElements(f.tree, node => node.props['data-rendered-block'] === 'one')[0];
  assert.equal(row.props.items.length, 3);
  assert.equal(row.props.items[0].disabled, true);
  assert.equal(row.props.items[2].label, 'Move to section: Section 3');
  row.props.items[2].onSelect();
  assert.equal(f.moves.length, 1);
  assert.equal(f.moves[0][0].id, 'one');
  assert.equal(f.moves[0][1], 'c');
});
