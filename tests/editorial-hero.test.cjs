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

function heroMarkup() {
  const { LandingHero } = loadTs('src/components/landing/LandingHero.tsx', {
    react: { ...React, useState: (initial) => [initial, () => {}], useEffect: () => {} },
    'next/image': (props) => React.createElement('img', { className: props.className, src: props.src, alt: props.alt, width: props.width, height: props.height, loading: props.loading, 'data-active': props['data-active'], 'aria-hidden': props['aria-hidden'] }),
    'next/link': ({ href, children, className }) => React.createElement('a', { href, className }, children),
    '@/lib/server/publicOffer': { getPublicOffer: () => ({ checkoutOpen: false }) },
  });
  return renderToStaticMarkup(React.createElement(LandingHero));
}

test('the hero is one real page in four looks, a plain claim form and nothing else', () => {
  const html = heroMarkup();
  assert.match(html, /<h1 id="landing-title">A page as good as <em>your work\.<\/em><\/h1>/);
  for (const { id } of HERO_STYLES) assert.ok(html.includes(`src="/showcase/hero/${id}.webp"`), `${id} real capture`);
  assert.equal((html.match(/class="hero-shot"/g) ?? []).length, 4);
  assert.equal((html.match(/data-active="true"/g) ?? []).length, 1, 'one look shows at a time');
  assert.match(html, /<form class="hero-claim" action="\/studio" method="get">/);
  assert.match(html, /name="new" value="1"/);
  assert.match(html, /name="handle"/);
  assert.match(html, /Claim your page/);
  assert.match(html, /href="\/templates"/);
  assert.equal((html.match(/Example page\. Name and photo are made up/g) ?? []).length, 1, 'one disclosure line');
  assert.doesNotMatch(html, /Illustrative|Avery Stone|<script/);
  assert.match(html, /Free to start/, 'no trial claim while checkout is closed');
  assert.equal((html.match(/data-template-card/g) ?? []).length, 0, 'the landing shows no template wall or strip');
});

test('hero motion is CSS plus a short, self-stopping look change that respects reduced motion', () => {
  const css = fs.readFileSync('src/components/landing/hero.css', 'utf8');
  assert.match(css, /prefers-reduced-motion:no-preference/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.doesNotMatch(css, /infinite|rotate\(|radial-gradient|animation-timeline/);
  const source = fs.readFileSync('src/components/landing/HeroDemo.tsx', 'utf8');
  assert.match(source, /prefers-reduced-motion: reduce/);
  assert.match(source, /MAX_AUTO_STEPS/);
  assert.doesNotMatch(source, /animejs|ArchetypeView|templates\/model|localStorage/);
});
