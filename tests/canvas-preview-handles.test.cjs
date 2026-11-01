const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements } = require('./studio-hook-harness.cjs');

const plain = value => JSON.parse(JSON.stringify(value));
const placement = { xPercent: 10, yPx: 20, widthPercent: 40, minHeightPx: 80, rotation: 0, layer: 0 };
const mobilePlacement = { ...placement, xPercent: 0, widthPercent: 100 };
const blocks = ['one', 'flow', 'two'].map(id => ({ id, type: 'link', title: id }));
const sectionProps = { profile: { id: 'profile' }, section: { id: 'section', mobileColumns: 1, columns: 2 }, blocks, label: 'My canvas',
  elements: [{ blockId: 'one', desktop: placement, mobile: mobilePlacement }, { blockId: 'two', desktop: { ...placement, yPx: 200 } }] };
const blockMock = { CustomBlock: ({ block }) => React.createElement('a', { href: `/${block.id}` }, block.title) };
const FakeHandles = () => null;
const canvas = tree => studioElements(tree, node => node.props.className === 'freeform-section-v2')[0];
const items = tree => studioElements(tree, node => node.props['data-canvas-block']);
const item = (tree, id) => items(tree).find(node => node.props['data-canvas-block'] === id);
const handlesIn = (tree, id) => studioElements(item(tree, id), node => node.type === FakeHandles);
const editing = extra => ({ onEdit() {}, selectedTarget: { kind: 'block', blockId: 'one' }, CanvasHandles: FakeHandles,
  onCanvasPlacement() {}, onCanvasActiveChange() {}, canvasSession: 'account-a', ...extra });

function section({ observer = true } = {}) {
  const hooks = studioHookHarness({ cleanup: true });
  class Observer { observe() {} disconnect() {} }
  const nodes = new Map(blocks.map(block => [block.id, { offsetWidth: 200, offsetHeight: 80 }]));
  const { FreeformSection } = loadTs('src/components/profile/custom/FreeformSection.tsx', {
    react: hooks.react, './CustomBlock': blockMock, __globals: { ResizeObserver: observer ? Observer : undefined } });
  let current;
  const render = () => hooks.render(() => FreeformSection({ ...sectionProps, editing: current }), tree =>
    items(tree).forEach(node => node.props.ref(nodes.get(node.props['data-canvas-block']))));
  return { render: next => { if (next !== undefined) current = next; render(); return render(); }, setEditing: next => { current = next; }, again: render };
}

test('published markup never contains handles or editing controls, and unmeasured edit markup has none either', () => {
  const { FreeformSection } = loadTs('src/components/profile/custom/FreeformSection.tsx', { './CustomBlock': blockMock });
  const published = renderToStaticMarkup(React.createElement(FreeformSection, sectionProps));
  assert.doesNotMatch(published, /<button|canvas-handle|data-canvas-handle|data-edit-target|touch-action/);
  const Marker = () => React.createElement('b', { 'data-handles': true });
  const edit = renderToStaticMarkup(React.createElement(FreeformSection, { ...sectionProps, editing: editing({ CanvasHandles: Marker }) }));
  assert.match(edit, /Edit My canvas/);
  assert.doesNotMatch(edit, /data-handles/, 'server and first client render stay in flow until the canvas is measured');
});

test('the public profile bundle imports no Studio editing code', () => {
  const walk = directory => fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => entry.isDirectory()
    ? walk(path.join(directory, entry.name)) : /\.(ts|tsx)$/.test(entry.name) ? [path.join(directory, entry.name)] : []);
  for (const file of walk('src/components/profile')) assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /from '@\/components\/studio|from '\.\.\/studio/, file);
  assert.doesNotMatch(fs.readFileSync('src/components/profile/custom/FreeformSection.tsx', 'utf8'), /useCanvasPointerInteraction|canvasPointerGeometry/);
  assert.match(fs.readFileSync('src/lib/studio/previewEditing.ts', 'utf8'), /import type \{ ComponentType, RefObject \} from 'react'/);
});

