const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { loadTs } = require('./helpers.cjs');

function elements(tree, predicate) {
  if (!tree || typeof tree !== 'object') return [];
  return [...(predicate(tree) ? [tree] : []), ...React.Children.toArray(tree.props?.children).flatMap(child => elements(child, predicate))];
}

function harness() {
  const slots = [];
  let index = 0;
  const history = [];
  const rendered = [];
  const effects = [];
  class Element { constructor() { this.isConnected = true; this.focusCalls = 0; } focus() { this.focusCalls++; } }
  const opener = new Element();
  const document = { activeElement: opener };
  const ArchetypeView = ({ profile }) => { rendered.push(profile); return React.createElement('div', null, profile.purpose); };
  const hooks = { ...React,
    useState(initial) { const slot = index++; if (!(slot in slots)) slots[slot] = initial; return [slots[slot], value => { slots[slot] = value; }]; },
    useRef(initial) { const slot = index++; if (!(slot in slots)) slots[slot] = { current: initial }; return slots[slot]; },
    useEffect(effect) { effects.push(effect); },
  };
  const { VisualDesignConfigurator } = loadTs('src/components/landing/VisualDesignConfigurator.tsx', {
    react: hooks,
    'next/link': ({ href, children, ...props }) => React.createElement('a', { href, ...props }, children),
    '@/components/ArchetypeView': { ArchetypeView },
    '@/lib/templates/model': { buildTemplatePreview: purpose => ({ purpose }) },
    '@/lib/visualDesigns/restyle': { restyleWithVisualDesign: (revision, profile, layout) => ({ ...profile, revision, layout }) },
    __globals: { HTMLElement: Element, document, window: { location: { href: 'https://flought.com/' }, history: { replaceState: (_, __, href) => history.push(href) } } },
  });
  const render = props => { index = 0; return VisualDesignConfigurator(props); };
  return { render, history, rendered, ArchetypeView, effects, document, opener, Element };
}

test('configurator restores incoming selection, renders one illustrative page and updates a validated share URL', () => {
  const view = harness();
  const props = { revision: 'signal:v1', purpose: 'frame', layout: 'stack', onClose() {} };
  let tree = view.render(props);
  assert.equal(elements(tree, item => item.type === 'div' && item.props.className === 'gallery-render').length, 1);
  assert.equal(elements(tree, item => item.type === 'select')[0].props.value, 'frame');
  assert.equal(elements(tree, item => item.type === 'input' && item.props.type === 'radio').find(item => item.props.checked).props.value, 'stack');
  assert.equal(elements(tree, item => item.type === view.ArchetypeView)[0].props.profile.purpose, 'frame');
  assert.ok(elements(tree, item => item.type === 'p' && String(item.props.className).includes('visual-preview-caption')).length);

  elements(tree, item => item.type === 'select')[0].props.onChange({ target: { value: 'gather' } });
  tree = view.render(props);
  assert.equal(elements(tree, item => item.type === view.ArchetypeView)[0].props.profile.purpose, 'gather');
  assert.equal(view.history.at(-1), '/?design=signal%3Av1&purpose=gather&layout=stack#templates');
  const directory = elements(tree, item => item.type === 'input' && item.props.type === 'radio').find(item => item.props.value === 'grid');
  directory.props.onChange();
  view.render(props);
  assert.equal(view.history.at(-1), '/?design=signal%3Av1&purpose=gather&layout=grid#templates');
});

test('Strict Mode effect replay keeps the dialog open and retains its original focus target', () => {
  const view = harness();
  const tree = view.render({ revision: 'lens:v1', onClose() {} });
  const modal = { open: false, opens: 0, showModal() { this.open = true; this.opens++; } };
  tree.props.ref.current = modal;
  const cleanup = view.effects[0]();
  assert.equal(modal.open, true);
  cleanup();
  assert.equal(modal.open, true);
  const insideDialog = new view.Element();
  view.document.activeElement = insideDialog;
  view.effects[0]()();
  assert.equal(modal.opens, 1);
  assert.equal(view.opener.focusCalls, 2);
  assert.equal(insideDialog.focusCalls, 0);
});
