const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { validateTheme } = loadTs('src/lib/validation/theme.ts');
const { validateBlocks } = loadTs('src/lib/validation/blocks.ts');
const { applyThemePreset, getBackgroundStyle, THEME_PRESETS } = loadTs('src/lib/themePresets.ts');
const { meshBackgroundImage, parseMeshColors, meshStops } = loadTs('src/lib/meshBackground.ts');
const { hexToHsl, hslToHex } = loadTs('src/lib/color/hsl.ts');
const { themeContrastIssues, themeContrastWarnings } = loadTs('src/lib/studio/contrast.ts');

// Results come from another vm realm, so compare plain JSON copies.
const plain = value => JSON.parse(JSON.stringify(value));
const block = metadata => validateBlocks([{ id: 'a', type: 'link', title: 'T', metadata }])[0].metadata;
const MESH_KEYS = ['bgMeshColors', 'bgMeshVariant', 'bgMeshScale', 'bgMeshIntensity', 'bgMeshMotion', 'bgMeshSeed'];

test('block layout keeps only the four known values and never adds a key', () => {
  for (const layout of ['list', 'thumbnail', 'feature', 'half']) assert.equal(block({ layout }).layout, layout);
  for (const layout of ['grid', '', 'LIST', 3, null, {}, ['list']]) assert.equal('layout' in block({ layout }), false);
  assert.equal('layout' in block({}), false);
  assert.equal('layout' in block(undefined), false);
  assert.deepEqual(plain(block({ layout: 'half', colSpan: 2, badgeText: 'New' })), { layout: 'half', colSpan: 2, badgeText: 'New' });
});

test('absent mesh fields emit no keys and a legacy theme validates exactly as before', () => {
  const legacy = { bgStyle: 'gradient', bgGradient: 'linear-gradient(135deg, #111111, #222222)', bgColor: '#111111', accentColor: '#ff0000' };
  const result = validateTheme(legacy);
  for (const key of MESH_KEYS) assert.equal(key in result, false);
  assert.equal(JSON.stringify(result), JSON.stringify(validateTheme(result)));
  assert.deepEqual(plain(Object.keys(validateTheme({}))), ['fontFamily', 'titleFontFamily', 'bgStyle', 'buttonStyle', 'buttonShape', 'profileLayout', 'avatarShape', 'socialIconStyle', 'visualEffect', 'headerLayout', 'avatarSize', 'density', 'contentWidth', 'socialPosition', 'textSize']);
});

test('bgStyle accepts mesh and still rejects unknown styles', () => {
  assert.equal(validateTheme({ bgStyle: 'mesh' }).bgStyle, 'mesh');
  assert.equal(validateTheme({ bgStyle: 'mesh' }).bgMeshColors, undefined);
  assert.throws(() => validateTheme({ bgStyle: 'aurora' }));
  assert.throws(() => validateTheme({ bgStyle: 'MESH' }));
});

test('mesh colours are 2-4 strict hex values, lowercased, otherwise dropped', () => {
  assert.equal(validateTheme({ bgMeshColors: '#AABBCC, #112233' }).bgMeshColors, '#aabbcc,#112233');
  assert.equal(validateTheme({ bgMeshColors: '#aabbcc,#112233,#445566,#778899' }).bgMeshColors, '#aabbcc,#112233,#445566,#778899');
  for (const bad of ['#aabbcc', '#aabbcc,#112233,#445566,#778899,#000000', '#abc,#def', 'red,blue', '#aabbcc,#11223', '#aabbcc,,#112233', '', 12, null, ['#aabbcc', '#112233'], 'x'.repeat(500)]) {
    assert.equal('bgMeshColors' in validateTheme({ bgMeshColors: bad }), false, String(bad));
  }
  assert.deepEqual(plain(parseMeshColors('#AABBCC,#112233')), ['#aabbcc', '#112233']);
  assert.deepEqual(plain(parseMeshColors('nope')), []);
  assert.deepEqual(plain(meshStops({ bgMeshColors: '#aabbcc,#112233' })), ['#aabbcc', '#112233']);
  assert.deepEqual(plain(meshStops({})), []);
});