test('handles mount only for the selected, placed, measured block in edit mode, after its content', () => {
  const canvasSection = section();
  const tree = canvasSection.render(editing());
  assert.equal(handlesIn(tree, 'one').length, 1);
  assert.equal(handlesIn(tree, 'flow').length + handlesIn(tree, 'two').length, 0);
  const children = React.Children.toArray(item(tree, 'one').props.children);
  assert.equal(children.length, 2);
  assert.equal(children[1].type, FakeHandles, 'handles follow the block so reading order is unchanged');
  const props = handlesIn(tree, 'one')[0].props;
  assert.equal(props.blockId, 'one');
  assert.equal(props.identity, 'profile:account-a:section');
  assert.deepEqual(plain(props.desktop), placement);
  assert.deepEqual(plain(props.mobile), mobilePlacement);
  assert.equal(props.sectionRef.current !== undefined, true);
  assert.equal(typeof props.onPlacement, 'function');
  const blocksInOrder = items(tree).map(node => node.props['data-canvas-block']);
  assert.deepEqual(blocksInOrder, ['one', 'flow', 'two']);
  for (const [label, next] of [
    ['no editing', undefined],
    ['no handles component', editing({ CanvasHandles: undefined })],
    ['no placement callback', editing({ onCanvasPlacement: undefined })],
    ['section selected', editing({ selectedTarget: { kind: 'section', sectionId: 'section' } })],
    ['nothing selected', editing({ selectedTarget: undefined })],
    ['block without a placement', editing({ selectedTarget: { kind: 'block', blockId: 'flow' } })],
  ]) {
    const result = section().render(next);
    assert.equal(studioElements(result, node => node.type === FakeHandles).length, 0, label);
  }
  const unmeasured = section({ observer: false }).render(editing());
  assert.equal(studioElements(unmeasured, node => node.type === FakeHandles).length, 0, 'no ResizeObserver means normal flow and no handles');
});

test('a gesture preview moves only the selected block, grows reserved space, and never replaces the stored placement', () => {
  const canvasSection = section();
  const tree = canvasSection.render(editing());
  const props = handlesIn(tree, 'one')[0].props;
  assert.equal(canvas(tree).props.style['--freeform-desktop-space'], '280px');
  props.onPreview({ blockId: 'one', viewport: 'desktop', placement: { ...placement, xPercent: 30, yPx: 400 } });
  const during = canvasSection.again();
  assert.equal(item(during, 'one').props.style['--freeform-desktop-x'], '30%');
  assert.equal(item(during, 'one').props.style['--freeform-desktop-y'], '400px');
  assert.equal(item(during, 'one').props.style['--freeform-mobile-x'], '0%', 'the other viewport keeps its stored placement');
  assert.equal(item(during, 'two').props.style['--freeform-desktop-y'], '200px');
  assert.equal(canvas(during).props.style['--freeform-desktop-space'], '480px');
  assert.deepEqual(plain(handlesIn(during, 'one')[0].props.desktop), placement, 'handles still receive the stored placement');
  props.onPreview(null);
  const after = canvasSection.again();
  assert.equal(item(after, 'one').props.style['--freeform-desktop-x'], '10%');
  assert.equal(canvas(after).props.style['--freeform-desktop-space'], '280px');
  props.onPreview({ blockId: 'one', viewport: 'mobile', placement: { ...mobilePlacement, yPx: 90 } });
  assert.equal(item(canvasSection.again(), 'one').props.style['--freeform-mobile-y'], '90px');
  canvasSection.setEditing(editing({ selectedTarget: { kind: 'block', blockId: 'two' } }));
  assert.equal(item(canvasSection.again(), 'one').props.style['--freeform-mobile-y'], '20px', 'a stale preview is ignored once the selection moves');
});

test('freeform CSS publishes the viewport from the same container query that positions blocks, and only handles disable touch panning', () => {
  const css = fs.readFileSync('src/components/profile/custom/freeform.css', 'utf8');
  assert.match(css, /\.freeform-section-v2 \{ --freeform-viewport: mobile; \}/);
  const query = css.slice(css.indexOf('@container (min-width: 640px)'));
  assert.match(query, /^@container \(min-width: 640px\) \{\s*\.freeform-section-v2 \{ --freeform-viewport: desktop; \}/);
  assert.match(query, /--freeform-desktop-x/);
  assert.doesNotMatch(css, /touch-action/);
  const handles = fs.readFileSync('src/components/studio/canvas-handles.css', 'utf8');
  const rules = handles.match(/[^{}]+\{[^}]*touch-action[^}]*\}/g) ?? [];
  assert.equal(rules.length, 1);
  assert.match(rules[0], /\.canvas-handle \{/);
});

