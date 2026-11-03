const React = require('react');

// Options: `cleanup` runs an effect's cleanup before it re-runs and on unmount(); `strict` also replays every first mount as effect, cleanup, effect, like React Strict Mode.
function studioHookHarness({ cleanup = false, strict = false } = {}) {
  const slots = [];
  let index = 0;
  let changed = false;
  let rendering = false;
  let effects = [];
  const cleanups = new Map();
  const mounted = new Set();
  const latest = new Map();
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
      if (!previous || dependencies.some((value, item) => value !== previous[item])) {
        slots[slot] = dependencies;
        if (!cleanup) { effects.push(effect); return; }
        effects.push(() => {
          const replay = strict && !mounted.has(slot);
          mounted.add(slot);
          latest.set(slot, effect);
          cleanups.get(slot)?.();
          const first = effect();
          cleanups.set(slot, typeof first === 'function' ? first : undefined);
          if (replay) {
            cleanups.get(slot)?.();
            const second = effect();
            cleanups.set(slot, typeof second === 'function' ? second : undefined);
          }
        });
      }
    },
    useCallback: callback => callback,
    useMemo: callback => callback(),
    useContext: context => context._currentValue,
  };
  // Runs every live cleanup and then every effect again, as Strict Mode does when it re-mounts a component that already holds state.
  const replay = () => { [...cleanups.values()].forEach(run => run?.()); [...latest].forEach(([slot, effect]) => { const next = effect(); cleanups.set(slot, typeof next === 'function' ? next : undefined); }); };
  const unmount = () => { [...cleanups.values()].forEach(run => run?.()); cleanups.clear(); mounted.clear(); latest.clear(); };
  return { react, unmount, replay, render(callback, mount = () => {}) {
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
/** Renders the named hook-free pieces a Studio component was split into, so a test sees the same tree as before the split. */
function studioExpand(tree, names) {
  if (Array.isArray(tree)) return tree.map(child => studioExpand(child, names));
  if (!tree || typeof tree !== 'object' || !tree.props) return tree;
  if (typeof tree.type === 'function' && names.includes(tree.type.name)) return studioExpand(tree.type(tree.props), names);
  if (tree.props.children === undefined) return tree;
  return { ...tree, props: { ...tree.props, children: studioExpand(tree.props.children, names) } };
}
module.exports = { studioHookHarness, studioElements, studioExpand };
