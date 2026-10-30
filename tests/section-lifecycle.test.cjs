const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const api = loadTs('src/lib/studio/pageLayout.ts', { __globals: { crypto, structuredClone } });
const plain = value => JSON.parse(JSON.stringify(value));
const block = (id, type = 'link', metadata = {}) => ({ id, type, title: id, isActive: true, sortOrder: 99, metadata });
const profile = (blocks = [], pageLayout) => ({ id: 'profile', blocks, ...(pageLayout ? { pageLayout } : {}) });
const section = id => ({ id, arrangement: 'list', columns: 1, mobileColumns: 1, aspect: 'auto', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content' });
const layout = (...ids) => ({ version: 1, enabled: true, sections: ids.map(section) });
const ids = value => plain(value.blocks.map(item => item.id));

test('seed headings retains visible headings, leading content, names and input', () => {
  const source = profile([block('lead'), block('Heading'.repeat(10), 'header_text'), block('item'), block('Last', 'header_text')]);
  const before = plain(source);
  const seeded = api.seedPageLayout(source);
  assert.equal(seeded.pageLayout.sections.length, 3);
  assert.equal(seeded.pageLayout.sections[1].name.length, 40);
  assert.equal(seeded.pageLayout.sections[2].name, 'Last');
  assert.deepEqual(ids(seeded), ids(source));
  assert.equal(seeded.blocks[1].metadata.section, seeded.pageLayout.sections[1].id);
  assert.deepEqual(plain(source), before);
  for (const item of seeded.pageLayout.sections) assert.match(item.id, /^[a-z0-9-]{36}$/);
});

test('first heading avoids empty leading section and overflow headings retain all content', () => {
  const source = profile(Array.from({ length: 15 }, (_, index) => block('heading-' + index, 'header_text')));
  const seeded = api.seedPageLayout(source);
  assert.equal(seeded.pageLayout.sections.length, 12);
  assert.deepEqual(ids(seeded), ids(source));
  assert.equal(seeded.blocks[0].metadata.section, seeded.pageLayout.sections[0].id);
  assert.ok(seeded.blocks.slice(11).every(item => item.metadata.section === seeded.pageLayout.sections[11].id));
});

test('blank mode, no headings and empty profiles each retain content in one list section', () => {
  for (const source of [profile(), profile([block('a')]), profile([block('h', 'header_text'), block('b')])]) {
    const seeded = api.seedPageLayout(source, 'blank');
    assert.equal(seeded.pageLayout.sections.length, 1);
    assert.equal(seeded.pageLayout.sections[0].arrangement, 'list');
    assert.deepEqual(ids(seeded), ids(source));
  }
  assert.equal(api.seedPageLayout(profile()).pageLayout.sections.length, 1);
  assert.equal(api.seedPageLayout(profile([block('a')])).pageLayout.sections.length, 1);
});

test('disabled layouts reenable stored section settings without reseeding headings', () => {
  const stored = layout('a', 'b');
  stored.enabled = false;
  stored.sections[1] = { ...stored.sections[1], columns: 4, name: 'Saved', arrangement: 'grid' };
  const source = profile([block('heading', 'header_text', { section: 'b', span: 4 })], stored);
  const result = api.seedPageLayout(source);
  assert.equal(result.pageLayout.enabled, true);
  assert.deepEqual(plain(result.pageLayout.sections), plain(stored.sections));
  assert.equal(result.blocks[0].metadata.section, 'b');
  assert.equal(result.blocks[0].metadata.span, 4);
});

test('normalization only edits active layouts and repairs unknown memberships stably', () => {
  const dormant = profile([block('a', 'link', { section: 'unknown' })], { ...layout('a'), enabled: false });
  assert.equal(api.normalizeSections(dormant), dormant);
  const legacy = profile([block('a')]);
  assert.equal(api.normalizeSections(legacy), legacy);
  const source = profile([block('b1', 'link', { section: 'b' }), block('lost'), block('a1', 'link', { section: 'a' }), block('bad', 'link', { section: 'unknown' }), block('b2', 'link', { section: 'b' })], layout('a', 'b', 'empty'));
  const before = plain(source);
  const result = api.normalizeSections(source);
  assert.deepEqual(ids(result), ['lost', 'a1', 'bad', 'b1', 'b2']);
  assert.deepEqual(plain(result.blocks.map(item => item.sortOrder)), [0, 1, 2, 3, 4]);
  assert.ok(result.blocks.slice(0, 3).every(item => item.metadata.section === 'a'));
  assert.equal(result.pageLayout.sections.length, 3);
  assert.deepEqual(plain(source), before);
  assert.deepEqual(plain(api.normalizeSectionOrder(source.blocks, source.pageLayout.sections)), plain(result.blocks));
});

test('add appends or inserts after selection with defaults and enforces cap atomically', () => {
  const source = profile([], layout('a', 'b'));
  const appended = api.addSection(source);
  assert.equal(appended.ok, true);
  assert.equal(appended.profile.pageLayout.sections[2].id, appended.sectionId);
  const inserted = api.addSection(source, 'a');
  assert.equal(inserted.profile.pageLayout.sections[1].id, inserted.sectionId);
  assert.equal(inserted.profile.pageLayout.sections[1].gap, 'normal');
  const capped = profile([], layout(...Array.from({ length: 12 }, (_, index) => 's-' + index)));
  const rejected = api.addSection(capped);
  assert.equal(rejected.ok, false);
  assert.equal(rejected.profile, capped);
  assert.equal(api.addSection(source, 'missing').profile, source);
});

test('duplicate section clones all content/settings with valid titles, IDs and no spotlight', () => {
  const product = { v: 1, relationship: 'affiliate', images: [{ url: '/api/media/image', alt: 'Alt' }], price: { amount: 1000, currency: 'USD' } };
  const original = { ...block('item', 'bento_card', { section: 'a', span: 4, product }), title: 'x'.repeat(150), thumbnailUrl: '/api/media/cover', isSpotlight: true };
  const source = profile([original, block('other', 'link', { section: 'b' })], layout('a', 'b'));
  source.pageLayout.sections[0].columns = 4;
  const before = plain(source);
  const result = api.duplicateSection(source, 'a');
  assert.equal(result.ok, true);
  assert.equal(result.profile.pageLayout.sections[1].id, result.sectionId);
  const copy = result.profile.blocks[1];
  assert.notEqual(copy.id, original.id);
  assert.match(copy.id, /^[a-z0-9-]{36}$/);
  assert.equal(copy.title.length, 150);
  assert.ok(copy.title.endsWith(' (copy)'));
  assert.equal(copy.isSpotlight, false);
  assert.equal(copy.thumbnailUrl, original.thumbnailUrl);
  assert.equal(copy.metadata.span, 4);
  assert.deepEqual(plain(copy.metadata.product), product);
  assert.notEqual(copy.metadata.product, original.metadata.product);
  assert.equal(copy.metadata.section, result.sectionId);
  assert.equal(result.profile.pageLayout.sections[1].columns, 4);
  assert.deepEqual(plain(source), before);
});

test('duplicate refuses section or block caps before copying anything', () => {
  for (const source of [profile([], layout(...Array.from({ length: 12 }, (_, index) => 's-' + index))), profile(Array.from({ length: 31 }, (_, index) => block('item-' + index, 'link', { section: 'a' })), layout('a'))]) {
    const result = api.duplicateSection(source, source.pageLayout.sections[0].id);
    assert.equal(result.ok, false);
    assert.equal(result.profile, source);
  }
});

test('delete moves blocks to previous end or next start and cannot remove final section', () => {
  const source = profile([block('a', 'link', { section: 'a' }), block('b', 'link', { section: 'b' }), block('c', 'link', { section: 'c' })], layout('a', 'b', 'c'));
  const middle = api.deleteSection(source, 'b').profile;
  assert.deepEqual(ids(middle), ['a', 'b', 'c']);
  assert.equal(middle.blocks[1].metadata.section, 'a');
  const first = api.deleteSection(source, 'a').profile;
  assert.deepEqual(ids(first), ['a', 'b', 'c']);
  assert.equal(first.blocks[0].metadata.section, 'b');
  const last = profile([block('one')], layout('a'));
  const rejected = api.deleteSection(last, 'a');
  assert.equal(rejected.ok, false);
  assert.equal(rejected.error, 'A page needs at least one section');
  assert.equal(rejected.profile, last);
  assert.equal(api.deleteSection(source, 'missing').profile, source);
});

test('settings normalize invalid values, preserve identity and never rewrite stored spans', () => {
  const source = profile([block('a', 'link', { section: 'a', span: 4 })], layout('a'));
  const result = api.updateSection(source, 'a', { id: 'different', columns: 0, arrangement: 'nonsense', name: 'n'.repeat(60) });
  assert.equal(result.ok, true);
  assert.equal(result.profile.pageLayout.sections[0].id, 'a');
  assert.equal(result.profile.pageLayout.sections[0].columns, 1);
  assert.equal(result.profile.pageLayout.sections[0].arrangement, 'list');
  assert.equal(result.profile.pageLayout.sections[0].name.length, 40);
  assert.equal(result.profile.blocks[0].metadata.span, 4);
  assert.equal(api.updateSection(source, 'missing', {}).profile, source);
});

test('section names can be cleared, typed with a trailing space and renamed on both responsive and freeform layouts', () => {
  const { validatePageLayout } = loadTs('src/lib/validation/pageLayout.ts');
  const freeform = { version: 2, enabled: true, sections: [{ ...section('a'), name: 'Old' }], canvas: { version: 1, sections: [] } };
  const responsive = { version: 1, enabled: true, sections: [{ ...section('a'), name: 'Old' }] };
  for (const [label, base] of [['responsive', responsive], ['freeform', freeform]]) {
    const source = profile([block('a', 'link', { section: 'a' })], base);
    for (const [typed, expected] of [['', undefined], ['   ', undefined], ['Shop ', 'Shop'], [' My shop', 'My shop'], ['My shop', 'My shop']]) {
      const result = api.updateSection(source, 'a', { name: typed });
      assert.equal(result.ok, true, `${label} ${JSON.stringify(typed)}`);
      const saved = result.profile.pageLayout.sections[0];
      assert.equal(saved.name, expected, `${label} ${JSON.stringify(typed)}`);
      assert.equal(Object.hasOwn(saved, 'name'), expected !== undefined, `${label} ${JSON.stringify(typed)} drops the key when empty`);
      assert.ok(validatePageLayout(plain(result.profile.pageLayout)), `${label} ${JSON.stringify(typed)} is accepted by the server validator`);
      assert.deepEqual(plain(validatePageLayout(plain(result.profile.pageLayout)).sections[0]), plain(saved), `${label} ${JSON.stringify(typed)} validates unchanged`);
    }
    assert.equal(api.updateSection(source, 'a', { gap: 'roomy' }).profile.pageLayout.sections[0].name, 'Old', `${label} keeps the name when the patch omits it`);
    assert.equal(api.updateSection(source, 'a', { name: 'a\u0000b' }).ok, false, `${label} still rejects unsafe names`);
  }
});

test('exact section and block caps succeed with unique duplicate IDs and stable content', () => {
  const eleven = profile([], layout(...Array.from({ length: 11 }, (_, index) => 's-' + index)));
  assert.equal(api.addSection(eleven).profile.pageLayout.sections.length, 12);
  assert.equal(api.duplicateSection(eleven, 's-0').profile.pageLayout.sections.length, 12);
  const source = profile(Array.from({ length: 58 }, (_, index) => block('item-' + index, 'link', { section: index < 2 ? 'a' : 'b' })), layout('a', 'b'));
  const result = api.duplicateSection(source, 'a');
  assert.equal(result.ok, true);
  assert.equal(result.profile.blocks.length, 60);
  assert.equal(new Set(result.profile.blocks.map(item => item.id)).size, 60);
  assert.deepEqual(plain(result.profile.blocks.slice(0, 4).map(item => item.title)), ['item-0', 'item-1', 'item-0 (copy)', 'item-1 (copy)']);
  assert.equal(api.duplicateSection(source, 'missing').profile, source);
});

test('deletion repairs interleaved memberships before moving every block in order', () => {
  const source = profile([block('b1', 'link', { section: 'b' }), block('a1', 'link', { section: 'a' }), block('b2', 'link', { section: 'b' }), block('a2', 'link', { section: 'a' }), block('c1', 'link', { section: 'c' })], layout('a', 'b', 'c'));
  const before = plain(source);
  const deleted = api.deleteSection(source, 'b').profile;
  assert.deepEqual(ids(deleted), ['a1', 'a2', 'b1', 'b2', 'c1']);
  assert.ok(deleted.blocks.slice(0, 4).every(item => item.metadata.section === 'a'));
  const first = api.deleteSection(source, 'a').profile;
  assert.deepEqual(ids(first), ['a1', 'a2', 'b1', 'b2', 'c1']);
  assert.ok(first.blocks.slice(0, 4).every(item => item.metadata.section === 'b'));
  assert.deepEqual(plain(source), before);
});

test('arrangement and column changes leave stored span values intact', () => {
  let current = profile([block('a', 'link', { section: 'a', span: 4 })], layout('a'));
  for (const arrangement of ['grid', 'list', 'carousel', 'grid']) {
    current = api.updateSection(current, 'a', { columns: 1, arrangement }).profile;
    assert.equal(current.blocks[0].metadata.span, 4);
  }
});
