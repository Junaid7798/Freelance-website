const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { getTemplateDefinition, applyTemplateStarter, restyleWithTemplate, buildTemplatePreview } = loadTs('src/lib/templates/model.ts');
const { resolveComposition, COMPOSITIONS } = loadTs('src/lib/templates/composition.ts');
const { createBlankProfile } = loadTs('src/lib/studio/model.ts');
const { recommendedPalettes, recommendedFontPairs, currentTemplate } = loadTs('src/lib/studio/quickStyle.ts');
const { resetThemeSection } = loadTs('src/lib/studio/themeReset.ts');
const { themeContrastWarnings } = loadTs('src/lib/studio/contrast.ts');
const { LEGACY_TEMPLATE_THEMES } = loadTs('src/lib/templates/legacyThemes.ts');
const { PALETTE_RECIPES } = loadTs('src/lib/templates/styleRecommendations.ts');
const IDS = ['canvas', 'learn', 'index', 'press', 'motion', 'relay', 'corner', 'launch', 'club', 'practice'];
const FAMILIES = { canvas: 'portfolio', learn: 'publication', index: 'publication', press: 'publication', motion: 'media', relay: 'media', corner: 'hospitality', launch: 'commerce', club: 'poster', practice: 'professional' };
const FONTS = { canvas: 'dm-serif', learn: 'crimson', index: 'jetbrains', press: 'playfair', motion: 'outfit', relay: 'space-grotesk', corner: 'fraunces', launch: 'geist', club: 'outfit', practice: 'instrument-serif' };

test('the third batch registers explicit compositions without silently upgrading old pages', () => {
  for (const id of IDS) {
    assert.equal(resolveComposition(`${id}:v2`)?.presentation, FAMILIES[id]);
    assert.equal(getTemplateDefinition(id).themeConfig.composition, `${id}:v2`);
    assert.equal(getTemplateDefinition(id, 'legacy').themeConfig.composition, undefined);
    assert.equal(currentTemplate(LEGACY_TEMPLATE_THEMES[id]).previousDesign, true);
    assert.equal(currentTemplate(getTemplateDefinition(id).themeConfig).previousDesign, false);
    assert.deepEqual(Object.keys(currentTemplate(getTemplateDefinition(id).themeConfig)).sort(), ['customized', 'id', 'previousDesign']);
  }
  assert.equal(new Set(COMPOSITIONS.map(composition => composition.id)).size, COMPOSITIONS.length);
});

test('every new composition has a distinct display font, palette and three curated recommendations', () => {
  const seen = new Set();
  for (const id of IDS) {
    const theme = getTemplateDefinition(id).themeConfig;
    assert.equal(theme.titleFontFamily, FONTS[id]);
    const signature = `${theme.bgColor}|${theme.accentColor}`;
    assert.ok(!seen.has(signature), `${id} palette is not a recolour of another new design`);
    seen.add(signature);
    const palettes = recommendedPalettes(id, theme);
    assert.equal(palettes.length, 3);
    assert.equal(recommendedFontPairs(id, theme).length, 3);
    assert.notDeepEqual(palettes[1].patch.bgColor, PALETTE_RECIPES[id][0][1], `${id} recommends its own palettes, not the legacy recipes`);
    for (const { patch } of palettes) {
      assert.deepEqual(Array.from(themeContrastWarnings({ ...theme, ...patch })), [], id);
      assert.ok(Object.keys(patch).every(key => key.endsWith('Color')));
    }
    for (const { patch } of recommendedFontPairs(id, theme)) assert.deepEqual(Object.keys(patch).sort(), ['fontFamily', 'titleFontFamily']);
    const legacyPalettes = recommendedPalettes(id, LEGACY_TEMPLATE_THEMES[id]);
    assert.equal(legacyPalettes[0].patch.titleColor, LEGACY_TEMPLATE_THEMES[id].titleColor);
    assert.equal(legacyPalettes[1].patch.bgColor, PALETTE_RECIPES[id][0][1], 'old pages keep the previous recommendations');
  }
});

