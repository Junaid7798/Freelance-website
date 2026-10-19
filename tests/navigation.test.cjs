const assert = require('node:assert/strict');
const test = require('node:test');
const { loadTs } = require('./helpers.cjs');

function navigationHarness() {
  const slots = [];
  const pendingEffects = [];
  const listeners = new Map();
  let index = 0;
  let firstLinkFocus = 0;
  let toggleFocus = 0;
  let viewportListener;
  class Element {
    constructor(parent = null) { this.parent = parent; }
    contains(target) { return target === this || target.parent === this; }
  }
  const header = new Element();
  const outside = new Element();
  const inside = new Element(header);
  const react = {
    useState(initial) {
      const key = index++;
      if (!(key in slots)) slots[key] = initial;
      return [slots[key], (value) => { slots[key] = typeof value === 'function' ? value(slots[key]) : value; }];
    },
    useRef(initial) {
      const key = index++;
      if (!(key in slots)) slots[key] = { current: initial };
      return slots[key];
    },
    useEffect(effect, dependencies) {
      const key = index++;
      const previous = slots[key];
      if (previous && dependencies.every((value, position) => value === previous.dependencies[position])) return;
      pendingEffects.push(() => {
        previous?.cleanup?.();
        slots[key] = { dependencies, cleanup: effect() };
      });
    },
  };
  const document = {
    addEventListener(name, listener) { listeners.set(name, listener); },
    removeEventListener(name, listener) { if (listeners.get(name) === listener) listeners.delete(name); },
  };
  const viewport = {
    addEventListener(name, listener) { assert.equal(name, 'change'); viewportListener = listener; },
    removeEventListener(name, listener) { if (viewportListener === listener) viewportListener = undefined; },
  };
  const { useMobileNavigation } = loadTs('src/components/navigation/useMobileNavigation.ts', {
    react,
    __globals: { document, Node: Element, window: { matchMedia: () => viewport } },
  });
  function render() {
    index = 0;
    const navigation = useMobileNavigation();
    navigation.headerRef.current = header;
    navigation.menuRef.current = { querySelector: () => ({ focus: () => { firstLinkFocus++; } }) };
    navigation.toggleRef.current = { focus: () => { toggleFocus++; } };
    pendingEffects.splice(0).forEach((run) => run());
    return navigation;
  }
  return {
    render,
    listeners,
    inside,
    outside,
    focusCounts: () => ({ firstLinkFocus, toggleFocus }),
    viewportChange: (matches) => viewportListener?.({ matches }),
    hasViewportListener: () => Boolean(viewportListener),
  };
}

test('mobile navigation focuses links, restores focus on Escape, and cleans up listeners', () => {
  const view = navigationHarness();
  assert.equal(view.render().open, false);
  assert.equal(view.listeners.size, 0);
  view.render().toggle();
  assert.equal(view.render().open, true);
  assert.deepEqual(view.focusCounts(), { firstLinkFocus: 1, toggleFocus: 0 });
  let prevented = false;
  view.listeners.get('keydown')({ key: 'Escape', preventDefault: () => { prevented = true; } });
  assert.equal(view.render().open, false);
  assert.equal(prevented, true);
  assert.deepEqual(view.focusCounts(), { firstLinkFocus: 1, toggleFocus: 1 });
  assert.equal(view.listeners.size, 0);
  assert.equal(view.hasViewportListener(), false);
});

test('mobile navigation closes for outside interaction and desktop resize', () => {
  const view = navigationHarness();
  view.render().toggle();
  view.render();
  view.listeners.get('pointerdown')({ target: view.inside });
  assert.equal(view.render().open, true);
  view.listeners.get('pointerdown')({ target: view.outside });
  assert.equal(view.render().open, false);
  view.render().toggle();
  view.render();
  view.listeners.get('focusin')({ target: view.outside });
  assert.equal(view.render().open, false);
  view.render().toggle();
  view.render();
  view.viewportChange(false);
  assert.equal(view.render().open, true);
  view.viewportChange(true);
  assert.equal(view.render().open, false);
  assert.equal(view.hasViewportListener(), false);
});
