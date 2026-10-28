const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements } = require('./studio-hook-harness.cjs');
const plain = value => JSON.parse(JSON.stringify(value));
const section = (id, arrangement = 'grid') => ({ id, arrangement, columns: 2, mobileColumns: 1, aspect: 'auto', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content' });
const source = () => ({ id: 'page', themeConfig: {}, timezone: 'UTC', socials: [], blocks: [
  { id: 'two', type: 'link', title: 'Two', sortOrder: 0, isActive: true, metadata: { section: 'b', span: 4 } },
  { id: 'one', type: 'link', title: 'One', sortOrder: 1, isActive: true, metadata: { section: 'unknown', span: 3, product: { v: 1, relationship: 'affiliate' } } },
], pageLayout: { version: 1, enabled: true, sections: [section('a'), section('empty'), section('b')] } });

function panelFixture(commerceEnabled = true, selectedBlockId = 'one') {
  const hooks = studioHookHarness(), commits = [], changes = [];
  const reorder = { liftedId: null, reordering: false, handleProps: index => ({ index }) };
  const { ContentPanel } = loadTs('src/components/studio/ContentPanel.tsx', {
    react: hooks.react, '@/lib/schedule': { useScheduleNow: () => 0 },
    './useContentEditRequest': { useContentEditRequest: () => ({ identityOpen: false, setIdentityOpen() {}, headingRef: {}, blockRef: {} }) },
    './useSectionEditRequest': { useSectionEditRequest() {} },
    './useBlockReorder': { useBlockReorder: () => reorder }, './useSectionBlockReorder': { useSectionBlockReorder: () => reorder },
  });
  const profile = source();
  const tree = hooks.render(() => ContentPanel({ profile, onChange: next => changes.push(next), onCommit: (...args) => commits.push(args), commerceEnabled, selectedBlockId, history: {}, socialsRevision: 0 }));
  const rows = studioElements(tree, node => node.props.renderBlock)[0];
  return { profile, rows, tree, commits, changes };
}

test('section rows and move controls share repaired membership and canonical ordering', () => {
  const { profile, rows, commits } = panelFixture();
  assert.deepEqual(plain(rows.props.profile.blocks.map(block => block.id)), ['one', 'two']);
  assert.equal(rows.props.profile.blocks[0].metadata.section, 'a');
  const row = rows.props.renderBlock(rows.props.profile.blocks[0], 0, section('a'));
  row.props.actions.move(1);
  assert.equal(commits.length, 1);
  assert.equal(commits[0][0], 'move-to-section');
  assert.deepEqual(plain(commits[0][2].blocks.map(block => [block.id, block.metadata.section])), [['two', 'b'], ['one', 'b']]);
  assert.equal(profile.blocks[1].metadata.section, 'unknown');
});

test('grid spans commit once, retain product metadata, and replace legacy shape controls', () => {
  const { rows, commits } = panelFixture();
  const row = rows.props.renderBlock(rows.props.profile.blocks[0], 0, section('a'));
  const span = studioElements(row, node => node.props.label === 'Grid span')[0];
  span.props.onChange('4');
  assert.equal(commits.length, 1);
  assert.equal(commits[0][0], 'span');
  assert.equal(commits[0][2].blocks[0].metadata.span, 4);
  assert.equal(commits[0][2].blocks[0].metadata.product.relationship, 'affiliate');
  const editor = studioElements(row, node => node.props.customLayout !== undefined)[0];
  assert.equal(editor.props.customLayout, true);
  assert.equal(editor.props.shapes, undefined);
  for (const arrangement of ['list', 'carousel']) {
    const other = rows.props.renderBlock(rows.props.profile.blocks[0], 0, section('a', arrangement));
    assert.equal(studioElements(other, node => node.props.label === 'Grid span').length, 0);
    assert.equal(rows.props.profile.blocks[0].metadata.span, 3);
  }
  const fullRow = rows.props.renderBlock({ ...rows.props.profile.blocks[0], type: 'lead_capture' }, 0, section('a'));
  assert.equal(studioElements(fullRow, node => node.props.label === 'Grid span').length, 0);
});

test('move to section fallback commits membership and order together, including empty sections', () => {
  const { rows, commits } = panelFixture();
  rows.props.onMove(rows.props.profile.blocks[0], 'empty');
  assert.equal(commits.length, 1);
  assert.equal(commits[0][0], 'move-to-section');
  assert.deepEqual(plain(commits[0][2].blocks.map(block => [block.id, block.sortOrder, block.metadata.section])), [['one', 0, 'empty'], ['two', 1, 'b']]);
});

test('capability disabled keeps custom section writers absent', () => {
  const { rows, tree } = panelFixture(false);
  assert.equal(rows, undefined);
  assert.equal(studioElements(tree, node => node.props.label === 'Grid span').length, 0);
});

test('paused layout writers preserve raw membership during ordinary title and visibility edits', () => {
  const { profile, tree, changes, commits } = panelFixture(false);
  delete profile.blocks[0].metadata.section;
  const editor = studioElements(tree, node => node.props.customLayout === false && node.props.block.id === 'one')[0];
  editor.props.onChange({ title: 'Updated title' });
  assert.equal(changes.length, 1);
  assert.equal(changes[0].blocks[1].title, 'Updated title');
  assert.equal(changes[0].blocks[1].metadata.section, 'unknown');
  assert.equal(Object.hasOwn(changes[0].blocks[0].metadata, 'section'), false);
  assert.deepEqual(plain(changes[0].pageLayout), plain(profile.pageLayout));
  const row = studioElements(tree, node => node.props.actions && node.props.block.id === 'one')[0];
  row.props.actions.toggleVisible();
  assert.equal(commits.length, 1);
  assert.equal(commits[0][2].blocks[1].metadata.section, 'unknown');
  assert.equal(Object.hasOwn(commits[0][2].blocks[0].metadata, 'section'), false);
  assert.equal(commits[0][2].pageLayout, undefined);
});
