const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
const { buildHeroExample } = loadTs('src/lib/templates/heroExample.ts');
const { HERO_STYLES, readHeroTemplate } = loadTs('src/lib/templates/heroSelection.ts');

function findAll(element, predicate) {
  if (!element || typeof element !== 'object') return [];
  return [...(predicate(element) ? [element] : []), ...React.Children.toArray(element.props?.children).flatMap(child => findAll(child, predicate))];
}

function showcase(initialTemplate = 'persona') {
  const slots = [];
  const listeners = new Map();
  let index = 0;
  const browser = { location: { search: '' }, addEventListener: (name, callback) => listeners.set(name, callback), removeEventListener: name => listeners.delete(name) };
  const { HeroShowcase } = loadTs('src/components/landing/HeroShowcase.tsx', {
    react: { ...React, useEffect(effect) { effect(); }, useState(initial) {
      const slot = index++;
      if (!(slot in slots)) slots[slot] = initial;
      return [slots[slot], next => { slots[slot] = typeof next === 'function' ? next(slots[slot]) : next; }];
    } },
    'next/image': ({ src, alt }) => React.createElement('img', { src, alt }),
    'next/link': ({ href, children, className }) => React.createElement('a', { href, className }, children),
    './TemplatePreviewDialog': { TemplatePreviewDialog: () => null },
    __globals: { window: browser },
  });
  const render = () => { index = 0; return HeroShowcase({ initialTemplate, copy: React.createElement('h1', null, 'All your worlds. One place.') }); };
  return { render, browser, listeners };
}

test('four manual directions use identical illustrative content and preserve separate styling', () => {
  const profiles = HERO_STYLES.map(({ id }) => buildHeroExample(id));
  for (const [index, profile] of profiles.entries()) {
    assert.equal(profile.themeConfig.composition, `${HERO_STYLES[index].id}:v2`);
    assert.equal(profile.displayName, profiles[0].displayName);
    assert.equal(profile.bio, profiles[0].bio);
    assert.equal(profile.avatarUrl, profiles[0].avatarUrl);
    assert.equal(JSON.stringify(profile.blocks), JSON.stringify(profiles[0].blocks));
    assert.equal(profile.themeConfig.coverImageUrl, profiles[0].themeConfig.coverImageUrl);
  }
  assert.equal(new Set(profiles.map(profile => profile.themeConfig.bgColor)).size, 4);
  profiles[0].blocks[0].title = 'Changed';
  assert.notEqual(buildHeroExample('persona').blocks[0].title, 'Changed');
});

test('hero selections are allowlisted and creation URLs carry no illustrative profile values', () => {
  for (const value of ['unknown', '__proto__', {}, null, ['sound'], 'persona&admin=true']) assert.equal(readHeroTemplate(value), 'persona');
  for (const { id } of HERO_STYLES) {
    assert.equal(readHeroTemplate(id), id);
    const html = renderToStaticMarkup(showcase(id).render());
    assert.ok(html.includes(`/studio?new=1&amp;template=${id}`));
    assert.doesNotMatch(html, /name=|bio=|avatarUrl=|claim|<form/);
    assert.equal((html.match(/aria-pressed="true"/g) || []).length, 1);
  }
});

test('manual selection changes the preview and creation action; full rendering opens only on demand', () => {
  const { render } = showcase();
  let tree = render();
  const styles = findAll(tree, item => item.type === 'button' && item.props['aria-pressed'] !== undefined);
  assert.equal(styles.length, 4);
  styles.find(item => item.props.children === 'Sound').props.onClick();
  tree = render();
  assert.ok(renderToStaticMarkup(tree).includes('/studio?new=1&amp;template=sound'));
  assert.ok(findAll(tree, item => item.props.src === '/showcase/hero/sound-compact.webp').length);
  assert.equal(findAll(tree, item => item.props.example === 'hero').length, 0);
  findAll(tree, item => item.type === 'button' && item.props['aria-haspopup'] === 'dialog')[0].props.onClick();
  assert.equal(findAll(render(), item => item.props.example === 'hero' && item.props.templateId === 'sound').length, 1);
});

test('valid incoming template changes update the preview and browser back/forward restores it', () => {
  const view = showcase('frame');
  view.render();
  view.browser.location.search = '?template=sound';
  const listener = view.listeners.get('popstate');
  assert.equal(typeof listener, 'function');
  listener();
  const next = view.render();
  assert.equal(findAll(next, item => item.type === 'button' && item.props['aria-pressed'] === true)[0].props.children, 'Sound');
  assert.ok(renderToStaticMarkup(next).includes('/studio?new=1&amp;template=sound'));
});

test('initial hero graph stays lightweight, motion stops for reduced motion, and compact identity is available', () => {
  const source = fs.readFileSync('src/components/landing/HeroShowcase.tsx', 'utf8');
  assert.doesNotMatch(source, /ArchetypeView|templates\/model|heroExample|profileDraftStorage|localStorage|setInterval/);
  const css = fs.readFileSync('src/components/landing/hero.css', 'utf8');
  assert.match(css, /hero-entrance 600ms/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /max-height: 720px/);
  assert.doesNotMatch(css, /infinite|scroll-timeline|rotate\(|radial-gradient/);
  assert.match(renderToStaticMarkup(showcase().render()), /hero-compact-identity/);
});
