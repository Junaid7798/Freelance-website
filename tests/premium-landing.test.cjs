const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
const { storyHarness } = require('./landing-story-harness.cjs');
const { TEMPLATES, FEATURED_TEMPLATES } = loadTs('src/lib/templates/catalog.ts');

function Anchor({ href, children, className }) {
  return React.createElement('a', { href, className }, children);
}

function findAll(element, predicate) {
  if (!element || typeof element !== 'object') return [];
  return [...(predicate(element) ? [element] : []), ...React.Children.toArray(element.props?.children).flatMap((child) => findAll(child, predicate))];
}

function galleryHarness(search = '') {
  const state = [];
  const effects = [];
  const history = [];
  const listeners = new Map();
  let index = 0;
  const PreviewDialog = () => null;
  const { StyleGallery } = loadTs('src/components/landing/StyleGallery.tsx', {
    react: { ...React, useEffect: (callback) => effects.push(callback), useState: (initial) => {
      const current = index++;
      if (!(current in state)) state[current] = initial;
      return [state[current], (value) => { state[current] = value; }];
    } },
    'next/link': Anchor,
    'next/image': (props) => React.createElement('img', { src: props.src, alt: props.alt }),
    './TemplatePreviewDialog': { TemplatePreviewDialog: PreviewDialog },
    __globals: { window: {
      location: { href: `https://flought.com/${search}`, search }, history: { replaceState: (_, __, href) => history.push(href) },
      addEventListener: (event, callback) => listeners.set(event, callback), removeEventListener: (event) => listeners.delete(event),
    } },
  });
  return { effects, history, listeners, PreviewDialog, render: () => { index = 0; return StyleGallery(); } };
}

test('homepage serves eight visible templates and selection-preserving Studio links before JavaScript', () => {
  const view = galleryHarness();
  const html = renderToStaticMarkup(view.render());
  for (const template of FEATURED_TEMPLATES) {
    assert.match(html, new RegExp(`alt="${template.name} example page"`));
    assert.ok(html.includes(`href="/studio?new=1&amp;template=${template.id}"`));
  }
  assert.match(html, /id="templates"/);
  assert.match(html, /id="examples"/);
  assert.match(html, /blank=1/);
  assert.equal(findAll(view.render(), (item) => item.type === 'article').length, 8);
  assert.equal(findAll(view.render(), (item) => item.type === view.PreviewDialog).length, 0);
});

test('profession filters search the whole catalog and opening a preview only writes the shareable URL', () => {
  const view = galleryHarness();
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
    const view = galleryHarness(search);
    view.render();
    const cleanup = view.effects[0]();
    const tree = view.render();
    const cards = findAll(tree, (item) => item.type === 'article' && item.props['data-selected']);
    assert.equal(cards.length, selected ? 1 : 0);
    if (selected) assert.ok(cards[0].key.endsWith(selected));
    assert.equal(findAll(tree, (item) => item.type === 'article').length, selected === 'market' ? TEMPLATES.length : FEATURED_TEMPLATES.length);
    assert.equal(findAll(tree, (item) => item.type === view.PreviewDialog).length, 0);
    cleanup();
    assert.equal(view.listeners.size, 0);
  }
});

test('Browse all reveals the library and combined style/search filters have an explicit empty state', () => {
  const view = galleryHarness();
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
  const story = storyHarness();
  const PublishingStory = story.render;
  const controls = () => findAll(PublishingStory(), (item) => item.type === 'button' && item.props['aria-controls']);
  assert.equal(controls().length, 3);
  controls()[2].props.onClick();
  const html = renderToStaticMarkup(PublishingStory());
  assert.match(html, /No page is published in this demo/);
  assert.match(html, /private draft until you publish/);
  assert.equal(controls().filter((item) => item.props['aria-pressed']).length, 1);
});

test('the initial gallery graph excludes full fixtures and motion has static mobile and reduced-motion alternatives', () => {
  const gallery = fs.readFileSync('src/components/landing/StyleGallery.tsx', 'utf8');
  assert.doesNotMatch(gallery, /ArchetypeView|templates\/model|landing\/examples|profileDraftStorage|commitExampleDraft/);
  const dialog = fs.readFileSync('src/components/landing/TemplatePreviewDialog.tsx', 'utf8');
  assert.match(dialog, /lazy\(\(\) => import\('\.\/GalleryPreview'\)/);
  const reduced = fs.readFileSync('src/components/landing/artwork.css', 'utf8');
  assert.match(reduced, /prefers-reduced-motion:reduce/);
  // Every keyframe animation on the landing page is declared inside the no-preference query, so reduced motion gets a still page.
  const motion = fs.readFileSync('src/components/landing/motion.css', 'utf8');
  const stage = fs.readFileSync('src/components/landing/stage.css', 'utf8');
  for (const css of [motion, stage]) {
    const outside = css.replace(/@media\(prefers-reduced-motion:no-preference\)\{[\s\S]*?\r?\n\}/g, '');
    assert.doesNotMatch(outside, /animation:|animation-name/);
    assert.doesNotMatch(css, /animation-timeline|scroll-timeline/);
  }
  assert.match(fs.readFileSync('src/components/landing/LandingMotion.tsx', 'utf8'), /prefers-reduced-motion: reduce/);
});

test('homepage plan teaser uses catalog prices and keeps unavailable checkout closed', () => {
  const { PlansAndQuestions } = loadTs('src/components/landing/PlansAndQuestions.tsx', {
    'next/link': Anchor,
    '@/lib/billing/liveCheckout': { liveCheckoutOpen: () => false },
  });
  const html = renderToStaticMarkup(PlansAndQuestions());
  assert.match(html, />\$6<span> \/ month/);
  assert.match(html, /\$48 per year/);
  assert.match(html, /Paid checkout is not open yet/);
  assert.match(html, /14 days/);
  assert.match(html, /stays live/);
  assert.doesNotMatch(html, />Free<|\$0|25 subscribers|lifetime|founder|Full subscriber list and CSV export/i);
  assert.match(html, /Linktree/);
  assert.match(html, /href="\/pricing"/);
  assert.doesNotMatch(html, /checkout\/|Buy now|Upgrade now/);
  assert.equal((html.match(/<details>/g) || []).length, 5);
});
