const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
const NOW = Date.parse('2026-10-24T12:00:00Z');
const imageMocks = {
  SafeImage: props => props.src ? React.createElement('img', { src: props.src, alt: props.alt, className: props.className }) : null,
  BrandMark: () => null,
};
const mocks = { '@/components/SafeImage': imageMocks, '@/lib/schedule': { useScheduleNow: () => NOW } };
const { EngineProfilePage } = loadTs('src/components/profile/engine/EngineProfilePage.tsx', mocks);
const { createBlankProfile } = loadTs('src/lib/studio/model.ts');
const TEMPLATES = ['canvas', 'motion', 'press'];
const block = (id, type = 'link', extra = {}) => ({ id, type, title: id, destinationUrl: `https://example.com/${id}`, sortOrder: 0, isActive: true, ...extra });
function profile(template, theme = {}) {
  return { ...createBlankProfile('own-page'), displayName: 'An Actual Person', bio: 'A statement in the creator’s own words.', avatarUrl: '',
    themeConfig: { composition: `${template}:v2`, headerLayout: 'hero', ...theme }, blocks: [] };
}
function render(own, props = {}) {
  return renderToStaticMarkup(React.createElement(EngineProfilePage, { profile: own, layout: own.archetypeId, ...props }));
}

test('Canvas, Motion and Press have distinct headers and card anatomy driven by actual content', () => {
  const anatomy = { canvas: 'engine-tile"', motion: 'engine-still"', press: 'engine-clip"' };
  for (const template of TEMPLATES) {
    const own = profile(template);
    own.blocks = [block('Creator selected work', 'bento_card', { thumbnailUrl: 'https://example.com/work.webp', subtitle: 'An owned description' })];
    const before = JSON.stringify(own);
    const html = render(own);
    assert.match(html, new RegExp(`data-engine="2" data-template="${template}"`));
    assert.match(html, new RegExp(`engine-${template}-header`));
    assert.match(html, new RegExp(anatomy[template]));
    assert.match(html, /Creator selected work/);
    assert.match(html, /An owned description/);
    assert.match(html, /https:\/\/example.com\/work.webp/);
    assert.equal(JSON.stringify(own), before);
  }
});

test('text-only destinations keep each composition’s own card without fabricated images', () => {
  const anatomy = { canvas: 'engine-tile engine-tile-text', motion: 'engine-credit"', press: 'engine-clip"' };
  for (const template of TEMPLATES) {
    const own = profile(template, { headerLayout: 'classic' });
    own.blocks = [block('Only my destination')];
    const html = render(own);
    assert.match(html, /An Actual Person/);
    assert.match(html, /Only my destination/);
    assert.match(html, new RegExp(anatomy[template]));
    assert.doesNotMatch(html, /<img|engine-cover|engine-avatar |engine-price|Add to cart|SOLD OUT|2026-/);
    assert.match(html, /href="https:\/\/example.com\/Only/);
  }
});

test('header photographs, avatar roles and an explicitly cleared cover remain separate', () => {
  for (const template of TEMPLATES) {
    const own = profile(template, { coverImageUrl: 'https://example.com/cover.webp', bgPosition: '25% 65%' });
    own.avatarUrl = 'https://example.com/avatar.webp';
    let html = render(own);
    assert.equal((html.match(/src="https:\/\/example.com\/avatar.webp"/g) || []).length, 1);
    assert.equal((html.match(/src="https:\/\/example.com\/cover.webp"/g) || []).length, 1);
    assert.match(html, /--engine-cover-position:25% 65%/);
    html = render({ ...own, themeConfig: { ...own.themeConfig, headerLayout: 'classic' } });
    assert.doesNotMatch(html, /src="https:\/\/example.com\/cover.webp"/);
    html = render({ ...own, themeConfig: { ...own.themeConfig, coverImageUrl: '', bgImageUrl: 'https://example.com/background.webp' } });
    assert.doesNotMatch(html, /class="engine-cover"/);
  }
});

test('long names are marked so each wordmark can scale, including very long ones', () => {
  for (const template of TEMPLATES) {
    const long = { ...profile(template), displayName: 'A creator with a rather long display name' };
    assert.match(render(long), /data-name-length="xlong"/);
    const medium = { ...profile(template), displayName: 'A creator with a long-ish name' };
    assert.match(render(medium), /data-name-length="long"/);
    assert.doesNotMatch(render(profile(template)), /data-name-length/);
  }
});

test('Press shows a spotlighted press kit as its own banner and leaves the kit out of clipping numbers', () => {
  const own = profile('press');
  own.blocks = [block('The press kit', 'link', { isSpotlight: true, sortOrder: 0 }), block('A feature', 'link', { sortOrder: 1 })];
  const html = render(own);
  assert.match(html, /engine-kit"/);
  assert.equal((html.match(/engine-clip"/g) || []).length, 1);
  assert.match(html, /engine-clip-number" aria-hidden="true"><\/span>/, 'numbers come from a CSS counter, not the block position');
});

test('plain-row arrangements fall back to the shared rows for the three compositions', () => {
  for (const template of TEMPLATES) {
    const own = profile(template, { contentLayout: 'directory' });
    own.blocks = [block('A destination', 'bento_card', { thumbnailUrl: 'https://example.com/work.webp' })];
    const html = render(own);
    assert.match(html, /engine-link-row/);
    assert.doesNotMatch(html, /engine-tile"|engine-still"|engine-clip"/);
  }
});
