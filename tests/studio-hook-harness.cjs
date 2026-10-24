const React = require('react');

function studioHookHarness() {
  const slots = [];
  let index = 0;
  let changed = false;
  let rendering = false;
  let effects = [];
  const react = { ...React,
    useState(initial) {
      const slot = index++;
      if (!(slot in slots)) slots[slot] = typeof initial === 'function' ? initial() : initial;
      return [slots[slot], value => {
        const next = typeof value === 'function' ? value(slots[slot]) : value;
        if (rendering && next !== slots[slot]) changed = true;
        slots[slot] = next;
      }];
    },
    useRef(initial) { const slot = index++; if (!(slot in slots)) slots[slot] = { current: initial }; return slots[slot]; },
    useEffect(effect, dependencies) {
      const slot = index++;
      const previous = slots[slot];
      if (!previous || dependencies.some((value, item) => value !== previous[item])) { slots[slot] = dependencies; effects.push(effect); }
    },
    useCallback: callback => callback,
    useMemo: callback => callback(),
  };
  return { react, render(callback, mount = () => {}) {
    let result;
    for (let attempt = 0; attempt < 10; attempt++) {
      index = 0; changed = false; rendering = true; result = callback(); rendering = false;
      if (!changed) break;
      if (attempt === 9) throw new Error('Hook did not settle.');
    }
    mount(result);
    const pending = effects; effects = []; pending.forEach(effect => effect());
    return result;
  } };
}
function studioElements(tree, predicate) {
  if (!tree || typeof tree !== 'object') return [];
  return [...(predicate(tree) ? [tree] : []), ...React.Children.toArray(tree.props?.children).flatMap(child => studioElements(child, predicate))];
}
module.exports = { studioHookHarness, studioElements };
