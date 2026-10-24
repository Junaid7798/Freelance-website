const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');

const globals = { crypto, structuredClone };
const { FLOUGHT_LIGHT_PRESET_ID } = loadTs('src/lib/brandTheme.ts');
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: globals });
const { applyStarter, buildStarterPreview } = loadTs('src/lib/studio/starters.ts', { __globals: globals });
const { LANDING_EXAMPLES } = loadTs('src/lib/landing/catalog.ts');

function serialized(profile) {
  return JSON.stringify(profile);
}

test('blank starter stays Flought Light with no blocks', () => {
  const draft = createBlankProfile('');
  const next = applyStarter('blank', draft, { displayName: 'My page' });
  assert.equal(next.blocks.length, 0);
  assert.equal(next.themeConfig.themePresetId, FLOUGHT_LIGHT_PRESET_ID);
  assert.equal(next.displayName, 'My page');
});

test('stack and story starters set archetype, empty identity, and safe suggested blocks', () => {
  for (const key of ['stack', 'story']) {
    const example = LANDING_EXAMPLES.find(item => item.key === key);
    const draft = createBlankProfile('');
    const next = applyStarter(key, draft);
    assert.equal(next.displayName, '');
    assert.equal(next.archetypeId, example.archetypeId);
    assert.equal(next.themeConfig.themePresetId, key === 'stack' ? 'template-canvas' : 'template-frame');
    assert.equal(next.avatarUrl, '');
    assert.equal(next.bio, '');
    assert.doesNotMatch(serialized(next), /example\.com/i);
    assert.doesNotMatch(serialized(next), /Ari Lane|Noa Ellis|Sol Sessions|Sunday Studio/);
    for (const block of next.blocks) {
      if (block.type === 'link' || block.type === 'bento_card') {
        assert.equal(block.isActive, false);
        assert.equal(block.destinationUrl, undefined);
      }
    }
  }
});

test('suggested link blocks start inactive until URLs are supplied', () => {
  const draft = createBlankProfile('');
  const inactive = applyStarter('player', draft);
  assert.ok(inactive.blocks.some(block => block.type === 'link' && !block.isActive));
  const active = applyStarter('player', createBlankProfile(''), { linkUrls: { 'Live from the studio': 'https://creator.test/live' } });
  const live = active.blocks.find(block => block.title === 'Live from the studio');
  assert.equal(live?.isActive, true);
  assert.equal(live?.destinationUrl, 'https://creator.test/live');
});

test('invalid suggested URLs stay inactive', () => {
  const draft = createBlankProfile('');
  const next = applyStarter('player', draft, { linkUrls: { 'Live from the studio': 'hello', 'Between places': 'javascript:alert(1)' } });
  for (const block of next.blocks) {
    if (block.type === 'link' || block.type === 'bento_card') {
      assert.equal(block.isActive, false);
      assert.equal(block.destinationUrl, undefined);
    }
  }
});

test('starter preview block ids are stable', () => {
  const first = buildStarterPreview('stack', 'Stack');
  const second = buildStarterPreview('stack', 'Stack');
  assert.deepEqual(first.blocks.map(block => block.id), second.blocks.map(block => block.id));
});

test('applyStarter refuses profiles that already have identity or content', () => {
  const draft = createBlankProfile('');
  assert.throws(() => applyStarter('stack', { ...draft, displayName: 'Taken' }), /display name/);
  assert.throws(() => applyStarter('stack', { ...draft, blocks: [{ id: 'x', type: 'link', title: 'Link', isActive: true, sortOrder: 0 }] }), /content blocks/);
});

test('starter previews use starter labels instead of showcase names', () => {
  const preview = buildStarterPreview('stack', 'Stack');
  assert.equal(preview.displayName, 'Stack');
  assert.doesNotMatch(serialized(preview), /Ari Lane/);
  const hours = applyStarter('shop', createBlankProfile('')).blocks.find(block => block.type === 'store_hours');
  assert.equal(hours.isActive, false);
  assert.equal(hours.metadata?.operatingHours, undefined);
});
