const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
const { mocks: engineMocks, block: engineBlock, profile: engineProfile, render: renderEngine } = require('./engine-render-harness.cjs');

const globals = { __globals: { crypto, structuredClone } };
const reveal = loadTs('src/components/studio/previewReveal.ts', globals);
const editing = loadTs('src/lib/studio/previewEditing.ts', globals);
const { previewBlockNote } = loadTs('src/lib/studio/blockRowStatus.ts', globals);
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', globals);
const legacyMocks = { ...engineMocks, '@/components/SafeImage': { ...engineMocks['@/components/SafeImage'], ProductThumb: props => props.src ? React.createElement('img', { src: props.src, alt: '' }) : null } };
const { ProfilePage } = loadTs('src/components/profile/ProfilePage.tsx', legacyMocks);

const plain = value => JSON.parse(JSON.stringify(value));
const NOW = Date.parse('2026-10-24T12:00:00Z');
const HIDDEN = title => `“${title}” is hidden, so it isn't on your page.`;

function legacyProfile() {
  return { ...createBlankProfile('s2'), id: 's2', displayName: 'Sample', blocks: [
    { id: 'first', type: 'link', title: 'First', destinationUrl: 'https://example.com/1', sortOrder: 0, isActive: true },
    { id: 'second', type: 'header_text', title: 'Second', sortOrder: 1, isActive: true },
  ] };
}

