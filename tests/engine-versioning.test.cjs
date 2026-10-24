const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { resolveComposition } = loadTs('src/lib/templates/composition.ts');
const { getTemplateDefinition, restyleWithTemplate } = loadTs('src/lib/templates/model.ts');
const { validateTheme } = loadTs('src/lib/validation/theme.ts');
const { LEGACY_TEMPLATE_THEMES } = loadTs('src/lib/templates/legacyThemes.ts');
const { recommendedPalettes, recommendedFontPairs, currentTemplate } = loadTs('src/lib/studio/quickStyle.ts');
const { resetThemeSection } = loadTs('src/lib/studio/themeReset.ts');
const { applyThemePreset, THEME_PRESETS } = loadTs('src/lib/themePresets.ts');
const oldProfiles = require('./fixtures/engine-legacy-profiles.json');
const { safeImageUrl } = loadTs('src/lib/urlSafety.ts');

test('only completed flagship compositions opt in; absent and unknown values remain legacy', () => {
  for (const id of ['frame', 'sound', 'journal', 'table']) {
    assert.equal(resolveComposition(`${id}:v2`).templateId, id);
    assert.equal(validateTheme({ composition: `${id}:v2` }).composition, `${id}:v2`);
    assert.equal(getTemplateDefinition(id).themeConfig.composition, `${id}:v2`);
  }
  for (const value of [undefined, '', 'frame', 'frame:v3', 'unknown:v2', 2]) {
    assert.equal(resolveComposition(value), undefined);
    assert.equal(validateTheme({ composition: value }).composition, undefined);
  }
  assert.equal(getTemplateDefinition('canvas', 'legacy').themeConfig.composition, undefined);
});

test('old recommendations and section resets use frozen defaults, not the updated definition', () => {
  for (const id of ['frame', 'sound', 'journal', 'table']) {
    const old = LEGACY_TEMPLATE_THEMES[id];
    const altered = { ...old, titleColor: '#123456' };
    assert.equal(recommendedPalettes(id, altered)[0].patch.titleColor, old.titleColor);
    assert.equal(recommendedFontPairs(id, altered)[0].patch.titleFontFamily, old.titleFontFamily);
    assert.equal(resetThemeSection(altered, ['titleColor']).titleColor, old.titleColor);
    assert.equal(currentTemplate(old).previousDesign, true);
    assert.equal(currentTemplate(old).customized, false);
    const next = getTemplateDefinition(id).themeConfig;
    assert.equal(currentTemplate(next).previousDesign, false);
    assert.equal(recommendedFontPairs(id, next)[0].patch.titleFontFamily, next.titleFontFamily);
    assert.equal(resetThemeSection({ ...next, titleColor: '#123456' }, ['titleColor']).composition, `${id}:v2`);
  }
});

test('applying an updated design preserves creator content and owned image state', () => {
  const profile = structuredClone(Object.values(oldProfiles)[0]);
  profile.themeConfig = { ...profile.themeConfig, coverImageUrl: '', bgImageUrl: '/api/assets/own', bgStyle: 'image', bgPosition: '20% 60%', bgOverlayOpacity: 0.65 };
  const blocks = JSON.stringify(profile.blocks);
  const next = restyleWithTemplate('frame', profile);
  assert.equal(next.themeConfig.composition, 'frame:v2');
  assert.equal(JSON.stringify(next.blocks), blocks);
  assert.equal(next.displayName, profile.displayName);
  for (const key of ['coverImageUrl', 'bgImageUrl', 'bgStyle', 'bgPosition', 'bgOverlayOpacity']) {
    assert.equal(next.themeConfig[key], profile.themeConfig[key]);
  }
  assert.equal(JSON.stringify(profile.blocks), blocks);
});

test('legacy whole-theme presets explicitly leave the new composition branch', () => {
  const next = applyThemePreset(getTemplateDefinition('sound').themeConfig, THEME_PRESETS[0]);
  assert.equal(next.composition, undefined);
  assert.equal(next.presentation, undefined);
});

test('new fonts validate without changing existing font defaults', () => {
  for (const font of ['instrument-serif', 'fraunces', 'big-shoulders']) {
    assert.equal(validateTheme({ fontFamily: font }).fontFamily, font);
  }
  assert.throws(() => validateTheme({ fontFamily: 'big-shoulders-display' }), /unsupported option/i);
});

test('versioned original assets retain the exact local-image boundary', () => {
  assert.equal(safeImageUrl('/showcase/original-v2/sound-release.webp'), '/showcase/original-v2/sound-release.webp');
  for (const path of ['/showcase/original-v2/../secret.webp', '/showcase/original-v2/sub/art.webp', '/showcase/original-v2/art.svg', '/showcase/original-v2/art.webp?token=1']) {
    assert.equal(safeImageUrl(path), null);
  }
});
