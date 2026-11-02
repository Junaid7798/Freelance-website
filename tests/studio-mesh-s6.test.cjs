const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
const { studioElements } = require('./studio-hook-harness.cjs');

const globals = { crypto, structuredClone };
const noImage = { './ImageUpload': { ImageUpload: () => null } };
const imageMocks = {
  SafeImage: props => props.src ? React.createElement('img', { src: props.src, alt: props.alt || '' }) : React.createElement('div'),
  BrandMark: () => null, ProductThumb: () => null,
};
const mocks = { '@/components/SafeImage': imageMocks, '@/lib/schedule': { useScheduleNow: () => Date.parse('2026-10-24T12:00:00Z') } };
const { randomizeColors, seededRandom, guardHue, LOCK_KEYS, MAX_REROLLS } = loadTs('src/lib/studio/randomizeColors.ts');
const { MESH_STARTERS, startMesh } = loadTs('src/lib/meshStarters.ts');
const { themeContrastIssues } = loadTs('src/lib/studio/contrast.ts');
const { hexToHsl } = loadTs('src/lib/color/hsl.ts');
const { parseMeshColors } = loadTs('src/lib/meshBackground.ts');
const { validateTheme } = loadTs('src/lib/validation/theme.ts');
const { groupResetKeys, styleSetting, STYLE_SETTINGS } = loadTs('src/lib/studio/styleRegistry.ts');
const { resetThemeSection, resetToTemplateLook } = loadTs('src/lib/studio/themeReset.ts', { __globals: globals });
const { restyleWithTemplate, getTemplateDefinition } = loadTs('src/lib/templates/model.ts', { __globals: globals });
const { BackgroundControls } = loadTs('src/components/studio/BackgroundControls.tsx', noImage);
const mesh = loadTs('src/components/studio/MeshControls.tsx', noImage);
const { ProfilePage } = loadTs('src/components/profile/ProfilePage.tsx', mocks);
const { createBlankProfile } = loadTs('src/lib/studio/model.ts');

const plain = value => JSON.parse(JSON.stringify(value));
const find = studioElements;
const scope = { buttons: true };
const LIGHT = { bgStyle: 'solid', bgColor: '#f4f1ea', titleColor: '#1d1d1b', bioColor: '#4a4a46', accentColor: '#2f6f73' };
const DARK = { bgStyle: 'solid', bgColor: '#121417', titleColor: '#f4f2ee', bioColor: '#c4c2bb', accentColor: '#d9a35b' };
const STOPS = '#c9d8d2,#e8d9bf,#b4c7d3,#f1e6d6';
const DARK_STOPS = '#1f4a5a,#123038,#2a4c50,#1a2b44';
const SEEDS = Array.from({ length: 200 }, (_, index) => index + 1);
const MESH_KEYS = ['bgMeshColors', 'bgMeshVariant', 'bgMeshScale', 'bgMeshIntensity', 'bgMeshMotion', 'bgMeshSeed'];

const cases = {
  'solid light': LIGHT,
  'solid dark': DARK,
  'mesh light': { ...LIGHT, bgStyle: 'mesh', bgMeshColors: STOPS },
  'mesh dark': { ...DARK, bgStyle: 'mesh', bgMeshColors: DARK_STOPS },
  image: { ...DARK, bgStyle: 'image', bgImageUrl: 'https://example.com/bg.webp', bgColor: '#101114' },
  blur: { ...DARK, bgStyle: 'blur', bgImageUrl: 'https://example.com/bg.webp', bgColor: '#101114' },
  gradient: { ...DARK, bgStyle: 'gradient', bgGradient: 'linear-gradient(135deg, #101114, #123c35)' },
};

test('every curated starter has zero contrast issues with its own title and text', () => {
  assert.equal(MESH_STARTERS.length, 8);
  for (const starter of MESH_STARTERS) {
    const theme = { bgStyle: 'mesh', bgColor: starter.bgColor, bgMeshColors: starter.colors.join(','), titleColor: starter.titleColor, bioColor: starter.bioColor };
    assert.deepEqual(plain(themeContrastIssues(theme)), [], starter.name);
    assert.deepEqual(plain(themeContrastIssues({ ...theme, accentColor: starter.mode === 'light' ? '#2f5f6a' : '#e0b27a' })), [], starter.name);
    for (const stop of starter.colors) {
      const hsl = hexToHsl(stop);
      assert.ok(!(hsl.h >= 280 && hsl.h <= 330 && hsl.s > 35), `${starter.name} ${stop} is purple-pink`);
    }
  }
});

