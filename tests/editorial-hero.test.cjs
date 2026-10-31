const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
const { buildHeroExample } = loadTs('src/lib/templates/heroExample.ts');
const { HERO_STYLES, readHeroTemplate } = loadTs('src/lib/templates/heroSelection.ts');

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

test('hero example selections stay allowlisted for the on-demand example renderer', () => {
  for (const value of ['unknown', '__proto__', {}, null, ['sound'], 'persona&admin=true']) assert.equal(readHeroTemplate(value), 'persona');
  for (const { id } of HERO_STYLES) assert.equal(readHeroTemplate(id), id);
});

function wallMarkup() {
  const { LandingHero, WALL_TEMPLATE_IDS } = loadTs('src/components/landing/LandingHero.tsx', {
    'next/image': (props) => React.createElement('img', { src: props.src, alt: props.alt, width: props.width, height: props.height, loading: props.loading }),
    'next/link': ({ href, children, className }) => React.createElement('a', { href, className }, children),
    '@/lib/server/publicOffer': { getPublicOffer: () => ({ checkoutOpen: false }) },
  });
  return { html: renderToStaticMarkup(React.createElement(LandingHero)), ids: WALL_TEMPLATE_IDS };
}

test('the Wall hero shows real template renders with wall labels and a plain claim form', () => {
  const { html, ids } = wallMarkup();
  assert.match(html, /<h1 id="landing-title">A page as good as <em>your work\.<\/em><\/h1>/);
  assert.ok(ids.length === 5);
  for (const id of ids) {
    assert.ok(html.includes(`src="/templates/${id}.webp"`), `${id} real render`);
    assert.ok(html.includes(`href="/templates?template=${id}"`), `${id} links to the library`);
  }
  assert.equal((html.match(/class="wall-label"/g) ?? []).length, 5);
  assert.match(html, /<form class="wall-claim" action="\/studio" method="get">/);
  assert.match(html, /name="new" value="1"/);
  assert.match(html, /name="handle"/);
  assert.match(html, /Claim your page/);
  assert.equal((html.match(/Example pages\. Names and photos are made up/g) ?? []).length, 1, 'one disclosure line');
  assert.doesNotMatch(html, /Illustrative|Avery Stone|<script/);
  assert.match(html, /Free to start/, 'no trial claim while checkout is closed');
});

test('the wall moves with CSS only, keeps the LCP image opaque and stops for reduced motion', () => {
  const css = fs.readFileSync('src/components/landing/hero.css', 'utf8');
  assert.match(css, /prefers-reduced-motion:no-preference/);
  assert.match(css, /wall-rise 550ms/);
  assert.match(css, /@keyframes wall-rise-still\{from\{transform:translateY\(16px\)\}/, 'the centre image never fades from 0');
  assert.doesNotMatch(css, /infinite|rotate\(|radial-gradient|animation-timeline/);
  const source = fs.readFileSync('src/components/landing/LandingHero.tsx', 'utf8');
  assert.doesNotMatch(source, /use client|useState|useEffect|animejs/);
});
