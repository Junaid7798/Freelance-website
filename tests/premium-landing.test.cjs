const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
const { TEMPLATES, TEMPLATE_PROFESSIONS, TEMPLATE_STYLES, templateStudioHref } = loadTs('src/lib/templates/catalog.ts');

function Anchor({ href, children, ...rest }) {
  return React.createElement('a', { href, ...rest }, children);
}

function findAll(element, predicate) {
  if (!element || typeof element !== 'object') return [];
  return [...(predicate(element) ? [element] : []), ...React.Children.toArray(element.props?.children).flatMap((child) => findAll(child, predicate))];
}

const imageMock = (props) => React.createElement('img', { src: props.src, alt: props.alt, width: props.width, height: props.height, loading: props.loading, sizes: props.sizes });

function wallMarkup() {
  const { TemplateLibrary } = loadTs('src/components/templates/TemplateLibrary.tsx', {
    'next/link': Anchor,
    'next/image': imageMock,
    '@/components/landing/TemplatePreviewHost': { TemplatePreviewHost: () => React.createElement('span', { 'data-host': true }) },
  });
  return renderToStaticMarkup(React.createElement(TemplateLibrary));
}

function showcaseMarkup(selected) {
  const { TemplateShowcase, SHOWCASE_TEMPLATE_IDS } = loadTs('src/components/landing/TemplateShowcase.tsx', {
    'next/link': Anchor,
    'next/image': imageMock,
    './TemplatePreviewHost': { TemplatePreviewHost: (props) => React.createElement('span', { 'data-host': true, 'data-sync': String(props.syncUrl) }) },
  });
  return { html: renderToStaticMarkup(React.createElement(TemplateShowcase, { selected })), ids: SHOWCASE_TEMPLATE_IDS };
}

test('the template library is server-rendered: every template is a captioned real render with a clear Use action', () => {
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

test('profession and look chips are CSS-only radios whose values match the cards they reveal', () => {
  const html = wallMarkup();
  assert.equal((html.match(/type="radio"/g) ?? []).length, TEMPLATE_PROFESSIONS.length + TEMPLATE_STYLES.length + 2);
  assert.equal((html.match(/checked=""/g) ?? []).length, 2, 'only All and Any start checked');
  const css = fs.readFileSync('src/components/templates/template-library.css', 'utf8');
  for (const profession of TEMPLATE_PROFESSIONS) {
    assert.ok(html.includes(`id="template-filter-${profession.id}"`));
    assert.ok(TEMPLATES.some((template) => template.professions.includes(profession.id)), `${profession.id} has at least one template`);
    assert.ok(html.includes(profession.label.replace(/&/g, '&amp;')));
    assert.ok(css.includes(`#template-filter-${profession.id}:checked`), `${profession.id} has a filter rule`);
  }
  for (const style of TEMPLATE_STYLES) {
    assert.ok(html.includes(`id="template-look-${style.id}"`));
    assert.ok(TEMPLATES.some((template) => template.styles.includes(style.id)), `${style.id} has at least one template`);
    assert.ok(css.includes(`#template-look-${style.id}:checked`), `${style.id} has a filter rule`);
  }
  assert.match(css, /prefers-reduced-motion:reduce/);
});

test('every library card carries the data the filters and the search read', () => {
  const html = wallMarkup();
  for (const template of TEMPLATES) {
    assert.ok(html.includes(`data-for="${template.professions.join(' ')}"`), `${template.id} profession data`);
    assert.ok(html.includes(`data-look="${template.styles.join(' ')}"`), `${template.id} look data`);
  }
  assert.equal((html.match(/data-search="/g) ?? []).length, TEMPLATES.length);
  assert.match(html, /id="template-search-input"/);
  assert.match(html, /type="reset"/);
  assert.match(html, /data-template-count/);
  assert.match(html, /data-template-empty/);
  assert.match(html, /<h1 id="library-title"/);
});

test('the landing showcase is a short server-rendered strip that links to the whole library', () => {
  const { html, ids } = showcaseMarkup('market');
  assert.ok(ids.length >= 4 && ids.length <= 6, 'four to six renders');
  assert.equal((html.match(/<article/g) ?? []).length, ids.length);
  for (const id of ids) assert.ok(html.includes(`data-template-card="${id}"`), id);
  assert.match(html, /href="\/templates"/);
  assert.match(html, new RegExp(`See all ${TEMPLATES.length} templates`));
  assert.match(html, /data-template-card="market" data-selected="true"/);
  assert.match(html, /data-sync="false"/, 'the landing hero owns ?template=, so the strip leaves the address bar alone');
  assert.equal((html.match(/Example pages\. Names, photos and links are made up/g) ?? []).length, 1, 'one disclosure line');
  assert.doesNotMatch(html, /Illustrative|Avery Stone|data-for=/);
  assert.doesNotMatch(html, /template-wall-description/, 'the strip uses short captions');
});

test('the landing strip marks exactly one allowlisted card from a shared ?template=', () => {
  assert.equal((showcaseMarkup('journal').html.match(/data-selected="true"/g) ?? []).length, 1);
  assert.match(showcaseMarkup('journal').html, /data-template-card="journal" data-selected="true"/);
  for (const value of ['unknown', undefined, null, '', 'sound']) assert.equal((showcaseMarkup(value).html.match(/data-selected="true"/g) ?? []).length, 0, String(value));
});

test('the library reads no request data and marks nothing on the server, so /templates stays static', () => {
  assert.equal((wallMarkup().match(/data-selected="true"/g) ?? []).length, 0);
  assert.doesNotMatch(fs.readFileSync('src/app/templates/page.tsx', 'utf8'), /searchParams|headers\(|cookies\(/);
});

function hostHarness(search = '') {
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
      window: { location: { href: 'https://flought.com/?design=signal%3Av1&purpose=canvas#styles', search }, history: { replaceState: (_, __, href) => history.push(href) },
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

test('a shared ?template= marks its card when the host mounts, and an unknown value marks none', () => {
  const known = hostHarness('?template=frame');
  known.render();
  known.effects[0]();
  assert.deepEqual(known.cards.map((card) => card.dataset.selected), ['false', 'true']);
  const unknown = hostHarness('?template=nope');
  unknown.render();
  unknown.effects[0]();
  assert.deepEqual(unknown.cards.map((card) => card.dataset.selected), ['false', 'false']);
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
