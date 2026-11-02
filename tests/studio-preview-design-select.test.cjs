const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

const targets = loadTs('src/lib/studio/previewDesignTargets.ts');
const { INSPECTOR_SECTIONS } = loadTs('src/components/studio/inspector/sections.ts');
const plain = value => JSON.parse(JSON.stringify(value));

const blocks = [
  { id: 'a', type: 'link' }, { id: 'b', type: 'bento_card' }, { id: 'c', type: 'header_text' },
  { id: 'd', type: 'media_embed' }, { id: 'e', type: 'lead_capture' }, { id: 'f', type: 'audio_track' },
];

test('a name or bio opens Type, with the content action named beside it', () => {
  for (const kind of ['name', 'bio']) {
    const design = targets.designTargetFor({ kind }, blocks);
    assert.equal(design.section, 'type');
    assert.equal(design.label, 'Style: Type');
    assert.equal(design.contentLabel, 'Edit text');
  }
});

test('links and cards open Buttons, headings open Type, and embeds and forms have no design twin', () => {
  assert.equal(targets.designTargetFor({ kind: 'block', blockId: 'a' }, blocks).section, 'buttons');
  assert.equal(targets.designTargetFor({ kind: 'block', blockId: 'b' }, blocks).label, 'Style: Buttons');
  assert.equal(targets.designTargetFor({ kind: 'block', blockId: 'c' }, blocks).section, 'type');
  for (const id of ['d', 'e', 'f']) assert.equal(targets.designTargetFor({ kind: 'block', blockId: id }, blocks), null);
});

test('socials open the icon controls and the photo opens the header controls', () => {
  assert.equal(targets.designTargetFor({ kind: 'socials' }, blocks).section, 'buttons');
  assert.equal(targets.designTargetFor({ kind: 'socials' }, blocks).label, 'Style: Icons');
  assert.equal(targets.designTargetFor({ kind: 'avatar' }, blocks).section, 'layout');
});

test('a cover, a section and a block that no longer exists keep their own behaviour', () => {
  assert.equal(targets.designTargetFor({ kind: 'cover' }, blocks), null);
  assert.equal(targets.designTargetFor({ kind: 'section', sectionId: 's' }, blocks), null);
  assert.equal(targets.designTargetFor({ kind: 'block', blockId: 'gone' }, blocks), null);
});

test('every section a click can open is a real inspector section', () => {
  const known = new Set(INSPECTOR_SECTIONS.map(section => section.id));
  const all = [
    ...['name', 'bio', 'avatar', 'socials'].map(kind => targets.designTargetFor({ kind }, blocks)),
    ...blocks.map(block => targets.designTargetFor({ kind: 'block', blockId: block.id }, blocks)),
    targets.backgroundDesignTarget({}), targets.backgroundDesignTarget({ bgStyle: 'image' }),
  ].filter(Boolean);
  assert.ok(all.length > 6);
  for (const design of all) assert.ok(known.has(design.section), design.section);
});

test('a flat colour page opens the Background colour picker; a picture, gradient, blur or mesh page opens Background', () => {
  for (const theme of [{}, { bgStyle: 'solid' }]) {
    assert.deepEqual(plain(targets.backgroundDesignTarget(theme)), { section: 'colour', label: 'Style: Background', contentLabel: '', role: 'bgColor' });
  }
  for (const bgStyle of ['gradient', 'image', 'blur', 'mesh']) {
    const design = targets.backgroundDesignTarget({ bgStyle });
    assert.equal(design.section, 'background');
    assert.equal(design.role, undefined);
  }
});

function fakeNode(blocked) {
  const node = { closest: selector => (blocked && selector === targets.NOT_BLANK_SELECTOR ? node : null) };
  return node;
}

test('only a click on the page itself, inside the preview, counts as a background click', () => {
  const surface = { contains: node => node !== outside };
  const outside = fakeNode(false);
  assert.equal(targets.isBlankPageClick(fakeNode(false), surface), true);
  assert.equal(targets.isBlankPageClick(fakeNode(true), surface), false);
  assert.equal(targets.isBlankPageClick(outside, surface), false);
  assert.equal(targets.isBlankPageClick(null, surface), false);
  assert.equal(targets.isBlankPageClick(fakeNode(false), null), false);
});