function handles(overrides = {}) {
  const hooks = studioHookHarness({ cleanup: true, strict: true });
  const log = [];
  const style = { value: 'desktop' };
  const keys = new Map();
  const observers = [];
  class Observer { constructor(callback) { this.callback = callback; observers.push(this); } observe() {} disconnect() { this.stopped = true; } }
  let captured = false;
  const target = { setPointerCapture() { captured = true; }, hasPointerCapture() { return captured; }, releasePointerCapture() { captured = false; } };
  const node = { clientWidth: 400, offsetWidth: 400, offsetHeight: 300, getBoundingClientRect: () => ({ width: 400, height: 300 }) };
  const loaded = loadTs('src/components/studio/CanvasPlacementHandles.tsx', { react: hooks.react, __globals: {
    ResizeObserver: Observer, getComputedStyle: () => ({ getPropertyValue: name => name === '--freeform-viewport' ? ` ${style.value}\n` : '' }),
    window: { addEventListener: (name, fn) => keys.set(name, fn), removeEventListener: name => keys.delete(name) } } });
  let props = { identity: 'profile:account-a:section', blockId: 'one', label: 'Hero', desktop: placement, mobile: mobilePlacement, sectionRef: { current: node },
    onPlacement: (...args) => log.push(['placement', ...args.slice(0, 2), plain(args[2])]), onActiveChange: (...args) => log.push(['active', ...args]),
    onPreview: value => log.push(['preview', plain(value)]), ...overrides };
  const render = () => hooks.render(() => loaded.CanvasPlacementHandles(props));
  const mount = () => { render(); return render(); };
  const button = (tree, kind) => studioElements(tree, node => node.props['data-canvas-handle'] === kind)[0];
  const event = patch => ({ pointerId: 1, isPrimary: true, button: 0, clientX: 0, clientY: 0, currentTarget: target, preventDefault() {}, stopPropagation() {}, ...patch });
  return { loaded, hooks, log, style, keys, observers, mount, render, button, event, node, set: next => { props = { ...props, ...next }; },
    get captured() { return captured; } };
}

test('handles are labelled real buttons, keep native scrolling elsewhere, and read the browser-applied breakpoint', () => {
  const h = handles();
  assert.equal(h.render(), null, 'nothing renders before the canvas breakpoint is read');
  const tree = h.render();
  const move = h.button(tree, 'move');
  const resize = h.button(tree, 'resize');
  for (const control of [move, resize]) {
    assert.equal(control.type, 'button');
    assert.equal(control.props.type, 'button');
    assert.match(control.props['aria-label'], /^Drag to (move|resize) Hero on the canvas$/);
    assert.equal(control.props.style.touchAction, 'none');
  }
  h.style.value = 'mobile';
  h.observers.at(-1).callback();
  const mobile = h.render();
  assert.match(h.button(mobile, 'move').props['aria-label'], /on the mobile canvas/);
  h.set({ mobile: undefined });
  assert.equal(h.render(), null, 'no placement for the active viewport means no handles');
  assert.equal(h.loaded.readCanvasViewport({}) , 'mobile');
});

test('a pointer gesture reports activity, previews transiently, and commits exactly once after clearing activity', () => {
  const h = handles();
  const tree = h.mount();
  h.button(tree, 'move').props.onPointerDown(h.event());
  assert.deepEqual(h.log, [['active', 'one', 'desktop', true]]);
  assert.equal(h.captured, true);
  h.button(h.render(), 'move').props.onPointerMove(h.event({ clientX: 40, clientY: 30 }));
  assert.deepEqual(h.log.at(-1), ['preview', { blockId: 'one', viewport: 'desktop', placement: { ...placement, xPercent: 20, yPx: 50 } }]);
  h.button(h.render(), 'move').props.onPointerUp(h.event({ clientX: 40, clientY: 30 }));
  assert.deepEqual(h.log.slice(2), [['active', 'one', 'desktop', false], ['preview', null], ['placement', 'one', 'desktop', { ...placement, xPercent: 20, yPx: 50 }]]);
  assert.equal(h.log.filter(entry => entry[0] === 'placement').length, 1);
  assert.equal(h.captured, false);
  h.button(h.render(), 'resize').props.onPointerDown(h.event({ pointerId: 2 }));
  h.button(h.render(), 'resize').props.onPointerUp(h.event({ pointerId: 2, clientX: 40, clientY: 30 }));
  assert.deepEqual(h.log.at(-1), ['placement', 'one', 'desktop', { ...placement, widthPercent: 50, minHeightPx: 110 }]);
  assert.equal(h.log.filter(entry => entry[0] === 'placement').length, 2);
});

