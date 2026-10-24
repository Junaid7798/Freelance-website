const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');

const globals = { crypto, structuredClone };
const brand = loadTs('src/lib/brandTheme.ts', { __globals: globals });
const model = loadTs('src/lib/studio/model.ts', { __globals: globals });
const { resetThemeSection } = loadTs('src/lib/studio/themeReset.ts', { __globals: globals });
const { THEME_PRESETS } = loadTs('src/lib/themePresetCatalog.ts');
const { validateTheme } = loadTs('src/lib/validation/theme.ts');
const json = value => JSON.parse(JSON.stringify(value));

test('new blank profiles use the validated named Flought Light brand theme', () => {
  const profile = model.createBlankProfile();
  assert.equal(profile.themeConfig.themePresetId, 'flought-light');
  assert.equal(profile.themeConfig.bgColor, '#FCFCF9');
  assert.equal(profile.themeConfig.titleColor, '#171B24');
  assert.equal(profile.themeConfig.accentColor, '#3155E7');
  assert.deepEqual(json(validateTheme(profile.themeConfig)), json(profile.themeConfig));
  assert.equal(THEME_PRESETS.find(item => item.id === brand.FLOUGHT_LIGHT_PRESET_ID).name, 'Flought Light');
});

test('each new profile and full theme reset receives independent brand defaults', () => {
  const first = model.createBlankProfile();
  const second = model.createBlankProfile();
  first.themeConfig.bgColor = '#000000';
  assert.equal(second.themeConfig.bgColor, '#FCFCF9');
  assert.equal(brand.FLOUGHT_LIGHT_THEME.bgColor, '#FCFCF9');
  const reset = brand.createBrandTheme();
  reset.buttonColor = '#123456';
  assert.equal(brand.createBrandTheme().buttonColor, '#FFFFFF');
  assert.equal(reset.themePresetId, 'flought-light');
  assert.equal(reset.bgImageUrl, undefined);
});

test('section resets restore the selected preset and retain unrelated customizations', () => {
  const midnight = THEME_PRESETS.find(item => item.id === 'midnight-pro');
  const theme = { ...midnight.config, themePresetId: midnight.id, bgColor: '#123456', fontFamily: 'crimson' };
  const next = resetThemeSection(theme, ['bgStyle', 'bgColor', 'bgGradient', 'bgImageUrl']);
  assert.equal(next.bgColor, midnight.config.bgColor);
  assert.equal(next.fontFamily, 'crimson');
  assert.equal(next.themePresetId, 'midnight-pro');
  assert.equal(theme.bgColor, '#123456');
  const fallback = resetThemeSection({ bgColor: '#123456', titleColor: '#abcdef' }, ['bgStyle', 'bgColor']);
  assert.equal(fallback.bgColor, '#FCFCF9');
  assert.equal(fallback.titleColor, '#abcdef');
});

test('browser recovery keeps existing saved dark and imported themes unchanged', () => {
  const { decodeRecovery } = loadTs('src/lib/studio/recovery.ts', { __globals: globals });
  const midnight = THEME_PRESETS.find(item => item.id === 'midnight-pro');
  const profile = { ...model.createBlankProfile(), themeConfig: { ...midnight.config, themePresetId: midnight.id } };
  const recovered = decodeRecovery({ profile, revision: 1 });
  assert.ok(recovered);
  assert.deepEqual(json(recovered.profile.themeConfig), json(validateTheme(profile.themeConfig)));
  assert.equal(recovered.profile.themeConfig.bgColor, '#09090b');
});
