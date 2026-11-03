const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements } = require('./studio-hook-harness.cjs');

const codes = loadTs('src/lib/studio/colorCodes.ts');
const contrast = loadTs('src/lib/studio/colorContrast.ts');
const roles = loadTs('src/lib/studio/colourRoles.ts');
const pixels = loadTs('src/lib/studio/paletteFromPixels.ts');
const recent = loadTs('src/lib/studio/recentColours.ts');
const placement = loadTs('src/lib/studio/popoverPlacement.ts');
const find = studioElements;
const plain = value => JSON.parse(JSON.stringify(value));
const text = node => React.Children.toArray(node.props.children).join('');

/** RGBA pixel data for a list of [r, g, b, count] runs. */
function rgba(...runs) {
  const out = [];
  for (const [r, g, b, count, alpha = 255] of runs) for (let i = 0; i < count; i++) out.push(r, g, b, alpha);
  return Uint8ClampedArray.from(out);
}

test('parseColorCode reads hex, rgb() and hsl() and returns one lowercase #rrggbb', () => {
  const same = (input, expected) => assert.equal(codes.parseColorCode(input), expected, input);
  same('#1A2B3C', '#1a2b3c');
  same('1a2b3c', '#1a2b3c');
  same(' #abc ', '#aabbcc');
  same('rgb(26, 43, 60)', '#1a2b3c');
  same('rgb(26 43 60)', '#1a2b3c');
  same('RGB(26,43,60)', '#1a2b3c');
  same('rgba(26, 43, 60, 1)', '#1a2b3c');
  same('rgb(100%, 0%, 0%)', '#ff0000');
  same('26, 43, 60', '#1a2b3c');
  same('hsl(0, 100%, 50%)', '#ff0000');
  same('hsl(120 100% 25%)', '#008000');
  same('hsl(240deg, 100%, 50%)', '#0000ff');
  same('hsla(210, 50%, 50%, 100%)', codes.parseColorCode('hsl(210, 50%, 50%)'));
  same('hsl(360, 0%, 100%)', '#ffffff');
});

test('parseColorCode refuses anything that is not one complete, opaque colour', () => {
  for (const bad of ['', '   ', '#', '#12', '#12345', '#1234567', '#12345678', 'ggg', 'red', 'rgb(256, 0, 0)', 'rgb(-1, 0, 0)', 'rgb(1, 2)', 'rgb(1, 2, 3, 4, 5)',
    'rgba(1, 2, 3, 0.5)', 'hsl(0, 101%, 50%)', 'hsl(0, 50%, -1%)', 'hsl(a, 50%, 50%)', 'rgb(1, 2, 3', 'transparent', 'url(x)', 'x'.repeat(80), '12, 34', '1.2.3, 4, 5']) {
    assert.equal(codes.parseColorCode(bad), null, JSON.stringify(bad));
  }
});

test('the RGB and HSL boxes accept whole numbers in range only and never throw', () => {
  assert.equal(codes.hexFromRgbBoxes('26', '43', '60'), '#1a2b3c');
  assert.equal(codes.hexFromRgbBoxes('0', '0', '255'), '#0000ff');
  for (const bad of [['256', '0', '0'], ['', '0', '0'], ['-1', '0', '0'], ['1.5', '0', '0'], ['a', '0', '0'], ['1000', '0', '0']]) assert.equal(codes.hexFromRgbBoxes(...bad), null, bad.join());
  assert.equal(codes.hexFromHslBoxes('0', '100', '50'), '#ff0000');
  assert.equal(codes.hexFromHslBoxes('360', '100', '50'), '#ff0000');
  assert.equal(codes.hexFromHslBoxes('210', '40', '18'), codes.parseColorCode('hsl(210, 40%, 18%)'));
  for (const bad of [['361', '50', '50'], ['0', '101', '50'], ['0', '50', '101'], ['x', '1', '1'], ['', '', '']]) assert.equal(codes.hexFromHslBoxes(...bad), null, bad.join());
  assert.equal(codes.boundedInt(' 12 ', 0, 255), 12);
  assert.equal(codes.boundedInt('0012', 0, 255), null, 'four digits is more than any box holds');
});

test('formats and parts agree with each other and round-trip through hex', () => {
  assert.equal(codes.formatRgb('#1a2b3c'), 'rgb(26, 43, 60)');
  assert.equal(codes.formatHsl('#ff0000'), 'hsl(0, 100%, 50%)');
  assert.deepEqual(plain(codes.rgbParts('#0000ff')), { r: 0, g: 0, b: 255 });
  assert.deepEqual(plain(codes.hslParts('#ffffff')), { h: 0, s: 0, l: 100 });
  assert.equal(codes.parseColorCode(codes.formatRgb('#3a7bd5')), '#3a7bd5');
  for (const hex of ['#000000', '#ffffff', '#808080', '#ff0000', '#00ff00', '#0000ff', '#3a7bd5', '#f5f1e8', '#8a3f2d', '#101114']) {
    assert.equal(codes.parseColorCode(codes.formatRgb(hex)), hex, `rgb ${hex}`);
    assert.equal(codes.hsvToHex(codes.hexToHsv(hex)), hex, `hsv ${hex}`);
    const { h, s, l } = codes.hslParts(hex);
    // HSL in whole numbers is a coarse grid, so the round trip only has to land very near.
    const back = codes.rgbParts(codes.parseColorCode(`hsl(${h}, ${s}%, ${l}%)`));
    const was = codes.rgbParts(hex);
    assert.ok(Math.abs(back.r - was.r) + Math.abs(back.g - was.g) + Math.abs(back.b - was.b) < 14, `hsl ${hex}`);
  }
});

test('hsv keeps the corners of the colour area where a person expects them', () => {
  assert.equal(codes.hsvToHex({ h: 0, s: 0, v: 1 }), '#ffffff');
  assert.equal(codes.hsvToHex({ h: 123, s: 0.5, v: 0 }), '#000000');
  assert.equal(codes.hsvToHex({ h: 0, s: 1, v: 1 }), '#ff0000');
  assert.equal(codes.hsvToHex({ h: 240, s: 1, v: 1 }), '#0000ff');
  assert.equal(codes.hexToHsv('#000000').v, 0);
  assert.equal(codes.hexToHsv('#ffffff').s, 0);
  assert.equal(codes.hsvToHex({ h: 0, s: 5, v: 9 }), '#ff0000', 'values out of range are clamped');
});

