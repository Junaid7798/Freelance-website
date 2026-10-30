const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
const { TEMPLATES, TEMPLATE_PROFESSIONS, templateStudioHref } = loadTs('src/lib/templates/catalog.ts');

function Anchor({ href, children, ...rest }) {
  return React.createElement('a', { href, ...rest }, children);
}

function findAll(element, predicate) {
  if (!element || typeof element !== 'object') return [];
  return [...(predicate(element) ? [element] : []), ...React.Children.toArray(element.props?.children).flatMap((child) => findAll(child, predicate))];
}

function styleHarness(search = '') {
  const state = [];
  const history = [];
  let index = 0;
  const { StyleGallery } = loadTs('src/components/landing/StyleGallery.tsx', {
    react: { ...React, lazy: () => 'lazy-chunk', useState: (initial) => {
      const current = index++;
      if (!(current in state)) state[current] = initial;
      return [state[current], (value) => { state[current] = value; }];
    } },
    'next/navigation': { useSearchParams: () => new URLSearchParams(search.startsWith('?') ? search.slice(1) : search) },
    __globals: { window: { location: { href: `https://flought.com/${search}`, search }, history: { replaceState: (_, __, href) => history.push(href) } } },
  });
  return { history, render: () => { index = 0; return StyleGallery(); } };
}

function wallMarkup(selected) {
  const { OriginalTemplateGallery } = loadTs('src/components/landing/OriginalTemplateGallery.tsx', {
    'next/link': Anchor,
    'next/image': (props) => React.createElement('img', { src: props.src, alt: props.alt, width: props.width, height: props.height, loading: props.loading, sizes: props.sizes }),
    './TemplatePreviewHost': { TemplatePreviewHost: () => React.createElement('span', { 'data-host': true }) },
  });
  return renderToStaticMarkup(React.createElement(OriginalTemplateGallery, { selected }));
}

test('homepage style cards use plain words, carry no repeated sample label and no longer hold the template list', () => {
  const view = styleHarness();
  const html = renderToStaticMarkup(view.render());
  for (const design of ['signal', 'relief', 'mallow', 'lens']) assert.match(html, new RegExp(`/visual-designs/${design}\\.webp`));
  assert.doesNotMatch(html, /Illustrative page|Neo-Brutalism|Neumorphism|Claymorphism|Liquid-inspired/);
  for (const label of ['Bold and graphic', 'Soft and tactile', 'Rounded and friendly', 'Clean and glassy']) assert.match(html, new RegExp(label));
  assert.match(html, /id="styles"/);
  assert.doesNotMatch(html, /id="templates"|id="examples"|Explore original templates|Twenty ready-made/);
  assert.equal(findAll(view.render(), (item) => item.type === 'article').length, 4);
  assert.equal(findAll(view.render(), (item) => item.type === 'lazy-chunk').length, 0);
});

test('the template gallery is server-rendered: every template is a captioned real render with a clear Use action', () => {
  const html = wallMarkup();
  assert.equal((html.match(/<article/g) ?? []).length, TEMPLATES.length);
  assert.match(html, /id="templates"/);
  assert.match(html, new RegExp(`${TEMPLATES.length} templates`));
  for (const template of TEMPLATES) {
    assert.ok(html.includes(`src="${template.thumbnail}"`), `${template.id} shows its capture`);
    assert.ok(html.includes(`alt="${template.name} example page"`));
    assert.ok(html.includes(`href="${templateStudioHref(template.id).replace(/&/g, '&amp;')}"`), `${template.id} links to Studio`);
    assert.ok(html.includes(`aria-label="Use ${template.name} template"`));
    assert.ok(html.includes(`data-preview-template="${template.id}"`));
  }
  assert.equal((html.match(/width="390" height="650" loading="lazy"/g) ?? []).length, TEMPLATES.length, 'fixed dimensions and lazy loading, so nothing shifts');
  assert.match(html, /sizes="[^"]+"/);
  assert.equal((html.match(/Example pages\. Names, photos and links are made up/g) ?? []).length, 1, 'one disclosure line');
  assert.doesNotMatch(html, /Illustrative/);
  assert.match(html, /For<\/span> Music/);
  assert.match(html, /data-host/);
});

test('profession chips are CSS-only radios whose values match the cards they reveal', () => {
  const html = wallMarkup();
  assert.equal((html.match(/type="radio"/g) ?? []).length, TEMPLATE_PROFESSIONS.length + 1);
  assert.equal((html.match(/checked=""/g) ?? []).length, 1, 'only All starts checked');
  const css = fs.readFileSync('src/components/landing/template-wall.css', 'utf8');
  for (const profession of TEMPLATE_PROFESSIONS) {
    assert.ok(html.includes(`id="template-filter-${profession.id}"`));
    assert.ok(TEMPLATES.some((template) => template.professions.includes(profession.id)), `${profession.id} has at least one template`);
    assert.ok(html.includes(profession.label.replace(/&/g, '&amp;')));
    assert.ok(css.includes(`#template-filter-${profession.id}:checked`), `${profession.id} has a filter rule`);
  }
  assert.match(css, /prefers-reduced-motion:reduce/);
});

