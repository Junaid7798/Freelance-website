const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements } = require('./studio-hook-harness.cjs');

const globals = { __globals: { crypto, structuredClone } };
const model = loadTs('src/lib/studio/model.ts', globals);
const history = loadTs('src/lib/studio/contentHistory.ts', globals);
const { historyShortcut } = loadTs('src/lib/studio/historyShortcut.ts');
const { showsCardSize } = loadTs('src/lib/studio/blockShapes.ts');
const { meshBackgroundImage } = loadTs('src/lib/meshBackground.ts');
const fakeDocument = { activeElement: null };
const mesh = loadTs('src/components/studio/MeshControls.tsx', { './ImageUpload': { ImageUpload: () => null }, __globals: { document: fakeDocument } });

const plain = value => JSON.parse(JSON.stringify(value));
const makeBlocks = (...names) => model.orderBlocks(names.map(name => ({ id: name, type: 'link', title: name.toUpperCase(), isActive: true, sortOrder: 0, metadata: {} })));
const titles = blocks => blocks.map(block => block.title);
const ids = blocks => blocks.map(block => block.id);

// The same pure functions useContentHistory runs, applied to a profile held in a variable.
function session(blocks) {
  const store = { profile: { id: 'p1', blocks, socials: [] }, state: history.EMPTY_CONTENT_HISTORY };
  const api = {
    store,
    commit(action, title, next) {
      store.state = history.recordContent(store.state, store.profile, action, title, false);
      store.profile = { ...store.profile, blocks: next };
    },
    type(id, patch) { store.profile = { ...store.profile, blocks: store.profile.blocks.map(block => block.id === id ? { ...block, ...patch } : block) }; },
    run(step) {
      const result = step(store.state, store.profile);
      if (!result.entry) return null;
      store.state = result.state;
      store.profile = { ...store.profile, blocks: history.appliedContent(store.profile, result).blocks };
      return result.entry;
    },
    undo() { return api.run(history.undoContent); },
    redo() { return api.run(history.redoContent); },
    blocks() { return store.profile.blocks; },
  };
  return api;
}

test('undo and redo keep text typed since the step (move, hide, shape)', () => {
  const s = session(makeBlocks('a', 'b', 'c'));
  s.commit('move', 'A', model.orderBlocks(model.moveBlock(s.blocks(), 0, 2)));
  s.type('b', { title: 'Typed B', subtitle: 'desc', thumbnailUrl: 'https://example.com/x.png' });
  s.undo();
  assert.deepEqual(plain(ids(s.blocks())), ['a', 'b', 'c'], 'order is restored');
  assert.deepEqual(s.blocks().map(block => block.sortOrder), [0, 1, 2]);
  assert.equal(s.blocks()[1].title, 'Typed B');
  assert.equal(s.blocks()[1].subtitle, 'desc');
  assert.equal(s.blocks()[1].thumbnailUrl, 'https://example.com/x.png');
  s.type('c', { title: 'Typed C' });
  s.redo();
  assert.deepEqual(plain(ids(s.blocks())), ['b', 'c', 'a']);
  assert.deepEqual(plain(titles(s.blocks())), ['Typed B', 'Typed C', 'A']);

  const h = session(makeBlocks('a', 'b'));
  h.commit('hide', 'A', h.blocks().map(block => block.id === 'a' ? { ...block, isActive: false } : block));
  h.type('a', { title: 'Typed A' });
  h.type('b', { title: 'Typed B' });
  h.undo();
  assert.deepEqual(h.blocks().map(block => [block.title, block.isActive]), [['Typed A', true], ['Typed B', true]]);
  h.redo();
  assert.deepEqual(h.blocks().map(block => [block.title, block.isActive]), [['Typed A', false], ['Typed B', true]]);

  const p = session(makeBlocks('a', 'b'));
  p.commit('shape', 'A', p.blocks().map(block => block.id === 'a' ? { ...block, metadata: { ...block.metadata, colSpan: 2, layout: 'feature' } } : block));
  p.type('a', { title: 'Typed A', metadata: { colSpan: 2, layout: 'feature', note: 'kept' } });
  p.undo();
  assert.equal(p.blocks()[0].title, 'Typed A');
  assert.equal(p.blocks()[0].metadata.layout, undefined, 'the old (absent) shape comes back');
  assert.equal(p.blocks()[0].metadata.colSpan, 2, 'only the layout is structure; other metadata stays as it is now');
  assert.equal(p.blocks()[0].metadata.note, 'kept');
  p.redo();
  assert.equal(p.blocks()[0].metadata.layout, 'feature');
  assert.equal(p.blocks()[0].title, 'Typed A');
});