test('Randomize: 200 seeds per page type all read clearly, and a seed always gives the same result', () => {
  for (const [name, theme] of Object.entries(cases)) {
    for (const seed of SEEDS) {
      const first = randomizeColors(theme, {}, scope, seededRandom(seed));
      assert.deepEqual(plain(themeContrastIssues(first.theme, { linkButtons: true })), [], `${name} seed ${seed}`);
      assert.equal(JSON.stringify(first), JSON.stringify(randomizeColors(theme, {}, scope, seededRandom(seed))));
    }
    assert.notEqual(JSON.stringify(randomizeColors(theme, {}, scope, seededRandom(1)).theme), JSON.stringify(randomizeColors(theme, {}, scope, seededRandom(2)).theme), name);
  }
  assert.deepEqual([...new Set(SEEDS.map(seed => randomizeColors(LIGHT, {}, scope, seededRandom(seed)).harmony))].sort(), ['analogous', 'complementary', 'tonal']);
});

test('Randomize leaves a background that is an image, blur or gradient alone', () => {
  for (const name of ['image', 'blur', 'gradient']) {
    for (const seed of SEEDS.slice(0, 40)) {
      const next = randomizeColors(cases[name], {}, scope, seededRandom(seed)).theme;
      for (const key of ['bgStyle', 'bgColor', 'bgImageUrl', 'bgGradient']) assert.equal(next[key], cases[name][key], `${name} ${key}`);
      assert.equal(next.bgMeshColors, undefined);
    }
  }
});

test('Randomize keeps the page mode, and works without link buttons (template pages)', () => {
  for (const seed of SEEDS.slice(0, 60)) {
    assert.ok(hexToHsl(randomizeColors(LIGHT, {}, scope, seededRandom(seed)).theme.bgColor).l > 85);
    assert.ok(hexToHsl(randomizeColors(DARK, {}, scope, seededRandom(seed)).theme.bgColor).l < 20);
    assert.deepEqual(plain(themeContrastIssues(randomizeColors(DARK, {}, { buttons: false }, seededRandom(seed)).theme, { linkButtons: false })), []);
  }
});

test('locked colours are never changed, including locked mesh stops', () => {
  for (const seed of SEEDS) {
    const next = randomizeColors(DARK, { bgColor: true, accentColor: true }, scope, seededRandom(seed));
    assert.equal(next.theme.bgColor, DARK.bgColor);
    assert.equal(next.theme.accentColor, DARK.accentColor);
    assert.deepEqual(plain(themeContrastIssues(next.theme, { linkButtons: true })), []);
  }
  for (const seed of SEEDS) {
    const next = randomizeColors(cases['mesh light'], { mesh: [true, false, true] }, scope, seededRandom(seed)).theme;
    const stops = parseMeshColors(next.bgMeshColors);
    assert.equal(stops.length, 4);
    assert.equal(stops[0], '#c9d8d2');
    assert.equal(stops[2], '#b4c7d3');
    assert.deepEqual(plain(themeContrastIssues(next, { linkButtons: true })), []);
  }
  for (const seed of SEEDS.slice(0, 30)) {
    const next = randomizeColors(LIGHT, { titleColor: true, bioColor: true }, scope, seededRandom(seed)).theme;
    assert.equal(next.titleColor, LIGHT.titleColor);
    assert.equal(next.bioColor, LIGHT.bioColor);
  }
  assert.deepEqual([...LOCK_KEYS], ['bgColor', 'titleColor', 'bioColor', 'accentColor']);
});

test('an impossible lock rerolls up to the limit, then keeps the fixed result that reads clearly', () => {
  const stuck = { ...LIGHT, titleColor: '#f5f5f0' };
  const result = randomizeColors(stuck, { bgColor: true, titleColor: true }, scope, seededRandom(5));
  assert.equal(result.rerolls, MAX_REROLLS);
  assert.equal(result.lockedChanged, true);
  assert.notEqual(result.theme.titleColor, '#f5f5f0');
  assert.deepEqual(plain(themeContrastIssues(result.theme, { linkButtons: true })), []);
});

