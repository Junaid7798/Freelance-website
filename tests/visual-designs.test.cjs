const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const { loadTs } = require('./helpers.cjs');

const globals = { crypto, structuredClone };
const { validateTheme } = loadTs('src/lib/validation/theme.ts');
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: globals });
const { TEMPLATES } = loadTs('src/lib/templates/catalog.ts');
const registry = loadTs('src/lib/visualDesigns/registry.ts');
const definitions = loadTs('src/lib/visualDesigns/definitions.ts');
const selection = loadTs('src/lib/visualDesigns/selection.ts');
const { restyleWithVisualDesign } = loadTs('src/lib/visualDesigns/restyle.ts');
const { applyVisualDesignStarter } = loadTs('src/lib/visualDesigns/starter.ts', { __globals: globals });
const { resolveProfileCover } = loadTs('src/components/profile/presentation.ts');
const plain = value => JSON.parse(JSON.stringify(value));
const ids = ['signal:v1', 'relief:v1', 'mallow:v1', 'lens:v1'];

test('theme validation retains safe design references and the explicit effects preference', () => {
  assert.equal(validateTheme({ designRevision: 'signal:v1', reduceEffects: false }).designRevision, 'signal:v1');
  assert.equal(validateTheme({ designRevision: 'future-style:v23', reduceEffects: false }).designRevision, 'future-style:v23');
  assert.equal(validateTheme({ designRevision: 'bad value:v1' }).designRevision, undefined);
  assert.equal(validateTheme({ reduceEffects: false }).reduceEffects, false);
  assert.equal(validateTheme({ reduceEffects: 'false' }).reduceEffects, undefined);
  assert.equal(registry.resolveVisualDesign('future-style:v23'), undefined);
  assert.equal(registry.resolveVisualDesign('signal:v1').family, 'Neo-Brutalism');
});

test('lightweight registry has four ready styles without importing recipes, templates, or fixtures', () => {
  assert.deepEqual(plain(registry.VISUAL_DESIGNS.map(item => item.id)), ids);
  const registrySource = fs.readFileSync('src/lib/visualDesigns/registry.ts', 'utf8');
  const selectionSource = fs.readFileSync('src/lib/visualDesigns/selection.ts', 'utf8');
  assert.doesNotMatch(registrySource, /definitions|templates\/model|previewContent|starterBlocks/);
  assert.doesNotMatch(selectionSource, /templates\/catalog|templates\/model|visualDesigns\/definitions/);
  for (const design of registry.VISUAL_DESIGNS) {
    assert.equal(design.layouts.length, 2);
    assert.equal(design.defaultLayout, design.layouts[0]);
    assert.match(design.family, /Neo-Brutalism|Neumorphism|Claymorphism|Liquid-inspired glass/);
  }
  for (const design of definitions.VISUAL_DESIGN_DEFINITIONS) {
    assert.equal(design.palettes.length, 3);
    assert.equal(design.fontPairs.length, 3);
    assert.equal(new Set(design.fontPairs.map(pair => `${pair.title}/${pair.body}`)).size, 3);
  }
  assert.deepEqual(plain(definitions.VISUAL_DESIGN_DEFINITIONS.map(({ defaults }) => defaults)), [
    { buttonShape: 'square', profileLayout: 'left-aligned', avatarShape: 'square', headerLayout: 'classic' },
    { buttonShape: 'rounded', profileLayout: 'centered', avatarShape: 'circle', headerLayout: 'classic' },
    { buttonShape: 'rounded', profileLayout: 'left-aligned', avatarShape: 'rounded', headerLayout: 'classic' },
    { buttonShape: 'pill', profileLayout: 'left-aligned', avatarShape: 'circle', headerLayout: 'classic' },
  ]);
  assert.equal(definitions.getVisualDesignDefinition('signal:v1').name, 'Signal');
});

