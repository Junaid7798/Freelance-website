const React = require('react');
const assert = require('node:assert/strict');

function hooksHarness() {
  const slots = [];
  let index = 0;
  let effects = [];
  let mounted = true;
  let writesAfterUnmount = 0;
  const hooks = { ...React,
    useState(initial) { const slot = index++; if (!(slot in slots)) slots[slot] = typeof initial === 'function' ? initial() : initial;
      return [slots[slot], value => { if (!mounted) writesAfterUnmount++; slots[slot] = typeof value === 'function' ? value(slots[slot]) : value; }]; },
    useRef(initial) { const slot = index++; if (!(slot in slots)) slots[slot] = { current: initial }; return slots[slot]; },
    useEffect(effect, dependencies) { const slot = index++; const previous = slots[slot];
      if (previous && dependencies?.every((value, position) => Object.is(value, previous.dependencies[position]))) return;
      effects.push(() => { previous?.cleanup?.(); slots[slot] = { dependencies, cleanup: effect() }; }); },
    useCallback: callback => callback, useMemo: callback => callback(), useContext: context => context._currentValue,
  };
  return { hooks, render(callback) { index = 0; const tree = callback(); const pending = effects; effects = []; pending.forEach(effect => effect()); return tree; },
    unmount() { slots.forEach(slot => slot?.cleanup?.()); mounted = false; }, get writesAfterUnmount() { return writesAfterUnmount; } };
}

function elements(tree, predicate) {
  if (!tree || typeof tree !== 'object') return [];
  return [...(predicate(tree) ? [tree] : []), ...React.Children.toArray(tree.props?.children).flatMap(child => elements(child, predicate))];
}

function content(tree) {
  if (typeof tree === 'string') return tree;
  return tree && typeof tree === 'object' ? React.Children.toArray(tree.props?.children).map(content).join('') : '';
}

function button(tree, label) {
  const found = elements(tree, node => node.type === 'button' && content(node).includes(label))[0];
  assert.ok(found, `Button ${label}`); return found;
}

module.exports = { hooksHarness, elements, content, button };