test('undoing a delete puts back only the deleted block and keeps typing in the others', () => {
  const s = session(makeBlocks('a', 'b', 'c'));
  s.type('a', { title: 'Typed A' });
  s.commit('delete', 'B', model.orderBlocks(s.blocks().filter(block => block.id !== 'b')));
  s.type('c', { title: 'Typed C', subtitle: 'later' });
  s.undo();
  assert.deepEqual(plain(ids(s.blocks())), ['a', 'b', 'c']);
  assert.deepEqual(plain(titles(s.blocks())), ['Typed A', 'B', 'Typed C']);
  assert.equal(s.blocks()[2].subtitle, 'later');
  s.redo();
  assert.deepEqual(plain(ids(s.blocks())), ['a', 'c']);
  assert.equal(s.blocks()[1].title, 'Typed C');
});

test('undoing add and duplicate removes only the new block; redo brings it back with its text', () => {
  const s = session(makeBlocks('a', 'b'));
  const added = { id: 'n', type: 'link', title: 'New', isActive: true, sortOrder: 0, metadata: {} };
  s.commit('add', 'New', model.orderBlocks([added, ...s.blocks()]));
  s.type('a', { title: 'Typed A' });
  s.type('n', { title: 'Typed New' });
  s.undo();
  assert.deepEqual(plain(ids(s.blocks())), ['a', 'b']);
  assert.equal(s.blocks()[0].title, 'Typed A');
  s.redo();
  assert.deepEqual(plain(ids(s.blocks())), ['n', 'a', 'b']);
  assert.deepEqual(plain(titles(s.blocks())), ['Typed New', 'Typed A', 'B']);
  assert.deepEqual(s.blocks().map(block => block.sortOrder), [0, 1, 2]);

  const d = session(makeBlocks('a', 'b'));
  d.commit('duplicate', 'A', model.duplicateBlock(d.blocks(), 'a'));
  const copy = d.blocks()[1].id;
  d.type('b', { title: 'Typed B' });
  d.undo();
  assert.deepEqual(plain(ids(d.blocks())), ['a', 'b']);
  assert.equal(d.blocks()[1].title, 'Typed B');
  d.redo();
  assert.deepEqual(plain(ids(d.blocks())), ['a', copy, 'b']);
  assert.equal(d.blocks()[2].title, 'Typed B');
});

test('a step moves its entry between history and future without losing it', () => {
  const s = session(makeBlocks('a', 'b'));
  s.commit('hide', 'A', s.blocks().map(block => ({ ...block, isActive: false })));
  s.undo();
  assert.equal(s.store.state.history.length, 0);
  assert.equal(s.store.state.future.length, 1);
  assert.equal(s.store.state.future[0].action, 'hide');
  s.redo();
  assert.equal(s.store.state.history.length, 1);
  assert.equal(s.store.state.future.length, 0);
});

test('history shortcuts are ignored in fields, outside Content and during a keyboard reorder', () => {
  const key = (init = {}) => ({ key: 'z', ctrlKey: true, metaKey: false, shiftKey: false, altKey: false, defaultPrevented: false, ...init });
  const ready = { active: true, inField: false, reordering: false };
  assert.equal(historyShortcut(key(), ready), 'undo');
  assert.equal(historyShortcut(key({ ctrlKey: false, metaKey: true }), ready), 'undo');
  assert.equal(historyShortcut(key({ shiftKey: true }), ready), 'redo');
  assert.equal(historyShortcut(key({ key: 'y' }), ready), 'redo');
  assert.equal(historyShortcut(key({ key: 'Y', shiftKey: true }), ready), null);
  assert.equal(historyShortcut(key(), { ...ready, reordering: true }), null);
  assert.equal(historyShortcut(key(), { ...ready, inField: true }), null);
  assert.equal(historyShortcut(key(), { ...ready, active: false }), null);
  assert.equal(historyShortcut(key({ defaultPrevented: true }), ready), null);
  assert.equal(historyShortcut(key({ altKey: true }), ready), null);
  assert.equal(historyShortcut(key({ ctrlKey: false }), ready), null);
  assert.equal(historyShortcut(key({ key: 'a' }), ready), null);
});