test('selection requires explicit new intent, blank wins, and unknown revisions surface an error', () => {
  assert.deepEqual(plain(selection.getVisualDesignSelection('template=persona')), { kind: 'none' });
  assert.deepEqual(plain(selection.getVisualDesignSelection('new=1&design=signal:v1&purpose=persona&layout=grid&blank=1')), { kind: 'blank' });
  assert.equal(selection.getVisualDesignSelection('new=1&design=signal:v1&purpose=persona&layout=grid').kind, 'design');
  assert.equal(selection.getVisualDesignSelection('new=1&design=signal:v1&purpose=persona&layout=directory').layout, 'grid');
  assert.equal(selection.getVisualDesignSelection('new=1&design=signal:v1').kind, 'invalid');
  assert.equal(selection.getVisualDesignSelection('new=1&design=future:v1&purpose=persona').kind, 'invalid');
  assert.equal(selection.getVisualDesignSelection('new=1&handle=my-page&design=signal:v1&purpose=persona').kind, 'none');
  assert.deepEqual(plain(selection.getVisualDesignSelection('new=1&blank=1&handle=my-page&design=signal:v1&purpose=persona')), { kind: 'blank' });
  assert.equal(selection.visualDesignStudioHref('signal:v1', 'persona', 'grid'), '/studio?design=signal%3Av1&purpose=persona&layout=grid&new=1');
  assert.throws(() => selection.visualDesignStudioHref('future:v1', 'persona'), /ready visual design/);
});

test('restyle changes only theme settings and preserves owner assets, preferences, layout choice, and content', () => {
  const blank = createBlankProfile('owner');
  const original = { ...blank, displayName: 'My page', blocks: [{ id: 'block-1', type: 'link', title: 'Mine', isActive: true, sortOrder: 0 }],
    avatarUrl: '/api/assets/avatar', themeConfig: { coverImageUrl: '', logoUrl: '/api/assets/logo', bgImageUrl: '/api/assets/background',
      bgStyle: 'image', bgPosition: 'center', bgBlur: 12, bgOverlayOpacity: 0.4, bgFromBrand: 'photo', badgeEnabled: false,
      showVerifiedBadge: true, showTitle: false, showBio: false, socialPosition: 'below', textSize: 'large', reduceEffects: false,
      composition: 'persona:v2', presentation: 'portrait', themePresetId: 'template-persona' } };
  const before = plain(original);
  const next = restyleWithVisualDesign('signal:v1', original, 'stack');
  assert.deepEqual({ ...plain(next), themeConfig: undefined }, { ...before, themeConfig: undefined });
  assert.equal(next.themeConfig.designRevision, 'signal:v1');
  assert.equal(next.themeConfig.contentLayout, 'stack');
  for (const key of ['coverImageUrl', 'logoUrl', 'bgImageUrl', 'bgStyle', 'bgPosition', 'bgBlur', 'bgFromBrand', 'bgOverlayOpacity',
    'badgeEnabled', 'showVerifiedBadge', 'showTitle', 'showBio', 'socialPosition', 'textSize', 'reduceEffects',
    'composition', 'presentation', 'themePresetId']) {
    assert.equal(next.themeConfig[key], before.themeConfig[key]);
  }
  assert.deepEqual(plain(original), before);
  const ownedCover = { ...blank, themeConfig: { ...blank.themeConfig, presentation: 'portfolio', headerLayout: 'hero', coverImageUrl: '/showcase/my-cover.webp' } };
  const coverRestyle = restyleWithVisualDesign('signal:v1', ownedCover);
  assert.deepEqual(plain(resolveProfileCover(coverRestyle)), { url: '/showcase/my-cover.webp', source: 'explicit', header: 'hero', visible: true });
  const clearedCover = restyleWithVisualDesign('signal:v1', { ...ownedCover, themeConfig: { ...ownedCover.themeConfig, coverImageUrl: '' } });
  assert.equal(clearedCover.themeConfig.coverImageUrl, '');
  assert.equal(resolveProfileCover(clearedCover).source, 'none');
  assert.equal(resolveProfileCover(clearedCover).visible, false);
  const withoutLayout = { ...original, themeConfig: { ...original.themeConfig, contentLayout: 'stack' } };
  assert.equal(restyleWithVisualDesign('signal:v1', withoutLayout).themeConfig.contentLayout, 'stack');
  const unsupportedLayout = { ...original, themeConfig: { ...original.themeConfig, bgStyle: 'gradient', bgGradient: 'linear-gradient(#111,#222)', contentLayout: 'directory' } };
  const gradientRestyle = restyleWithVisualDesign('signal:v1', unsupportedLayout);
  assert.equal(gradientRestyle.themeConfig.bgStyle, 'solid');
  assert.equal(gradientRestyle.themeConfig.bgGradient, undefined);
  assert.equal(gradientRestyle.themeConfig.contentLayout, 'grid');
  assert.equal(restyleWithVisualDesign('signal:v1', withoutLayout, 'directory').themeConfig.contentLayout, 'grid');
});

