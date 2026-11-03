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

test('the note says samples are preview-only in one short line and offers Show all only for items the creator hid', () => {
  assert.equal(previewNote(0, 0), null);
  assert.deepEqual({ ...previewNote(3, 0) }, { text: 'Sample items show in this preview only.', showHidden: false });
  assert.deepEqual({ ...previewNote(0, 2) }, { text: '2 items you filled in are hidden.', showHidden: true });
  assert.equal(previewNote(2, 1).text, 'Sample items show in this preview only. 1 item you filled in is hidden.');
});

// --- The template's example photography in the preview (never saved, never published) ---
const fs = require('node:fs');
const path = require('node:path');
const { applyTemplateStarter } = loadTs('src/lib/templates/model.ts');
const { sampleTemplateId, sampleImagery } = loadTs('src/lib/studio/sampleContent.ts');
const { TEMPLATE_PREVIEWS } = loadTs('src/lib/templates/previewContent.ts');
const { TEMPLATES } = loadTs('src/lib/templates/catalog.ts');

const freshDraft = () => ({ id: 'draft', username: '', displayName: '', bio: '', avatarUrl: '', archetypeId: 'bento', planStatus: 'free', trialEndsAt: '', isVerified: false, timezone: 'UTC', socials: [], blocks: [],
  themeConfig: { themePresetId: 'flought-light' } });
const started = (id, input = {}) => applyTemplateStarter(id, freshDraft(), { displayName: 'Mika Park', username: 'mika', ...input });

test('a new Persona draft is drawn with the template portrait it was picked for, while the saved draft stays photo-less', () => {
  const saved = started('persona');
  const snapshot = JSON.stringify(saved);
  assert.equal(sampleTemplateId(saved.blocks), 'persona');
  const drawn = withSampleContent(saved);
  assert.equal(drawn.themeConfig.coverImageUrl, TEMPLATE_PREVIEWS.persona.coverImageUrl);
  assert.match(drawn.themeConfig.coverImageUrl, /^\/showcase\//);
  assert.equal(JSON.stringify(saved), snapshot, 'the saved profile is not mutated');
  assert.ok(!saved.themeConfig.coverImageUrl && !saved.avatarUrl, 'nothing was written into the draft itself');
  assert.notEqual(drawn, saved);
});

test('a Sound draft gets the template avatar and no invented cover', () => {
  const drawn = withSampleContent(started('sound'));
  assert.equal(drawn.avatarUrl, TEMPLATE_PREVIEWS.sound.avatarUrl);
  assert.ok(!drawn.themeConfig.coverImageUrl);
});

test('a photo the creator added always wins over the example photo', () => {
  const own = started('persona', { avatarUrl: 'https://example.com/me.jpg' });
  const withCover = { ...own, themeConfig: { ...own.themeConfig, coverImageUrl: 'https://example.com/cover.jpg' } };
  const drawn = withSampleContent(withCover);
  assert.equal(drawn.avatarUrl, 'https://example.com/me.jpg');
  assert.equal(drawn.themeConfig.coverImageUrl, 'https://example.com/cover.jpg');
  assert.deepEqual({ ...sampleImagery(withCover) }, { avatarUrl: undefined, coverImageUrl: undefined });
});

test('example photos stop once nothing is a sample any more, and an unrecognised draft gets none', () => {
  const draft = started('persona');
  const allOn = { ...draft, blocks: draft.blocks.map(block => ({ ...block, isActive: true })) };
  assert.equal(withSampleContent(allOn), allOn);
  assert.equal(sampleTemplateId([link('x', { title: 'Something nobody templated' })]), undefined);
  assert.deepEqual({ ...sampleImagery({ blocks: [link('x')], avatarUrl: '', themeConfig: {} }) }, {});
});

test('every template with starter items resolves to itself', () => {
  for (const template of TEMPLATES) {
    const blocks = started(template.id).blocks;
    const found = sampleTemplateId(blocks);
    const hasSamples = blocks.some(isSampleBlock);
    assert.equal(found, hasSamples ? template.id : undefined, template.id);
  }
  assert.equal(sampleTemplateId(started('persona').blocks), 'persona');
  assert.equal(sampleTemplateId(started('sound').blocks), 'sound');
});

test('only the preview draws example photography: no save, publish or data-flow module uses it', () => {
  const root = path.resolve('src');
  const users = [];
  (function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(entry.name) && /withSampleContent|sampleImagery/.test(fs.readFileSync(full, 'utf8'))) users.push(path.relative(root, full).split(path.sep).join('/'));
    }
  })(root);
  assert.deepEqual(users.sort(), ['app/studio/page.tsx', 'lib/studio/sampleContent.ts']);
  const page = fs.readFileSync(path.join(root, 'app/studio/page.tsx'), 'utf8');
  const calls = page.split('\n').filter(line => line.includes('withSampleContent('));
  assert.equal(calls.length, 1);
  assert.match(calls[0], /<StudioPreview profile=\{sampling \? withSampleContent\(shown\) : shown\}/, 'it feeds the preview component only');
});

test('the Sample pill is a calm outlined cobalt-tint pill, not a heavy dark one', () => {
  const css = sampleStyles(['a'], ['a']);
  assert.match(css, /border:1px solid #B9C6F5/);
  assert.match(css, /background:#EEF1FF/);
  assert.doesNotMatch(css, /#171b24/);
});

test('a draft whose untitled starter item was saved as "Untitled" still finds its template', () => {
  const sound = started('sound');
  const renamed = { ...sound, blocks: sound.blocks.map((block, index) => index === 0 ? { ...block, title: 'Untitled', type: 'link' } : block) };
  assert.equal(sampleTemplateId(renamed.blocks), 'sound');
  assert.equal(withSampleContent(renamed).avatarUrl, TEMPLATE_PREVIEWS.sound.avatarUrl);
  assert.equal(sampleTemplateId([link('a', { title: 'x' }), link('b', { title: 'y' })]), undefined);
});