test('the not-blank selector covers regions, controls, the freeform canvas and its handles', () => {
  for (const part of ['.profile-edit-region', 'button', 'a', 'input', '[data-canvas-block]', '.freeform-section-v2', '.canvas-handle']) {
    assert.ok(targets.NOT_BLANK_SELECTOR.split(',').map(item => item.trim()).includes(part), part);
  }
});

const view = { width: 390, height: 800 };
const insets = { side: 8, top: 8, bottom: 84 };
const chip = { width: 250, height: 56 };

test('the chip sits under the region, centred on the click', () => {
  const at = targets.placeChip({ left: 40, top: 300, width: 300, height: 60 }, { x: 200, y: 320 }, chip, view, insets);
  assert.deepEqual(plain(at), { left: 75, top: 370 });
});

test('a key press centres the chip on the region instead of a pointer position', () => {
  const at = targets.placeChip({ left: 40, top: 300, width: 300, height: 60 }, null, chip, view, insets);
  assert.deepEqual(plain(at), { left: 65, top: 370 });
});

test('the chip is pulled inside the window on both sides and never cut off', () => {
  const left = targets.placeChip({ left: 0, top: 100, width: 40, height: 40 }, { x: 4, y: 110 }, chip, view, insets);
  assert.equal(left.left, 8);
  const right = targets.placeChip({ left: 350, top: 100, width: 40, height: 40 }, { x: 386, y: 110 }, chip, view, insets);
  assert.equal(right.left, 390 - 250 - 8);
  const narrow = targets.placeChip({ left: 0, top: 100, width: 300, height: 40 }, { x: 150, y: 110 }, { width: 304, height: 56 }, { width: 320, height: 700 }, insets);
  assert.ok(narrow.left >= 8 && narrow.left + 304 <= 320 - 8);
});

test('with no room below, the chip goes above the region; with no room either way it stays on screen near the click', () => {
  const above = targets.placeChip({ left: 40, top: 640, width: 300, height: 60 }, { x: 200, y: 660 }, chip, view, insets);
  assert.equal(above.top, 640 - 56 - 10);
  const tall = targets.placeChip({ left: 40, top: -100, width: 300, height: 1000 }, { x: 200, y: 400 }, chip, view, insets);
  assert.ok(tall.top >= 8 && tall.top + 56 <= 800 - 84);
  assert.equal(tall.top, 410);
});

test('the chip keeps clear of the bottom dock', () => {
  const at = targets.placeChip({ left: 40, top: 700, width: 300, height: 60 }, { x: 200, y: 720 }, chip, view, insets);
  assert.ok(at.top + 56 <= 800 - 84);
});

test('an ordinary link on a template that styles its own links offers Colour, not an empty Buttons section', () => {
  const link = targets.designTargetFor({ kind: 'block', blockId: 'a' }, blocks, { buttons: false });
  assert.equal(link.section, 'colour');
  assert.equal(link.label, 'Style: Colour');
  assert.equal(link.contentLabel, 'Edit link');
  assert.equal(targets.designTargetFor({ kind: 'block', blockId: 'a' }, blocks, { buttons: true }).label, 'Style: Buttons');
  assert.equal(targets.designTargetFor({ kind: 'socials' }, blocks, { buttons: false }).section, 'buttons');
});

test('the chip can be kept inside the preview frame, not only the window', () => {
  const frame = { side: 8, top: 120, bottom: 300, left: 60, right: 60 };
  const at = targets.placeChip({ left: 0, top: 200, width: 40, height: 40 }, { x: 10, y: 210 }, chip, { width: 390, height: 800 }, frame);
  assert.ok(at.left >= 60 && at.left + 250 <= 390 - 60 + 0.5);
  assert.ok(at.top >= 120 && at.top + 56 <= 800 - 300);
});

test('a chip above the selection stops short of the selection name tag instead of covering it', () => {
  const anchor = { left: 40, top: 640, width: 300, height: 60 };
  const plainAbove = targets.placeChip(anchor, { x: 200, y: 660 }, chip, view, insets);
  const clear = targets.placeChip(anchor, { x: 200, y: 660 }, chip, view, insets, 26);
  assert.equal(plainAbove.top - clear.top, 26, 'the chip moves up by the tag height');
  assert.ok(clear.top + 56 <= 640 - 26, 'its bottom edge is above the tag');
  const below = targets.placeChip({ left: 40, top: 300, width: 300, height: 60 }, { x: 200, y: 320 }, chip, view, insets, 26);
  assert.equal(below.top, 370, 'with room below the chip still goes under the selection, away from the tag');
});