test('mesh variant, motion, scale, intensity and seed validate, clamp or drop', () => {
  for (const v of ['mesh', 'blobs', 'haze']) assert.equal(validateTheme({ bgMeshVariant: v }).bgMeshVariant, v);
  for (const m of ['still', 'settle']) assert.equal(validateTheme({ bgMeshMotion: m }).bgMeshMotion, m);
  for (const bad of ['aurora', '', 1, null]) {
    assert.equal('bgMeshVariant' in validateTheme({ bgMeshVariant: bad }), false);
    assert.equal('bgMeshMotion' in validateTheme({ bgMeshMotion: bad }), false);
  }
  assert.equal(validateTheme({ bgMeshScale: 1.25 }).bgMeshScale, 1.25);
  assert.equal(validateTheme({ bgMeshScale: 0 }).bgMeshScale, 0.5);
  assert.equal(validateTheme({ bgMeshScale: 9 }).bgMeshScale, 2);
  assert.equal(validateTheme({ bgMeshIntensity: 0 }).bgMeshIntensity, 0);
  assert.equal(validateTheme({ bgMeshIntensity: 0.4 }).bgMeshIntensity, 0.4);
  assert.equal(validateTheme({ bgMeshIntensity: -3 }).bgMeshIntensity, 0);
  assert.equal(validateTheme({ bgMeshIntensity: 7 }).bgMeshIntensity, 1);
  assert.equal(validateTheme({ bgMeshSeed: 42 }).bgMeshSeed, 42);
  assert.equal(validateTheme({ bgMeshSeed: 41.6 }).bgMeshSeed, 42);
  assert.equal(validateTheme({ bgMeshSeed: -5 }).bgMeshSeed, 0);
  assert.equal(validateTheme({ bgMeshSeed: 123456 }).bgMeshSeed, 9999);
  for (const key of ['bgMeshScale', 'bgMeshIntensity', 'bgMeshSeed']) for (const bad of ['1', null, NaN, Infinity, {}]) assert.equal(key in validateTheme({ [key]: bad }), false, `${key} ${String(bad)}`);
});

test('mesh fields survive a change of bgStyle and a second validation', () => {
  const mesh = { bgStyle: 'mesh', bgMeshColors: '#112233,#445566', bgMeshVariant: 'blobs', bgMeshScale: 1.5, bgMeshIntensity: 0.5, bgMeshMotion: 'settle', bgMeshSeed: 7 };
  const solid = validateTheme({ ...mesh, bgStyle: 'solid' });
  for (const key of MESH_KEYS) assert.equal(solid[key], validateTheme(mesh)[key]);
  assert.deepEqual(plain(validateTheme(solid)), plain(solid));
});

