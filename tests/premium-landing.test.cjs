const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
const { TEMPLATES, FEATURED_TEMPLATES } = loadTs('src/lib/templates/catalog.ts');

function Anchor({ href, children, className }) {
  return React.createElement('a', { href, className }, children);
}

function findAll(element, predicate) {
  if (!element || typeof element !== 'object') return [];
  return [...(predicate(element) ? [element] : []), ...React.Children.toArray(element.props?.children).flatMap((child) => findAll(child, predicate))];
}

function componentHarness(file, search = '') {
  const state = [];
  const effects = [];
  const history = [];
  const listeners = new Map();
  let index = 0;
  const PreviewDialog = () => null;
  const { StyleGallery, OriginalTemplateGallery } = loadTs(`src/components/landing/${file}.tsx`, {
    react: { ...React, lazy: () => 'lazy-chunk', useSearchParams: () => new URLSearchParams(search.startsWith('?') ? search.slice(1) : search), useEffect: (callback) => effects.push(callback), useState: (initial) => {
      const current = index++;
      if (!(current in state)) state[current] = initial;
      return [state[current], (value) => { state[current] = value; }];
    } },
    'next/link': Anchor,
    'next/image': (props) => React.createElement('img', { src: props.src, alt: props.alt }),
    'next/navigation': { useSearchParams: () => new URLSearchParams(search.startsWith('?') ? search.slice(1) : search) },
    './TemplatePreviewDialog': { TemplatePreviewDialog: PreviewDialog },
    __globals: { window: {
      location: { href: `https://flought.com/${search}`, search }, history: { replaceState: (_, __, href) => history.push(href) },
      addEventListener: (event, callback) => listeners.set(event, callback), removeEventListener: (event) => listeners.delete(event), requestAnimationFrame: callback => callback(),
    }, document: { getElementById: () => ({ scrollIntoView() {} }) } },
  });
  const Gallery = StyleGallery || OriginalTemplateGallery;
  return { effects, history, listeners, PreviewDialog, render: () => { index = 0; return Gallery(); } };
}
const galleryHarness = search => componentHarness('StyleGallery', search);
const originalGalleryHarness = search => componentHarness('OriginalTemplateGallery', search);

test('homepage leads with four visual systems and keeps the original metadata collection secondary', () => {
  const view = galleryHarness();
  const html = renderToStaticMarkup(view.render());
  for (const design of ['signal', 'relief', 'mallow', 'lens']) {
    assert.match(html, new RegExp(`/visual-designs/${design}\\.webp`));
    assert.match(html, /Illustrative page/);
  }
  assert.match(html, /Explore original templates/);
  for (const template of TEMPLATES) assert.ok(!html.includes(`href="/studio?new=1&amp;template=${template.id}"`));
  assert.match(html, /id="templates"/);
  assert.match(html, /id="examples"/);
  assert.equal(findAll(view.render(), (item) => item.type === 'article').length, 4);
  assert.equal(findAll(view.render(), (item) => item.type === 'lazy-chunk').length, 0);
  assert.equal(findAll(view.render(), (item) => item.type === view.PreviewDialog).length, 0);
});

test('profession filters search the whole catalog and opening a preview only writes the shareable URL', () => {
  const view = originalGalleryHarness();
  let tree = view.render();
  findAll(tree, (item) => item.type === 'select')[0].props.onChange({ target: { value: 'musician' } });
  tree = view.render();
  assert.equal(findAll(tree, (item) => item.type === 'article').length, TEMPLATES.filter((item) => item.professions.includes('musician')).length);
  const preview = findAll(tree, (item) => item.props['aria-label'] === 'Preview sound template' || item.props['aria-label'] === 'Preview Sound template')[0];
  preview.props.onClick();
  tree = view.render();
  assert.equal(view.history[0], '/?template=sound#templates');
  const dialogs = findAll(tree, (item) => item.type === view.PreviewDialog);
  assert.equal(dialogs.length, 1);
  assert.equal(dialogs[0].props.templateId, 'sound');
  dialogs[0].props.onClose();
  assert.equal(findAll(view.render(), (item) => item.type === view.PreviewDialog).length, 0);
});

test('shareable selection is allowlisted and does not mount the full renderer', () => {
  for (const [search, selected] of [['?template=corner', 'corner'], ['?template=market', 'market'], ['?template=unknown', null]]) {
    const view = originalGalleryHarness(search);
    view.render();
    const cleanups = view.effects.map(effect => effect()).filter(result => typeof result === 'function');
    const tree = view.render();
    const cards = findAll(tree, (item) => item.type === 'article' && item.props['data-selected']);
    assert.equal(cards.length, selected ? 1 : 0);
    if (selected) assert.ok(cards[0].key.endsWith(selected));
    assert.equal(findAll(tree, (item) => item.type === 'article').length, selected === 'market' ? TEMPLATES.length : FEATURED_TEMPLATES.length);
    assert.equal(findAll(tree, (item) => item.type === view.PreviewDialog).length, 0);
    cleanups.forEach(cleanup => cleanup());
    assert.equal(view.listeners.size, 0);
  }
});

