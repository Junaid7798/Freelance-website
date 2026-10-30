const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const { loadTs } = require('./helpers.cjs');

const globals = { crypto, structuredClone };
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: globals });
const { TEMPLATES, getTemplateMetadata, templateStudioHref } = loadTs('src/lib/templates/catalog.ts');
const { getTemplateDefinition, buildTemplatePreview, applyTemplateStarter, restyleWithTemplate } = loadTs('src/lib/templates/model.ts', { __globals: globals });
const { validateProfile } = loadTs('src/lib/validation/profile.ts');
const plain = value => JSON.parse(JSON.stringify(value));

test('the lightweight catalog allowlists all purpose templates and eight featured starting points', () => {
  assert.deepEqual(plain(TEMPLATES.map(item => item.id)), ['canvas', 'persona', 'journal', 'frame', 'sound', 'motion', 'corner', 'practice', 'market', 'shelf', 'ledger', 'relay', 'gather', 'learn', 'index', 'press', 'table', 'club', 'resume', 'launch']);
  assert.equal(TEMPLATES.filter(item => item.featured).length, 8);
  for (const template of TEMPLATES) {
    assert.equal(getTemplateMetadata(template.id), template);
    assert.equal(template.thumbnail, `/templates/${template.id}.webp`);
    assert.equal(templateStudioHref(template.id), `/studio?new=1&template=${template.id}`);
    assert.ok(['creators', 'artists', 'businesses'].includes(template.category));
    assert.ok(template.purpose && template.description && template.color);
    assert.ok(template.professions.length && template.styles.length);
  }
  for (const value of [undefined, null, {}, 'Canvas', 'stack', '__proto__', 'canvas&admin=true']) assert.equal(getTemplateMetadata(value), undefined);
  assert.throws(() => templateStudioHref('unknown'), /available templates/);
  assert.doesNotMatch(fs.readFileSync('src/lib/templates/catalog.ts', 'utf8'), /^import /m);
});

test('every authored definition has stable keys, useful setup fields, and its own normalized theme', () => {
  const archetypes = ['bento', 'bento', 'editorial', 'editorial', 'sonic', 'sonic', 'local', 'local', 'bento', 'bento', 'bento', 'sonic', 'local', 'editorial', 'bento', 'editorial', 'local', 'bento', 'editorial', 'bento'];
  const colors = new Set();
  TEMPLATES.forEach(({ id }, index) => {
    const definition = getTemplateDefinition(id);
    assert.equal(definition.archetypeId, archetypes[index]);
    assert.equal(definition.themeConfig.themePresetId, `template-${id}`);
    assert.equal(definition.themeConfig.bgImageUrl, undefined);
    assert.equal(definition.themeConfig.logoUrl, undefined);
    colors.add(definition.themeConfig.bgColor);
    const keys = definition.starterBlocks.map(block => block.key);
    assert.equal(new Set(keys).size, keys.length);
    definition.starterBlocks.forEach((block, blockIndex) => assert.equal(block.sortOrder, blockIndex));
    if (id === 'shelf' || id === 'ledger') assert.equal(definition.quickStartFields.length, 0);
    else assert.ok(definition.quickStartFields.length > 0 && definition.quickStartFields.filter(field => !field.optional).length <= 3);
    for (const field of definition.quickStartFields) assert.ok(keys.includes(field.blockKey || field.key) && field.label);
    definition.themeConfig.bgColor = '#000000';
    if (definition.starterBlocks.length) {
      definition.starterBlocks[0].title = 'Mutated';
      assert.notEqual(getTemplateDefinition(id).starterBlocks[0].title, 'Mutated');
    }
    assert.notEqual(getTemplateDefinition(id).themeConfig.bgColor, '#000000');
  });
  assert.equal(colors.size, TEMPLATES.length);
  assert.throws(() => getTemplateDefinition('unknown'), /available templates/);
});