test('contrast ratios, grades and the displayed value never round up into a pass', () => {
  assert.equal(Math.round(contrast.contrastBetween('#000000', '#ffffff')), 21);
  assert.equal(contrast.contrastBetween('#777777', '#777777'), 1);
  assert.equal(contrast.contrastGrade(21), 'AAA');
  assert.equal(contrast.contrastGrade(7), 'AAA');
  assert.equal(contrast.contrastGrade(6.99), 'AA');
  assert.equal(contrast.contrastGrade(4.5), 'AA');
  assert.equal(contrast.contrastGrade(4.49), 'AA large');
  assert.equal(contrast.contrastGrade(3), 'AA large');
  assert.equal(contrast.contrastGrade(2.99), 'Fail');
  assert.equal(contrast.formatRatio(4.49), '4.4:1');
  assert.equal(contrast.formatRatio(4.5), '4.5:1');
  assert.equal(contrast.formatRatio(21), '21.0:1');
  assert.equal(contrast.worstContrast('#000000', []), null);
  const worst = contrast.worstContrast('#777777', ['#ffffff', '#000000']);
  assert.equal(worst, Math.min(contrast.contrastBetween('#777777', '#ffffff'), contrast.contrastBetween('#777777', '#000000')));
});

test('Fix for me moves only lightness to the nearest passing colour and keeps the hue', () => {
  const hue = hex => codes.hslParts(hex).h;
  // A mid-blue text on white fails; the fix darkens it a little and keeps it blue.
  const fixed = contrast.fixForContrast('#5b8def', ['#ffffff'], 4.5);
  assert.equal(fixed.status, 'fixed');
  assert.ok(contrast.contrastBetween(fixed.color, '#ffffff') >= 4.5);
  assert.ok(Math.abs(hue(fixed.color) - hue('#5b8def')) <= 3, 'hue stays');
  assert.ok(codes.hslParts(fixed.color).l < codes.hslParts('#5b8def').l, 'a light page asks for a darker colour');
  // It is the nearest: a small step lighter than the answer would not pass.
  const lighter = codes.hslParts(fixed.color);
  assert.ok(contrast.contrastBetween(codes.parseColorCode(`hsl(${lighter.h}, ${lighter.s}%, ${lighter.l + 3}%)`), '#ffffff') < 4.6);
  // On a dark page the same fix goes lighter.
  const onDark = contrast.fixForContrast('#2a3b66', ['#101114'], 4.5);
  assert.equal(onDark.status, 'fixed');
  assert.ok(codes.hslParts(onDark.color).l > codes.hslParts('#2a3b66').l);
  assert.ok(contrast.contrastBetween(onDark.color, '#101114') >= 4.5);
  // Every colour it has to pass against is honoured.
  const both = contrast.fixForContrast('#808080', ['#ffffff', '#f0f0f0'], 4.5);
  assert.equal(both.status, 'fixed');
  assert.ok(contrast.worstContrast(both.color, ['#ffffff', '#f0f0f0']) >= 4.5);
});

test('Fix for me leaves a passing colour alone and says so when lightness cannot help', () => {
  assert.deepEqual(plain(contrast.fixForContrast('#000000', ['#ffffff'], 4.5)), { status: 'passes' });
  // Black and white are the extremes: a mid-grey page cannot reach 7:1 with either.
  assert.deepEqual(plain(contrast.fixForContrast('#336699', ['#777777'], 7)), { status: 'impossible' });
  // Two colours on opposite sides cannot both be satisfied: even grey only reaches about 4.6:1 against both black and white.
  assert.deepEqual(plain(contrast.fixForContrast('#808080', ['#ffffff', '#000000'], 5)), { status: 'impossible' });
  assert.deepEqual(plain(contrast.fixForContrast('not a colour', ['#ffffff'], 4.5)), { status: 'impossible' });
  assert.deepEqual(plain(contrast.fixForContrast('#336699', [], 4.5)), { status: 'impossible' });
});

const theme = { bgStyle: 'solid', bgColor: '#f5f1e8', titleColor: '#312a23', bioColor: '#6b6258', accentColor: '#8a3f2d', buttonColor: '#312a23', buttonTextColor: '#f5f1e8' };

test('the five roles map to real theme fields and no others', () => {
  assert.deepEqual(plain(roles.COLOUR_ROLES.map(role => [role.label, role.key])), [['Background', 'bgColor'], ['Title', 'titleColor'], ['Text', 'bioColor'], ['Accent', 'accentColor'], ['Button', 'buttonColor']]);
  const types = require('node:fs').readFileSync('src/lib/themeTypes.ts', 'utf8');
  for (const role of roles.COLOUR_ROLES) assert.match(types, new RegExp(`\\b${role.key}\\?: string`), role.key);
});

test('setting a role changes that field only; the page colour also ends a brand wash like the Background field does', () => {
  const next = roles.withRoleColour({ ...theme, bgFromBrand: 'wash' }, 'bgColor', '#101114');
  assert.equal(next.bgColor, '#101114');
  assert.equal(next.bgFromBrand, undefined);
  const accent = roles.withRoleColour({ ...theme, bgFromBrand: 'wash' }, 'accentColor', '#00aa88');
  assert.deepEqual(plain({ ...accent, accentColor: theme.accentColor }), plain({ ...theme, bgFromBrand: 'wash' }));
  assert.equal(roles.roleColour({}, 'bgColor'), null);
  assert.equal(roles.roleColour({ bgColor: 'rgb(255, 0, 0)' }, 'bgColor'), '#ff0000');
  assert.equal(roles.roleStart({}, 'accentColor'), '#e9b86b');
});

