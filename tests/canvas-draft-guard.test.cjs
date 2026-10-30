const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements } = require('./studio-hook-harness.cjs');

const plain = value => JSON.parse(JSON.stringify(value));
const placement = { xPercent: 0, yPx: 0, widthPercent: 50, minHeightPx: 80, rotation: 0, layer: 0 };

function guard(initial = 'one') {
  const hooks = studioHookHarness({ cleanup: true, strict: true });
  const { useCanvasDraftGuard } = loadTs('src/components/studio/useCanvasDraftGuard.ts', { react: hooks.react });
  const reported = [];
  let requested = initial;
  let forward = (scope, pending) => reported.push([scope, pending]);
  const render = (profileId = 'profile') => hooks.render(() => useCanvasDraftGuard(profileId, requested, (...args) => forward(...args)));
  render();
  return { render, reported, hooks, request: id => { requested = id; render(); }, forwardTo: next => { forward = next; } };
}

test('the draft lock uses the owning block even when the requested selection moved on or the callback is stale', () => {
  const g = guard('one');
  const stale = g.render().onPendingChange;
  g.request('two');
  assert.equal(g.render().selected, 'two');
  stale('profile:two:canvas:desktop:a', true);
  g.request('three');
  assert.equal(g.render().selected, 'two', 'a callback from an older render locks the block that is selected now, not the one it was created for');
  assert.equal(g.render().hasPending(), true);
  g.render().onPendingChange('profile:two:canvas:desktop:a', false);
  assert.equal(g.render().selected, 'three', 'releasing the draft lets the newest requested selection show');
  g.render().onPendingChange('profile:three:canvas:desktop:b', true, 'explicit');
  assert.equal(g.render().selected, 'explicit', 'the owner reported by the controls wins over any selection value');
});

test('only scopes of the current profile lock selection, and a second draft keeps the lock until both clear', () => {
  const g = guard('one');
  g.render().onPendingChange('other:one:canvas:desktop:a', true);
  assert.equal(g.render().hasPending(), false);
  assert.equal(g.render().selected, 'one');
  g.render().onPendingChange('profile:one:canvas:desktop:a', true, 'one');
  g.render().onPendingChange('profile:one:canvas:mobile:b', true, 'one');
  g.request('two');
  g.render().onPendingChange('profile:one:canvas:desktop:a', false);
  assert.equal(g.render().selected, 'one');
  g.render().onPendingChange('profile:one:canvas:mobile:b', false);
  assert.equal(g.render().selected, 'two');
  assert.equal(g.render('next-profile').selected, 'two', 'a different profile never inherits the lock');
  assert.deepEqual(g.reported.map(entry => entry[1]), [true, true, true, false, false]);
});

test('every report reaches the newest forwarding callback, including after Strict Mode replay', () => {
  const g = guard('one');
  const callback = g.render().onPendingChange;
  const later = [];
  g.forwardTo((...args) => later.push(args));
  g.hooks.replay();
  callback('profile:one:canvas:desktop:a', true, 'one');
  assert.deepEqual(later, [['profile:one:canvas:desktop:a', true]]);
});

function panel() {
  const guardHooks = studioHookHarness({ cleanup: true, strict: true });
  const { useCanvasDraftGuard } = loadTs('src/components/studio/useCanvasDraftGuard.ts', { react: guardHooks.react });
  const host = new Set();
  const outer = () => guardHooks.render(() => useCanvasDraftGuard('profile', 'one', (scope, pending) => { if (pending) host.add(scope); else host.delete(scope); }));
  outer();
  const controlHooks = studioHookHarness();
  const commits = [];
  let accept = true;
  const { CanvasBlockPlacementControls } = loadTs('src/components/studio/CanvasBlockPlacementControls.tsx', { react: controlHooks.react, __globals: { structuredClone } });
  const profile = { id: 'profile', socials: [], themeConfig: {}, blocks: [{ id: 'one', title: 'One', type: 'link', sortOrder: 0, metadata: { section: 'section' } }],
    pageLayout: { version: 2, enabled: true, sections: [{ id: 'section', arrangement: 'list', columns: 1, mobileColumns: 1, aspect: 'auto', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content' }],
      canvas: { version: 1, sections: [{ sectionId: 'section', elements: [{ blockId: 'one', desktop: placement }] }] } } };
  const controls = () => controlHooks.render(() => CanvasBlockPlacementControls({ profile, block: profile.blocks[0],
    onCommit: (...args) => { commits.push(args); return accept; }, onError() {}, onPendingChange: (scope, pending) => outer().onPendingChange(scope, pending, 'one') }));
  const inspectorProps = () => studioElements(controls(), node => node.props.placement)[0].props;
  const inspectorHooks = studioHookHarness({ cleanup: true, strict: true });
  const { CanvasPlacementInspector } = loadTs('src/components/studio/CanvasPlacementInspector.tsx', { react: { ...inspectorHooks.react, useId: () => 'draft' } });
  const inspector = () => inspectorHooks.render(() => CanvasPlacementInspector(inspectorProps()));
  const input = () => studioElements(inspector(), node => node.type === 'input')[4];
  inspector();
  return { outer, host, commits, input, inspector, inspectorHooks, setAccept: value => { accept = value; } };
}

test('an unfinished placement draft locks the selection and unmounting its controls releases every scope', () => {
  const p = panel();
  p.input().props.onChange({ target: { value: '-' } });
  assert.equal(p.host.size, 1);
  assert.equal(p.outer().hasPending(), true);
  assert.equal(p.outer().selected, 'one');
  p.inspectorHooks.unmount();
  assert.equal(p.host.size, 0, 'the host no longer blocks save, publish or undo');
  assert.equal(p.outer().hasPending(), false);
});

test('a Strict Mode replay keeps an unfinished draft pending and a finished one cleared', () => {
  const p = panel();
  p.input().props.onChange({ target: { value: '-12' } });
  p.inspector();
  p.inspectorHooks.replay();
  assert.equal(p.host.size, 1);
  assert.equal(p.outer().hasPending(), true);
  p.input().props.onKeyDown({ key: 'Enter', preventDefault() {} });
  assert.equal(p.commits.length, 1);
  assert.equal(p.host.size, 0);
  assert.equal(p.outer().hasPending(), false);
  p.inspectorHooks.replay();
  assert.equal(p.host.size, 0, 'replay does not resurrect a committed draft');
});

test('a rejected commit restores both the pending scope and the selection lock', () => {
  const p = panel();
  p.setAccept(false);
  p.input().props.onChange({ target: { value: '-12' } });
  p.input().props.onKeyDown({ key: 'Enter', preventDefault() {} });
  assert.equal(p.commits.length, 1);
  assert.equal(p.host.size, 1, 'the draft is still unfinished, so Save and Publish stay blocked');
  assert.equal(p.outer().hasPending(), true);
  assert.equal(p.outer().selected, 'one');
  assert.equal(p.input().props.value, '-12', 'the draft text is kept for another attempt');
  p.setAccept(true);
  p.input().props.onKeyDown({ key: 'Enter', preventDefault() {} });
  assert.equal(p.commits.length, 2);
  assert.equal(p.host.size, 0);
  assert.equal(plain(p.commits[1][2].pageLayout.canvas.sections[0].elements[0].desktop).rotation, -12);
});
