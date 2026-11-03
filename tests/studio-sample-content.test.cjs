const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

const { isSampleBlock, sampleTagIds, sampleBlockIds, creatorHiddenCount, showCreatorHidden, withSampleContent, sampleStyles, previewNote } = loadTs('src/lib/studio/sampleContent.ts');

const link = (id, extra = {}) => ({ id, type: 'link', title: id, isActive: false, sortOrder: 0, ...extra });
const filledIn = (id, extra = {}) => link(id, { destinationUrl: 'https://example.com/' + id, ...extra });

test('only items that are off because they were never filled in count as samples', () => {
  const blocks = [link('sample'), filledIn('hidden-by-you'), filledIn('showing', { isActive: true }), link('typed-title-only', { isActive: true })];
  assert.deepEqual([...sampleBlockIds(blocks)], ['sample']);
  assert.equal(isSampleBlock(blocks[1]), false);
  assert.equal(isSampleBlock(blocks[2]), false);
  assert.equal(isSampleBlock(blocks[3]), false);
  assert.equal(creatorHiddenCount(blocks), 1);
});

test('the preview profile switches samples on and leaves everything the creator did alone, without mutating the saved profile', () => {
  const saved = { name: 'Ada', blocks: [link('a'), filledIn('b'), filledIn('c', { isActive: true })] };
  const copy = JSON.stringify(saved);
  const drawn = withSampleContent(saved);
  assert.equal(JSON.stringify(saved), copy);
  assert.deepEqual(drawn.blocks.map(block => block.isActive), [true, false, true]);
  assert.equal(drawn.name, 'Ada');
  const plain = { blocks: [filledIn('x', { isActive: true })] };
  assert.equal(withSampleContent(plain), plain);
});

test('Show all only switches back on what the creator hid, never a sample', () => {
  const blocks = [link('a'), filledIn('b'), filledIn('c', { isActive: true })];
  assert.deepEqual(showCreatorHidden(blocks).map(block => block.isActive), [false, true, true]);
});

test('sample styling targets the preview only and skips ids that are not plain tokens', () => {
  const css = sampleStyles(['6f9619ff-8b86-d011-b42d-00c04fc964ff', 'bad"] x{', 'ok_id']);
  assert.match(css, /\.studio-preview-viewport \[data-edit-target="block:6f9619ff-8b86-d011-b42d-00c04fc964ff"\]/);
  assert.match(css, /block:ok_id/);
  assert.doesNotMatch(css, /bad/);
  assert.match(css, /content:"Sample"/);
  assert.equal(sampleStyles([]), '');
  assert.equal(sampleStyles(['bad"]']), '');
});

test('section headings are samples but carry no tag, and the tag sits on the item edge', () => {
  const blocks = [link('a'), link('h', { type: 'header_text' }), filledIn('c')];
  assert.deepEqual([...sampleBlockIds(blocks)], ['a', 'h']);
  assert.deepEqual([...sampleTagIds(blocks)], ['a']);
  const css = sampleStyles(['a', 'h'], ['a']);
  assert.match(css, /block:h"\]/, 'the heading is still greyed with the other samples');
  assert.equal((css.match(/::after/g) || []).length, 1, 'only the tagged item gets a pill');
  assert.doesNotMatch(css, /block:h"\]::after/);
  assert.match(css, /top:-9px/);
  assert.doesNotMatch(sampleStyles(['h'], []), /Sample/, 'nothing tagged, no pill rule');
});

test('the note explains samples in plain words and offers Show all only for items the creator hid', () => {
  assert.equal(previewNote(0, 0), null);
  assert.deepEqual({ ...previewNote(3, 0) }, { text: 'Items tagged Sample are placeholders. They show only in this preview. Switch one on and fill it in to put it on your page.', showHidden: false });
  assert.deepEqual({ ...previewNote(0, 2) }, { text: '2 items you filled in are hidden.', showHidden: true });
  assert.equal(previewNote(2, 1).text, 'Items tagged Sample are placeholders. They show only in this preview. Switch one on and fill it in to put it on your page. 1 item you filled in is hidden.');
});