test('all template previews validate, use real local assets, and have stable isolated block ids', () => {
  const names = new Set();
  for (const { id } of TEMPLATES) {
    const preview = buildTemplatePreview(id);
    assert.equal(validateProfile(preview).archetypeId, preview.archetypeId);
    names.add(preview.displayName);
    for (const asset of [preview.avatarUrl, preview.themeConfig.coverImageUrl, preview.themeConfig.bgImageUrl, ...preview.blocks.map(block => block.thumbnailUrl)].filter(Boolean)) {
      assert.match(asset, /^\/showcase\//);
      assert.equal(fs.existsSync(`public${asset}`), true);
    }
    assert.deepEqual(plain(preview.blocks.map(block => block.id)), plain(buildTemplatePreview(id).blocks.map(block => block.id)));
    preview.blocks[0].title = 'Changed preview';
    assert.notEqual(buildTemplatePreview(id).blocks[0].title, 'Changed preview');
  }
  assert.equal(names.size, TEMPLATES.length);
});

test('every saved starter strips all preview identity and operational data and uses fresh UUIDs', () => {
  for (const { id } of TEMPLATES) {
    const source = createBlankProfile('my-handle');
    const before = plain(source);
    const first = applyTemplateStarter(id, source);
    const second = applyTemplateStarter(id, source);
    assert.deepEqual(plain(source), before);
    assert.equal(first.id, source.id);
    assert.equal(first.username, 'my-handle');
    assert.equal(first.displayName, '');
    assert.equal(first.bio, '');
    assert.equal(first.avatarUrl, '');
    assert.equal(first.themeConfig.bgImageUrl, undefined);
    assert.equal(first.themeConfig.coverImageUrl, ['shelf', 'ledger'].includes(id) ? '' : undefined);
    assert.ok(first.blocks.length <= 15);
    assert.ok(first.blocks.filter(block => block.type === 'lead_capture').length <= 1);
    assert.doesNotMatch(JSON.stringify(first), /example\.com|\/showcase\/|Example Lane|447700900123|Ari Lane|Noa Ellis|Sol Sessions|Sunday Studio|2027-04-16/);
    first.blocks.forEach((block, index) => {
      assert.match(block.id, /^[a-f0-9-]{36}$/);
      assert.notEqual(block.id, second.blocks[index].id);
      assert.equal(block.isActive, block.type === 'lead_capture');
      for (const key of ['destinationUrl', 'deepLinkUrl', 'thumbnailUrl', 'scheduleStart', 'scheduleEnd']) assert.equal(block[key], undefined);
      for (const key of ['operatingHours', 'address', 'phone', 'date', 'venue', 'city', 'audioUrl', 'embedId']) assert.equal(block.metadata?.[key], undefined);
    });
  }
});

test('setup uses stable keys, validates user content, and preserves account settings and prefilled handles', () => {
  const source = { ...createBlankProfile('prefilled'), planStatus: 'lifetime', planGrant: 'paid', customDomain: 'creator.test', timezone: 'Asia/Kolkata', isVerified: true };
  const next = applyTemplateStarter('canvas', source, {
    displayName: '  My studio ', bio: ' My own words. ', avatarUrl: '/api/assets/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    linkUrls: { 'selected-work': ' https://creator.test/work ', 'studio-notes': 'javascript:alert(1)', 'work-together': 'https://user:password@creator.test' },
  });
  assert.equal(next.username, 'prefilled');
  assert.equal(next.displayName, 'My studio');
  assert.equal(next.bio, 'My own words.');
  assert.equal(next.avatarUrl, '/api/assets/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
  assert.equal(next.blocks[0].destinationUrl, 'https://creator.test/work');
  assert.equal(next.blocks[0].isActive, true);
  assert.equal(next.blocks[1].isActive, false);
  assert.equal(next.blocks[2].isActive, false);
  for (const key of ['id', 'planStatus', 'planGrant', 'customDomain', 'timezone', 'isVerified']) assert.equal(next[key], source[key]);
  assert.equal(applyTemplateStarter('canvas', source, { username: '@Changed-Handle' }).username, 'changed-handle');
  assert.throws(() => applyTemplateStarter('canvas', source, { username: 'studio' }), /valid handle/);
  assert.throws(() => applyTemplateStarter('canvas', source, { avatarUrl: 'javascript:alert(1)' }), /http or https/);
});

test('configuration URLs cannot activate unconfigured audio, dates, hours, embeds, or phone blocks', () => {
  for (const { id } of TEMPLATES) {
    const definition = getTemplateDefinition(id);
    const linkUrls = Object.fromEntries(definition.starterBlocks.map(block => [block.key, 'https://creator.test/real']));
    const profile = applyTemplateStarter(id, createBlankProfile(), { linkUrls });
    for (const block of profile.blocks.filter(block => ['audio_track', 'tour_date', 'store_hours', 'media_embed', 'whatsapp_chat'].includes(block.type))) {
      assert.equal(block.isActive, false);
      if (block.type !== 'tour_date') assert.equal(block.destinationUrl, undefined);
    }
  }
});

test('starter application refuses existing identity and content', () => {
  const blank = createBlankProfile();
  for (const populated of [{ displayName: 'Creator' }, { bio: 'My bio' }, { avatarUrl: 'https://creator.test/avatar.jpg' },
    { socials: [{ platform: 'instagram', url: 'https://instagram.com/creator' }] }, { blocks: buildTemplatePreview('canvas').blocks }]) {
    assert.throws(() => applyTemplateStarter('frame', { ...blank, ...populated }), /fresh draft/);
  }
});

test('restyling preserves every content and account field, uploaded images, and badge preferences', () => {
  const original = { ...buildTemplatePreview('sound'), id: 'real-owner', username: 'real-owner', planStatus: 'pro', isVerified: true,
    seoConfig: { metaTitle: 'My search title' }, pixelConfig: { ga4MeasurementId: 'G-ABCD1234' }, customDomain: 'my.site',
    themeConfig: { ...buildTemplatePreview('sound').themeConfig, badgeEnabled: false, showVerifiedBadge: false,
      logoUrl: '/api/assets/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', bgImageUrl: '/api/assets/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' } };
  const before = plain(original);
  for (const { id } of TEMPLATES) {
    const restyled = restyleWithTemplate(id, original);
    const { archetypeId, themeConfig, ...content } = restyled;
    const { archetypeId: oldArchetype, themeConfig: oldTheme, ...originalContent } = original;
    assert.deepEqual(plain(content), plain(originalContent));
    assert.equal(archetypeId, getTemplateDefinition(id).archetypeId);
    assert.equal(themeConfig.themePresetId, `template-${id}`);
    for (const key of ['badgeEnabled', 'showVerifiedBadge', 'logoUrl', 'bgImageUrl']) assert.equal(themeConfig[key], oldTheme[key]);
    assert.ok(oldArchetype);
    assert.deepEqual(plain(original), before);
  }
  const noPreferences = { ...original, themeConfig: {} };
  const restyled = restyleWithTemplate('frame', noPreferences);
  assert.equal(restyled.themeConfig.badgeEnabled, undefined);
  assert.equal(restyled.themeConfig.showVerifiedBadge, undefined);
  assert.equal(restyled.themeConfig.bgImageUrl, undefined);
});
