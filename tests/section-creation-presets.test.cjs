const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements } = require('./studio-hook-harness.cjs');

function setup(count = 1) {
  const hooks = studioHookHarness();
  const commits = [];
  const { SectionRows } = loadTs('src/components/studio/SectionRows.tsx', {
    react: { ...hooks.react, useId: () => 'section-preset' },
    __globals: { crypto, structuredClone, requestAnimationFrame: callback => callback() },
  });
  const profile = { blocks: [], pageLayout: { version: 1, enabled: true, sections: Array.from({ length: count }, (_, index) => ({
    id: `section-${index}`, arrangement: 'list', columns: 1, mobileColumns: 1, aspect: 'auto', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content',
  })) } };
  const render = () => hooks.render(() => SectionRows({ profile, onCommit: (...args) => commits.push(args),
    renderBlock: () => null, onMove() {}, onSelectSection() {} }));
  return { commits, render };
}

test('new section presets create an empty responsive section in one undoable commit', () => {
  const { commits, render } = setup();
  studioElements(render(), node => node.type === 'select')[0].props.onChange({ target: { value: 'grid' } });
  studioElements(render(), node => node.type === 'button' && node.props.children === 'Add section')[0].props.onClick();
  assert.equal(commits.length, 1);
  const [action, title, patch] = commits[0];
  assert.equal(action, 'section-add');
  assert.equal(title, 'Two-column grid');
  assert.equal(patch.blocks.length, 0);
  assert.equal(patch.pageLayout.sections.length, 2);
  assert.equal(patch.pageLayout.sections[1].columns, 2);
  assert.equal(patch.pageLayout.sections[1].mobileColumns, 1);
});

test('section creation uses an associated label and disables both controls at the section limit', () => {
  const { render } = setup(12);
  const tree = render();
  const select = studioElements(tree, node => node.type === 'select')[0];
  assert.equal(select.props.disabled, true);
  assert.equal(studioElements(tree, node => node.type === 'label')[0].props.htmlFor, select.props.id);
  assert.equal(studioElements(tree, node => node.type === 'button' && node.props.children === 'Add section')[0].props.disabled, true);
});

test('an unknown preset reports an error without creating a section', () => {
  const { commits, render } = setup();
  studioElements(render(), node => node.type === 'select')[0].props.onChange({ target: { value: 'missing' } });
  studioElements(render(), node => node.type === 'button' && node.props.children === 'Add section')[0].props.onClick();
  assert.equal(commits.length, 0);
  assert.equal(studioElements(render(), node => node.props.role === 'alert').length, 1);
});
