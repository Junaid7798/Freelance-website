const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

const { createBlankProfile } = loadTs('src/lib/studio/model.ts');
const { ProfilePage } = loadTs('src/components/profile/ProfilePage.tsx');
const types = loadTs('src/lib/creatorAppearanceTypes.ts');
const { colorValue } = loadTs('src/components/profile/custom/appearance.ts');
const css = fs.readFileSync('src/components/profile/custom/custom.css', 'utf8');
const section = (id, extra = {}) => ({ id, arrangement: 'grid', columns: 2, mobileColumns: 1, aspect: 'auto', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content', ...extra });
const block = (id, sectionId, type = 'link') => ({ id, type, title: `Visible ${id}`, destinationUrl: 'https://example.com', isActive: true, sortOrder: 0, metadata: { section: sectionId } });
const placement = { xPercent: 0, yPx: 0, widthPercent: 100, minHeightPx: 60, rotation: 0, layer: 1 };
const appearance = (extra = {}) => ({ version: 1, blocks: [], sections: [], presets: [], ...extra });
function profile(extra) {
  return { ...createBlankProfile('styled'), blocks: [block('one', 'flow'), block('two', 'flow'), block('three', 'free'), block('head', 'flow', 'header_text')],
    pageLayout: { version: 2, enabled: true, sections: [section('flow'), section('free')],
      canvas: { version: 1, sections: [{ sectionId: 'free', elements: [{ blockId: 'three', desktop: placement }] }] }, ...extra } };
}
const render = value => renderToStaticMarkup(React.createElement(ProfilePage, { profile: value, layout: 'bento' }));
const tag = (html, pattern) => (new RegExp(`<[a-z]+ [^>]*${pattern}[^>]*>`).exec(html) || [''])[0];

test('a page without appearance, or with only empty styles and dangling references, renders byte-identical markup', () => {
  const plain = render(profile());
  assert.doesNotMatch(plain, /data-bs|data-ss|--bs-|--ss-|--ap-|--profile-page/);
  const inert = render(profile({ appearance: appearance({ blocks: [{ blockId: 'one', style: {} }, { blockId: 'gone', style: { surface: 'card' } }],
    sections: [{ sectionId: 'flow', style: {} }, { sectionId: 'gone', style: { fill: 'ink' } }], header: { nameScale: 'xl', rule: 'below' }, presets: [{ id: 'p', name: 'P', style: { surface: 'card' } }] }) }));
  assert.equal(inert, plain, 'empty styles, unknown ids, the header style and presets add nothing to the markup');
});

test('a block style becomes data attributes and colour custom properties on the existing block node, and nothing else changes', () => {
  const plainHtml = render(profile());
  const html = render(profile({ appearance: appearance({ blocks: [{ blockId: 'one', style: { surface: 'inverse', fill: '#112233', ink: 'surface', border: 'accent', borderWeight: 'strong', radius: 'pill', padding: 'l', shadow: 'hard',
    titleFont: 'display', titleScale: 'xl', titleWeight: 'bold', titleCase: 'upper', align: 'center', imageFit: 'contain' } }] }) }));
  const one = tag(html, 'data-block-id="one"');
  for (const attribute of ['data-bs="true"', 'data-bs-surface="inverse"', 'data-bs-fill="true"', 'data-bs-ink="true"', 'data-bs-border="true"', 'data-bs-border-weight="strong"', 'data-bs-radius="pill"',
    'data-bs-padding="l"', 'data-bs-shadow="hard"', 'data-bs-title-font="display"', 'data-bs-title-scale="xl"', 'data-bs-title-weight="bold"', 'data-bs-title-case="upper"', 'data-bs-align="center"', 'data-bs-image-fit="contain"']) {
    assert.ok(one.includes(attribute), `${attribute} in ${one}`);
  }
  assert.match(one, /--bs-fill:#112233/);
  assert.match(one, /--bs-ink:var\(--ap-surface\)/);
  assert.match(one, /--bs-border:var\(--ap-accent\)/);
  assert.match(one, /--custom-span:/, 'the existing layout properties are kept');
  assert.doesNotMatch(tag(html, 'data-block-id="two"'), /data-bs/, 'siblings are untouched');
  const strip = value => value.replace(/ data-bs[a-z-]*="[^"]*"/g, '').replace(/;--bs-[a-z-]+:[^;"]+/g, '').replace(/--profile-page:[^;"]+;?/g, '').replace(/--ap-font-[a-z]+:[^;"]+;?/g, '').replace(/;"/g, '"');
  assert.equal(strip(html).replace(/style="--custom-span:1;--custom-wide-span:1;?"/g, 'style="--custom-span:1;--custom-wide-span:1"'), plainHtml.replace(/style="--custom-span:1;--custom-wide-span:1;?"/g, 'style="--custom-span:1;--custom-wide-span:1"'),
    'once the appearance additions are removed the markup is the unstyled markup: no node was added');
  assert.equal((html.match(/<div|<section|<article|<p|<span|<a /g) || []).length, (plainHtml.match(/<div|<section|<article|<p|<span|<a /g) || []).length, 'no new DOM nodes');
});

test('a section style applies to flow sections and to freeform sections', () => {
  const html = render(profile({ appearance: appearance({ sections: [
    { sectionId: 'flow', style: { fill: '#aabbcc', ink: 'page', padding: 's', divider: 'both', accentRule: true, headingScale: 'l' } },
    { sectionId: 'free', style: { fill: 'muted', accentRule: false, divider: 'top' } }] }) }));
  const flow = tag(html, 'aria-label="Visible head"');
  for (const attribute of ['data-ss="true"', 'data-ss-fill="true"', 'data-ss-ink="true"', 'data-ss-padding="s"', 'data-ss-divider="both"', 'data-ss-accent-rule="true"', 'data-ss-heading-scale="l"']) assert.ok(flow.includes(attribute), `${attribute} in ${flow}`);
  assert.match(flow, /--ss-fill:#aabbcc/);
  assert.match(flow, /--ss-ink:var\(--ap-page\)/);
  const free = tag(html, 'freeform-section-v2-shell');
  assert.match(free, /data-ss-divider="top"/);
  assert.match(free, /--ss-fill:var\(--ap-muted\)/);
  assert.doesNotMatch(free, /accent-rule/, 'false means off, which is the default, so no attribute is emitted');
  assert.match(html, /--profile-page:/, 'the page colour is made available only because a style refers to it');
});

test('a freeform block carries its style inside the positioned item without changing placement markup', () => {
  const html = render(profile({ appearance: appearance({ blocks: [{ blockId: 'three', style: { radius: 'm' } }] }) }));
  assert.match(tag(html, 'data-block-id="three"'), /data-bs-radius="m"/);
  assert.match(html, /data-canvas-block="three"/);
});

test('the page colour and title fonts are only defined when a style needs them', () => {
  assert.doesNotMatch(render(profile({ appearance: appearance({ blocks: [{ blockId: 'one', style: { fill: 'ink' } }] }) })), /--profile-page|--ap-font/);
  const fonts = render(profile({ appearance: appearance({ blocks: [{ blockId: 'one', style: { titleFont: 'display' } }] }) }));
  assert.match(fonts, /--ap-font-body:/);
  assert.match(fonts, /--ap-font-display:/);
  assert.doesNotMatch(fonts, /--profile-page/);
});

test('the renderer re-checks every value: nothing it was not meant to emit reaches the markup', () => {
  const hostile = render(profile({ appearance: appearance({ blocks: [{ blockId: 'one', style: {
    fill: 'red;}x{', ink: 'url(javascript:alert(1))', border: '#AABBCC', surface: 'card" onclick="alert(1)', radius: '<script>', onclick: 'x', 'x y': 'z', padding: 7 } }] }) }));
  assert.doesNotMatch(hostile, /onclick|<script|javascript:|red;|url\(|AABBCC|--bs-fill|--bs-ink|--bs-border/);
  assert.equal(colorValue('#12abef'), '#12abef');
  assert.equal(colorValue('ink'), 'var(--ap-ink)');
  for (const bad of ['#12ABEF', '#12abe', 'red', 'var(--x)', 'ink;', 7, null, undefined, '#12abef;']) assert.equal(colorValue(bad), undefined, String(bad));
});

test('the public profile bundle imports appearance types and rendering only, never the validators or Studio mutations', () => {
  const dir = 'src/components/profile/custom';
  for (const file of fs.readdirSync(dir).filter(name => /\.tsx?$/.test(name))) {
    const source = fs.readFileSync(path.join(dir, file), 'utf8');
    for (const [, specifier] of source.matchAll(/from '([^']+)'/g)) {
      assert.doesNotMatch(specifier, /validation\/(creatorAppearance|appearanceReferences)|studio\/(appearance|reconcileAppearance)/, `${file} imports ${specifier}`);
    }
  }
  const appearanceModule = fs.readFileSync(path.join(dir, 'appearance.ts'), 'utf8');
  assert.match(appearanceModule, /import type \{[^}]*\} from '@\/lib\/creatorAppearanceTypes'/, 'types only, erased at build time');
  assert.doesNotMatch(appearanceModule, /import \{[^}]*\} from '@\/lib\/creatorAppearanceTypes'/);
});

test('every appearance enum value has a stylesheet rule scoped to custom pages, and the stylesheet never reads attributes into CSS', () => {
  const kebab = key => key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
  const block = { surface: types.BLOCK_SURFACES, borderWeight: types.BORDER_WEIGHTS, radius: types.BLOCK_RADII, padding: types.STEPS, shadow: types.BLOCK_SHADOWS,
    titleFont: types.TITLE_FONTS, titleScale: types.TITLE_SCALES, titleWeight: types.TITLE_WEIGHTS, titleCase: types.TITLE_CASES, align: types.ALIGNS, imageFit: types.IMAGE_FITS };
  for (const [key, values] of Object.entries(block)) {
    for (const value of values) assert.ok(css.includes(`[data-bs-${kebab(key)}="${value}"]`), `block ${key}=${value}`);
  }
  const sectionEnums = { padding: types.STEPS, headingScale: types.TITLE_SCALES, divider: types.SECTION_DIVIDERS.filter(value => value !== 'none') };
  for (const [key, values] of Object.entries(sectionEnums)) {
    for (const value of values) assert.ok(css.includes(`[data-ss-${kebab(key)}="${value}"]`), `section ${key}=${value}`);
  }
  assert.ok(css.includes('[data-ss-accent-rule="true"]'));
  assert.doesNotMatch(css, /attr\(/);
  assert.doesNotMatch(css, /\bexpression\s*\(|javascript:|@import/);
  const attributes = new Set([...css.matchAll(/\[(data-(?:bs|ss)[a-z-]*)(?:=|\])/g)].map(match => match[1]));
  const rendererKeys = loadTs('src/components/profile/custom/appearance.ts');
  const rules = loadTs('src/lib/validation/creatorAppearance.ts');
  assert.deepEqual([...rendererKeys.BLOCK_STYLE_KEYS].sort(), Object.keys(rules.BLOCK_STYLE_RULES).sort(), 'the renderer understands exactly the validator keys');
  assert.deepEqual([...rendererKeys.SECTION_STYLE_KEYS].sort(), Object.keys(rules.SECTION_STYLE_RULES).sort());
  for (const key of rendererKeys.BLOCK_STYLE_KEYS) assert.ok(attributes.has(`data-bs-${kebab(key)}`), `stylesheet reacts to block ${key}`);
  for (const key of rendererKeys.SECTION_STYLE_KEYS) assert.ok(attributes.has(`data-ss-${kebab(key)}`), `stylesheet reacts to section ${key}`);
  for (const rule of css.matchAll(/([^{}]+)\{/g)) {
    const selector = rule[1].trim();
    if (selector.startsWith('@')) continue;
    for (const part of selector.replace(/:is\([^)]*\)/g, '').split(',')) assert.ok(part.trim().startsWith('[data-custom="1"]'), part);
  }
});
