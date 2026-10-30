const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness } = require('./studio-hook-harness.cjs');

function fixture() {
  const hooks = studioHookHarness();
  const react = { ...hooks.react, useCallback(callback, deps) {
    const ref = hooks.react.useRef();
    if (!ref.current || deps.some((value, index) => value !== ref.current.deps[index])) ref.current = { callback, deps };
    return ref.current.callback;
  } };
  const moves = [], messages = [], frames = new Map(), nodes = new Map();
  let focuses = 0, collapsed = 0, frame = 0;
  let profile = { id: 'page', pageLayout: { version: 1, enabled: true, sections: ['a', 'empty', 'b'].map(id => ({ id })) },
    blocks: [{ id: 'one', title: 'One', metadata: { section: 'a' } }, { id: 'two', title: 'Two', metadata: { section: 'b' } }] };
  const addNode = (selector, bottom) => {
    const attributes = new Map();
    const node = { getBoundingClientRect: () => ({ top: bottom - 44, bottom }),
      setAttribute: (name, value) => attributes.set(name, value), removeAttribute: name => attributes.delete(name),
      scrollIntoView() {}, querySelector: () => null, attributes };
    nodes.set(selector, node);
    return node;
  };
  addNode('[data-section-id="a"]', 44);
  addNode('[data-section-id="empty"]', 144);
  addNode('[data-section-id="b"]', 244);
  addNode('[data-block-id="two"]', 344);
  const replacementHandle = { focus() { focuses++; } };
  const root = { querySelector: selector => selector.startsWith('[data-block-handle=') ? replacementHandle :
    selector === '[data-section-drop]' ? [...nodes.values()].find(node => node.attributes.has('data-section-drop')) : nodes.get(selector),
  querySelectorAll: () => [...nodes.values()].filter(node => node.attributes.has('data-section-drop')) };
  const listeners = new Map();
  const { useSectionBlockReorder } = loadTs('src/components/studio/useSectionBlockReorder.ts', {
    react, 'react-dom': { flushSync: callback => callback() }, __globals: {
      CSS: { escape: value => value }, cancelAnimationFrame: id => frames.delete(id), requestAnimationFrame: callback => { frames.set(++frame, callback); return frame; },
      document: { querySelector: () => null, addEventListener: (name, callback) => listeners.set(name, callback), removeEventListener: name => listeners.delete(name) },
      window: { innerHeight: 600, scrollBy() {} },
    },
  });
  const listRef = { current: root };
  const render = () => hooks.render(() => useSectionBlockReorder({ profile, listRef, enabled: true,
    collapse: () => collapsed++, announce: message => messages.push(message), onMove: (id, target) => moves.push([id, target]) }));
  const handle = { focus() { throw new Error('The old handle was removed by the cross-section render.'); },
    setPointerCapture() {}, hasPointerCapture: () => true, releasePointerCapture() {} };
  let api = render();
  const key = key => api.handleProps(0).onKeyDown({ key, currentTarget: handle, preventDefault() {} });
  const pointer = (name, y = 10, pointerId = 1) => api.handleProps(0)[name]({ pointerId, pointerType: 'mouse', button: 0, clientX: 10, clientY: y, currentTarget: handle });
  return { moves, messages, frames, nodes, key, pointer, focuses: () => focuses, collapsed: () => collapsed,
    blur: () => api.handleProps(0).onBlur(),
    rerender: () => { api = render(); }, replace: next => { profile = next(profile); } };
}

test('keyboard reaches an empty section, commits once and restores the moved handle focus', () => {
  const f = fixture();
  f.key(' '); f.key('ArrowDown'); f.key('Enter');
  assert.equal(f.moves.length, 1);
  assert.equal(f.moves[0][0], 'one');
  assert.equal(f.moves[0][1].sectionId, 'empty');
  assert.equal(f.moves[0][1].position, 0);
  assert.equal(f.messages.at(-1), 'Moved to Section 2, position 1');
  assert.equal(f.focuses(), 1);
  assert.equal([...f.nodes.values()].some(node => node.attributes.has('data-section-drop')), false);
});

test('keyboard Home/End choose final slots and Escape or blur never commit', () => {
  const f = fixture();
  f.key('Enter'); f.key('End'); f.key('Home'); f.key('ArrowDown'); f.key('Escape');
  assert.equal(f.moves.length, 0);
  f.key('Enter'); f.key('End'); f.key(' ');
  assert.equal(f.moves.length, 1);
  assert.equal(f.moves[0][1].sectionId, 'b');
  assert.equal(f.moves[0][1].position, 1);
  f.key('Enter'); f.key('ArrowDown'); f.blur();
  assert.equal(f.moves.length, 1);
});

test('pointer threshold avoids accidental moves and empty section headers accept a drop', () => {
  const f = fixture();
  f.pointer('onPointerDown'); f.pointer('onPointerMove', 12); f.pointer('onPointerUp', 12);
  assert.equal(f.moves.length, 0);
  f.pointer('onPointerDown'); f.pointer('onPointerMove', 144); f.pointer('onPointerUp', 144);
  assert.equal(f.collapsed(), 1);
  assert.equal(f.moves.length, 1);
  assert.equal(f.moves[0][1].sectionId, 'empty');
  assert.equal(f.focuses(), 1);
  assert.equal(f.frames.size, 0);
});

test('membership-only updates cancel a lifted session without moving stale content', () => {
  const f = fixture();
  f.key(' '); f.key('ArrowDown');
  f.replace(profile => ({ ...profile, blocks: profile.blocks.map(block => ({ ...block, metadata: { section: 'b' } })) }));
  f.rerender(); f.key('Enter');
  assert.equal(f.moves.length, 0);
});

test('pointer cancellation clears feedback and ignores unrelated pointer IDs', () => {
  const f = fixture();
  f.pointer('onPointerDown'); f.pointer('onPointerMove', 144);
  f.pointer('onPointerCancel', 144, 2);
  assert.equal(f.frames.size, 1);
  f.pointer('onPointerCancel', 144);
  f.pointer('onPointerUp', 144);
  assert.equal(f.moves.length, 0);
  assert.equal(f.frames.size, 0);
});