test('contrast is judged against the colour each role actually sits on', () => {
  const title = roles.roleContrast(theme, 'titleColor', '#312a23');
  assert.equal(title.against, 'Background');
  assert.equal(title.required, 4.5);
  assert.equal(title.pass, true);
  assert.equal(title.grade, 'AAA');
  const weak = roles.roleContrast(theme, 'bioColor', '#cccccc');
  assert.equal(weak.pass, false);
  assert.equal(weak.grade, 'Fail');
  // Accent is a graphic: 3:1 is enough.
  const accent = roles.roleContrast({ ...theme, bgColor: '#ffffff' }, 'accentColor', '#7a7a7a');
  assert.equal(accent.required, 3);
  assert.equal(accent.pass, true);
  // Background is judged by its weakest text colour.
  const bg = roles.roleContrast(theme, 'bgColor', '#444444');
  assert.equal(bg.against, 'Title and text');
  assert.equal(bg.pass, false);
  // Button fill against the link label drawn on it.
  const button = roles.roleContrast(theme, 'buttonColor', '#312a23');
  assert.equal(button.against, 'Link label');
  assert.equal(button.pass, true);
});

test('with nothing known to compare against, a role says why instead of showing a made-up ratio', () => {
  assert.match(roles.roleContrast({ titleColor: '#000000' }, 'titleColor', '#000000').note, /background/i);
  assert.match(roles.roleContrast({ bgColor: '#ffffff' }, 'bgColor', '#ffffff').note, /title or text/i);
  assert.match(roles.roleContrast({ ...theme, bgStyle: 'gradient', bgGradient: undefined, bgColor: undefined }, 'titleColor', '#000000').note, /background/i);
  assert.match(roles.roleContrast({ ...theme, bgStyle: 'image' }, 'bgColor', '#ffffff').note, /picture, gradient or mesh/);
  // A label that was never set is derived from the button by the renderer, so there is still a real pair to judge.
  assert.equal(roles.roleContrast({ ...theme, buttonTextColor: undefined }, 'buttonColor', '#000000').pass, true);
  assert.match(roles.roleContrast({ ...theme, buttonStyle: 'outline' }, 'buttonColor', '#000000').note, /Outline/);
  // A gradient is judged by its worst stop.
  const gradient = { ...theme, bgStyle: 'gradient', bgGradient: 'linear-gradient(135deg, #ffffff, #222222)', titleColor: '#000000' };
  const worst = roles.roleContrast(gradient, 'titleColor', '#000000');
  assert.equal(worst.pass, false, 'black text fails on the dark end of the gradient');
});

test('fixing a role uses the same pairing the badge shows', () => {
  const failing = { ...theme, bioColor: '#cfc8bd' };
  const fix = roles.fixRoleContrast(failing, 'bioColor', '#cfc8bd');
  assert.equal(fix.status, 'fixed');
  assert.ok(roles.roleContrast(failing, 'bioColor', fix.color).pass);
  assert.equal(roles.fixRoleContrast(theme, 'titleColor', '#312a23').status, 'passes');
  assert.equal(roles.fixRoleContrast({}, 'titleColor', '#312a23').status, 'impossible');
  const fixBg = roles.fixRoleContrast(theme, 'bgColor', '#555555');
  assert.equal(fixBg.status, 'fixed');
  assert.ok(roles.roleContrast(theme, 'bgColor', fixBg.color).pass);
});

test('on-page colours are every colour the theme uses, once each, as #rrggbb', () => {
  const colours = roles.pageColours({ ...theme, buttonBorderColor: 'rgb(49, 42, 35)', bgGradient: 'linear-gradient(90deg, #112233, #445566)', bgMeshColors: '#aa0000,#00bb00', socialIconColor: '#ABC', avatarBorderColor: 'transparent' });
  assert.deepEqual(plain(colours), ['#f5f1e8', '#312a23', '#6b6258', '#8a3f2d', '#312a23'].filter((value, index, list) => list.indexOf(value) === index).concat(['#aabbcc', '#112233', '#445566', '#aa0000', '#00bb00']));
  assert.equal(new Set(colours).size, colours.length);
  assert.deepEqual(plain(roles.pageColours({})), []);
  assert.equal(roles.pageColours(theme, 2).length, 2);
});

test('recent colours keep newest first, once each, at most ten, and ignore bad storage', () => {
  assert.deepEqual(plain(recent.addRecent([], '#AABBCC')), ['#aabbcc']);
  assert.deepEqual(plain(recent.addRecent(['#111111', '#222222'], '#222222')), ['#222222', '#111111']);
  assert.deepEqual(plain(recent.addRecent(['#111111'], 'nope')), ['#111111']);
  const full = Array.from({ length: 10 }, (_, index) => `#00000${index}`);
  const next = recent.addRecent(full, '#ffffff');
  assert.equal(next.length, 10);
  assert.equal(next[0], '#ffffff');
  assert.ok(!next.includes('#000009'));
  assert.deepEqual(plain(recent.sanitizeRecent(['#aaaaaa', '#AAAAAA', 5, null, '#abc', '#aaaaaa', '#bbbbbb'])), ['#aaaaaa', '#bbbbbb']);
  assert.deepEqual(plain(recent.sanitizeRecent('x')), []);
  assert.equal(recent.sanitizeRecent(Array.from({ length: 30 }, (_, index) => `#0000${String(index).padStart(2, '0')}`)).length, 10);
});

test('recent colours survive storage that is missing, full, blocked or corrupt', () => {
  const memory = new Map();
  const ok = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) };
  assert.deepEqual(plain(recent.readRecent(ok)), []);
  recent.writeRecent(['#aabbcc', 'junk', '#112233'], ok);
  assert.deepEqual(plain(recent.readRecent(ok)), ['#aabbcc', '#112233']);
  memory.set(recent.RECENT_COLOURS_KEY, '{not json');
  assert.deepEqual(plain(recent.readRecent(ok)), []);
  const throwing = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('quota'); } };
  assert.deepEqual(plain(recent.readRecent(throwing)), []);
  assert.doesNotThrow(() => recent.writeRecent(['#aabbcc'], throwing));
  assert.deepEqual(plain(recent.readRecent(null)), []);
  assert.doesNotThrow(() => recent.writeRecent(['#aabbcc'], null));
});

test('median-cut finds the main colours of a picture, most common first, and is repeatable', () => {
  const data = rgba([200, 30, 30, 600], [20, 40, 200, 300], [240, 240, 240, 100]);
  const swatches = pixels.extractSwatches(data, 3);
  assert.equal(swatches.length, 3);
  assert.deepEqual(plain(swatches.map(swatch => swatch.hex)), ['#c81e1e', '#1428c8', '#f0f0f0']);
  assert.ok(Math.abs(swatches[0].share - 0.6) < 0.001);
  assert.ok(Math.abs(swatches.reduce((sum, swatch) => sum + swatch.share, 0) - 1) < 0.001);
  assert.deepEqual(plain(pixels.extractSwatches(data, 3)), plain(swatches));
});