test('Card size shows on Grid arrangements and engine templates, and only the working strip replaces it', () => {
  const card = { id: 'c', type: 'bento_card', title: 'C', isActive: true, sortOrder: 0 };
  assert.equal(showsCardSize(card, 'ready'), false);
  assert.equal(showsCardSize(card, 'arrangement'), true);
  assert.equal(showsCardSize(card, 'engine'), true);
  assert.equal(showsCardSize(card, undefined), true);
  assert.equal(showsCardSize({ ...card, type: 'link' }, 'arrangement'), false, 'links have no Card size');
});

function smartAdd() {
  const hooks = studioHookHarness();
  const { SmartAdd } = loadTs('src/components/studio/SmartAdd.tsx', { react: hooks.react, './BlockMenu': { BlockMenu: () => null }, ...globals });
  return { hooks, SmartAdd };
}

test('the Smart Add chip goes away when any other history step happens, and survives its own add', () => {
  const { hooks, SmartAdd } = smartAdd();
  const added = [];
  const base = { socials: [], limit: 60, onAddBlock: block => added.push(block), onAddSocial() {}, onRetype() {}, onSocialToLink() {} };
  const draw = (blocks, historyStamp) => hooks.render(() => SmartAdd({ ...base, blocks, historyStamp }));
  const chipShown = tree => studioElements(tree, node => node.props?.className === 'studio-add-chip-row').length === 1;
  let tree = draw([], 0);
  studioElements(tree, node => node.type === 'input')[0].props.onChange({ target: { value: 'https://example.com/a' } });
  tree = draw([], 0);
  studioElements(tree, node => node.props?.className === 'studio-smart-add-form')[0].props.onSubmit({ preventDefault() {} });
  assert.equal(added.length, 1);
  assert.equal(chipShown(draw([added[0]], 1)), true, 'the add is its own history step');
  assert.equal(chipShown(draw([added[0]], 1)), true);
  assert.equal(chipShown(draw([added[0]], 2)), false, 'a later step ends the chip');
  assert.equal(chipShown(draw([added[0]], 2)), false);
});

test('the Smart Add hint is not a live region', () => {
  const { hooks, SmartAdd } = smartAdd();
  const tree = hooks.render(() => SmartAdd({ blocks: [], socials: [], limit: 60, onAddBlock() {}, onAddSocial() {}, onRetype() {}, onSocialToLink() {} }));
  const hint = studioElements(tree, node => node.props?.id === 'studio-smart-add-hint')[0];
  assert.ok(hint);
  assert.equal(hint.props['aria-live'], undefined);
});

test('mesh shapes are sized from the page width and viewport height so a tall page does not streak', () => {
  const colors = ['#c9d8d2', '#e8d9bf', '#b4c7d3', '#f1e6d6'];
  const radii = css => [...css.matchAll(/ellipse ([\d.]+)cqi min\(([\d.]+)svh, ([\d.]+)cqi\) at/g)].map(m => ({ w: +m[1], h: +m[2], cap: +m[3] }));
  for (const variant of ['mesh', 'blobs', 'haze']) {
    for (const seed of [1, 7, 4242]) {
      const css = meshBackgroundImage({ colors, variant, scale: 1.5, intensity: 0.85, seed });
      const found = radii(css);
      assert.equal(found.length, (css.match(/radial-gradient/g) || []).length, 'every shape carries a cap');
      assert.ok(found.length >= colors.length);
      assert.doesNotMatch(css, /ellipse [\d.]+% /, 'no percentage radii: they stretch with the page height');
      for (const r of found) {
        // A 375px-wide page on an 812px-tall phone, 3553px long: the vertical radius is the capped one and stays near the width.
        const tall = Math.min(r.h * 8.12, r.cap * 3.75);
        assert.ok(tall <= r.w * 3.75 * 1.5 + 1, `${variant} ${JSON.stringify(r)} resolves to ${tall}px against a ${r.w * 3.75}px width`);
        if (variant === 'blobs') assert.equal(r.w, r.h, 'blobs are as tall as wide before the cap');
        // The same shape on a 760px-wide desktop column in a 1440x900 window: the viewport height decides, as 100% of a one-screen page did.
        assert.ok(r.h * 9 <= r.cap * 7.6 + 1e-6, 'desktop keeps the old height');
      }
    }
  }
});

