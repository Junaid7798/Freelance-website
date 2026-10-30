const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { getTemplateDefinition, applyTemplateStarter, restyleWithTemplate, buildTemplatePreview } = loadTs('src/lib/templates/model.ts');
const { resolveComposition } = loadTs('src/lib/templates/composition.ts');
const { createBlankProfile } = loadTs('src/lib/studio/model.ts');
const { recommendedPalettes, recommendedFontPairs, currentTemplate } = loadTs('src/lib/studio/quickStyle.ts');
const { resetThemeSection } = loadTs('src/lib/studio/themeReset.ts');
const { themeContrastWarnings } = loadTs('src/lib/studio/contrast.ts');
const { LEGACY_TEMPLATE_THEMES } = loadTs('src/lib/templates/legacyThemes.ts');
const IDS = ['persona', 'market', 'gather', 'resume', 'canvas', 'motion', 'press'];

test('the later batches register explicit new families without silently upgrading old themes', () => {
  const families = { persona: 'portrait', market: 'commerce', gather: 'poster', resume: 'professional', canvas: 'portfolio', motion: 'media', press: 'publication' };
  for (const id of IDS) {
    assert.equal(resolveComposition(`${id}:v2`)?.presentation, families[id]);
    assert.equal(getTemplateDefinition(id).themeConfig.composition, `${id}:v2`);
    assert.equal(getTemplateDefinition(id, 'legacy').themeConfig.composition, undefined);
    assert.equal(currentTemplate(LEGACY_TEMPLATE_THEMES[id]).previousDesign, true);
    assert.equal(currentTemplate(getTemplateDefinition(id).themeConfig).previousDesign, false);
  }
  assert.equal(resolveComposition('corner:v2')?.presentation, 'hospitality');
});

test('new defaults and three curated choices are readable and isolated from creator imagery/layout', () => {
  const fonts = { persona: 'instrument-serif', market: 'space-grotesk', gather: 'big-shoulders', resume: 'fraunces', canvas: 'dm-serif', motion: 'outfit', press: 'playfair' };
  for (const id of IDS) {
    const theme = getTemplateDefinition(id).themeConfig;
    assert.equal(theme.titleFontFamily, fonts[id]);
    assert.equal(recommendedPalettes(id, theme).length, 3);
    assert.equal(recommendedFontPairs(id, theme).length, 3);
    for (const { patch } of recommendedPalettes(id, theme)) {
      assert.deepEqual(Array.from(themeContrastWarnings({ ...theme, ...patch })), [], id);
      assert.ok(Object.keys(patch).every(key => key.endsWith('Color')));
    }
    for (const { patch } of recommendedFontPairs(id, theme)) assert.deepEqual(Object.keys(patch).sort(), ['fontFamily', 'titleFontFamily']);
    const changed = { ...theme, titleColor: '#123456', coverImageUrl: '', bgImageUrl: 'https://owner.test/own.webp' };
    const reset = resetThemeSection(changed, ['titleColor']);
    assert.equal(reset.titleColor, theme.titleColor);
    assert.equal(reset.composition, `${id}:v2`);
    assert.equal(reset.coverImageUrl, '');
    assert.equal(reset.bgImageUrl, changed.bgImageUrl);
    assert.equal(recommendedPalettes(id, LEGACY_TEMPLATE_THEMES[id])[0].patch.titleColor, LEGACY_TEMPLATE_THEMES[id].titleColor);
  }
});

test('every new starter accepts only declared user images and never imports demonstration data', () => {
  for (const id of IDS) {
    const definition = getTemplateDefinition(id);
    const fields = definition.quickStartFields.filter(field => field.type === 'image');
    assert.ok(fields.length, `${id} declares a useful owner image`);
    const field = fields[0];
    const key = field.blockKey || field.key;
    const input = { displayName: 'My own name', coverImageUrl: 'https://owner.test/cover.webp', blockValues: {
      [key]: { thumbnailUrl: 'https://owner.test/work.webp' }, unlisted: { thumbnailUrl: 'https://unlisted.test/example.webp' },
    } };
    const starter = applyTemplateStarter(id, createBlankProfile('own-page'), input);
    assert.equal(starter.themeConfig.composition, `${id}:v2`);
    assert.ok(starter.blocks.some(block => block.thumbnailUrl === input.blockValues[key].thumbnailUrl && !block.isActive));
    assert.equal(starter.themeConfig.coverImageUrl, definition.coverImageField ? input.coverImageUrl : undefined);
    assert.doesNotMatch(JSON.stringify(starter), /\/showcase\/|Mika Park|Good Form|Morgan Avery|2027-05-21|Example Lane|unlisted\.test/);
    const clear = applyTemplateStarter(id, createBlankProfile(), { coverImageUrl: '' });
    assert.equal(clear.themeConfig.coverImageUrl, definition.coverImageField ? '' : undefined);
  }
});

test('restyling all new families preserves latest content, account data and explicit cleared covers', () => {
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

test('new demonstration images have explicit roles and versioned paths outside starters', () => {
  const expected = {
    persona: profile => profile.themeConfig.coverImageUrl === '/showcase/original-v2/persona-portrait-v2.webp',
    market: profile => profile.blocks.some(block => block.thumbnailUrl === '/showcase/original-v2/market-product-v2.webp'),
    gather: profile => profile.themeConfig.coverImageUrl === '/showcase/original-v2/gather-cover-v2.webp',
    resume: profile => profile.avatarUrl === '/showcase/original-v2/resume-portrait-v2.webp',
  };
  for (const id of Object.keys(expected)) assert.equal(expected[id](buildTemplatePreview(id)), true, id);
});
