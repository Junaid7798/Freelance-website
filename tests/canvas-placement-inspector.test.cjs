const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements } = require('./studio-hook-harness.cjs');

function setup(overrides = {}, viewport = 'desktop') {
  const hooks = studioHookHarness();
  const changes = [];
  let resets = 0;
  let placement = { xPercent: 10, yPx: 16, widthPercent: 50, minHeightPx: 80, rotation: 0, layer: 1, ...overrides };
  const { CanvasPlacementInspector } = loadTs('src/components/studio/CanvasPlacementInspector.tsx', {
    react: { ...hooks.react, useId: () => 'placement-error' },
  });
  const render = () => hooks.render(() => CanvasPlacementInspector({ placement, viewport,
    onChange: next => { placement = next; changes.push(next); }, onResetMobile: () => { resets++; } }));
  const input = index => studioElements(render(), node => node.type === 'input')[index];
  const button = label => studioElements(render(), node => node.type === 'button' && node.props.children === label)[0];
  return { render, changes, input, button, setPlacement: patch => { placement = { ...placement, ...patch }; }, get resets() { return resets; } };
}

test('placement inspector labels all six numeric fields and updates only the selected value', () => {
  const editor = setup();
  const labels = studioElements(editor.render(), node => node.type === 'label');
  assert.equal(labels.length, 6);
  assert.ok(labels.every(label => studioElements(label, node => node.type === 'input').length === 1));
  assert.equal(editor.input(4).props.type, 'text');
  assert.equal(editor.input(4).props.inputMode, 'decimal');
  assert.equal(editor.input(5).props.inputMode, 'numeric');
  const hints = studioElements(editor.render(), node => node.type === 'span');
  assert.equal(hints[4].props.id, editor.input(4).props['aria-describedby']);
  assert.match(hints[5].props.children.join(''), /whole numbers only/);
  editor.input(4).props.onChange({ target: { value: '-15' } });
  editor.input(4).props.onBlur();
  assert.deepEqual(JSON.parse(JSON.stringify(editor.changes[0])), {
    xPercent: 10, yPx: 16, widthPercent: 50, minHeightPx: 80, rotation: -15, layer: 1,
  });
});

test('tap controls move and resize without dragging and disable boundary crossings', () => {
  const editor = setup();
  for (const label of ['Move right', 'Move down', 'Make wider', 'Make taller']) editor.button(label).props.onClick();
  assert.deepEqual(JSON.parse(JSON.stringify(editor.changes.at(-1))), {
    xPercent: 11, yPx: 24, widthPercent: 51, minHeightPx: 88, rotation: 0, layer: 1,
  });
  const edge = setup({ xPercent: 0, yPx: 0, widthPercent: 100, minHeightPx: 1 });
  for (const label of ['Move left', 'Move right', 'Move up', 'Make wider', 'Make shorter']) {
    assert.equal(edge.button(label).props.disabled, true, label);
  }
});

test('placement edits reject empty, nonfinite, out of range, fractional layers and horizontal overflow', () => {
  const editor = setup();
  for (const [index, value] of [[0, ''], [0, 'Infinity'], [0, 'NaN'], [0, '-1'], [0, '51'],
    [1, '10001'], [2, '0'], [2, '91'], [3, '0'], [4, '361'], [5, '1.5'], [5, '1001']]) {
    editor.input(index).props.onChange({ target: { value } });
    editor.input(index).props.onBlur();
    assert.equal(editor.changes.length, 0, value);
    assert.equal(studioElements(editor.render(), node => node.props.role === 'alert').length, 1);
  }
  editor.input(0).props.onChange({ target: { value: '50' } });
  editor.input(0).props.onBlur();
  assert.equal(editor.changes.length, 1);
  assert.equal(studioElements(editor.render(), node => node.props.role === 'alert').length, 0);
});

test('intermediate text stays local until Enter and Escape cancels an invalid edit', () => {
  const editor = setup();
  for (const value of ['', '-', '-1', '-15']) {
    editor.input(4).props.onChange({ target: { value } });
    assert.equal(editor.input(4).props.value, value);
    assert.equal(editor.changes.length, 0);
  }
  editor.input(4).props.onKeyDown({ key: 'Enter', preventDefault() {} });
  assert.equal(editor.changes[0].rotation, -15);
  editor.input(4).props.onChange({ target: { value: '-' } });
  editor.input(4).props.onBlur();
  assert.equal(editor.changes.length, 1);
  assert.equal(editor.input(4).props.value, '-');
  editor.input(4).props.onKeyDown({ key: 'Escape', preventDefault() {} });
  assert.equal(editor.input(4).props.value, -15);
  assert.equal(studioElements(editor.render(), node => node.props.role === 'alert').length, 0);
});