test('section resets keep the composition, owner images and an explicitly cleared cover', () => {
  for (const id of IDS) {
    const theme = getTemplateDefinition(id).themeConfig;
    const changed = { ...theme, titleColor: '#123456', coverImageUrl: '', bgImageUrl: 'https://owner.test/own.webp' };
    const reset = resetThemeSection(changed, ['titleColor']);
    assert.equal(reset.titleColor, theme.titleColor);
    assert.equal(reset.composition, `${id}:v2`);
    assert.equal(reset.coverImageUrl, '');
    assert.equal(reset.bgImageUrl, changed.bgImageUrl);
  }
});

test('starters accept only each template’s declared optional images and never import demonstration data', () => {
  for (const id of IDS) {
    const definition = getTemplateDefinition(id);
    const fields = definition.quickStartFields.filter(field => field.type === 'image');
    assert.ok(fields.length, `${id} declares useful owner imagery`);
    const field = fields[0];
    const key = field.blockKey || field.key;
    const input = { displayName: 'My own name', coverImageUrl: 'https://owner.test/cover.webp', blockValues: {
      [key]: { thumbnailUrl: 'https://owner.test/work.webp' }, unlisted: { thumbnailUrl: 'https://unlisted.test/example.webp' },
    } };
    const starter = applyTemplateStarter(id, createBlankProfile('own-page'), input);
    assert.equal(starter.themeConfig.composition, `${id}:v2`);
    assert.ok(starter.blocks.some(block => block.thumbnailUrl === input.blockValues[key].thumbnailUrl && !block.isActive), `${id} image alone does not activate a destination`);
    assert.equal(starter.themeConfig.coverImageUrl, definition.coverImageField ? input.coverImageUrl : undefined);
    assert.doesNotMatch(JSON.stringify(starter), /\/showcase\/|Ari Lane|Field Notes|Useful Index|Alex Vale|June Rivers|Small Hours|Sunday Studio|A Little Better|Sunday Club|Jules Hart|Example Lane|unlisted\.test/);
    const clear = applyTemplateStarter(id, createBlankProfile(), { coverImageUrl: '' });
    assert.equal(clear.themeConfig.coverImageUrl, definition.coverImageField ? '' : undefined);
    assert.equal(starter.displayName, 'My own name');
  }
});

test('restyling preserves latest content, account data and explicit cleared covers', () => {
  const source = { ...createBlankProfile('owned'), displayName: 'Actual Person', bio: 'Latest words', avatarUrl: 'https://owner.test/avatar.webp',
    themeConfig: { coverImageUrl: '', bgImageUrl: 'https://owner.test/bg.webp', bgStyle: 'image', bgPosition: '25% 60%' },
    blocks: [{ id: 'actual-id', type: 'link', title: 'Actual destination', destinationUrl: 'https://owner.test/work', isActive: true, sortOrder: 7 }] };
  const original = JSON.stringify(source);
  for (const id of IDS) {
    const next = restyleWithTemplate(id, source);
    assert.equal(next.themeConfig.composition, `${id}:v2`);
    assert.equal(JSON.stringify(next.blocks), JSON.stringify(source.blocks));
    for (const key of ['displayName', 'bio', 'avatarUrl', 'username', 'id', 'planStatus']) assert.equal(next[key], source[key]);
    for (const key of ['coverImageUrl', 'bgImageUrl', 'bgStyle', 'bgPosition']) assert.equal(next.themeConfig[key], source.themeConfig[key]);
    assert.doesNotMatch(JSON.stringify(next), /\/showcase\//);
  }
  assert.equal(JSON.stringify(source), original);
});

test('previews use separate image roles and remain outside starters', () => {
  for (const id of IDS) {
    const preview = buildTemplatePreview(id);
    const roles = [preview.avatarUrl, preview.themeConfig.coverImageUrl, ...preview.blocks.map(block => block.thumbnailUrl)].filter(Boolean);
    assert.ok(roles.length >= 2, `${id} preview shows imagery`);
    assert.equal(new Set(roles).size, roles.length, `${id} does not reuse one image for several roles`);
    assert.ok(roles.every(url => /^\/showcase\/(premium|original-v2)\//.test(url)));
  }
});

test('preview demonstration content never carries ordinal text that the design already supplies', () => {
  for (const id of IDS) {
    for (const block of buildTemplatePreview(id).blocks) assert.doesNotMatch(block.title || '', /^\d{1,2}\s*\/\s/);
  }
});