test('mesh swatches keep sizing by the chip itself, and Chrome-valid math only', () => {
  const colors = ['#c9d8d2', '#e8d9bf'];
  const swatch = meshBackgroundImage({ colors, variant: 'blobs', scale: 1, intensity: 1, seed: 2, sizing: 'swatch' });
  assert.match(swatch, /ellipse [\d.]+% [\d.]+% at/);
  assert.doesNotMatch(swatch, /cqi|svh|min\(/);
  const { getBackgroundStyle } = loadTs('src/lib/themePresets.ts');
  const theme = { bgStyle: 'mesh', bgColor: '#f3f1ea', bgMeshColors: colors.join(','), bgMeshSeed: 2, bgMeshVariant: 'blobs', bgMeshIntensity: 1 };
  assert.equal(getBackgroundStyle(theme, { swatch: true }).backgroundImage, swatch);
  assert.match(getBackgroundStyle(theme).backgroundImage, /cqi/);
});

test('light-palette strength: Mesh is full alpha with a shorter fade, Haze is stronger', () => {
  const input = { colors: ['#112233', '#445566'], scale: 1, intensity: 1, seed: 3 };
  assert.match(meshBackgroundImage({ ...input, variant: 'mesh' }), /, 1\) 0%, rgba\(\d+, \d+, \d+, 0\) 64%\)/);
  assert.match(meshBackgroundImage({ ...input, variant: 'haze' }), /, 0\.7\) 0%/);
});

test('Style and Motion are real radio groups: one tab stop, arrows move and pick', () => {
  const find = studioElements;
  const tree = mesh.MeshControls({ theme: { bgStyle: 'mesh', bgMeshVariant: 'blobs', bgMeshMotion: 'still' }, onChange() {} });
  const groups = find(tree, node => node.props?.role === 'radiogroup');
  assert.equal(groups.length, 2);
  for (const group of groups) {
    const radios = find(group, node => node.props?.role === 'radio');
    assert.deepEqual(radios.map(node => node.props.tabIndex), radios.map(node => node.props['aria-checked'] ? 0 : -1));
    assert.equal(radios.filter(node => node.props.tabIndex === 0).length, 1);
    assert.equal(typeof group.props.onKeyDown, 'function');
  }
  const buttons = ['a', 'b', 'c'].map(name => ({ name, focused: false, clicked: false, focus() { this.focused = true; }, click() { this.clicked = true; } }));
  fakeDocument.activeElement = buttons[2];
  {
    const event = key => ({ key, currentTarget: { querySelectorAll: () => buttons }, preventDefault() { this.prevented = true; } });
    const right = event('ArrowRight');
    mesh.moveRadio(right);
    assert.equal(right.prevented, true);
    assert.deepEqual([buttons[0].focused, buttons[0].clicked], [true, true], 'wraps to the first and picks it');
    fakeDocument.activeElement = buttons[0];
    mesh.moveRadio(event('ArrowUp'));
    assert.equal(buttons[2].clicked, true);
    const other = event('Tab');
    mesh.moveRadio(other);
    assert.equal(other.prevented, undefined);
  }
});

test('removing a mesh colour also removes its lock so the rest do not shift onto other colours', () => {
  const removed = [];
  const theme = { bgStyle: 'mesh', bgMeshColors: '#c9d8d2,#e8d9bf,#b4c7d3' };
  const tools = { locks: { mesh: [true, false, true] }, harmony: null, onToggleLock() {}, onToggleMeshLock() {}, onRemoveMeshLock: index => removed.push(index), onRandomize() {} };
  const changes = [];
  const tree = mesh.MeshControls({ theme, onChange: patch => changes.push(patch), tools });
  const remove = studioElements(tree, node => node.props?.className === 'studio-mesh-remove');
  assert.equal(remove.length, 3);
  remove[1].props.onClick();
  assert.deepEqual(removed, [1]);
  assert.equal(changes[0].bgMeshColors, '#c9d8d2,#b4c7d3');
});