test('external placement changes discard stale edits and blur cannot overwrite them', () => {
  const editor = setup();
  editor.input(4).props.onChange({ target: { value: '-23' } });
  editor.setPlacement({ rotation: 45, layer: 2 });
  assert.equal(editor.input(4).props.value, 45);
  editor.input(4).props.onBlur();
  assert.equal(editor.changes.length, 0);
  editor.input(4).props.onChange({ target: { value: '-30' } });
  editor.input(4).props.onBlur();
  assert.equal(editor.changes[0].rotation, -30);
  assert.equal(editor.changes[0].layer, 2);
});

test('mobile reset delegates to the owner and is absent for desktop', () => {
  const desktop = setup();
  assert.equal(desktop.button('Reset mobile placement'), undefined);
  const mobile = setup({}, 'mobile');
  mobile.button('Reset mobile placement').props.onClick();
  assert.equal(mobile.resets, 1);
  assert.equal(mobile.changes.length, 0);
});

test('pending placement drafts gate save/publish and clear only their own scopes across replay and unmount', () => {
  const guardHooks = studioHookHarness();
  const { usePendingProductGuard } = loadTs('src/components/studio/usePendingProductGuard.ts', { react: guardHooks.react });
  let guard;
  const refreshGuard = () => { guard = guardHooks.render(() => usePendingProductGuard('profile')); };
  refreshGuard();
  const callbacks = [];
  const pendingChange = (scope, pending) => { guard.onPendingChange(scope, pending); refreshGuard(); };
  const mount = id => {
    const hooks = studioHookHarness();
    const effects = [];
    const cleanups = [];
    const { CanvasPlacementInspector } = loadTs('src/components/studio/CanvasPlacementInspector.tsx', {
      react: { ...hooks.react, useId: () => id, useEffect: (effect, deps) => hooks.react.useEffect(() => {
        effects.push(effect); cleanups.push(effect());
      }, deps) },
    });
    const render = () => hooks.render(() => CanvasPlacementInspector({ placement: { xPercent: 0, yPx: 0, widthPercent: 50, minHeightPx: 80, rotation: 0, layer: 0 },
      viewport: 'mobile', pendingScope: 'profile:block:canvas:mobile', onPendingChange: pendingChange,
      onChange: next => { callbacks.push(next); }, onResetMobile() {} }));
    const input = () => studioElements(render(), node => node.type === 'input')[4];
    render();
    return { render, input, effects, cleanups };
  };
  const first = mount('first');
  first.input().props.onChange({ target: { value: '-' } });
  assert.equal(guard.runIfClear(() => callbacks.push('save')), false);
  first.input().props.onBlur();
  assert.equal(guard.runIfClear(() => callbacks.push('publish')), false);
  first.cleanups[1]();
  first.effects[1]();
  assert.equal(guard.hasPending, true, 'Strict Mode replay restores pending scope');
  const second = mount('second');
  second.input().props.onChange({ target: { value: '-12' } });
  first.cleanups[1]();
  assert.equal(guard.hasPending, true, 'old instance cleanup cannot clear the new scope');
  second.input().props.onKeyDown({ key: 'Enter', preventDefault() {} });
  assert.equal(guard.runIfClear(() => callbacks.push('save')), true);
  second.input().props.onChange({ target: { value: '-' } });
  second.input().props.onKeyDown({ key: 'Escape', preventDefault() {} });
  assert.equal(guard.hasPending, false);
  second.input().props.onChange({ target: { value: '-' } });
  studioElements(second.render(), node => node.type === 'button' && node.props.children === 'Reset mobile placement')[0].props.onClick();
  assert.equal(guard.hasPending, false);
  second.input().props.onChange({ target: { value: '-' } });
  second.cleanups[1]();
  assert.equal(guard.hasPending, false, 'unmount clears unfinished editing');
});

test('an invalid placement entry marks only its input invalid and links the alert', () => {
  const editor = setup();
  assert.ok(editor.input(0).props['aria-invalid'] === undefined);
  editor.input(0).props.onChange({ target: { value: '51' } });
  editor.input(0).props.onBlur();
  const alert = studioElements(editor.render(), node => node.props.role === 'alert')[0];
  assert.equal(editor.input(0).props['aria-invalid'], 'true');
  assert.ok(editor.input(0).props['aria-describedby'].split(' ').includes(alert.props.id));
  for (const index of [1, 2, 3, 4, 5]) assert.equal(editor.input(index).props['aria-invalid'], undefined);
  editor.input(0).props.onChange({ target: { value: '20' } });
  assert.equal(editor.input(0).props['aria-invalid'], undefined, 'editing clears the invalid state');
});
