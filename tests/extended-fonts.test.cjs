const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

const catalog = loadTs('src/lib/extendedFontCatalog.ts');
const CORE_COUNT = 11;

test('the extended library is a real, tidy list: unique kebab ids and known categories', () => {
  const ids = catalog.EXTENDED_FONTS.map(font => font.id);
  assert.ok(ids.length >= 30, 'a library, not a handful');
  assert.equal(new Set(ids).size, ids.length);
  for (const font of catalog.EXTENDED_FONTS) {
    assert.match(font.id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(['sans', 'serif', 'display', 'script', 'mono'].includes(font.category), font.id);
    assert.ok(font.name.length > 2);
  }
  for (const category of ['sans', 'serif', 'display', 'script', 'mono']) assert.ok(catalog.EXTENDED_FONTS.some(font => font.category === category), `${category} is represented`);
});

test('every catalog font is loaded by next/font with the variable the catalog expects, and nothing else is', () => {
  const source = fs.readFileSync('src/lib/extendedFonts.ts', 'utf8');
  const variables = [...source.matchAll(/variable: '(--font-[a-z0-9-]+)'/g)].map(match => match[1]);
  assert.equal(variables.length, catalog.EXTENDED_FONTS.length);
  assert.equal(JSON.stringify([...variables].sort()), JSON.stringify(catalog.EXTENDED_FONTS.map(font => `--font-${font.id}`).sort()));
  assert.doesNotMatch(source, /\.\.\.base|preload: true/, 'every option is a literal and nothing preloads');
  const { EXTENDED_FONT_CLASS } = loadTs('src/lib/extendedFonts.ts');
  assert.equal(Object.keys(EXTENDED_FONT_CLASS).length, catalog.EXTENDED_FONTS.length);
});

test('the validator accepts the whole library and still rejects anything else', () => {
  const { validateTheme } = loadTs('src/lib/validation/theme.ts');
  for (const font of catalog.EXTENDED_FONTS) {
    const theme = validateTheme({ fontFamily: font.id, titleFontFamily: font.id });
    assert.equal(theme.fontFamily, font.id);
    assert.equal(theme.titleFontFamily, font.id);
  }
  assert.throws(() => validateTheme({ fontFamily: 'comic-sans', titleFontFamily: 'geist' }));
  assert.throws(() => validateTheme({ fontFamily: 'abril-fatface; background:url(x)' }));
});

test('every font in the picker resolves to a CSS family that its variable defines', () => {
  const { FONT_OPTIONS } = loadTs('src/lib/themeCatalog.ts');
  assert.equal(FONT_OPTIONS.length, CORE_COUNT + catalog.EXTENDED_FONTS.length);
  assert.equal(new Set(FONT_OPTIONS.map(font => font.id)).size, FONT_OPTIONS.length);
  for (const font of catalog.EXTENDED_FONTS) {
    const option = FONT_OPTIONS.find(item => item.id === font.id);
    assert.ok(option.cssFamily.startsWith(`var(--font-${font.id}), `), font.id);
  }
});

test('a page loads only the fonts it uses, and a page with none keeps its class list byte for byte', () => {
  const { additionalCreatorFontVariables } = loadTs('src/lib/newCreatorFonts.ts');
  assert.equal(additionalCreatorFontVariables({ fontFamily: 'inter', titleFontFamily: 'outfit' }), '');
  const one = additionalCreatorFontVariables({ fontFamily: 'inter', titleFontFamily: 'abril-fatface' });
  assert.match(one, /^ \S+$/, 'one leading space and one class');
  const two = additionalCreatorFontVariables({ fontFamily: 'lora', titleFontFamily: 'caveat' });
  assert.equal(two.trim().split(/\s+/).length, 2);
  const mixed = additionalCreatorFontVariables({ fontFamily: 'fraunces', titleFontFamily: 'anton' });
  assert.ok(mixed.trim().split(/\s+/).length >= 2, 'core and extended classes combine');
});

test('the font picker previews the current font, names the library size and offers search and kinds', () => {
  const { FontPicker } = loadTs('src/components/studio/FontPicker.tsx', {});
  const html = renderToStaticMarkup(React.createElement(FontPicker, { label: 'Heading font', value: 'abril-fatface', sample: 'Your name', onChange() {} }));
  assert.match(html, /Heading font/);
  assert.match(html, /Abril Fatface/);
  assert.match(html, new RegExp(`${CORE_COUNT + catalog.EXTENDED_FONTS.length} typefaces`));
  assert.match(html, /font-family:var\(--font-abril-fatface\)/);
  assert.match(html, /aria-expanded="false"/);
  const source = fs.readFileSync('src/components/studio/FontPicker.tsx', 'utf8');
  for (const label of ['Search', 'Sans', 'Serif', 'Display', 'Script', 'Mono']) assert.match(source, new RegExp(label));
});