test('all purposes can start safely with each design without importing example content', () => {
  for (const { id } of TEMPLATES) for (const revision of ids) {
    const definition = registry.getVisualDesignMetadata(revision);
    const source = createBlankProfile('my-page');
    const profile = applyVisualDesignStarter(revision, id, source, { displayName: 'My own page' });
    assert.equal(profile.displayName, 'My own page');
    assert.equal(profile.themeConfig.designRevision, revision);
    assert.equal(profile.themeConfig.contentLayout, definition.defaultLayout);
    if (id === 'shelf' || id === 'ledger') assert.equal(profile.blocks.length, 0);
    else assert.ok(profile.blocks.length > 0);
    assert.doesNotMatch(JSON.stringify(profile), /example\.com|\/showcase\/|Ari Lane|Noa Ellis|Sol Sessions|Sunday Studio/);
    const unsupported = applyVisualDesignStarter(revision, id, source, {}, 'agenda');
    assert.equal(unsupported.themeConfig.contentLayout, definition.defaultLayout);
    const alternateLayout = definition.layouts[1];
    const explicit = applyVisualDesignStarter(revision, id, source, {}, alternateLayout);
    assert.equal(explicit.themeConfig.contentLayout, alternateLayout);
  }
});

test('visual starter keeps generic copy when an optional setup title is blank', () => {
  const profile = applyVisualDesignStarter('signal:v1', 'sound', createBlankProfile('my-page'), {
    blockValues: { release: { url: 'https://music.example/my-release', title: '   ' } },
  });
  const release = profile.blocks.find(block => block.id && block.title === 'Your latest release');
  assert.ok(release);
  assert.equal(release.destinationUrl, 'https://music.example/my-release');
  assert.equal(release.isActive, true);
  assert.doesNotMatch(JSON.stringify(profile), /example\.com|\/showcase\/|Sol Sessions|Small Hours/);
});

test('a new starter makes a user-provided cover visible in the selected visual system', () => {
  const profile = applyVisualDesignStarter('signal:v1', 'frame', createBlankProfile('my-page'), {
    displayName: 'My page', coverImageUrl: '/showcase/my-frame-cover.webp',
  });
  assert.equal(profile.themeConfig.coverImageUrl, '/showcase/my-frame-cover.webp');
  assert.deepEqual(plain(resolveProfileCover(profile)), { url: '/showcase/my-frame-cover.webp', source: 'explicit', header: 'hero', visible: true });
});

test('appearance section reset keeps the visual revision and effects preference; a full preset clears the revision', () => {
  const { resetThemeSection } = loadTs('src/lib/studio/themeReset.ts');
  const { resetVisualDesignSection } = loadTs('src/lib/visualDesigns/resetSection.ts');
  const theme = { designRevision: 'signal:v1', reduceEffects: false, bgColor: '#111111', themePresetId: 'flought-light' };
  const section = resetThemeSection(theme, ['bgColor', 'designRevision', 'reduceEffects']);
  assert.equal(section.designRevision, 'signal:v1');
  assert.equal(section.reduceEffects, false);
  const designSection = resetVisualDesignSection({ ...theme, bgColor: '#111111' }, ['bgColor']);
  assert.equal(designSection.designRevision, 'signal:v1');
  assert.equal(designSection.reduceEffects, false);
  assert.equal(designSection.bgColor, definitions.getVisualDesignDefinition('signal:v1').palettes[0].background);
  const { applyThemePreset, THEME_PRESETS } = loadTs('src/lib/themePresets.ts');
  const preset = applyThemePreset(theme, THEME_PRESETS[0]);
  assert.equal(preset.designRevision, undefined);
  assert.equal(preset.reduceEffects, false);
});
