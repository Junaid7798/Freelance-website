const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const React = require('react');
const { loadTs } = require('./helpers.cjs');

const globals = { structuredClone, crypto };
const { TEMPLATES } = loadTs('src/lib/templates/catalog.ts');
const { getTemplateDefinition, applyTemplateStarter, restyleWithTemplate, buildTemplatePreview } = loadTs('src/lib/templates/model.ts', { __globals: globals });
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: globals });
const { recommendedPalettes, recommendedFontPairs, currentTemplate } = loadTs('src/lib/studio/quickStyle.ts', { __globals: globals });
const { themeContrastWarnings } = loadTs('src/lib/studio/contrast.ts');
const { TEMPLATE_PREVIEWS } = loadTs('src/lib/templates/previewContent.ts');

function elements(tree, predicate) {
  if (!tree || typeof tree !== 'object') return [];
  return [...(predicate(tree) ? [tree] : []), ...React.Children.toArray(tree.props?.children).flatMap(child => elements(child, predicate))];
}

test('every template opts into its authored family without adding demonstration content to starters', () => {
  const families = { canvas: 'portfolio', persona: 'portrait', journal: 'publication', frame: 'portfolio', sound: 'media', motion: 'media',
    corner: 'hospitality', practice: 'professional', market: 'commerce', relay: 'media', gather: 'poster', learn: 'publication',
    index: 'publication', press: 'publication', table: 'hospitality', club: 'poster', resume: 'professional', launch: 'commerce' };
  for (const [id, family] of Object.entries(families)) {
    const definition = getTemplateDefinition(id);
    assert.equal(definition.themeConfig.presentation, family);
    const starter = applyTemplateStarter(id, createBlankProfile(), { displayName: 'My own identity' });
    assert.equal(starter.themeConfig.presentation, family);
    assert.doesNotMatch(JSON.stringify(starter), /\/showcase\/|Mika Park|Noa Ellis|Sol Sessions|The Little Table|Jules Hart|Between places|\$18|2027-04-16/);
    assert.equal(starter.themeConfig.coverImageUrl, undefined);
  }
});

test('all fixtures assign distinct avatar, cover and content images explicitly', () => {
  const allImages = new Set();
  for (const { id } of TEMPLATES) {
    const preview = buildTemplatePreview(id);
    const images = [preview.avatarUrl, preview.themeConfig.coverImageUrl, ...preview.blocks.map(block => block.thumbnailUrl)].filter(Boolean);
    assert.equal(new Set(images).size, images.length);
    assert.ok(images.length >= 2);
    assert.ok(images.every(image => /^\/showcase\/(premium|original-v2)\//.test(image)));
    for (const image of images) {
      assert.equal(allImages.has(image), false, `${id} must not reuse another template’s image`);
      allImages.add(image);
    }
    const keys = getTemplateDefinition(id).starterBlocks.map(block => block.key);
    assert.ok(Object.keys(TEMPLATE_PREVIEWS[id].blocks || {}).every(key => keys.includes(key)), `${id} has an unused preview override`);
  }
  assert.equal(buildTemplatePreview('persona').blocks.some(block => block.type === 'lead_capture'), false);
});

test('every template has three distinct coordinated palettes and font pairings with isolated patches', () => {
  const secondaryPalettes = new Set();
  for (const { id } of TEMPLATES) {
    const palettes = recommendedPalettes(id);
    const pairs = recommendedFontPairs(id);
    assert.equal(new Set(palettes.map(choice => JSON.stringify(choice.patch))).size, 3);
    assert.equal(new Set(pairs.map(choice => JSON.stringify(choice.patch))).size, 3);
    secondaryPalettes.add(JSON.stringify(palettes[1].patch));
    for (const { patch } of palettes) {
      assert.ok(Object.keys(patch).every(key => key.endsWith('Color')));
      assert.deepEqual(Array.from(themeContrastWarnings({ ...getTemplateDefinition(id).themeConfig, ...patch })), [], `${id} palette must have readable title, body and links`);
    }
    for (const { patch } of pairs) assert.deepEqual(Object.keys(patch).sort(), ['fontFamily', 'titleFontFamily']);
  }
  assert.equal(secondaryPalettes.size, TEMPLATES.length);
});

test('Motion setup accepts video URLs and keeps unsupported destinations as ordinary links', () => {
  const input = mediaUrl => ({ blockValues: { showreel: { mediaUrl } } });
  const video = applyTemplateStarter('motion', createBlankProfile(), input('https://youtu.be/AbCdEf12345'));
  assert.equal(video.blocks[0].type, 'media_embed');
  assert.equal(video.blocks[0].metadata.embedType, 'youtube');
  assert.equal(video.blocks[0].isActive, true);
  const other = applyTemplateStarter('motion', createBlankProfile(), input('https://creator.test/film'));
  assert.equal(other.blocks[0].type, 'link');
  assert.equal(other.blocks[0].destinationUrl, 'https://creator.test/film');
  assert.equal(other.blocks[0].isActive, true);
  assert.equal(other.blocks[0].metadata?.embedId, undefined);
});

test('a legacy template remains its original design until an explicit restyle', () => {
  const theme = { ...getTemplateDefinition('persona').themeConfig };
  delete theme.presentation;
  assert.equal(currentTemplate(theme).previousDesign, true);
  const profile = { ...createBlankProfile(), themeConfig: theme };
  const original = JSON.stringify(profile);
  const restyled = restyleWithTemplate('persona', profile);
  assert.equal(currentTemplate(restyled.themeConfig).previousDesign, false);
  assert.equal(JSON.stringify(profile), original);
  const { TemplateRestylePanel } = loadTs('src/components/studio/TemplateRestylePanel.tsx', { __globals: globals });
  const tree = TemplateRestylePanel({ profile, tryingTemplateId: null, onTryTemplate() {} });
  assert.ok(elements(tree, node => node.type === 'strong' && String(node.props.children).includes('Original design')).length);
  assert.equal(elements(tree, node => node.type === 'strong' && String(node.props.children).includes('Previous design')).length, 0, 'no internal jargon in the title');
  assert.ok(elements(tree, node => node.type === 'span' && node.props.children === 'Try updated design').length);
});