test('homepage reopens a plain share URL with its visual style, purpose, and layout', () => {
  const view = galleryHarness('?design=signal%3Av1&purpose=frame&layout=stack');
  const tree = view.render();
  const configurator = findAll(tree, item => item.type === 'lazy-chunk' && item.props.revision === 'signal:v1')[0];
  assert.ok(configurator);
  assert.equal(configurator.props.purpose, 'frame');
  assert.equal(configurator.props.layout, 'stack');
});

test('choosing a visual style writes its homepage URL immediately and original preview clears that selection', () => {
  const styleView = galleryHarness('?template=frame');
  const gallery = styleView.render();
  findAll(gallery, item => item.type === 'button' && item.props['aria-label'] === 'Preview Signal style')[0].props.onClick();
  assert.equal(styleView.history.at(-1), '/?design=signal%3Av1&purpose=canvas&layout=grid#templates');

  const originalView = originalGalleryHarness('?design=signal%3Av1&purpose=canvas&layout=stack');
  const original = originalView.render();
  findAll(original, item => item.type === 'button' && item.props['aria-label']?.includes('Preview')).find(item => item.props['aria-label'].includes('Frame')).props.onClick();
  assert.equal(originalView.history.at(-1), '/?template=frame#templates');
});

test('Browse all reveals the library and combined style/search filters have an explicit empty state', () => {
  const view = originalGalleryHarness();
  let tree = view.render();
  findAll(tree, (item) => item.type === 'button' && item.props.className === 'landing-button')[0].props.onClick();
  assert.equal(findAll(view.render(), (item) => item.type === 'article').length, TEMPLATES.length);
  findAll(view.render(), (item) => item.type === 'select')[1].props.onChange({ target: { value: 'dark' } });
  findAll(view.render(), (item) => item.type === 'input' && item.props.type === 'search')[0].props.onChange({ target: { value: 'no matching template' } });
  tree = view.render();
  assert.equal(findAll(tree, (item) => item.type === 'article').length, 0);
  assert.equal(findAll(tree, (item) => item.props.className === 'template-empty').length, 1);
});

test('native modal dialog opens, closes and restores the original keyboard focus', () => {
  let effect;
  let opened = 0;
  let closed = 0;
  let restored = 0;
  let dismissed = 0;
  class Element { focus() { restored++; } }
  const nativeDialog = { showModal: () => opened++, close: () => closed++ };
  const { TemplatePreviewDialog } = loadTs('src/components/landing/TemplatePreviewDialog.tsx', {
    react: { ...React, useEffect: (callback) => { effect = callback; }, useRef: () => ({ current: nativeDialog }) },
    'next/link': Anchor,
    __globals: { document: { activeElement: new Element() }, HTMLElement: Element },
  });
  const tree = TemplatePreviewDialog({ templateId: 'frame', onClose: () => dismissed++ });
  const cleanup = effect();
  assert.equal(opened, 1);
  assert.equal(tree.type, 'dialog');
  findAll(tree, (item) => item.props['aria-label'] === 'Close template preview')[0].props.onClick();
  assert.equal(closed, 1);
  tree.props.onClose();
  assert.equal(dismissed, 1);
  cleanup();
  assert.equal(restored, 1);
});

test('the on-demand renderer exposes one semantic preview with third-party actions disabled', () => {
  const ArchetypeView = () => null;
  const profile = { displayName: 'Example creator' };
  const { GalleryPreview } = loadTs('src/components/landing/GalleryPreview.tsx', {
    react: { ...React, useMemo: (factory) => factory() },
    '@/components/ArchetypeView': { ArchetypeView },
    '@/lib/templates/model': { buildTemplatePreview: (id) => { assert.equal(id, 'canvas'); return profile; } },
  });
  const tree = GalleryPreview({ templateId: 'canvas' });
  const views = findAll(tree, (item) => item.type === ArchetypeView);
  assert.equal(views.length, 1);
  assert.equal(views[0].props.preview, true);
  assert.equal(views[0].props.interactivePreview, false);
  const rendered = findAll(tree, (item) => item.props.className === 'gallery-render')[0];
  assert.equal(rendered.props.inert, undefined);
  assert.equal(rendered.props['aria-hidden'], undefined);
  assert.equal(tree.props.tabIndex, 0);
});

test('publishing demonstration is controllable and explicitly keeps changes private', () => {
  let current = 0;
  const { PublishingStory } = loadTs('src/components/landing/PublishingStory.tsx', {
    react: { ...React, useState: () => [current, (value) => { current = value; }] },
    'next/image': (props) => React.createElement('img', { src: props.src, alt: props.alt }),
  });
  const controls = () => findAll(PublishingStory(), (item) => item.type === 'button' && item.props['aria-controls']);
  assert.equal(controls().length, 3);
  controls()[2].props.onClick();
  const html = renderToStaticMarkup(PublishingStory());
  assert.match(html, /No page is published in this demo/);
  assert.match(html, /private draft until you publish/);
  assert.equal(controls().filter((item) => item.props['aria-pressed']).length, 1);
});