test('no saturated purple-pink: hues 280-330 stay at or under 35% saturation apart from the accent', () => {
  assert.deepEqual(plain(guardHue({ h: 300, s: 80, l: 50 })), { h: 18, s: 80, l: 50 });
  assert.deepEqual(plain(guardHue({ h: 250, s: 80, l: 50 })), { h: 212, s: 80, l: 50 });
  assert.equal(guardHue({ h: 289, s: 20, l: 50 }).h, 212);
  assert.equal(guardHue({ h: 232, s: 20, l: 50 }).h, 212);
  assert.equal(guardHue({ h: 220, s: 20, l: 50 }).h, 220);
  assert.equal(guardHue({ h: 335, s: 20, l: 50 }).h, 18);
  assert.equal(guardHue({ h: 340, s: 80, l: 50 }).s, 28);
  assert.equal(guardHue({ h: 200, s: 80, l: 50 }).s, 80);
  const violet = { ...cases['mesh light'], accentColor: '#7a4bb0' };
  const violetDark = { ...cases['mesh dark'], accentColor: '#b070d0' };
  let checked = 0;
  for (const theme of [violet, violetDark, LIGHT, DARK, cases['mesh light'], cases['mesh dark']]) {
    for (const seed of SEEDS) {
      const next = randomizeColors(theme, {}, scope, seededRandom(seed)).theme;
      for (const colour of [next.bgColor, ...parseMeshColors(next.bgMeshColors)]) {
        const hsl = hexToHsl(colour);
        if (hsl.h >= 280 && hsl.h <= 330) { checked++; assert.ok(hsl.s <= 35.001, `${colour} s=${hsl.s.toFixed(1)}`); }
      }
    }
  }
  assert.equal(checked, 0, 'nothing lands in 280-330 any more: the hue moves out of the band instead of only losing saturation');
});

test('choosing Mesh gives a starter for the current mode, reuses existing mesh fields, and is one readable change', () => {
  const fromLight = startMesh(LIGHT, { linkButtons: true }, () => 0.5);
  assert.equal(fromLight.bgStyle, 'mesh');
  assert.equal(fromLight.bgMeshColors, MESH_STARTERS[0].colors.join(','));
  assert.equal(fromLight.bgColor, MESH_STARTERS[0].bgColor);
  assert.deepEqual([fromLight.bgMeshVariant, fromLight.bgMeshScale, fromLight.bgMeshIntensity, fromLight.bgMeshMotion, fromLight.bgMeshSeed], ['mesh', 1, 0.85, 'still', 5000]);
  assert.deepEqual(plain(themeContrastIssues(fromLight, { linkButtons: true })), []);
  const fromDark = startMesh(DARK, { linkButtons: true });
  assert.equal(fromDark.bgMeshColors, MESH_STARTERS.find(item => item.mode === 'dark').colors.join(','));
  assert.deepEqual(plain(themeContrastIssues(fromDark, { linkButtons: true })), []);
  const reused = startMesh({ ...DARK, bgMeshColors: '#112233,#445566', bgMeshVariant: 'haze', bgMeshSeed: 9 });
  assert.equal(reused.bgMeshColors, '#112233,#445566');
  assert.equal(reused.bgMeshVariant, 'haze');
  assert.equal(reused.bgMeshSeed, 9);
  const calls = [];
  const tree = BackgroundControls({ theme: LIGHT, onChange: patch => calls.push(patch), linkButtons: true });
  const tiles = find(tree, node => node.props?.role === 'radio');
  assert.deepEqual(tiles.map(node => node.props['data-bg-type']), ['solid', 'gradient', 'image', 'blur', 'mesh']);
  assert.equal(find(tree, node => node.props?.role === 'radiogroup')[0].props['aria-label'], 'Background type');
  tiles[4].props.onClick();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].bgStyle, 'mesh');
  tiles[0].props.onClick();
  assert.equal(calls.length, 1, 'picking the current type changes nothing');
});

test('mesh sliders use the gesture hooks so a drag is one undo step', () => {
  const log = [];
  const tree = mesh.MeshAdvancedControls({ theme: { bgStyle: 'mesh' }, onChange() {}, beginAppearanceEdit: () => log.push('b'), endAppearanceEdit: () => log.push('e') });
  const ranges = find(tree, node => node.props?.type === 'range');
  assert.equal(ranges.length, 2);
  for (const range of ranges) { range.props.onPointerDown(); range.props.onPointerUp(); }
  assert.deepEqual(log, ['b', 'e', 'b', 'e']);
  assert.deepEqual(ranges.map(range => [range.props.min, range.props.max, range.props.step]), [['0.5', '2', '0.1'], ['0', '1', '0.05']]);
  assert.equal(ranges[0].props.label, 'Size · 1.0x');
  assert.equal(ranges[1].props.label, 'Strength · 85%');
});

