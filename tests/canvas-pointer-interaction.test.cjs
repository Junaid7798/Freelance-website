const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness } = require('./studio-hook-harness.cjs');

const placement = { xPercent: 10, yPx: 20, widthPercent: 40, minHeightPx: 80, rotation: 15, layer: 2 };
const plain = value => JSON.parse(JSON.stringify(value));

function setup() {
  const hooks = studioHookHarness();
  const changes = [];
  const lifecycle = [];
  const cleanups = [];
  const keys = new Map();
  let captured = false;
  const target = { setPointerCapture() { captured = true; }, hasPointerCapture() { return captured; }, releasePointerCapture() { captured = false; } };
  const section = { clientWidth: 400, offsetWidth: 400, offsetHeight: 300,
    getBoundingClientRect: () => ({ width: 200, height: 150 }) };
  const { useCanvasPointerInteraction } = loadTs('src/components/studio/useCanvasPointerInteraction.ts', {
    react: { ...hooks.react, useEffect: (effect, dependencies) => hooks.react.useEffect(() => {
      const cleanup = effect();
      if (cleanup) cleanups.push(cleanup);
      return cleanup;
    }, dependencies) },
    __globals: { window: { addEventListener: (name, fn) => keys.set(name, fn), removeEventListener: name => keys.delete(name) } },
  });
  const options = { placement, interactionKey: 'block-desktop', sectionRef: { current: section },
    onActiveChange: active => lifecycle.push(active), onCommit: value => { lifecycle.push('commit'); changes.push(value); } };
  const render = () => hooks.render(() => useCanvasPointerInteraction(options));
  const event = (patch = {}) => ({ pointerId: 1, isPrimary: true, button: 0, clientX: 0, clientY: 0,
    currentTarget: target, preventDefault() {}, stopPropagation() {}, ...patch });
  return { render, event, changes, options, keys, lifecycle, target, cleanup: () => cleanups.at(-1)(), get captured() { return captured; } };
}

test('scaled section move previews locally and commits final pointer coordinates once', () => {
  const editor = setup();
  editor.render().moveHandleProps.onPointerDown(editor.event());
  assert.equal(editor.captured, true);
  editor.render().moveHandleProps.onPointerMove(editor.event({ clientX: 20, clientY: 10 }));
  assert.equal(editor.changes.length, 0);
  assert.deepEqual(plain(editor.render().previewPlacement), { ...placement, xPercent: 20, yPx: 40 });
  editor.render().moveHandleProps.onPointerUp(editor.event({ clientX: 40, clientY: 20 }));
  editor.render().moveHandleProps.onPointerUp(editor.event({ clientX: 80 }));
  assert.equal(editor.changes.length, 1);
  assert.deepEqual(plain(editor.changes[0]), { ...placement, xPercent: 30, yPx: 60 });
  assert.equal(editor.render().previewPlacement, null);
  assert.equal(editor.captured, false);
});

test('resize clamps valid width and pixel bounds while preserving rotation and layer', () => {
  const editor = setup();
  editor.render().resizeHandleProps.onPointerDown(editor.event());
  editor.render().resizeHandleProps.onPointerUp(editor.event({ clientX: 99999, clientY: -99999 }));
  assert.deepEqual(plain(editor.changes[0]), { ...placement, widthPercent: 90, minHeightPx: 1 });
});

test('escape, cancellation, lost capture and changed identity discard previews', () => {
  for (const reason of ['escape', 'cancel', 'lost', 'identity']) {
    const editor = setup();
    editor.render().moveHandleProps.onPointerDown(editor.event());
    editor.render().moveHandleProps.onPointerMove(editor.event({ clientX: 30 }));
    if (reason === 'escape') editor.keys.get('keydown')({ key: 'Escape', preventDefault() {} });
    if (reason === 'cancel') editor.render().moveHandleProps.onPointerCancel(editor.event());
    if (reason === 'lost') editor.render().moveHandleProps.onLostPointerCapture(editor.event());
    if (reason === 'identity') editor.options.interactionKey = 'other-block';
    editor.render().moveHandleProps.onPointerUp(editor.event({ clientX: 30 }));
    assert.equal(editor.changes.length, 0, reason);
    assert.equal(editor.render().previewPlacement, null, reason);
  }
});

test('secondary pointers and unchanged taps never commit', () => {
  const editor = setup();
  editor.render().moveHandleProps.onPointerDown(editor.event({ isPrimary: false }));
  assert.equal(editor.captured, false);
  editor.render().moveHandleProps.onPointerDown(editor.event());
  editor.render().moveHandleProps.onPointerMove(editor.event({ pointerId: 2, clientX: 50 }));
  assert.equal(editor.render().previewPlacement, null);
  editor.render().moveHandleProps.onPointerUp(editor.event());
  assert.equal(editor.changes.length, 0);
  assert.equal(editor.render().moveHandleProps.style.touchAction, 'none');
});

