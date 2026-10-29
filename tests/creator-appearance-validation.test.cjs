const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const cases = require('./fixtures/builder-appearance-cases.json');

const { validateProfile } = loadTs('src/lib/validation/profile.ts');
const { validatePageLayout } = loadTs('src/lib/validation/pageLayout.ts');
const { validateCreatorAppearance } = loadTs('src/lib/validation/creatorAppearance.ts');
const plain = value => JSON.parse(JSON.stringify(value));
const empty = () => ({ version: 1, blocks: [], sections: [], presets: [] });
const withAppearance = (appearance, layoutPatch = {}) => {
  const profile = plain(cases.profile);
  profile.pageLayout = { ...profile.pageLayout, ...layoutPatch, appearance };
  return profile;
};

test('every shared valid case survives validateProfile exactly and leaves the rest of the layout alone', () => {
  for (const item of cases.valid) {
    const input = withAppearance(plain(item.appearance));
    const before = JSON.stringify(input);
    const result = validateProfile(input);
    assert.deepEqual(plain(result.pageLayout.appearance), item.appearance, item.name);
    assert.equal(JSON.stringify(input), before, `${item.name} does not mutate its input`);
    assert.notEqual(result.pageLayout.appearance, input.pageLayout.appearance, 'the result is a clean copy');
    assert.deepEqual(plain({ ...result.pageLayout, appearance: undefined }), plain({ ...validateProfile(plain(cases.profile)).pageLayout, appearance: undefined }));
  }
});

test('every shared invalid case is rejected by validateProfile, never repaired', () => {
  for (const item of cases.invalid) {
    assert.throws(() => validateProfile(withAppearance(plain(item.appearance))), undefined, item.name);
  }
});

test('a profile without appearance validates exactly as before and gains no appearance key', () => {
  const result = validateProfile(plain(cases.profile));
  assert.equal(Object.hasOwn(result.pageLayout, 'appearance'), false);
});

test('only a version 2 layout may carry appearance', () => {
  const v1 = plain(cases.profile);
  v1.pageLayout = { version: 1, enabled: true, sections: v1.pageLayout.sections, appearance: empty() };
  assert.throws(() => validateProfile(v1), /layout version/);
  assert.equal(validatePageLayout(v1.pageLayout), undefined);
  assert.ok(validatePageLayout({ ...v1.pageLayout, appearance: undefined, version: 1 }) === undefined, 'even an undefined appearance key is not a clean v1 layout');
  delete v1.pageLayout.appearance;
  assert.equal(validateProfile(v1).pageLayout.version, 1);
  const future = withAppearance(empty(), { version: 3 });
  assert.throws(() => validateProfile(future), /newer layout/);
});

test('a dormant (disabled) version 2 layout keeps its appearance', () => {
  const appearance = { version: 1, blocks: [{ blockId: 'one', style: { surface: 'card', fill: '#112233' } }], sections: [{ sectionId: 'second', style: { divider: 'top' } }], presets: [] };
  const result = validateProfile(withAppearance(appearance, { enabled: false }));
  assert.equal(result.pageLayout.enabled, false);
  assert.deepEqual(plain(result.pageLayout.appearance), appearance);
});

test('limits: sixty styled blocks, twelve styled sections and eight presets are the maximum', () => {
  const blocks = Array.from({ length: 61 }, (_, index) => ({ blockId: `b${index}`, style: {} }));
  const sections = Array.from({ length: 13 }, (_, index) => ({ sectionId: `s${index}`, style: {} }));
  const presets = Array.from({ length: 9 }, (_, index) => ({ id: `p${index}`, name: `Preset ${index}`, style: {} }));
  assert.ok(validateCreatorAppearance({ ...empty(), blocks: blocks.slice(0, 60) }));
  assert.equal(validateCreatorAppearance({ ...empty(), blocks }), undefined);
  assert.ok(validateCreatorAppearance({ ...empty(), sections: sections.slice(0, 12) }));
  assert.equal(validateCreatorAppearance({ ...empty(), sections }), undefined);
  assert.ok(validateCreatorAppearance({ ...empty(), presets: presets.slice(0, 8) }));
  assert.equal(validateCreatorAppearance({ ...empty(), presets }), undefined);

  const profile = plain(cases.profile);
  profile.blocks = Array.from({ length: 60 }, (_, index) => ({ id: `b${index}`, type: 'link', title: `B${index}`, metadata: { section: 'first' } }));
  profile.pageLayout.appearance = { ...empty(), blocks: blocks.slice(0, 60), presets: presets.slice(0, 8) };
  assert.equal(validateProfile(profile).pageLayout.appearance.blocks.length, 60);
});