test('escape, pointercancel, lost capture, viewport change, identity change, missing placement and unmount all cancel without committing', () => {
  const settle = (h, reason) => {
    assert.equal(h.log.some(entry => entry[0] === 'placement'), false, reason);
    assert.equal(h.log.filter(entry => entry[0] === 'active' && entry[3] === false).length, 1, `${reason}: activity cleared once`);
    assert.deepEqual(h.log.at(-1).slice(0, 2), ['preview', null], `${reason}: preview cleared`);
    assert.equal(h.captured, false, reason);
  };
  const begin = () => {
    const h = handles();
    h.mount();
    h.button(h.render(), 'move').props.onPointerDown(h.event());
    h.button(h.render(), 'move').props.onPointerMove(h.event({ clientX: 40 }));
    return h;
  };
  const cases = {
    escape: h => h.keys.get('keydown')({ key: 'Escape', preventDefault() {} }),
    pointercancel: h => h.button(h.render(), 'move').props.onPointerCancel(h.event()),
    'lost capture': h => h.button(h.render(), 'move').props.onLostPointerCapture(h.event()),
    'viewport change': h => { h.style.value = 'mobile'; h.observers.at(-1).callback(); h.render(); },
    'profile or account switch': h => { h.set({ identity: 'other-profile:account-b:section' }); h.render(); },
    'placement removed for the viewport': h => { h.set({ desktop: undefined }); h.render(); },
    unmount: h => h.hooks.unmount(),
  };
  for (const [reason, cancel] of Object.entries(cases)) {
    const h = begin();
    cancel(h);
    settle(h, reason);
    const handlers = [h.render()].filter(Boolean).flatMap(tree => [h.button(tree, 'move')]).filter(Boolean);
    handlers.forEach(control => control.props.onPointerUp(h.event({ clientX: 40 })));
    assert.equal(h.log.some(entry => entry[0] === 'placement'), false, `${reason}: a late pointerup cannot commit`);
  }
});

test('a replayed Strict Mode mount leaves no listener or active gesture behind', () => {
  const h = handles();
  h.mount();
  assert.equal(h.keys.size, 1);
  h.button(h.render(), 'move').props.onPointerDown(h.event());
  h.hooks.replay();
  assert.equal(h.keys.size, 1);
  assert.deepEqual(h.log.filter(entry => entry[0] === 'active'), [['active', 'one', 'desktop', true], ['active', 'one', 'desktop', false]]);
  h.button(h.render(), 'move').props.onPointerDown(h.event());
  assert.equal(h.log.filter(entry => entry[0] === 'active' && entry[3] === true).length, 2, 'a new gesture can start after the replay');
  h.hooks.unmount();
  assert.equal(h.keys.size, 0);
  assert.equal(h.observers.at(-1).stopped, true);
});

