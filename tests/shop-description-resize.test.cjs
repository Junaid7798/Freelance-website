const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { loadTs } = require('./helpers.cjs');

function harness(initiallyExpandable) {
  const slots = [];
  const node = { scrollHeight: 90, clientHeight: 48 };
  let cursor = 0;
  let effect;
  let dependencies;
  let previousDependencies;
  let cleanup;
  let resize;
  let writes = 0;
  let disconnects = 0;
  const react = { ...React,
    useRef: () => ({ current: node }),
    useState(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = initial;
      return [slots[index], value => {
        const next = typeof value === 'function' ? value(slots[index]) : value;
        if (!Object.is(next, slots[index])) writes++;
        slots[index] = next;
      }];
    },
    useEffect(callback, deps) { effect = callback; dependencies = deps; },
  };
  class ResizeObserver {
    constructor(callback) { resize = callback; }
    observe() {}
    disconnect() { disconnects++; resize = undefined; }
  }
  const { ProductDescriptionExpand } = loadTs('src/components/profile/product/ProductDescriptionExpand.tsx', {
    react, __globals: { ResizeObserver },
  });
  return {
    node,
    render() {
      cursor = 0;
      return ProductDescriptionExpand({ text: 'A long product description.', controlId: 'description', initiallyExpandable });
    },
    commit() {
      if (previousDependencies && dependencies.every((value, index) => Object.is(value, previousDependencies[index]))) return;
      cleanup?.();
      cleanup = effect();
      previousDependencies = dependencies;
    },
    resize() { resize?.(); },
    writes: () => writes,
    disconnects: () => disconnects,
  };
}

function button(tree) {
  return React.Children.toArray(tree.props.children).find(child => child.type === 'button');
}

test('collapsed text removes Read more when it fits after resize and restores it when clipped', () => {
  const view = harness(true);
  assert.ok(button(view.render()));
  view.commit();
  view.node.scrollHeight = 48;
  view.resize();
  assert.equal(button(view.render()), undefined);
  view.commit();
  const writes = view.writes();
  view.resize();
  view.resize();
  assert.equal(view.writes(), writes);
  view.node.scrollHeight = 90;
  view.resize();
  assert.ok(button(view.render()));
});

test('expanded text stays open on resize and remeasures after collapse', () => {
  const view = harness(true);
  view.render();
  view.commit();
  button(view.render()).props.onClick();
  assert.equal(button(view.render()).props['aria-expanded'], true);
  view.commit();
  assert.equal(view.disconnects(), 1);
  view.node.scrollHeight = 48;
  view.resize();
  assert.equal(button(view.render()).props.children, 'Show less');
  button(view.render()).props.onClick();
  view.render();
  view.commit();
  assert.equal(button(view.render()), undefined);
});

test('first render preserves the supplied hydration fallback until measurement', () => {
  const view = harness(true);
  view.node.scrollHeight = 48;
  assert.ok(button(view.render()));
  view.commit();
  assert.equal(button(view.render()), undefined);
});
