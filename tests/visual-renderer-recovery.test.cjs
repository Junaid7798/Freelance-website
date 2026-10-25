const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

function setup(importVisual) {
  const slots = [];
  const effects = [];
  let cursor = 0;
  const hooks = {
    useState(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = typeof initial === 'function' ? initial() : initial;
      return [slots[index], value => { slots[index] = typeof value === 'function' ? value(slots[index]) : value; }];
    },
    useRef(initial) {
      const index = cursor++;
      if (!(index in slots)) slots[index] = { current: initial };
      return slots[index];
    },
    useEffect(effect) { if (!effects.length) effects.push(effect); },
  };
  const { VisualProfileUnavailable } = loadTs('src/components/profile/VisualProfileUnavailable.tsx', {
    react: hooks,
    './visual/VisualProfilePage': importVisual,
  });
  return {
    slots,
    effects,
    render(props) { cursor = 0; return VisualProfileUnavailable(props); },
  };
}

function props(displayName, themeConfig = {}) {
  return {
    profile: { displayName, bio: 'Creator bio', avatarUrl: '', themeConfig },
    layout: 'bento', preview: true, editing: { onEdit() {} },
  };
}

function retryButton(element) {
  return element.props.children.find(child => child?.type === 'button');
}

test('load failure shows creator identity and allows retry with the latest props', async () => {
  let attempts = 0;
  const renderer = props => React.createElement('loaded-visual-profile', { name: props.profile.displayName, preview: props.preview });
  const recovery = setup({
    __esModule: true,
    get VisualProfilePage() {
      attempts += 1;
      if (attempts < 2) throw new Error('chunk unavailable');
      return renderer;
    },
  });
  recovery.render(props('Earlier name'));
  recovery.effects[0]();
  const html = renderToStaticMarkup(recovery.render(props('Earlier name')));
  assert.match(html, /Earlier name/);
  assert.match(html, /<p id="visual-profile-unavailable-title">Earlier name<\/p>/);
  assert.doesNotMatch(html, /<h1/);
  assert.match(html, /temporarily unavailable/);
  assert.match(html, /Retry profile style/);
  let fallback = recovery.render(props('Current name'));
  await retryButton(fallback).props.onClick();
  fallback = recovery.render(props('Current name'));
  assert.match(renderToStaticMarkup(fallback), /could not load/);
  await retryButton(fallback).props.onClick();
  fallback = recovery.render(props('Current name'));
  assert.equal(fallback.type, renderer);
  assert.equal(fallback.props.profile.displayName, 'Current name');
  assert.equal(fallback.props.preview, true);
  assert.equal(fallback.props.editing.onEdit instanceof Function, true);
  assert.equal(attempts, 2);
});

test('recovery keeps explicitly hidden title and bio private', () => {
  const recovery = setup({ __esModule: true, VisualProfilePage: () => null });
  const hiddenProps = props('Hidden creator name', { showTitle: false, showBio: false });
  const html = renderToStaticMarkup(recovery.render(hiddenProps));
  assert.doesNotMatch(html, /Hidden creator name|Creator bio|visual-profile-unavailable-title/);
  assert.match(html, /Retry profile style/);
});

test('pending retry cannot install the renderer after unmount', async () => {
  const renderer = () => null;
  const recovery = setup({ __esModule: true, VisualProfilePage: renderer });
  const first = recovery.render(props('Creator'));
  const cleanup = recovery.effects[0]();
  const pending = retryButton(first).props.onClick();
  cleanup();
  await pending;
  assert.equal(recovery.slots[0], null);
});