function chain() {
  const historyHooks = studioHookHarness();
  const committed = [];
  const notices = [];
  let saving = false;
  let acceptHistory = true;
  const current = { id: 'profile', socials: [], themeConfig: {}, blocks: ['one', 'two'].map((id, sortOrder) => ({ id, title: id, type: 'link', sortOrder, metadata: { section: 'section' } })),
    pageLayout: { version: 2, enabled: true, sections: [{ id: 'section', arrangement: 'list', columns: 1, mobileColumns: 1, aspect: 'auto', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content' }],
      canvas: { version: 1, sections: [{ sectionId: 'section', elements: [{ blockId: 'one', desktop: placement }] }] } } };
  const { useStudioHistoryControls } = loadTs('src/components/studio/useStudioHistoryControls.ts', {
    react: historyHooks.react, '@/lib/schedule': { useScheduleNow: () => 0 },
    './useStudioPreviewReveal': { useStudioPreviewReveal: () => ({ requestReveal() {} }) },
    __globals: { window: { addEventListener() {}, removeEventListener() {} }, structuredClone } });
  const history = { contentHistory: { canUndo: false, canRedo: false, stamp: 0, commit: (...args) => { committed.push(args); return committed.length; } } };
  const host = () => historyHooks.render(() => useStudioHistoryControls({ profile: current, history,
    preview: { selectedBlockId: null, reportNotice: notice => notices.push(notice) }, saving, canEdit: acceptHistory, commerceEnabled: true }));
  let controls = host();
  const hooks = studioHookHarness({ cleanup: true, strict: true });
  const keys = new Map();
  let captured = false;
  const target = { setPointerCapture() { captured = true; }, hasPointerCapture() { return captured; }, releasePointerCapture() { captured = false; } };
  const node = { clientWidth: 400, offsetWidth: 400, offsetHeight: 300, getBoundingClientRect: () => ({ width: 400, height: 300 }) };
  class Observer { observe() {} disconnect() {} }
  const globals = { structuredClone, ResizeObserver: Observer, getComputedStyle: () => ({ getPropertyValue: () => 'desktop' }),
    window: { addEventListener: (name, fn) => keys.set(name, fn), removeEventListener: name => keys.delete(name) } };
  const { studioCanvasEditing } = loadTs('src/components/studio/studioCanvasEditing.ts', { react: hooks.react, __globals: globals });
  const { CanvasPlacementHandles } = loadTs('src/components/studio/CanvasPlacementHandles.tsx', { react: hooks.react, __globals: globals });
  let identity = 'profile:account:section';
  const render = () => {
    const editing = studioCanvasEditing({ profile: current, enabled: !saving, commerceEnabled: true, builderLayout: true, session: 'account', commit: controls.commitContent,
      onPendingChange: controls.onProductPendingChange, onNotice: notice => notices.push(notice) });
    return hooks.render(() => CanvasPlacementHandles({ identity, blockId: 'one', label: 'one', desktop: placement, sectionRef: { current: node },
      onPlacement: editing.onCanvasPlacement, onActiveChange: editing.onCanvasActiveChange, onPreview() {} }));
  };
  const handle = () => studioElements(render(), element => element.props['data-canvas-handle'] === 'move')[0];
  const event = patch => ({ pointerId: 1, isPrimary: true, button: 0, clientX: 0, clientY: 0, currentTarget: target, preventDefault() {}, stopPropagation() {}, ...patch });
  render(); render();
  return { committed, notices, handle, event, get controls() { return controls; }, refresh: () => { controls = host(); }, setSaving: value => { saving = value; controls = host(); },
    setIdentity: value => { identity = value; }, render, get captured() { return captured; } };
}

test('Studio routes a preview gesture through the guarded history as one layout entry and blocks save while it is active', () => {
  const studio = chain();
  studio.handle().props.onPointerDown(studio.event());
  studio.refresh();
  assert.equal(studio.controls.hasPendingProducts(), true, 'an active gesture blocks save and publish through the shared pending scopes');
  assert.equal(studio.controls.canUndo, false);
  assert.equal(studio.controls.commitContent('layout', 'other', { blocks: [] }), false, 'other commits are refused during the gesture');
  assert.equal(studio.committed.length, 0);
  studio.handle().props.onPointerMove(studio.event({ clientX: 40, clientY: 30 }));
  studio.handle().props.onPointerUp(studio.event({ clientX: 40, clientY: 30 }));
  studio.refresh();
  assert.equal(studio.committed.length, 1);
  const [action, title, patch] = studio.committed[0];
  assert.equal(action, 'layout');
  assert.equal(title, 'one');
  assert.deepEqual(plain(patch.pageLayout.canvas.sections[0].elements[0].desktop), { ...placement, xPercent: 20, yPx: 50 });
  assert.equal(studio.controls.hasPendingProducts(), false);
});

test('a refused history commit and a profile switch leave no stuck gesture scope', () => {
  const studio = chain();
  studio.handle().props.onPointerDown(studio.event());
  studio.refresh();
  assert.equal(studio.controls.hasPendingProducts(), true);
  studio.setIdentity('other:account:section');
  studio.render();
  studio.refresh();
  assert.equal(studio.controls.hasPendingProducts(), false, 'switching profile or account cancels the gesture and its scope');
  assert.equal(studio.committed.length, 0);
  studio.handle().props.onPointerDown(studio.event());
  studio.handle().props.onPointerMove(studio.event({ clientX: 40 }));
  studio.controls.onProductPendingChange('profile:product:details', true);
  studio.handle().props.onPointerUp(studio.event({ clientX: 40 }));
  assert.equal(studio.committed.length, 0, 'a commit refused by the history guard changes nothing');
  assert.equal(studio.notices.length, 1, 'the refusal is explained');
  studio.controls.onProductPendingChange('profile:product:details', false);
  assert.equal(studio.controls.hasPendingProducts(), false, 'the gesture scope was cleared even though its commit was refused');
});

test('Studio canvas editing is supplied only for an editable v2 profile outside a style trial', () => {
  const hooks = studioHookHarness();
  const { studioCanvasEditing } = loadTs('src/components/studio/studioCanvasEditing.ts', {
    react: hooks.react, './CanvasPlacementHandles': { CanvasPlacementHandles: FakeHandles }, __globals: { structuredClone } });
  const commits = [], scopes = [], notices = [];
  const profile = { id: 'profile', socials: [], themeConfig: {}, blocks: [{ id: 'one', title: '', type: 'link', sortOrder: 0, metadata: { section: 'section' } }],
    pageLayout: { version: 2, enabled: true, sections: [{ id: 'section', arrangement: 'list', columns: 1, mobileColumns: 1, aspect: 'auto', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content' }],
      canvas: { version: 1, sections: [{ sectionId: 'section', elements: [{ blockId: 'one', desktop: placement }] }] } } };
  const options = { profile, enabled: true, commerceEnabled: true, builderLayout: true, session: 'a', commit: (...args) => { commits.push(args); return true; },
    onPendingChange: (...args) => scopes.push(args), onNotice: notice => notices.push(notice) };
  assert.deepEqual(plain(studioCanvasEditing({ ...options, enabled: false })), {});
  assert.deepEqual(plain(studioCanvasEditing({ ...options, profile: null })), {});
  assert.deepEqual(plain(studioCanvasEditing({ ...options, builderLayout: false })), {}, 'no gestures without the server capability');
  assert.deepEqual(plain(studioCanvasEditing({ ...options, profile: { ...profile, pageLayout: { ...profile.pageLayout, version: 1 } } })), {});
  const editing = studioCanvasEditing(options);
  assert.equal(editing.CanvasHandles, FakeHandles);
  assert.equal(editing.canvasSession, 'a');
  editing.onCanvasActiveChange('one', 'desktop', true);
  editing.onCanvasActiveChange('one', 'desktop', false);
  assert.deepEqual(scopes, [['profile:one:canvas-gesture:desktop', true], ['profile:one:canvas-gesture:desktop', false]]);
  editing.onCanvasPlacement('one', 'desktop', { ...placement, xPercent: 5 });
  assert.equal(commits.length, 1);
  assert.equal(commits[0][1], 'Untitled');
  assert.equal(commits[0][2].pageLayout.canvas.sections[0].elements[0].desktop.xPercent, 5);
  editing.onCanvasPlacement('one', 'desktop', { ...placement, widthPercent: Infinity });
  assert.equal(commits.length, 1);
  assert.equal(notices.length, 1, 'an invalid placement is reported and never committed');
  const rejecting = studioCanvasEditing({ ...options, commit: () => false });
  assert.doesNotThrow(() => rejecting.onCanvasPlacement('one', 'desktop', { ...placement, xPercent: 6 }));
  const page = fs.readFileSync('src/app/studio/page.tsx', 'utf8');
  assert.match(page, /studioCanvasEditing\(\{[^}]*enabled: state\.canEdit && !saving && !preview\.trialActive/);
  assert.match(page, /annotate: true, \.\.\.canvasEditing/);
});

test('drag and resize results are committed as whole pixels and hundredths of a percent that the validator accepts', () => {
  const hooks = studioHookHarness();
  const { studioCanvasEditing, roundCanvasPlacement } = loadTs('src/components/studio/studioCanvasEditing.ts', {
    react: hooks.react, './CanvasPlacementHandles': { CanvasPlacementHandles: FakeHandles }, __globals: { structuredClone } });
  const { validateCreatorCanvas } = loadTs('src/lib/validation/creatorCanvas.ts');
  assert.deepEqual(plain(roundCanvasPlacement({ ...placement, xPercent: 12.3456, yPx: 58.38, widthPercent: 40.004, minHeightPx: 138.45 })),
    { ...placement, xPercent: 12.35, yPx: 58, widthPercent: 40, minHeightPx: 138 });
  assert.equal(roundCanvasPlacement({ ...placement, minHeightPx: 1.2, yPx: 0.4 }).minHeightPx, 1);
  assert.equal(roundCanvasPlacement({ ...placement, minHeightPx: 0.6 }).minHeightPx, 1, 'rounding never drops below the minimum height');
  assert.equal(roundCanvasPlacement({ ...placement, widthPercent: 0.04 }).widthPercent, 0.1, 'rounding never drops below the minimum width');
  for (let index = 0; index < 2000; index++) {
    const widthPercent = 0.1 + Math.random() * 99.9;
    const rounded = roundCanvasPlacement({ ...placement, widthPercent, xPercent: Math.random() * (100 - widthPercent), yPx: Math.random() * 10000, minHeightPx: 1 + Math.random() * 9999 });
    assert.ok(rounded.xPercent + rounded.widthPercent <= 100, `${rounded.xPercent} + ${rounded.widthPercent}`);
    assert.ok(Number.isInteger(rounded.yPx) && Number.isInteger(rounded.minHeightPx));
    assert.ok(validateCreatorCanvas({ version: 1, sections: [{ sectionId: 's', elements: [{ blockId: 'b', desktop: rounded }] }] }));
  }
  const commits = [];
  const profile = { id: 'profile', socials: [], themeConfig: {}, blocks: [{ id: 'one', title: '', type: 'link', sortOrder: 0, metadata: { section: 'section' } }],
    pageLayout: { version: 2, enabled: true, sections: [{ id: 'section', arrangement: 'list', columns: 1, mobileColumns: 1, aspect: 'auto', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content' }],
      canvas: { version: 1, sections: [{ sectionId: 'section', elements: [{ blockId: 'one', desktop: placement }] }] } } };
  const editing = studioCanvasEditing({ profile, enabled: true, commerceEnabled: true, builderLayout: true, session: 'a',
    commit: (...args) => { commits.push(args); return true; }, onPendingChange() {}, onNotice() {} });
  editing.onCanvasPlacement('one', 'desktop', { ...placement, yPx: 58.38, minHeightPx: 138.45 });
  const saved = commits[0][2].pageLayout.canvas.sections[0].elements[0].desktop;
  assert.equal(saved.yPx, 58);
  assert.equal(saved.minHeightPx, 138);
});

test('canvas handles stay at least 24px on screen when the Wide preview zooms the page out', () => {
  const handles = fs.readFileSync('src/components/studio/canvas-handles.css', 'utf8');
  assert.match(handles, /\.canvas-handle \{[^}]*width: max\(32px, calc\(24px \/ var\(--studio-preview-zoom, 1\)\)\)/);
  assert.match(handles, /pointer: coarse\) \{[^}]*width: max\(44px, calc\(24px \/ var\(--studio-preview-zoom, 1\)\)\)/);
  const viewport = fs.readFileSync('src/components/studio/PreviewViewport.tsx', 'utf8');
  assert.match(viewport, /zoom: scale, '--studio-preview-zoom': scale/);
});

test('placement inputs and the view select are at least 24px tall, and the public back button reserves its own row on narrow pages', () => {
  const editor = fs.readFileSync('src/components/studio/section-editor.css', 'utf8');
  const rule = editor.match(/\.studio-canvas-placement :is\(input\[type="text"\], select\) \{([^}]*)\}/);
  assert.ok(rule);
  assert.ok(Number(/min-height: (\d+)px/.exec(rule[1])[1]) >= 24);
  const nav = fs.readFileSync('src/components/navigation/navigation.css', 'utf8');
  const narrow = nav.match(/@media \(max-width: 887\.98px\) \{([^@]*?)\n\}/);
  assert.ok(narrow, 'a narrow-only rule reserves the back button row');
  // The row is padding on the page root (not on the tinted shell), so the page's own background fills it.
  assert.match(narrow[1], /\.profile-public-shell :is\(\.profile-page, \.visual-profile, \[data-engine="2"\]\):not\(\[data-preview\]\) \{ padding-top: 4rem; \}/);
  const back = nav.match(/\.flought-profile-back \{([^}]*)\}/)[1];
  assert.match(back, /top: \.75rem/);
  assert.match(back, /height: 44px/);
});