test('a block is referenced by exact identifier, including one hundred UTF-16 units that the canvas pattern would refuse', () => {
  const id = '😀'.repeat(50);
  const profile = plain(cases.profile);
  profile.blocks[0].id = id;
  profile.pageLayout.appearance = { ...empty(), blocks: [{ blockId: id, style: { padding: 'm' } }] };
  assert.equal(validateProfile(profile).pageLayout.appearance.blocks[0].blockId, id);
  profile.pageLayout.appearance.blocks[0].blockId = '😀'.repeat(49);
  assert.throws(() => validateProfile(profile));
  const other = plain(cases.profile);
  other.blocks[0].id = 'with space and ünïcode';
  other.pageLayout.appearance = { ...empty(), blocks: [{ blockId: 'with space and ünïcode', style: {} }] };
  assert.equal(validateProfile(other).pageLayout.appearance.blocks.length, 1);
});

test('a style cannot smuggle keys, prototypes or injection through values', () => {
  const hostile = JSON.parse('{"version":1,"blocks":[{"blockId":"one","style":{"__proto__":{"surface":"card"}}}],"sections":[],"presets":[]}');
  assert.equal(validateCreatorAppearance(hostile), undefined);
  for (const key of ['constructor', 'toString', 'hasOwnProperty', 'prototype']) {
    assert.equal(validateCreatorAppearance({ ...empty(), blocks: [{ blockId: 'one', style: { [key]: 'card' } }] }), undefined, key);
  }
  for (const value of ['red;}x{', 'url(javascript:alert(1))', 'expression(alert(1))', '#aabbcc;color:red', '#aabbcc"', "#aabbcc'", '</style>', 'ink;', 'var(--x)', '#AABBCC', '#aabbc', '#aabbccd', 'rgb(0,0,0)', 'transparent', 'inherit']) {
    for (const key of ['fill', 'ink', 'border']) {
      assert.equal(validateCreatorAppearance({ ...empty(), blocks: [{ blockId: 'one', style: { [key]: value } }] }), undefined, `${key}: ${value}`);
    }
    assert.equal(validateCreatorAppearance({ ...empty(), sections: [{ sectionId: 'first', style: { fill: value } }] }), undefined, `section fill: ${value}`);
  }
  assert.equal(validateCreatorAppearance(empty()).presets.length, 0);
});

test('preset names follow the section-name rule: jsonb safe, trimmed and at most forty UTF-16 units', () => {
  const preset = name => ({ ...empty(), presets: [{ id: 'quiet', name, style: {} }] });
  assert.ok(validateCreatorAppearance(preset('Quiet card')));
  assert.ok(validateCreatorAppearance(preset('😀'.repeat(20))));
  assert.equal(validateCreatorAppearance(preset('😀'.repeat(21))), undefined);
  for (const name of ['', ' x', 'x ', ' x', 'x﻿', ' x', 'bad\u0000name', 'lone\ud800surrogate', 'lone\udc00surrogate']) {
    assert.equal(validateCreatorAppearance(preset(name)), undefined, JSON.stringify(name));
  }
  assert.ok(validateCreatorAppearance(preset('​x​')), 'zero-width spaces are not trimmed by JavaScript or by the SQL rule');
});

test('empty style objects are preserved consistently, and keys are never reordered or dropped', () => {
  const input = { version: 1, blocks: [{ blockId: 'one', style: {} }], sections: [{ sectionId: 'first', style: {} }], header: {}, presets: [{ id: 'a', name: 'A', style: {} }] };
  assert.deepEqual(plain(validateCreatorAppearance(input)), input);
});
