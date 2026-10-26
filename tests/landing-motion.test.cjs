const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

const { HeroStage, HERO_FRAMES } = loadTs('src/components/landing/HeroStage.tsx', { './stage.css': {} });

function sourceFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(directory, entry.name);
    return entry.isDirectory() ? sourceFiles(full) : /\.(ts|tsx)$/.test(entry.name) ? [full] : [];
  });
}

test('the animation library is only ever loaded through the lazy motion entry', () => {
  const importers = sourceFiles('src').filter(file => /from 'animejs'/.test(fs.readFileSync(file, 'utf8'))).map(file => file.replaceAll('\\', '/'));
  assert.deepEqual(importers.sort(), ['src/components/landing/motion/effects.ts', 'src/components/landing/motion/hero.ts']);
  const loader = fs.readFileSync('src/components/landing/LandingMotion.tsx', 'utf8');
  assert.match(loader, /import\('\.\/motion\/engine'\)/);
  assert.doesNotMatch(loader, /^import .*motion\//m);
  assert.match(loader, /requestIdleCallback/);
  assert.match(loader, /prefers-reduced-motion: reduce/);
});

test('the hero stage is complete without scripts: one eager poster, four deferred frames, honest alternatives', () => {
  const html = renderToStaticMarkup(React.createElement(HeroStage));
  assert.equal(HERO_FRAMES.length, 5);
  assert.equal((html.match(/<img /g) || []).length, 5);
  assert.equal((html.match(/ src="/g) || []).length, 1, 'only the first frame has a src');
  assert.match(html, /src="\/hero\/persona-start\.webp"/);
  assert.match(html, /fetchPriority="high"|fetchpriority="high"/i);
  for (const frame of HERO_FRAMES) {
    assert.match(html, new RegExp(`data-src="/hero/${frame.id}\\.webp"`));
    assert.ok(fs.existsSync(`public/hero/${frame.id}.webp`), `${frame.id} capture exists`);
  }
  assert.ok(fs.existsSync('public/hero/persona-start.webp'));
  assert.equal((html.match(/aria-hidden="true"/g) || []).length >= 5, true, 'inactive frames and glows are hidden from assistive technology');
  assert.match(html, /data-stage-pause/);
  assert.match(html, /href="\/studio\?new=1&amp;template=persona"/);
  assert.match(html, /aria-label="Choose a template to preview"/);
});

test('every moving thing on the landing page respects reduced motion and the stage can be paused', () => {
  const hero = fs.readFileSync('src/components/landing/motion/hero.ts', 'utf8');
  assert.match(hero, /document\.hidden/);
  assert.match(hero, /IntersectionObserver/);
  assert.match(hero, /data-stage-pause/);
  const css = fs.readFileSync('src/components/landing/stage.css', 'utf8');
  assert.match(css, /\.landing-page:not\(\[data-motion=on\]\) \.stage-controls\{display:none\}/);
});
