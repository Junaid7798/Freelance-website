const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements } = require('./studio-hook-harness.cjs');

function load() {
  const hooks = studioHookHarness({ cleanup: true });
  const timers = [];
  const cleared = [];
  const globals = { setTimeout: (run, ms) => { timers.push({ run, ms }); return timers.length; }, clearTimeout: id => cleared.push(id) };
  const toast = loadTs('src/components/studio/StudioToast.tsx', { react: hooks.react, '@phosphor-icons/react': { X: () => null }, __globals: globals });
  return { hooks, timers, cleared, ...toast };
}

test('a toast closes from its labelled button and after the delay, without taking layout space', () => {
  const { hooks, timers, StudioToast, TOAST_DISMISS_MS } = load();
  let dismissed = 0;
  const tree = hooks.render(() => StudioToast({ text: 'Undone: appearance change.', autoDismissMs: TOAST_DISMISS_MS, onDismiss: () => { dismissed += 1; } }));
  assert.match(tree.props.className, /studio-toast/, 'a floating message, so nothing below it moves');
  const [button] = studioElements(tree, node => node.type === 'button');
  assert.equal(button.props['aria-label'], 'Dismiss message');
  button.props.onClick();
  assert.equal(dismissed, 1);
  assert.deepEqual(timers.map(timer => timer.ms), [6000]);
  timers[0].run();
  assert.equal(dismissed, 2);
  assert.equal(tree.props.role, 'status');
});

test('a toast without a delay stays until it is closed', () => {
  const { hooks, timers, StudioToast } = load();
  hooks.render(() => StudioToast({ text: 'Recovered your unsaved draft.', onDismiss() {} }));
  assert.equal(timers.length, 0);
});

test('a dismissible toast hides its message once closed and returns for a new message', () => {
  const { hooks, DismissibleToast, StudioToast } = load();
  const render = text => hooks.render(() => DismissibleToast({ text }));
  const shown = render('Recovered your unsaved draft after updating Studio.');
  assert.equal(shown.type, StudioToast);
  shown.props.onDismiss();
  assert.equal(render('Recovered your unsaved draft after updating Studio.'), null);
  assert.equal(render('Your unsaved changes are still here.').type, StudioToast);
});