test('block regions carry data-edit-target only when the Studio opts in (legacy renderer)', () => {
  const own = legacyProfile();
  const html = annotate => renderToStaticMarkup(React.createElement(ProfilePage, { profile: own, layout: 'bento', preview: true,
    editing: { onEdit: () => {}, selectedTarget: { kind: 'name' }, ...(annotate === undefined ? {} : { annotate }) } }));
  const opted = html(true);
  assert.match(opted, /data-edit-target="block:first"/);
  assert.match(opted, /data-edit-target="block:second"/);
  assert.equal((opted.match(/data-edit-target=/g) || []).length, 2, 'only block regions are annotated');
  assert.doesNotMatch(html(false), /data-edit-target/);
  assert.doesNotMatch(html(undefined), /data-edit-target/, 'the golden editing mode passes no annotate flag');
  // Opting in adds the attribute and nothing else.
  assert.equal(opted.replace(/ data-edit-target="[^"]*"/g, ''), html(undefined));
});

test('block regions carry data-edit-target only when the Studio opts in (engine renderer)', () => {
  const own = engineProfile('sound');
  own.blocks.push(engineBlock('audio', 'audio_track'), engineBlock('film', 'media_embed'), engineBlock('mail', 'lead_capture'));
  const withFlag = renderEngine(own, { preview: true, editing: { onEdit: () => {}, annotate: true } });
  for (const item of own.blocks) assert.match(withFlag, new RegExp(`data-edit-target="block:${item.id}"`));
  const withoutFlag = renderEngine(own, { preview: true, editing: { onEdit: () => {} } });
  assert.doesNotMatch(withoutFlag, /data-edit-target/);
  assert.equal(withFlag.replace(/ data-edit-target="[^"]*"/g, ''), withoutFlag);
  assert.doesNotMatch(renderEngine(own, { preview: true, interactivePreview: true, editing: { onEdit: () => {}, annotate: true } }), /data-edit-target/, 'Test links mode has no regions');
});

test('previewEditAnnotation names blocks only and ignores other targets', () => {
  assert.equal(editing.previewEditAnnotation({ onEdit() {}, annotate: true }, { kind: 'block', blockId: 'a b' }), 'block:a b');
  assert.equal(editing.previewEditAnnotation({ onEdit() {}, annotate: true }, { kind: 'name' }), undefined);
  assert.equal(editing.previewEditAnnotation({ onEdit() {} }, { kind: 'block', blockId: 'a' }), undefined);
});

test('the golden editing mode and the Studio page set annotate as specified', () => {
  const golden = fs.readFileSync('tests/engine-legacy-golden.test.cjs', 'utf8');
  assert.doesNotMatch(golden, /annotate/, 'golden markup hashes are measured without annotate');
  const page = fs.readFileSync('src/app/studio/page.tsx', 'utf8');
  assert.match(page, /selectedTarget: preview\.selectedTarget, annotate: true/);
});

test('revealScrollTop leaves a fully visible block alone and otherwise puts it 24px from the top', () => {
  const view = { scrollTop: 500, viewportHeight: 600, scrollHeight: 3000 };
  assert.equal(reveal.revealScrollTop({ ...view, targetTop: 40, targetHeight: 100 }), null, 'inside the viewport');
  assert.equal(reveal.revealScrollTop({ ...view, targetTop: 0, targetHeight: 600 }), null, 'exactly filling the viewport');
  assert.equal(reveal.revealScrollTop({ ...view, targetTop: 900, targetHeight: 80 }), 500 + 900 - 24, 'below the fold');
  assert.equal(reveal.revealScrollTop({ ...view, targetTop: -300, targetHeight: 80 }), 500 - 300 - 24, 'above the top');
  assert.equal(reveal.revealScrollTop({ ...view, targetTop: 560, targetHeight: 80 }), 500 + 560 - 24, 'partly cut off at the bottom');
  assert.equal(reveal.revealScrollTop({ ...view, targetTop: -10, targetHeight: 80 }), 500 - 10 - 24, 'partly cut off at the top');
});

test('revealScrollTop clamps to the scrollable range and ignores unusable measurements', () => {
  const view = { viewportHeight: 600, scrollHeight: 1000 };
  assert.equal(reveal.revealScrollTop({ ...view, scrollTop: 0, targetTop: 800, targetHeight: 100 }), 400, 'cannot scroll past the end');
  assert.equal(reveal.revealScrollTop({ ...view, scrollTop: 100, targetTop: -90, targetHeight: 50 }), 0, 'cannot scroll above the start');
  assert.equal(reveal.revealScrollTop({ ...view, scrollTop: 400, targetTop: 650, targetHeight: 80 }), null, 'already as far down as it can go');
  assert.equal(reveal.revealScrollTop({ scrollTop: 0, viewportHeight: 600, scrollHeight: 600, targetTop: 700, targetHeight: 50 }), null, 'content shorter than the viewport');
  assert.equal(reveal.revealScrollTop({ ...view, scrollTop: 0, targetTop: 800, targetHeight: 3000 }), 400, 'a block taller than the viewport still aligns near its top');
  assert.equal(reveal.revealScrollTop({ ...view, scrollTop: Number.NaN, targetTop: 800, targetHeight: 10 }), null);
  assert.equal(reveal.revealScrollTop({ ...view, viewportHeight: 0, scrollTop: 0, targetTop: 800, targetHeight: 10 }), null);
  assert.equal(reveal.REVEAL_MARGIN, 24);
  assert.equal(reveal.REVEAL_DURATION_MS, 240);
});

test('changedBlockId finds what an undo or redo step touched', () => {
  const make = (...ids) => ids.map((id, index) => ({ id, type: 'link', title: id, isActive: true, sortOrder: index }));
  assert.equal(reveal.changedBlockId(make('a', 'b'), make('a', 'b', 'c')), 'c', 'a block that came back');
  assert.equal(reveal.changedBlockId(make('a', 'b', 'c'), make('a', 'b')), null, 'a block that went away');
  assert.equal(reveal.changedBlockId(make('a', 'b', 'c', 'd'), make('d', 'a', 'b', 'c')), 'd', 'the block that moved furthest');
  const hidden = make('a', 'b').map(item => item.id === 'b' ? { ...item, isActive: false } : item);
  assert.equal(reveal.changedBlockId(make('a', 'b'), hidden), 'b', 'a block that changed in place');
  assert.equal(reveal.changedBlockId(make('a'), make('a')), null);
});

test('hidden and scheduled-out blocks get a note and visible blocks do not', () => {
  const base = { id: 'x', type: 'link', title: 'Spring sale', isActive: true, sortOrder: 0 };
  const note = (patch, now = NOW) => plain(previewBlockNote({ ...base, ...patch }, now, 'UTC'));
  assert.deepEqual(note({ isActive: false }), { kind: 'hidden', text: HIDDEN('Spring sale') });
  assert.deepEqual(note({ scheduleStart: '2026-11-03T09:00:00Z' }), { kind: 'upcoming', text: '“Spring sale” starts showing on 3 Nov.' });
  assert.deepEqual(note({ scheduleEnd: '2026-10-01T09:00:00Z' }), { kind: 'expired', text: '“Spring sale” stopped showing on 1 Oct.' });
  assert.equal(note({}), null);
  assert.equal(note({ scheduleStart: '2026-10-01T00:00:00Z', scheduleEnd: '2026-12-01T00:00:00Z' }), null, 'inside its window');
  assert.equal(plain(previewBlockNote({ ...base, scheduleStart: '2026-11-03T09:00:00Z' }, undefined, 'UTC')), null, 'no note before the clock exists');
  assert.equal(note({ title: '', isActive: false }).text, HIDDEN('Untitled'));
});

test('the preview reveal sets scrollTop on the viewport and skips hidden and Test-mode previews', () => {
  const source = fs.readFileSync('src/components/studio/previewReveal.ts', 'utf8');
  assert.doesNotMatch(source, /scrollIntoView/);
  assert.match(source, /viewport\.scrollTop = /);
  assert.match(source, /\.studio-preview-viewport/);
  assert.match(source, /offsetParent === null/);
  assert.match(source, /options\.mode === 'test'/);
  assert.match(source, /prefers-reduced-motion: reduce/);
  const css = fs.readFileSync('src/components/profile/preview-editing.css', 'utf8');
  assert.match(css, /\.profile-edit-region\[data-selected=true\]/, 'the existing selected-region style is the highlight');
});
