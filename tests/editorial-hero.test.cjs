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
  assert.equal((html.match(/<img[^>]*class="hero-shot"[^>]*data-active="true"/g) ?? []).length, 1, 'one look shows at a time');
  assert.equal((html.match(/<i data-active="true"/g) ?? []).length, 1, 'one glow shows at a time');
  assert.match(html, /<form class="hero-claim" action="\/studio" method="get">/);
  assert.equal((html.match(/<h1/g) ?? []).length, 1, 'one h1');
  assert.equal((html.match(/class="hero-peek"/g) ?? []).length, 4, 'peeking looks come from the same real captures');
  for (const peek of html.match(/<img[^>]*class="hero-peek"[^>]*>/g) ?? []) assert.match(peek, /alt=""/, 'peeking looks are decorative');
  assert.match(html, /name="new" value="1"/);
  assert.match(html, /name="handle"/);
  assert.match(html, /Claim your page/);
  assert.match(html, /href="\/templates"/);
  assert.equal((html.match(/Example page\. Name and photo are made up/g) ?? []).length, 1, 'one disclosure line');
  assert.match(html, /<p class="hero-caption">Example page\. Name and photo are made up\.<\/p>/, 'the disclosure is a small caption on the device');
  assert.doesNotMatch(html.match(/<p class="hero-aside">.*?<\/p>/)[0], /made up/, 'not next to the call to action');
  assert.doesNotMatch(html, /Illustrative|Avery Stone|<script/);
  assert.match(html, /Free to start/, 'no trial claim while checkout is closed');
  assert.equal((html.match(/data-template-card/g) ?? []).length, 0, 'the landing shows no template wall or strip');
});

test('hero is a fixed porcelain field: no auto-cycling look, no background colour transition, calm motion that respects reduced motion', () => {
  const css = fs.readFileSync('src/components/landing/hero.css', 'utf8');
  assert.match(css, /prefers-reduced-motion:no-preference/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.doesNotMatch(css, /infinite|animation-timeline|background-color 800ms|var\(--tint\)/);
  assert.match(css, /var\(--landing-paper\)/, 'the field is the porcelain token');
  assert.match(css, /clamp\(48px,7\.4vw,112px\)/, 'the headline is capped');
  assert.match(css, /\.hero \.hero-sub\{[^}]*max-width:32ch/, 'the subhead wins over the landing paragraph reset');
  assert.match(css, /\.hero-glows i\[data-active=true\]\{opacity:\.4\}/, 'the look colour is only a soft glow behind the device');
  const source = fs.readFileSync('src/components/landing/HeroDemo.tsx', 'utf8');
  assert.match(source, /prefers-reduced-motion: reduce/);
  assert.doesNotMatch(source, /CYCLE_MS|MAX_AUTO_STEPS|setInterval|setAuto|--tint|animejs|ArchetypeView|templates\/model|localStorage/);
});

test('the closing band fits a 320px phone: one column, shrinkable children, and a headline that stays calmer than the hero', () => {
  const css = fs.readFileSync('src/components/landing/landing-final.css', 'utf8');
  assert.match(css, /\.final-inner\{[^}]*grid-template-columns:minmax\(0,1fr\)/, 'a single shrinkable column below 900px');
  assert.match(css, /\.final-inner>\*\{min-width:0\}/);
  assert.match(css, /\.final-side\{[^}]*min-width:0/);
  assert.match(css, /\.landing-final h2\{[^}]*font-size:clamp\(40px,5\.5vw,76px\)/);
  const markup = fs.readFileSync('src/components/landing/StartSection.tsx', 'utf8');
  assert.match(markup, /<form className="final-claim" action="\/studio" method="get">/);
});

test('the landing editor loads on demand: the page ships only a loader, a server skeleton and the real-renderer chunk behind a dynamic import', () => {
  const shell = fs.readFileSync('src/components/landing/Playground.tsx', 'utf8');
  const loader = fs.readFileSync('src/components/landing/PlaygroundLoader.tsx', 'utf8');
  for (const source of [shell, loader]) assert.doesNotMatch(source, /ArchetypeView|templates\/model|quickStyle|validation\/theme/, 'nothing heavy in the initial graph');
  assert.match(loader, /import\('\.\/PlaygroundApp'\)/);
  assert.match(loader, /IntersectionObserver/);
  const app = fs.readFileSync('src/components/landing/PlaygroundApp.tsx', 'utf8');
  assert.match(app, /recommendedPalettes/);
  assert.match(app, /recommendedFontPairs/);
  assert.match(app, /interactivePreview=\{false\}/, 'links and forms in the example stay inactive');
  const { PLAYGROUND_LOOKS } = loadTs('src/components/landing/playgroundLooks.ts');
  const { getTemplateMetadata } = loadTs('src/lib/templates/catalog.ts');
  const { recommendedPalettes, recommendedFontPairs } = loadTs('src/lib/studio/quickStyle.ts');
  assert.ok(PLAYGROUND_LOOKS.length >= 4 && PLAYGROUND_LOOKS.length <= 6);
  for (const id of PLAYGROUND_LOOKS) {
    assert.ok(getTemplateMetadata(id), `${id} is a template`);
    assert.ok(recommendedPalettes(id).length >= 3, `${id} offers its own colors plus two recipes`);
    assert.ok(recommendedFontPairs(id).length >= 3, `${id} offers its own type plus two pairs`);
  }
});

test('the server shell renders a real capture while the editor loads', () => {
  const { Playground } = loadTs('src/components/landing/Playground.tsx', {
    react: { ...React },
    'next/image': (props) => React.createElement('img', { className: props.className, src: props.src, alt: props.alt, width: props.width, height: props.height }),
    './PlaygroundLoader': { PlaygroundLoader: ({ skeleton }) => skeleton },
  });
  const html = renderToStaticMarkup(React.createElement(Playground));
  assert.match(html, /id="how-it-works"/);
  assert.match(html, /src="\/templates\/persona\.webp"/);
  assert.match(html, /Make it yours,/);
  assert.doesNotMatch(html, /<script|Illustrative/);
});