test('extraction merges near-identical shades, returns fewer swatches for simple pictures and survives empty input', () => {
  const noisy = rgba([100, 150, 200, 200], [102, 151, 199, 200], [98, 148, 203, 200], [250, 200, 20, 100]);
  const swatches = pixels.extractSwatches(noisy, 5);
  assert.equal(swatches.length, 2, 'three blues are one blue');
  assert.equal(pixels.extractSwatches(rgba([10, 20, 30, 50]), 5).length, 1);
  assert.deepEqual(plain(pixels.extractSwatches(new Uint8ClampedArray(0), 5)), []);
  assert.deepEqual(plain(pixels.extractSwatches([], 5)), []);
  assert.deepEqual(plain(pixels.extractSwatches(rgba([1, 2, 3, 10]), 0)), []);
  assert.deepEqual(plain(pixels.extractSwatches(rgba([1, 2, 3, 10, 0]), 5)), [], 'transparent pixels do not count');
  const cutout = pixels.extractSwatches(rgba([255, 0, 0, 40], [0, 0, 255, 500, 0]), 3);
  assert.deepEqual(plain(cutout.map(swatch => swatch.hex)), ['#ff0000']);
  assert.ok(pixels.extractSwatches(rgba(...Array.from({ length: 40 }, (_, index) => [index * 6, 255 - index * 6, (index * 37) % 256, 20])), 5).length <= 5);
});

test('the accent leads with the most colourful, well represented swatch; a grey picture leads with a grey', () => {
  const vivid = pixels.pickAccentSwatch([{ hex: '#d8d4cc', share: 0.6 }, { hex: '#c8321e', share: 0.25 }, { hex: '#3a3a3a', share: 0.15 }]);
  assert.equal(vivid.hex, '#c8321e');
  const grey = pixels.pickAccentSwatch([{ hex: '#ffffff', share: 0.5 }, { hex: '#808080', share: 0.3 }, { hex: '#000000', share: 0.2 }]);
  assert.equal(grey.hex, '#808080');
  assert.equal(pixels.pickAccentSwatch([]), null);
  assert.equal(pixels.photoMode([{ hex: '#f2efe6', share: 0.8 }, { hex: '#202020', share: 0.2 }]), 'light');
  assert.equal(pixels.photoMode([{ hex: '#10151f', share: 0.8 }, { hex: '#e0e0e0', share: 0.2 }]), 'dark');
  assert.equal(pixels.photoMode([]), 'dark');
});

