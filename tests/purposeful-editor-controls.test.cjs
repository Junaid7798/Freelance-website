const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { loadTs } = require('./helpers.cjs');

function find(node, label) {
  if (!node || typeof node !== 'object') return undefined;
  if (node.props?.label === label) return node;
  for (const child of React.Children.toArray(node.props?.children)) {
    const match = find(child, label);
    if (match) return match;
  }
  return undefined;
}

test('cover controls show legacy avatar fallback and allow explicit clearing without changing background', () => {
  const { HeaderControls } = loadTs('src/components/studio/ThemeControls.tsx', { './ImageUpload': { ImageUpload: () => null } });
  const avatarUrl = 'https://example.com/portrait.webp';
  for (const [theme, archetypeId] of [[{ headerLayout: 'banner' }, 'bento'], [{ headerLayout: 'hero' }, 'bento'], [{}, 'editorial']]) {
    let patch;
    const tree = HeaderControls({ theme, archetypeId, avatarUrl, onChange: next => { patch = next; } });
    const cover = find(tree, 'Cover image');
    assert.equal(cover.props.value, avatarUrl);
    cover.props.onChange('');
    assert.equal(patch.coverImageUrl, '');
    assert.deepEqual(Object.keys(patch), ['coverImageUrl']);
  }
  const cleared = HeaderControls({ theme: { headerLayout: 'banner', coverImageUrl: '', bgImageUrl: 'https://example.com/background.webp' }, avatarUrl, onChange() {} });
  assert.equal(find(cleared, 'Cover image').props.value, '');
  const unknown = HeaderControls({ theme: { headerLayout: 'hero', presentation: 'future-family' }, avatarUrl, onChange() {} });
  assert.equal(find(unknown, 'Cover image').props.value, avatarUrl);
});

test('product and menu card prices remain editable and clearing preserves other metadata', () => {
  const { SpecializedFields } = loadTs('src/components/studio/SpecializedFields.tsx');
  const block = { id: 'dish', type: 'bento_card', title: 'My dish', isActive: true, sortOrder: 0, metadata: { price: '$18', colSpan: 2, badgeText: 'Seasonal' } };
  let patch;
  const tree = SpecializedFields({ block, onChange: next => { patch = next; } });
  const price = find(tree, 'Price');
  assert.equal(price.props.value, '$18');
  price.props.onChange('$21');
  assert.equal(patch.metadata.price, '$21');
  assert.equal(patch.metadata.colSpan, 2);
  assert.equal(patch.metadata.badgeText, 'Seasonal');
  price.props.onChange('');
  assert.equal(patch.metadata.price, '');
  assert.equal(block.metadata.price, '$18');
  find(tree, 'Label').props.onChange('');
  assert.equal(patch.metadata.badgeText, '');
  assert.equal(patch.metadata.price, '$18');
});

test('new presentation cover controls omit avatar fallback and retain explicit and background covers', () => {
  const { HeaderControls } = loadTs('src/components/studio/ThemeControls.tsx', { './ImageUpload': { ImageUpload: () => null } });
  const avatarUrl = 'https://example.com/portrait.webp';
  const background = 'https://example.com/background.webp';
  const ownCover = 'https://example.com/cover.webp';
  for (const [extra, expected] of [[{}, ''], [{ bgImageUrl: background }, background], [{ coverImageUrl: ownCover }, ownCover], [{ bgImageUrl: background, coverImageUrl: '' }, '']]) {
    let patch;
    const tree = HeaderControls({ theme: { headerLayout: 'hero', presentation: 'portrait', ...extra }, avatarUrl, onChange: next => { patch = next; } });
    const cover = find(tree, 'Cover image');
    assert.equal(cover.props.value, expected);
    cover.props.onChange('');
    assert.equal(patch.coverImageUrl, '');
    assert.deepEqual(Object.keys(patch), ['coverImageUrl']);
  }
});
