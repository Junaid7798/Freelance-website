const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements } = require('./studio-hook-harness.cjs');
const placement = { xPercent: 20, yPx: 40, widthPercent: 50, minHeightPx: 80, rotation: 0, layer: 3 };
const blocks = ['one', 'flow', 'two'].map(id => ({ id, type: 'link', title: id }));
const props = { profile: {}, section: { id: 'section', mobileColumns: 1, columns: 2 }, blocks,
  elements: [{ blockId: 'one', desktop: placement }, { blockId: 'two', desktop: { ...placement, yPx: 200 }, mobile: { ...placement, yPx: 10 } }], label: 'My canvas' };
const blockMock = { CustomBlock: ({ block }) => React.createElement('a', { href: `/${block.id}` }, block.title) };
const canvas = tree => studioElements(tree, node => node.props.className === 'freeform-section-v2')[0];

test('SSR keeps block semantics and DOM order in safe normal flow with independent mobile placement', () => {
  const { FreeformSection } = loadTs('src/components/profile/custom/FreeformSection.tsx', { './CustomBlock': blockMock });
  const html = renderToStaticMarkup(React.createElement(FreeformSection, props));
  assert.match(html, /data-positioning="flow"/);
  assert.ok(html.indexOf('href="/one"') < html.indexOf('href="/flow"'));
  assert.ok(html.indexOf('href="/flow"') < html.indexOf('href="/two"'));
  assert.match(html, /--freeform-desktop-x:20%/);
  assert.match(html, /--freeform-mobile-y:10px/);
  assert.equal((html.match(/data-mobile-placement="true"/g) ?? []).length, 1);
});

test('geometry accounts for content growth and rotated width without shortening the placement minimum', () => {
  const { placementBottom } = loadTs('src/components/profile/custom/freeformGeometry.ts');
  assert.equal(placementBottom(placement), 120);
  assert.equal(placementBottom(placement, { width: 200, height: 400 }), 440);
  assert.equal(placementBottom({ ...placement, rotation: 90 }, { width: 200, height: 80 }), 180);
  assert.equal(placementBottom(placement, { width: 200, height: 20 }), 120);
});

test('observer measures growing content, activates positioning, and disconnects on cleanup', () => {
  const hooks = studioHookHarness();
  const cleanups = [];
  let resized;
  let observed = 0;
  let disconnected = 0;
  const nodes = new Map(blocks.map(block => [block.id, { offsetWidth: 200, offsetHeight: 80 }]));
  const react = { ...hooks.react, useEffect: (effect, deps) => hooks.react.useEffect(() => { cleanups.push(effect()); }, deps) };
  class Observer {
    constructor(callback) { resized = callback; }
    observe() { observed++; }
    disconnect() { disconnected++; }
  }
  const { FreeformSection } = loadTs('src/components/profile/custom/FreeformSection.tsx', {
    react, './CustomBlock': blockMock, __globals: { ResizeObserver: Observer },
  });
  const render = () => hooks.render(() => FreeformSection(props), tree => {
    studioElements(tree, node => node.props['data-canvas-block']).forEach(node => node.props.ref(nodes.get(node.props['data-canvas-block'])));
  });
  render();
  assert.equal(observed, 3);
  assert.equal(canvas(render()).props['data-positioning'], 'measured');
  nodes.get('two').offsetHeight = 500;
  resized();
  assert.equal(canvas(render()).props.style['--freeform-desktop-space'], '700px');
  assert.equal(canvas(render()).props.style['--freeform-mobile-space'], '510px');
  cleanups[0]();
  assert.equal(disconnected, 1);
});

test('missing observer retains normal flow and CSS uses the existing container breakpoint without clipping', () => {
  const hooks = studioHookHarness();
  const { FreeformSection } = loadTs('src/components/profile/custom/FreeformSection.tsx', {
    react: hooks.react, './CustomBlock': blockMock, __globals: { ResizeObserver: undefined },
  });
  assert.equal(canvas(hooks.render(() => FreeformSection(props))).props['data-positioning'], 'flow');
  const css = fs.readFileSync('src/components/profile/custom/freeform.css', 'utf8');
  assert.match(css, /@container \(min-width: 640px\)/);
  assert.match(css, /overflow: visible/);
  assert.doesNotMatch(css, /overflow:\s*(hidden|clip)/);
});

test('omitted blocks stay in flow, unused references reserve no space, and no mobile placements add no gap', () => {
  const hooks = studioHookHarness();
  const { FreeformSection } = loadTs('src/components/profile/custom/FreeformSection.tsx', { react: hooks.react, './CustomBlock': blockMock });
  const tree = hooks.render(() => FreeformSection({ ...props, elements: [
    { blockId: 'one', desktop: placement }, { blockId: 'missing', desktop: { ...placement, yPx: 9000 } },
  ] }));
  assert.equal(canvas(tree).props['data-mobile-positioning'], undefined);
  assert.equal(canvas(tree).props.style['--freeform-mobile-space'], '0px');
  assert.equal(canvas(tree).props.style['--freeform-desktop-space'], '120px');
  const items = studioElements(tree, node => node.props['data-canvas-block']);
  assert.deepEqual(items.map(item => item.props['data-canvas-block']), ['one', 'flow', 'two']);
  assert.equal(items[1].props['data-desktop-placement'], undefined);
  const css = fs.readFileSync('src/components/profile/custom/freeform.css', 'utf8');
  assert.match(css, /\.freeform-section-v2 > \.freeform-section-v2-space \{ display: none/);
  assert.match(css, /\[data-mobile-positioning="true"\] > \.freeform-section-v2-space/);
});

test('section edit action is outside positioned space and preserves section presentation attributes', () => {
  const hooks = studioHookHarness();
  const edits = [];
  const { FreeformSection } = loadTs('src/components/profile/custom/FreeformSection.tsx', { react: hooks.react, './CustomBlock': blockMock });
  const tree = hooks.render(() => FreeformSection({ ...props, section: { ...props.section, surface: 'card', gap: 'roomy', width: 'full-bleed' },
    editing: { selectedTarget: { kind: 'section', sectionId: 'section' }, onEdit: target => edits.push(target) } }));
  assert.equal(tree.props['data-surface'], 'card');
  assert.equal(tree.props['data-width'], 'full-bleed');
  const button = studioElements(tree, node => node.type === 'button')[0];
  assert.equal(button.props['aria-label'], 'Edit My canvas');
  assert.equal(button.props['aria-pressed'], true);
  assert.equal(studioElements(canvas(tree), node => node.type === 'button').length, 0);
  button.props.onClick();
  assert.equal(edits[0].sectionId, 'section');
});