test('geometry clamps movement and ignores nonfinite or unusable measurements', () => {
  const { canvasPointerPlacement } = loadTs('src/lib/studio/canvasPointerGeometry.ts');
  const bounds = { width: 400, scaleX: 1, scaleY: 1 };
  assert.deepEqual(plain(canvasPointerPlacement(placement, 'move', 99999, 99999, bounds)),
    { ...placement, xPercent: 60, yPx: 10000 });
  assert.deepEqual(plain(canvasPointerPlacement(placement, 'move', -99999, -99999, bounds)),
    { ...placement, xPercent: 0, yPx: 0 });
  for (const invalid of [{ ...bounds, width: 0 }, { ...bounds, scaleX: 0 }, { ...bounds, scaleY: NaN }]) {
    assert.equal(canvasPointerPlacement(placement, 'resize', 10, 20, invalid), placement);
  }
  assert.equal(canvasPointerPlacement(placement, 'move', Infinity, 20, bounds), placement);
});

test('active guard begins synchronously and clears before the single commit', () => {
  const editor = setup();
  editor.render().moveHandleProps.onPointerDown(editor.event());
  assert.deepEqual(editor.lifecycle, [true]);
  editor.render().moveHandleProps.onPointerUp(editor.event({ clientX: 20 }));
  assert.deepEqual(editor.lifecycle, [true, false, 'commit']);
  editor.render().cancel();
  editor.cleanup();
  assert.deepEqual(editor.lifecycle, [true, false, 'commit']);
});

test('cancel and replayed cleanup release active guard exactly once and permit another drag', () => {
  const editor = setup();
  editor.render().moveHandleProps.onPointerDown(editor.event());
  editor.render().moveHandleProps.onPointerCancel(editor.event());
  editor.render().moveHandleProps.onPointerCancel(editor.event());
  assert.deepEqual(editor.lifecycle, [true, false]);
  editor.render().moveHandleProps.onPointerDown(editor.event());
  editor.cleanup();
  editor.cleanup();
  assert.deepEqual(editor.lifecycle, [true, false, true, false]);
  assert.equal(editor.captured, false);
  assert.equal(editor.changes.length, 0);
  editor.render().moveHandleProps.onPointerDown(editor.event());
  assert.deepEqual(editor.lifecycle, [true, false, true, false, true]);
  editor.render().cancel();
});

test('an equal-valued placement object from a re-render does not cancel the gesture, but a changed value does', () => {
  const editor = setup();
  editor.render().moveHandleProps.onPointerDown(editor.event());
  editor.options.placement = { ...placement };
  editor.render().moveHandleProps.onPointerUp(editor.event({ clientX: 40 }));
  assert.equal(editor.changes.length, 1);
  const moved = setup();
  moved.render().moveHandleProps.onPointerDown(moved.event());
  moved.options.placement = { ...placement, xPercent: 11 };
  moved.render().moveHandleProps.onPointerMove(moved.event({ clientX: 40 }));
  moved.render().moveHandleProps.onPointerUp(moved.event({ clientX: 40 }));
  assert.equal(moved.changes.length, 0);
  assert.deepEqual(moved.lifecycle, [true, false]);
});

test('a refused pointer capture never starts a gesture or reports activity', () => {
  const editor = setup();
  editor.target.setPointerCapture = () => { throw new Error('InvalidStateError'); };
  editor.render().moveHandleProps.onPointerDown(editor.event());
  editor.render().moveHandleProps.onPointerUp(editor.event({ clientX: 40 }));
  assert.deepEqual(editor.lifecycle, []);
  assert.equal(editor.changes.length, 0);
});

test('preview changes are reported in the event that causes them and cleared on cancel and commit', () => {
  const editor = setup();
  const previews = [];
  editor.options.onPreviewChange = value => previews.push(value && plain(value));
  editor.render().moveHandleProps.onPointerDown(editor.event());
  editor.render().moveHandleProps.onPointerMove(editor.event({ clientX: 40 }));
  editor.render().moveHandleProps.onPointerCancel(editor.event());
  editor.render().moveHandleProps.onPointerDown(editor.event());
  editor.render().moveHandleProps.onPointerMove(editor.event({ clientX: 40 }));
  editor.render().moveHandleProps.onPointerUp(editor.event({ clientX: 40 }));
  assert.deepEqual(previews, [{ ...placement, xPercent: 30 }, null, { ...placement, xPercent: 30 }, null]);
  assert.equal(editor.changes.length, 1);
});