test('a palette from a photo is whole, in the right mode, and readable', () => {
  const swatches = pixels.extractSwatches(rgba([200, 60, 30, 500], [30, 40, 60, 300], [235, 230, 220, 200]), 5);
  for (const mode of ['light', 'dark']) {
    const result = pixels.paletteFromSwatches(swatches, mode);
    assert.equal(result.mode, mode);
    assert.match(result.accent, /^#[0-9a-f]{6}$/);
    for (const key of ['bgColor', 'titleColor', 'bioColor', 'accentColor', 'buttonColor', 'buttonTextColor']) assert.match(result.palette[key], /^#[0-9a-f]{6}$/, `${mode} ${key}`);
    assert.equal(pixels.paletteReadable(result.palette), true, mode);
    assert.ok(contrast.contrastBetween(result.palette.titleColor, result.palette.bgColor) >= 7, `${mode} title`);
    const lightPage = codes.hslParts(result.palette.bgColor).l > 50;
    assert.equal(lightPage, mode === 'light');
  }
  assert.equal(pixels.paletteFromSwatches([], 'light'), null);
  assert.equal(pixels.paletteFromSwatches(swatches).mode, pixels.photoMode(swatches), 'the mode defaults to the picture');
  // Any starting colour gives a readable page, grey and extreme ones included.
  for (const hex of ['#000000', '#ffffff', '#808080', '#ff00ff', '#ffff00', '#0000ff']) for (const mode of ['light', 'dark']) {
    assert.equal(pixels.paletteReadable(pixels.paletteFromSwatches([{ hex, share: 1 }], mode).palette), true, `${hex} ${mode}`);
  }
  assert.equal(pixels.paletteReadable({ bgColor: '#ffffff', titleColor: '#eeeeee', bioColor: '#000000', buttonColor: '#000000', buttonTextColor: '#ffffff' }), false);
});

test('popover placement: under the swatch when there is room, above when there is not, a sheet on a narrow screen', () => {
  const anchor = { left: 40, top: 300, width: 90, height: 80 };
  assert.deepEqual(plain(placement.placePopover(anchor, { width: 375, height: 700 })), { mode: 'sheet' });
  assert.deepEqual(plain(placement.placePopover(anchor, { width: 519, height: 700 })), { mode: 'sheet' });
  const roomy = placement.placePopover(anchor, { width: 1440, height: 900 });
  assert.equal(roomy.mode, 'anchored');
  assert.equal(roomy.left, 40);
  assert.equal(roomy.top, 388);
  assert.equal(roomy.bottom, undefined);
  assert.equal(roomy.width, 340);
  assert.ok(roomy.top + roomy.maxHeight <= 900);
  const nearEdge = placement.placePopover({ ...anchor, left: 1400 }, { width: 1440, height: 900 });
  assert.equal(nearEdge.left, 1440 - 340 - 8, 'never past the right edge');
  const low = placement.placePopover({ left: 40, top: 700, width: 90, height: 80 }, { width: 800, height: 900 });
  assert.equal(low.top, undefined);
  assert.equal(low.bottom, 900 - 700 + 8, 'opens upward from the swatch');
  assert.ok(low.maxHeight <= 700 - 16);
  const tiny = placement.placePopover({ left: 0, top: 0, width: 50, height: 40 }, { width: 520, height: 400 });
  assert.ok(tiny.left >= 8 && tiny.width <= 520 - 16);
  assert.ok(tiny.maxHeight >= 160);
});

// --- components ---------------------------------------------------------------------------------------------------------

test('ColourPopover shows the role, the area, the code, the contrast and the colours to reuse; typing commits only complete colours', () => {
  const harness = studioHookHarness();
  const { ColourPopover } = loadTs('src/components/studio/inspector/ColourPopover.tsx', { react: harness.react });
  const committed = [];
  const props = { roleKey: 'titleColor', theme, recent: ['#112233', '#445566'], onCommit: hex => committed.push(hex) };
  let tree = harness.render(() => ColourPopover(props));
  assert.equal(text(find(tree, node => node.type === 'h3')[0]), 'Title colour');
  const input = () => find(tree, node => node.type === 'input')[0];
  assert.equal(input().props.value, '#312a23');
  assert.equal(input().props['aria-label'], 'Title colour code');
  assert.equal(find(tree, node => node.props?.className === 'studio-colour-contrast')[0].props['data-pass'], 'true');
  assert.equal(find(tree, node => node.props?.className === 'studio-colour-fix').length, 0, 'Fix for me only appears when the colour fails');
  const listed = title => plain(find(tree, node => node.props?.title === title)[0].props.colours);
  assert.deepEqual(listed('Recent'), ['#112233', '#445566']);
  assert.ok(listed('On this page').includes('#f5f1e8') && listed('On this page').includes('#8a3f2d'), 'on-page colours');
  assert.ok(!listed('On this page').includes('#312a23'), 'the current colour is not offered back');
  // Half-typed text never commits and shows the error; a complete colour commits once.
  input().props.onChange({ target: { value: '#12' } });
  tree = harness.render(() => ColourPopover(props));
  assert.deepEqual(committed, []);
  assert.equal(input().props['aria-invalid'], true);
  assert.equal(input().props.value, '#12');
  assert.equal(find(tree, node => node.props?.role === 'alert').length, 1);
  input().props.onChange({ target: { value: 'rgb(10, 20, 30)' } });
  tree = harness.render(() => ColourPopover(props));
  assert.deepEqual(committed, ['#0a141e']);
  assert.equal(find(tree, node => node.props?.role === 'alert').length, 0);
  // Clicking a swatch commits that colour.
  find(tree, node => node.props?.title === 'Recent')[0].props.onPick('#112233');
  assert.deepEqual(committed, ['#0a141e', '#112233']);
});

test('ColourPopover swaps to RGB and HSL boxes that stay in sync and reject out-of-range numbers', () => {
  const harness = studioHookHarness();
  const { ColourPopover } = loadTs('src/components/studio/inspector/ColourPopover.tsx', { react: harness.react });
  const committed = [];
  const props = { roleKey: 'accentColor', theme: { ...theme, accentColor: '#336699' }, onCommit: hex => committed.push(hex) };
  let tree = harness.render(() => ColourPopover(props));
  const formats = () => find(tree, node => node.props?.['aria-label'] === 'Colour code type')[0];
  const button = name => find(formats(), node => node.type === 'button').find(node => text(node) === name);
  button('RGB').props.onClick();
  tree = harness.render(() => ColourPopover(props));
  let inputs = find(tree, node => node.type === 'input');
  assert.deepEqual(inputs.map(node => node.props.value), ['51', '102', '153']);
  inputs[0].props.onChange({ target: { value: '300' } });
  tree = harness.render(() => ColourPopover(props));
  assert.deepEqual(committed, []);
  assert.match(text(find(tree, node => node.props?.role === 'alert')[0]), /0 to 255/);
  find(tree, node => node.type === 'input')[0].props.onChange({ target: { value: '255' } });
  tree = harness.render(() => ColourPopover(props));
  assert.deepEqual(committed, ['#ff6699']);
  button('HSL').props.onClick();
  tree = harness.render(() => ColourPopover(props));
  inputs = find(tree, node => node.type === 'input');
  assert.deepEqual(inputs.map(node => node.props.value), ['210', '50', '40']);
  inputs[1].props.onChange({ target: { value: '101' } });
  tree = harness.render(() => ColourPopover(props));
  assert.match(text(find(tree, node => node.props?.role === 'alert')[0]), /Hue is 0 to 360/);
  assert.equal(committed.length, 1);
});

test('a failing colour shows the ratio and Fix for me commits a passing one; when it cannot, it says so', () => {
  const harness = studioHookHarness();
  const { ColourPopover } = loadTs('src/components/studio/inspector/ColourPopover.tsx', { react: harness.react });
  const committed = [];
  const failing = { ...theme, bioColor: '#cfc8bd' };
  const props = { roleKey: 'bioColor', theme: failing, onCommit: hex => committed.push(hex) };
  let tree = harness.render(() => ColourPopover(props));
  const badge = find(tree, node => node.props?.className === 'studio-contrast-badge')[0];
  assert.match(text(badge), /^\d+\.\d:1 · Fail$/);
  assert.equal(find(tree, node => node.props?.className === 'studio-colour-contrast')[0].props['data-pass'], 'false');
  find(tree, node => node.props?.className === 'studio-colour-fix')[0].props.onClick();
  assert.equal(committed.length, 1);
  assert.ok(roles.roleContrast(failing, 'bioColor', committed[0]).pass);
  tree = harness.render(() => ColourPopover(props));
  assert.match(text(find(tree, node => node.props?.className === 'studio-colour-message')[0]), /Lightness adjusted/);
  // No background can be 4.5:1 from both a light grey and a dark grey title and text.
  const stuck = { ...theme, titleColor: '#999999', bioColor: '#666666' };
  const stuckProps = { roleKey: 'bgColor', theme: { ...stuck, bgColor: '#808080' }, onCommit: hex => committed.push(hex) };
  tree = harness.render(() => ColourPopover(stuckProps));
  find(tree, node => node.props?.className === 'studio-colour-fix')[0].props.onClick();
  tree = harness.render(() => ColourPopover(stuckProps));
  assert.equal(committed.length, 1, 'nothing was committed');
  assert.match(text(find(tree, node => node.props?.className === 'studio-colour-message')[0]), /cannot make this readable/);
});

test('the colour area and hue slider are keyboard operable and report one gesture', () => {
  const harness = studioHookHarness();
  const { ColourArea } = loadTs('src/components/studio/inspector/ColourArea.tsx', { react: harness.react });
  const changes = [];
  const events = [];
  const props = { hex: '#336699', label: 'Accent', onChange: hex => changes.push(hex), onStart: () => events.push('start'), onEnd: () => events.push('end') };
  const tree = harness.render(() => ColourArea(props));
  const area = find(tree, node => node.props?.role === 'slider')[0];
  assert.equal(area.props.tabIndex, 0);
  assert.match(area.props['aria-valuetext'], /^Saturation \d+%, brightness \d+%$/);
  area.props.onFocus();
  area.props.onKeyDown({ key: 'ArrowRight', shiftKey: false, preventDefault() {} });
  area.props.onKeyDown({ key: 'ArrowUp', shiftKey: true, preventDefault() {} });
  let prevented = false;
  area.props.onKeyDown({ key: 'a', preventDefault() { prevented = true; } });
  area.props.onBlur();
  assert.equal(changes.length, 2);
  assert.equal(prevented, false, 'other keys are left alone');
  assert.deepEqual(events, ['start', 'end']);
  const hue = find(tree, node => node.type === 'input')[0];
  assert.equal(hue.props.type, 'range');
  assert.equal(hue.props['aria-label'], 'Accent hue');
  hue.props.onChange({ target: { value: '10' } });
  assert.equal(changes.length, 3);
  assert.notEqual(changes[2], '#336699');
});

test('the hue is remembered while the colour is grey', () => {
  const harness = studioHookHarness();
  const { ColourArea } = loadTs('src/components/studio/inspector/ColourArea.tsx', { react: harness.react });
  const changes = [];
  let hex = '#808080';
  const render = () => harness.render(() => ColourArea({ hex, label: 'Text', onChange: next => { changes.push(next); hex = next; } }));
  let tree = render();
  find(tree, node => node.type === 'input')[0].props.onChange({ target: { value: '200' } });
  assert.deepEqual(changes, [], 'a grey has no hue, so moving it changes nothing yet');
  tree = render();
  assert.equal(find(tree, node => node.type === 'input')[0].props.value, 200, 'but the slider keeps its place');
  find(tree, node => node.props?.role === 'slider')[0].props.onKeyDown({ key: 'ArrowRight', preventDefault() {} });
  assert.equal(codes.hslParts(hex).h > 150 && codes.hslParts(hex).h < 250, true, 'the first colour takes the remembered hue');
});

test('the role row lists five buttons that open their own popover, and an unset colour reads as the template', () => {
  const harness = studioHookHarness();
  const { ColourRoles } = loadTs('src/components/studio/inspector/ColourRoles.tsx', { react: harness.react });
  const tree = harness.render(() => ColourRoles({ theme: { ...theme, accentColor: undefined } }));
  const buttons = find(tree, node => node.type === 'button');
  assert.deepEqual(plain(buttons.map(node => node.props.className)), Array(5).fill('studio-role'));
  assert.deepEqual(plain(buttons.map(node => node.props.popoverTarget)), plain(roles.COLOUR_ROLES.map(role => `studio-colour-pop-${role.key}`)));
  assert.ok(buttons.every(node => node.props['aria-haspopup'] === 'dialog' && node.props['aria-expanded'] === false));
  const pops = find(tree, node => node.props?.popover === 'auto');
  assert.equal(pops.length, 5);
  assert.deepEqual(plain(pops.map(node => node.props.id)), plain(roles.COLOUR_ROLES.map(role => `studio-colour-pop-${role.key}`)));
  assert.ok(pops.every(node => node.props.role === 'dialog' && /colour$/.test(node.props['aria-label'])));
  assert.deepEqual(plain(pops.map(node => React.Children.toArray(node.props.children).length)), [0, 0, 0, 0, 0], 'a closed popover holds no content');
  const accent = buttons[3];
  assert.equal(text(find(accent, node => node.type === 'small')[0]), 'Template');
  assert.equal(find(accent, node => node.type === 'i')[0].props['data-empty'], 'true');
  assert.equal(text(find(buttons[0], node => node.type === 'small')[0]), '#f5f1e8');
});

test('Palette from photo leads to the cover upload until the page has a picture, and offers a choice when it has two', () => {
  const harness = studioHookHarness();
  const { PhotoPalette } = loadTs('src/components/studio/inspector/PhotoPalette.tsx', { react: harness.react });
  let added = 0;
  let tree = harness.render(() => PhotoPalette({ theme, onAddPhoto: () => { added += 1; } }));
  let toggle = find(tree, node => node.props?.className === 'studio-photo-toggle')[0];
  assert.notEqual(toggle.props.disabled, true, 'the button is never greyed out');
  assert.equal(toggle.props['aria-describedby'], 'studio-photo-palette-hint');
  assert.equal(toggle.props['aria-expanded'], undefined, 'with nothing to open it is not a disclosure');
  assert.match(text(find(tree, node => node.props?.id === 'studio-photo-palette-hint')[0]), /^Add a cover photo/);
  toggle.props.onClick();
  assert.equal(added, 1, 'clicking performs the missing step');
  assert.equal(find(harness.render(() => PhotoPalette({ theme, onAddPhoto() {} })), node => node.props?.id === 'studio-photo-palette-panel').length, 0, 'and no empty panel opens');
  tree = harness.render(() => PhotoPalette({ theme, avatarUrl: '/a.webp', onAddPhoto: () => { added += 1; } }));
  toggle = find(tree, node => node.props?.className === 'studio-photo-toggle')[0];
  assert.equal(toggle.props.disabled, undefined);
  assert.equal(toggle.props['aria-controls'], 'studio-photo-palette-panel');
  assert.equal(toggle.props['aria-expanded'], false);
  assert.equal(find(tree, node => node.props?.id === 'studio-photo-palette-hint').length, 0);
  // A cover that is only the avatar fallback is not offered as a second picture.
  const covered = { ...theme, coverImageUrl: '/c.webp' };
  const both = harness.render(() => PhotoPalette({ theme: covered, avatarUrl: '/a.webp' }));
  assert.equal(find(both, node => node.props?.className === 'studio-photo-toggle')[0].props.disabled, undefined);
  const cleared = harness.render(() => PhotoPalette({ theme: { ...theme, coverImageUrl: '' } }));
  assert.equal(find(cleared, node => node.props?.id === 'studio-photo-palette-hint').length, 1, 'an explicitly cleared cover is not a picture');
});

test('photo reading never throws: no document, a failed fetch and a failed image all come back as a message', async () => {
  const bare = loadTs('src/lib/studio/photoPixels.ts');
  const none = await bare.readPhotoPixels('/me.webp');
  assert.equal(none.ok, false);
  assert.ok(none.message.length > 10);
  const failing = loadTs('src/lib/studio/photoPixels.ts', {
    __globals: {
      document: { createElement: () => ({}) },
      fetch: async () => { throw new Error('network'); },
      Image: class { set src(value) { setTimeout(() => this.onerror?.(new Error(String(value))), 0); } },
    },
  });
  const local = await failing.readPhotoPixels('/api/media/me.webp');
  assert.equal(local.ok, false);
  assert.match(local.message, /couldn't open/);
  const remote = await failing.readPhotoPixels('https://other.example/me.webp');
  assert.equal(remote.ok, false);
  assert.match(remote.message, /another site/);
  const tainted = loadTs('src/lib/studio/photoPixels.ts', {
    __globals: {
      document: { createElement: () => ({ getContext: () => ({ drawImage() {}, getImageData() { throw new Error('SecurityError'); } }) }) },
      fetch: async () => { throw new Error('cors'); },
      Image: class { constructor() { this.naturalWidth = 10; this.naturalHeight = 10; } set src(value) { setTimeout(() => this.onload?.(), 0); } },
    },
  });
  const blocked = await tainted.readPhotoPixels('https://other.example/me.webp');
  assert.equal(blocked.ok, false);
  assert.match(blocked.message, /another site/);
});

test('photo reading returns a downscaled pixel sample for a readable same-site picture', async () => {
  const drawn = [];
  const canvas = { width: 0, height: 0, getContext: () => ({ drawImage: (...args) => drawn.push(args.slice(1)), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) }) };
  const reader = loadTs('src/lib/studio/photoPixels.ts', {
    __globals: {
      document: { createElement: () => canvas },
      fetch: async () => ({ ok: true, blob: async () => ({}) }),
      createImageBitmap: async () => ({ width: 640, height: 320, close() {} }),
    },
  });
  const result = await reader.readPhotoPixels('/api/media/me.webp');
  assert.equal(result.ok, true);
  assert.equal(result.width, 64);
  assert.equal(result.height, 32);
  assert.equal(result.data.length, 64 * 32 * 4);
  assert.deepEqual(plain(drawn[0]), [0, 0, 64, 32]);
});

test('the Colour section puts the role row at its head, then Palette from photo, then the colour group', () => {
  const { InspectorColour } = loadTs('src/components/studio/inspector/InspectorSections.tsx');
  const asked = [];
  const element = InspectorColour({ theme: {}, scope: {}, group: id => { asked.push(id); return null; }, colourVisual: React.createElement('i', { id: 'roles' }), colourSlot: React.createElement('i', { id: 'photo' }) });
  assert.deepEqual(asked, ['colors']);
  assert.equal(element.props.visual.props.id, 'roles');
  assert.deepEqual(React.Children.toArray(element.props.children).map(child => child.props.id), ['photo']);
  const fallback = InspectorColour({ theme: { bgColor: '#ffffff' }, scope: {}, group: () => null });
  assert.equal(fallback.props.visual.props['aria-label'] ?? fallback.props.visual.type.name, fallback.props.visual.type.name, 'the plain strip is the fallback head');
});

test('the eyedropper button appears only where the browser has one, commits the picked colour and shrugs off a cancelled pick', async () => {
  const committed = [];
  const render = windowGlobal => {
    const harness = studioHookHarness();
    const { ColourPopover } = loadTs('src/components/studio/inspector/ColourPopover.tsx', { react: harness.react, __globals: windowGlobal });
    return harness.render(() => ColourPopover({ roleKey: 'accentColor', theme, onCommit: hex => committed.push(hex) }));
  };
  assert.equal(find(render({}), node => node.props?.className === 'studio-colour-eyedropper').length, 0, 'no window.EyeDropper, no button');
  const picks = [async () => ({ sRGBHex: '#AABBCC' }), async () => { throw new Error('AbortError'); }];
  const tree = render({ window: { EyeDropper: class { open() { return picks.shift()(); } } } });
  const button = find(tree, node => node.props?.className === 'studio-colour-eyedropper')[0];
  assert.equal(button.props['aria-label'], 'Pick a colour from the screen');
  button.props.onClick();
  await new Promise(resolve => setTimeout(resolve, 5));
  assert.deepEqual(plain(committed), ['#aabbcc']);
  button.props.onClick();
  await new Promise(resolve => setTimeout(resolve, 5));
  assert.deepEqual(plain(committed), ['#aabbcc'], 'a closed picker commits nothing and does not throw');
});

test('a role that fails its readability check says so on its tile, in text and an icon, and the passing ones stay quiet', () => {
  const harness = studioHookHarness();
  const { ColourRoles } = loadTs('src/components/studio/inspector/ColourRoles.tsx', { react: harness.react });
  const dark = { bgStyle: 'solid', bgColor: '#0f1115', titleColor: '#312a23', bioColor: '#eceae4', accentColor: '#c8ff5a', buttonColor: '#312a23', buttonTextColor: '#ffffff' };
  const tree = harness.render(() => ColourRoles({ theme: dark }));
  const tile = key => find(tree, node => node.props?.['data-role'] === key)[0];
  const flag = key => find(tile(key), node => node.props?.className === 'studio-role-flag')[0];
  assert.equal(tile('titleColor').props['data-flag'], 'fail');
  assert.match(text(flag('titleColor')).replace(/[^\d.:]/g, ''), /^1\.\d:1/, 'the ratio is on the tile as text');
  assert.equal(find(flag('titleColor'), node => node.type === 'svg').length + find(flag('titleColor'), node => node.type?.name === 'WarnIcon').length, 1, 'with an icon, so colour is not the only signal');
  for (const key of ['bgColor', 'bioColor', 'accentColor']) assert.equal(flag(key), undefined, `${key} reads well`);
  assert.equal(text(find(tile('bgColor'), node => node.type === 'small')[0]), '#0f1115');
  const upper = harness.render(() => ColourRoles({ theme: { ...dark, bgColor: '#0F1115' } }));
  assert.equal(text(find(find(upper, node => node.props?.['data-role'] === 'bgColor')[0], node => node.type === 'small')[0]), '#0f1115', 'hex is lowercase');
});

test('a Background failing against the Title only reports the Title as failing, and Text keeps its own passing row', () => {
  const harness = studioHookHarness();
  const { ColourPopover } = loadTs('src/components/studio/inspector/ColourPopover.tsx', { react: harness.react });
  const dark = { bgStyle: 'solid', bgColor: '#0f1115', titleColor: '#312a23', bioColor: '#eceae4' };
  const tree = harness.render(() => ColourPopover({ roleKey: 'bgColor', theme: dark, onCommit() {} }));
  const rows = find(tree, node => node.type === 'li' && node.props?.['data-pass'] !== undefined);
  assert.deepEqual(plain(rows.map(row => text(find(row, node => node.type === 'b')[0]))), ['Title', 'Text']);
  assert.deepEqual(plain(rows.map(row => row.props['data-pass'])), ['false', 'true']);
  assert.match(text(find(rows[0], node => node.props?.className === 'studio-contrast-badge')[0]), /^1\.\d:1 · Fail$/);
  assert.match(text(find(rows[1], node => node.props?.className === 'studio-contrast-badge')[0]), /AAA$/);
});

test('Fix for me aims above the line, keeps hue and saturation, and offers a real Undo', () => {
  const harness = studioHookHarness();
  const { ColourPopover } = loadTs('src/components/studio/inspector/ColourPopover.tsx', { react: harness.react });
  const committed = [];
  let undone = 0;
  const dark = { bgStyle: 'solid', bgColor: '#0f1115', titleColor: '#312a23', bioColor: '#eceae4' };
  const props = { roleKey: 'titleColor', theme: dark, onCommit: hex => committed.push(hex), onUndo: () => { undone += 1; } };
  let tree = harness.render(() => ColourPopover(props));
  assert.equal(find(tree, node => node.props?.className === 'studio-colour-undo').length, 0, 'nothing to undo yet');
  find(tree, node => node.props?.className === 'studio-colour-fix')[0].props.onClick();
  const ratio = contrast.contrastBetween(committed[0], '#0f1115');
  assert.ok(ratio >= 4.8 && ratio < 5.6, `aims for about 4.8:1, got ${ratio.toFixed(2)}`);
  assert.equal(codes.hslParts(committed[0]).h, codes.hslParts('#312a23').h, 'hue stays');
  tree = harness.render(() => ColourPopover(props));
  assert.doesNotMatch(text(find(tree, node => node.props?.className === 'studio-colour-message')[0]), /Undo is available/);
  find(tree, node => node.props?.className === 'studio-colour-undo')[0].props.onClick();
  assert.equal(undone, 1);
  tree = harness.render(() => ColourPopover(props));
  assert.equal(find(tree, node => node.props?.className === 'studio-colour-undo').length, 0, 'the button goes once it is used');
  // Without an undo to call there is no button to offer.
  const bare = { ...props, onUndo: undefined };
  tree = harness.render(() => ColourPopover(bare));
  find(tree, node => node.props?.className === 'studio-colour-fix')[0].props.onClick();
  tree = harness.render(() => ColourPopover(bare));
  assert.equal(find(tree, node => node.props?.className === 'studio-colour-undo').length, 0);
});

test('on-page swatches are named for the roles that use them', () => {
  const harness = studioHookHarness();
  const { ColourPopover } = loadTs('src/components/studio/inspector/ColourPopover.tsx', { react: harness.react });
  const tree = harness.render(() => ColourPopover({ roleKey: 'accentColor', theme: { bgColor: '#0f1115', titleColor: '#eceae4', bioColor: '#eceae4', accentColor: '#c8ff5a' }, onCommit() {} }));
  const swatches = find(tree, node => node.props?.title === 'On this page')[0];
  assert.deepEqual(plain(swatches.props.names), { '#0f1115': 'Background', '#eceae4': 'Title, Text', '#c8ff5a': 'Accent' });
});

test('the colour popover keeps its title and Done in view, hover tints stay off touch screens, and the readability card is opaque', () => {
  const fs = require('node:fs');
  const css = fs.readFileSync('src/components/studio/inspector/colour.css', 'utf8');
  assert.match(css, /\.studio-colour-pinned\{position:sticky;top:0/);
  assert.match(css, /\.studio-colour-pinned>\.studio-colour-contrast\{/, 'the readability result and Fix for me sit in the pinned block, under the title');
  assert.match(css, /@media\(hover:hover\)\{\.studio-shell \.studio-role:hover/);
  assert.match(css, /@container \(min-width:380px\)\{\.studio-roles\{grid-template-columns:repeat\(5,/);
  assert.match(css, /\.studio-colour-swatches,\.studio-photo-swatches\{display:grid;grid-template-columns:repeat\(auto-fill,minmax\(44px/);
  const appearance = fs.readFileSync('src/components/studio/appearance.css', 'utf8');
  assert.match(appearance, /\.studio-contrast-status\.has-warning\{[^}]*background:linear-gradient\([^)]*\),var\(--inspector-bg/, 'a see-through tint lets the controls behind it show');
});

test('a popover that wants more room than is under the swatches opens above them when that side is roomier', () => {
  const anchor = { left: 40, top: 400, width: 90, height: 120 };
  const roomy = placement.placePopover({ ...anchor, top: 120 }, { width: 1440, height: 900 }, 340, 560);
  assert.ok(roomy.top !== undefined, 'plenty of room below: under the swatches');
  const flipped = placement.placePopover(anchor, { width: 1440, height: 900 }, 340, 560);
  assert.ok(flipped.bottom !== undefined && flipped.top === undefined, 'less room below than above, and not enough for its content: above');
  const defaultNeed = placement.placePopover(anchor, { width: 1440, height: 900 });
  assert.ok(defaultNeed.top !== undefined, 'without a stated need the old threshold applies');
});

test('role notes say what a template does not do and when Button has nothing to colour', () => {
  assert.deepEqual([...roles.roleNotes('persona', true)], []);
  assert.deepEqual([...roles.roleNotes(null, true)], []);
  assert.match(roles.roleNotes('canvas', true)[0], /cards take Accent, not Button/);
  assert.match(roles.roleNotes('press', true)[0], /Text only reaches form notes/);
  const idle = roles.roleNotes('persona', false);
  assert.equal(idle.length, 1);
  assert.match(idle[0], /featured links and sign-up forms, and this page has none/);
  assert.equal(roles.roleNotes('canvas', false).length, 2);
});
