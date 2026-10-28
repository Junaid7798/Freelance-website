const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { loadTs } = require('./helpers.cjs');
const { sectionContent, cardRuns, effectiveSpan, fullRowCards } = loadTs('src/components/profile/custom/layout.ts');
const { sectionProfile } = loadTs('src/components/profile/custom/theme.ts');
const block = (id, type = 'link', metadata = {}, extra = {}) => ({ id, type, title: id, metadata, isActive: true, sortOrder: 0, ...extra });

test('spans clamp independently at mobile and desktop sizes without rewriting saved values', () => {
  const item = block('span', 'link', { span: 4 });
  assert.equal(effectiveSpan(item, 1), 1);
  assert.equal(effectiveSpan(item, 2), 2);
  assert.equal(effectiveSpan(item, 3), 3);
  assert.equal(effectiveSpan(item, 4), 4);
  assert.equal(effectiveSpan(block('default'), 4), 1);
  assert.equal(item.metadata.span, 4);
});

test('inverse sections adapt transparent card ink without changing saved themes or filled cards', () => {
  for (const [titleColor, expected] of [['#18181b', '#ffffff'], ['#ffffff', '#18181b']]) {
    const profile = { themeConfig: { buttonStyle: 'outline', titleColor, buttonTextColor: titleColor }, blocks: [] };
    assert.equal(sectionProfile(profile, { surface: 'none' }), profile);
    const inverse = sectionProfile(profile, { surface: 'inverse' });
    assert.equal(inverse.themeConfig.buttonTextColor, expected);
    assert.equal(profile.themeConfig.buttonTextColor, titleColor);
    assert.equal(inverse.blocks, profile.blocks);
    const filled = { ...profile, themeConfig: { ...profile.themeConfig, buttonStyle: 'fill' } };
    assert.equal(sectionProfile(filled, { surface: 'inverse' }), filled);
  }
});

test('only solitary eligible runs span rows, including runs interrupted by full-row content', () => {
  const blocks = [block('a'), block('b'), block('h', 'header_text'), block('c'), block('f', 'lead_capture'), block('d')];
  assert.deepEqual(Array.from(fullRowCards(blocks)), ['c', 'd']);
  assert.deepEqual(Array.from(cardRuns(blocks), run => `${run.cards}:${run.blocks.map(item => item.id).join(',')}`),
    ['true:a,b', 'false:h', 'true:c', 'false:f', 'true:d']);
});

test('visibility and schedule boundaries use the existing active-block policy', () => {
  const now = Date.parse('2026-10-27T00:00:00Z');
  const blocks = [block('active'), block('hidden', 'link', {}, { isActive: false }),
    block('started', 'link', {}, { scheduleStart: new Date(now).toISOString() }),
    block('ended', 'link', {}, { scheduleEnd: new Date(now).toISOString() })];
  const groups = sectionContent([{ id: 'first' }], blocks, now);
  assert.deepEqual(Array.from(groups[0].blocks, item => item.id), ['active', 'started']);
  assert.equal(sectionContent([], blocks, now).length, 0);
});

test('carousel scrolling follows native width and reduced-motion preferences', () => {
  for (const reduced of [true, false]) {
    const calls = [];
    const { scrollCarousel } = loadTs('src/components/profile/custom/CustomCarousel.tsx', {
      __globals: { window: { matchMedia: query => { assert.equal(query, '(prefers-reduced-motion: reduce)'); return { matches: reduced }; } } },
    });
    const track = { clientWidth: 640, scrollBy: options => calls.push(options) };
    scrollCarousel(track, -1);
    scrollCarousel(track, 1);
    assert.equal(calls[0].left, -640);
    assert.equal(calls[1].left, 640);
    assert.equal(calls[0].behavior, reduced ? 'auto' : 'smooth');
  }
});

test('custom geometry stays scoped, uses container breakpoints and preserves 44px gallery controls', () => {
  const css = fs.readFileSync('src/components/profile/custom/custom.css', 'utf8');
  for (const rule of css.matchAll(/([^{}]+)\{/g)) {
    const selector = rule[1].trim();
    if (selector.startsWith('@')) continue;
    for (const part of selector.replace(/:is\([^)]*\)/g, '').split(',')) assert.ok(part.trim().startsWith('[data-custom="1"]'), part);
  }
  assert.match(css, /max-width: 760px/);
  assert.match(css, /@container \(min-width: 640px\)/);
  assert.match(css, /grid-column: span var\(--custom-span\)/);
  assert.match(css, /grid-column: span var\(--custom-wide-span\)/);
  assert.match(css, /scroll-snap-type: x mandatory/);
  assert.match(css, /width: 44px; height: 44px/);
  assert.doesNotMatch(css, /\.product-gallery-choice/);
});
