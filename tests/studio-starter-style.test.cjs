const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

const catalog = loadTs('src/lib/templates/catalog.ts');
const { starterStylePatch, applyStarterStyle } = loadTs('src/lib/studio/starterStyle.ts');
const { recommendedPalettes, recommendedFontPairs } = loadTs('src/lib/studio/quickStyle.ts');
const { applyTemplateStarter } = loadTs('src/lib/templates/model.ts');
const { createBlankProfile } = loadTs('src/lib/studio/model.ts');

test('the landing editor carries its colours and type in the Studio address, and the default stays out of it', () => {
  assert.equal(catalog.templateStudioHref('persona'), '/studio?new=1&template=persona');
  assert.equal(catalog.templateStudioHref('persona', { palette: 'template', font: 'template' }), '/studio?new=1&template=persona', 'the template defaults add nothing');
  assert.equal(catalog.templateStudioHref('persona', { palette: 'persona-2', font: 'persona-1' }), '/studio?new=1&template=persona&palette=persona-2&font=persona-1');
  assert.equal(catalog.templateStudioHref('persona', { font: 'persona-1' }), '/studio?new=1&template=persona&font=persona-1');
  assert.equal(catalog.templateStudioHref('persona', { palette: 'a&b=c' }), '/studio?new=1&template=persona&palette=a%26b%3Dc', 'values are encoded');
  assert.throws(() => catalog.templateStudioHref('unknown', { palette: 'x' }), /available templates/);
});

test('Studio applies carried colours and type only when they are that template\'s own Quick style choices', () => {
  const palettes = recommendedPalettes('persona');
  const fonts = recommendedFontPairs('persona');
  const second = palettes[1];
  const patch = starterStylePatch('persona', { palette: second.id, font: fonts[1].id });
  assert.equal(patch.bgColor, second.patch.bgColor);
  assert.equal(patch.accentColor, second.patch.accentColor);
  assert.equal(patch.titleFontFamily, fonts[1].patch.titleFontFamily);
  assert.deepEqual({ ...starterStylePatch('persona', { palette: 'rose-9' }) }, {}, 'unknown palette ids are ignored');
  assert.deepEqual({ ...starterStylePatch('persona', { palette: second.id.replace('persona', 'frame') }) }, {}, 'another template\'s palette id is ignored');
  assert.deepEqual({ ...starterStylePatch('persona', { palette: '__proto__', font: '<script>' }) }, {});
  assert.deepEqual({ ...starterStylePatch('persona') }, {});
  assert.deepEqual({ ...starterStylePatch('persona', { palette: null, font: null }) }, {});
  assert.equal({ ...starterStylePatch('persona', { palette: second.id, font: 'nope' }) }.bgColor, second.patch.bgColor, 'a valid palette survives an invalid font');
});

test('applying carried style to a new page keeps content and falls back to the template when nothing validates', () => {
  const blank = createBlankProfile('maya');
  const starter = applyTemplateStarter('persona', blank, { displayName: 'Maya', username: 'maya' });
  assert.equal(applyStarterStyle(starter, 'persona', undefined), starter, 'same object when nothing is carried');
  assert.equal(applyStarterStyle(starter, 'persona', { palette: 'bogus', font: 'bogus' }), starter);
  const palette = recommendedPalettes('persona')[2];
  const styled = applyStarterStyle(starter, 'persona', { palette: palette.id });
  assert.notEqual(styled, starter);
  assert.equal(styled.displayName, 'Maya');
  assert.deepEqual(styled.blocks, starter.blocks);
  assert.equal(styled.themeConfig.bgColor.toLowerCase(), palette.patch.bgColor.toLowerCase());
  assert.equal(styled.themeConfig.themePresetId, starter.themeConfig.themePresetId, 'the template identity is untouched');
});