test('a shared ?template= selects exactly one allowlisted card', () => {
  assert.equal((wallMarkup('corner').match(/data-selected="true"/g) ?? []).length, 1);
  assert.match(wallMarkup('corner'), /data-template-card="corner" data-selected="true"/);
  for (const value of ['unknown', undefined, null, '']) assert.equal((wallMarkup(value).match(/data-selected="true"/g) ?? []).length, 0);
});

function hostHarness() {
  const state = [];
  const effects = [];
  const history = [];
  const listeners = { root: new Map(), window: new Map() };
  const cards = [{ dataset: { templateCard: 'sound', selected: 'false' } }, { dataset: { templateCard: 'frame', selected: 'false' } }];
  class FakeElement {}
  const trigger = Object.assign(new FakeElement(), { dataset: { previewTemplate: 'sound' } });
  const root = {
    addEventListener: (type, callback) => listeners.root.set(type, callback), removeEventListener: (type) => listeners.root.delete(type),
    contains: (node) => node === trigger, querySelectorAll: () => cards,
  };
  let index = 0;
  const { TemplatePreviewHost } = loadTs('src/components/landing/TemplatePreviewHost.tsx', {
    react: { ...React, lazy: () => 'lazy-chunk', useEffect: (callback) => effects.push(callback), useState: (initial) => {
      const current = index++;
      if (!(current in state)) state[current] = initial;
      return [state[current], (value) => { state[current] = value; }];
    } },
    __globals: {
      Element: FakeElement, document: { getElementById: (id) => (id === 'templates' ? root : null) },
      window: { location: { href: 'https://flought.com/?design=signal%3Av1&purpose=canvas#styles', search: '' }, history: { replaceState: (_, __, href) => history.push(href) },
        addEventListener: (type, callback) => listeners.window.set(type, callback), removeEventListener: (type) => listeners.window.delete(type) },
    },
  });
  const click = (event) => { const merged = Object.assign({ defaultPrevented: false, button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false,
    target: Object.assign(new FakeElement(), { closest: () => trigger }), preventDefault() { event.prevented = true; } }, event); return listeners.root.get('click')(merged); };
  return { cards, effects, history, listeners, click, render: () => { index = 0; return TemplatePreviewHost(); } };
}

test('clicking a thumbnail opens one preview dialog, writes only the shareable URL and marks the card', () => {
  const view = hostHarness();
  assert.equal(view.render(), null);
  const cleanup = view.effects[0]();
  const event = {};
  view.click(event);
  assert.equal(event.prevented, true);
  assert.equal(view.history[0], '/?template=sound#templates', 'design params are dropped');
  assert.deepEqual(view.cards.map((card) => card.dataset.selected), ['true', 'false']);
  const dialogs = findAll(view.render(), (item) => item.type === 'lazy-chunk');
  assert.equal(dialogs.length, 1);
  assert.equal(dialogs[0].props.templateId, 'sound');
  dialogs[0].props.onClose();
  assert.equal(view.render(), null);
  cleanup();
  assert.equal(view.listeners.root.size, 0);
  assert.equal(view.listeners.window.size, 0);
});

test('modified clicks keep their normal link behaviour', () => {
  const view = hostHarness();
  view.render();
  view.effects[0]();
  for (const overrides of [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { button: 1 }]) {
    const event = { ...overrides };
    view.click(event);
    assert.notEqual(event.prevented, true);
  }
  assert.equal(view.render(), null);
});

test('choosing a visual style writes its homepage URL immediately', () => {
  const view = styleHarness('?template=frame');
  const gallery = view.render();
  findAll(gallery, (item) => item.type === 'button' && item.props['aria-label'] === 'Preview Signal style')[0].props.onClick();
  assert.equal(view.history.at(-1), '/?design=signal%3Av1&purpose=canvas&layout=grid#styles');
});

test('homepage reopens a plain share URL with its visual style, purpose, and layout', () => {
  const view = styleHarness('?design=signal%3Av1&purpose=frame&layout=stack');
  const configurator = findAll(view.render(), (item) => item.type === 'lazy-chunk' && item.props.revision === 'signal:v1')[0];
  assert.ok(configurator);
  assert.equal(configurator.props.purpose, 'frame');
  assert.equal(configurator.props.layout, 'stack');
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