test('mesh generator is deterministic and reacts to seed, colours and variant', () => {
  const input = { colors: ['#1d4ed8', '#0f766e', '#b45309'], variant: 'mesh', scale: 1, intensity: 0.8, seed: 12 };
  const css = meshBackgroundImage(input);
  assert.equal(css, meshBackgroundImage({ ...input }));
  assert.match(css, /^radial-gradient\(/);
  assert.notEqual(css, meshBackgroundImage({ ...input, seed: 13 }));
  assert.notEqual(css, meshBackgroundImage({ ...input, colors: ['#1d4ed8', '#0f766e'] }));
  const variants = ['mesh', 'blobs', 'haze'].map(variant => meshBackgroundImage({ ...input, variant }));
  assert.equal(new Set(variants).size, 3);
  assert.equal(css.match(/radial-gradient/g).length, 6);
  assert.doesNotMatch(css, /NaN|undefined|Infinity/);
  assert.equal(meshBackgroundImage({ ...input, scale: 99, intensity: 9, seed: 99999 }), meshBackgroundImage({ ...input, scale: 2, intensity: 1, seed: 9999 }));
});

test('mesh generator never reads Math.random or the clock', () => {
  const random = Math.random;
  const now = Date.now;
  Math.random = () => { throw new Error('random'); };
  Date.now = () => { throw new Error('clock'); };
  try { meshBackgroundImage({ colors: ['#112233', '#445566'], variant: 'haze', scale: 1, intensity: 1, seed: 1 }); }
  finally { Math.random = random; Date.now = now; }
});

test('getBackgroundStyle renders mesh over bgColor and falls back to the plain colour', () => {
  const theme = { bgStyle: 'mesh', bgColor: '#101820', bgMeshColors: '#1d4ed8,#0f766e', bgMeshVariant: 'haze', bgMeshScale: 1.2, bgMeshIntensity: 0.6, bgMeshSeed: 5 };
  const style = getBackgroundStyle(theme);
  assert.equal(style.backgroundColor, '#101820');
  assert.equal(style.backgroundImage, meshBackgroundImage({ colors: ['#1d4ed8', '#0f766e'], variant: 'haze', scale: 1.2, intensity: 0.6, seed: 5 }));
  assert.equal(getBackgroundStyle({ bgStyle: 'mesh', bgColor: '#101820', bgMeshColors: '#1d4ed8,#0f766e' }).backgroundImage.startsWith('radial-gradient('), true);
  assert.deepEqual(plain({ ...getBackgroundStyle({ bgStyle: 'mesh', bgColor: '#101820' }) }), { backgroundColor: '#101820' });
  assert.deepEqual(plain({ ...getBackgroundStyle({ bgStyle: 'mesh', bgColor: '#101820', bgMeshColors: 'bad' }) }), { backgroundColor: '#101820' });
  assert.deepEqual(plain({ ...getBackgroundStyle({ bgStyle: 'mesh' }) }), { backgroundColor: '#09090b' });
  assert.deepEqual(plain({ ...getBackgroundStyle({ bgStyle: 'solid', bgColor: '#101820', bgMeshColors: '#1d4ed8,#0f766e' }) }), { backgroundColor: '#101820' });
});

test('applyThemePreset removes every mesh field', () => {
  const theme = { bgStyle: 'mesh', bgColor: '#101820', bgMeshColors: '#1d4ed8,#0f766e', bgMeshVariant: 'blobs', bgMeshScale: 1, bgMeshIntensity: 1, bgMeshMotion: 'settle', bgMeshSeed: 3 };
  const next = applyThemePreset(theme, THEME_PRESETS[0]);
  for (const key of MESH_KEYS) assert.equal(key in next, false, key);
  assert.equal(theme.bgMeshColors, '#1d4ed8,#0f766e');
});

test('contrast treats mesh as a non-photo background judged by its stops and bgColor', () => {
  const base = { bgStyle: 'mesh', bgColor: '#ffffff', bgMeshColors: '#ffffff,#fef3c7', titleColor: '#111111', bioColor: '#222222', accentColor: '#111111', socialIconColor: '#111111', buttonStyle: 'outline', buttonTextColor: '#111111' };
  assert.deepEqual(plain(themeContrastIssues(base)), []);
  assert.deepEqual(plain(themeContrastWarnings(base)), []);
  const dark = { ...base, bgMeshColors: '#ffffff,#111111' };
  assert.ok(themeContrastIssues(dark).some(issue => issue.key === 'titleColor'));
  assert.ok(themeContrastWarnings(dark).every(message => !/photo/.test(message)));
  assert.deepEqual(plain(themeContrastWarnings({ bgStyle: 'mesh' })), []);
  assert.ok(themeContrastIssues({ ...base, bgColor: '#111111', bgMeshColors: undefined }).some(issue => issue.key === 'titleColor'));
});

test('hsl helpers round-trip every sampled colour and reject bad input', () => {
  for (let r = 0; r < 256; r += 15) for (let g = 0; g < 256; g += 15) for (let b = 0; b < 256; b += 15) {
    const hex = `#${[r, g, b].map(v => v.toString(16).padStart(2, '0')).join('')}`;
    assert.equal(hslToHex(hexToHsl(hex)), hex);
  }
  assert.deepEqual(plain(hexToHsl('#ff0000')), { h: 0, s: 100, l: 50 });
  assert.equal(hexToHsl('#ffffff').l, 100);
  assert.equal(hexToHsl('#808080').s, 0);
  assert.equal(hslToHex({ h: 120, s: 100, l: 50 }), '#00ff00');
  assert.equal(hslToHex({ h: -240, s: 100, l: 50 }), '#00ff00');
  assert.equal(hexToHsl('#abc'), null);
  assert.equal(hexToHsl('red'), null);
});