test('motion copy and Replay are present, Replay is off while motion is still', () => {
  const tree = mesh.MeshControls({ theme: { bgStyle: 'mesh', bgMeshMotion: 'still' }, onChange() {} });
  assert.ok(JSON.stringify(plain(tree)).includes('Settle: the colours drift into place once, over 4 seconds, then stay still. Visitors who ask their device for less motion see it still.'));
  assert.equal(find(tree, node => node.type === mesh.ReplayButton)[0].props.disabled, true);
  const settle = mesh.MeshControls({ theme: { bgStyle: 'mesh', bgMeshMotion: 'settle' }, onChange() {} });
  assert.equal(find(settle, node => node.type === mesh.ReplayButton)[0].props.disabled, false);
  const source = fs.readFileSync('src/components/studio/MeshControls.tsx', 'utf8');
  assert.match(source, /getAnimations\(\)/);
  assert.match(source, /prefers-reduced-motion: reduce/);
});

test('the registry covers every new control and Reset section clears the mesh fields', () => {
  const ids = ['colors-randomize', 'background-mesh-starters', 'background-mesh-variant', 'background-mesh-colors', 'background-mesh-motion', 'background-mesh-scale', 'background-mesh-intensity', 'background-mesh-seed'];
  for (const id of ids) assert.ok(styleSetting(id), id);
  assert.equal(styleSetting('background-mesh-variant').available({}, { bgStyle: 'solid' }, {}), 'Choose Mesh first.');
  assert.equal(styleSetting('background-mesh-variant').available({}, { bgStyle: 'mesh' }, {}), true);
  assert.equal(styleSetting('background-mesh-scale').depth, 'advanced');
  assert.equal(styleSetting('background-mesh-variant').focusInstead, 'background-type');
  const keys = groupResetKeys('background');
  for (const key of MESH_KEYS) assert.ok(keys.includes(key), key);
  const theme = { ...getTemplateDefinition('canvas').themeConfig, ...startMesh(LIGHT) };
  const reset = resetThemeSection(theme, keys);
  for (const key of MESH_KEYS) assert.equal(reset[key], undefined, key);
  // Reset look and changing template are whole-look resets: a mesh is a style choice, not an uploaded picture, so it does not survive them.
  const look = resetToTemplateLook(theme);
  assert.equal(look.bgMeshColors, undefined);
  assert.notEqual(look.bgStyle, 'mesh');
  const restyled = restyleWithTemplate('frame', { ...createBlankProfile('x'), themeConfig: theme });
  assert.equal(restyled.themeConfig.bgMeshColors, undefined);
  assert.ok(STYLE_SETTINGS.every(item => typeof item.available === 'function'));
});

test('renderer: mesh pages carry the attributes and no blur filter; other pages are unchanged', () => {
  const page = themeConfig => renderToStaticMarkup(React.createElement(ProfilePage, { layout: 'bento', profile: { ...createBlankProfile('m'), timezone: 'UTC', displayName: 'M', themeConfig, blocks: [] } }));
  const meshTheme = validateTheme({ bgStyle: 'mesh', bgColor: '#f3f1ea', bgMeshColors: STOPS, bgMeshVariant: 'blobs', bgMeshMotion: 'settle', bgBlur: 14 });
  const html = page(meshTheme);
  assert.match(html, /class="profile-background"[^>]*data-bg-mesh="blobs"/);
  assert.match(html, /data-bg-motion="settle"/);
  assert.doesNotMatch(html, /filter:blur/);
  const still = page({ ...meshTheme, bgMeshMotion: 'still' });
  assert.match(still, /data-bg-mesh="blobs"/);
  assert.doesNotMatch(still, /data-bg-motion/);
  assert.match(page({ bgStyle: 'mesh', bgColor: '#f3f1ea' }), /data-bg-mesh="mesh"/);
  const plainThemes = [{}, { bgStyle: 'solid', bgColor: '#111111' }, { bgStyle: 'gradient', bgGradient: 'linear-gradient(135deg, #111111, #222222)' },
    { bgStyle: 'blur', bgImageUrl: 'https://example.com/a.webp', bgBlur: 20 }, { bgStyle: 'solid', bgBlur: 9, bgMeshColors: STOPS, bgMeshMotion: 'settle' }];
  for (const theme of plainThemes) assert.doesNotMatch(page(validateTheme(theme)), /data-bg-mesh|data-bg-motion/);
  assert.match(page(validateTheme({ bgStyle: 'blur', bgImageUrl: 'https://example.com/a.webp', bgBlur: 20 })), /filter:blur\(20px\)/);
  const engine = fs.readFileSync('src/components/profile/engine/EngineProfilePage.tsx', 'utf8');
  assert.match(engine, /data-bg-mesh=\{mesh \?/);
  assert.match(engine, /theme\.bgBlur && !mesh/);
  assert.match(engine, /background-mesh\.css/);
});

test('mesh keyframes appear only inside the no-preference media block and use transform and opacity only', () => {
  const css = fs.readFileSync('src/components/profile/background-mesh.css', 'utf8');
  const outside = css.replace(/@media \(prefers-reduced-motion: no-preference\)\{[\s\S]*?\r?\n\}/g, '');
  assert.doesNotMatch(outside, /animation|keyframes/);
  assert.match(css, /@keyframes flought-mesh-settle\{from\{opacity:\.75;transform:scale\(1\.04\) translate3d\(0,-1\.5%,0\)\}to\{opacity:1;transform:none\}\}/);
  assert.match(css, /animation:flought-mesh-settle 4s cubic-bezier\(\.45,0,\.25,1\) both/);
  assert.doesNotMatch(css, /infinite|animation-iteration/);
  for (const file of ['profile.css', 'compositions.css', 'preview-editing.css', 'presentation.css', 'presentation-headers.css', 'presentation-cards.css']) {
    assert.doesNotMatch(fs.readFileSync(`src/components/profile/${file}`, 'utf8'), /flought-mesh|data-bg-mesh/);
  }
});

test('Randomize keeps every non-accent colour out of the lavender-mauve band, with a periwinkle or violet accent', () => {
  const accents = ['#778fef', '#8a5cf6'];
  const bases = [cases['mesh light'], cases['mesh dark'], cases['solid light'], cases['solid dark']];
  let checked = 0;
  for (const accentColor of accents) {
    for (const base of bases) {
      for (const seed of SEEDS) {
        const next = randomizeColors({ ...base, accentColor }, {}, scope, seededRandom(seed)).theme;
        const colours = { bgColor: next.bgColor, titleColor: next.titleColor, bioColor: next.bioColor, ...Object.fromEntries(parseMeshColors(next.bgMeshColors).map((c, i) => ['mesh' + i, c])) };
        for (const [name, colour] of Object.entries(colours)) {
          const hsl = hexToHsl(colour);
          checked++;
          assert.ok(hsl.s < 8 || Math.round(hsl.h) < 250 || Math.round(hsl.h) > 335, `${accentColor} seed ${seed} ${name} ${colour} hue ${hsl.h.toFixed(0)} s=${hsl.s.toFixed(0)}`);
        }
        assert.equal(next.accentColor === accentColor, false, 'the accent itself still moves with the harmony, and is exempt from the band');
      }
    }
  }
  assert.ok(checked > 1000);
});

test('Randomize with locked stops is deterministic and leaves locked colours alone, even if they sit in the band', () => {
  const locked = { ...cases['mesh light'], accentColor: '#778fef', bgMeshColors: '#c9b8e8,#e8d9bf,#b4c7d3,#f1e6d6' };
  const first = randomizeColors(locked, { mesh: [true, false, false, false] }, scope, seededRandom(9));
  const second = randomizeColors(locked, { mesh: [true, false, false, false] }, scope, seededRandom(9));
  assert.deepEqual(plain(first), plain(second));
  assert.equal(parseMeshColors(first.theme.bgMeshColors)[0], '#c9b8e8');
});

test('lock labels do not repeat the word colour', () => {
  const { ColorLock } = loadTs('src/components/studio/ColorLock.tsx');
  const tree = ColorLock({ label: 'Mesh colour 1', locked: false, onToggle() {} });
  const button = find(tree, node => node.props?.['aria-label'])[0];
  assert.equal(button.props['aria-label'], 'Lock mesh colour 1');
  const plainName = ColorLock({ label: 'Background', locked: true, onToggle() {} });
  assert.match(find(plainName, node => node.props?.['aria-label'])[0].props['aria-label'], /^Lock background colour$/);
});
