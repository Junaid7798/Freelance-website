const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

const { validateTheme } = loadTs('src/lib/validation/theme.ts');
const { createBlankProfile } = loadTs('src/lib/studio/model.ts');
const imageMocks = {
  SafeImage: props => props.src ? React.createElement('img', { src: props.src, alt: props.alt || '' }) : React.createElement('div', { 'data-image-fallback': true }),
  BrandMark: () => null,
  ProductThumb: () => null,
};
const mocks = { '@/components/SafeImage': imageMocks, '@/lib/schedule': { useScheduleNow: () => Date.now() } };
const { ProfilePage } = loadTs('src/components/profile/ProfilePage.tsx', mocks);
const { ProfileHeader } = loadTs('src/components/profile/ProfileHeader.tsx', mocks);

function profile(theme = {}) {
  return { ...createBlankProfile('my-page'), displayName: 'My own name', bio: 'My own words', avatarUrl: 'https://example.com/avatar.webp',
    themeConfig: { ...validateTheme(theme), ...theme }, blocks: [
      { id: 'heading', type: 'header_text', title: 'My experience', subtitle: 'My own experience, in my own words.', sortOrder: 0, isActive: true },
      { id: 'destination', type: 'link', title: 'My work', destinationUrl: 'https://example.com/work', sortOrder: 1, isActive: true },
      { id: 'media', type: 'media_embed', title: 'My film', sortOrder: 2, isActive: true, metadata: { embedType: 'youtube', embedId: 'abcdefghi' } },
    ] };
}

test('optional compositions preserve legacy absence, reject unknown layouts and round-trip cleared covers', () => {
  const legacy = validateTheme({ bgImageUrl: 'https://example.com/background.webp' });
  assert.equal(legacy.contentLayout, undefined);
  assert.equal(legacy.coverImageUrl, undefined);
  for (const contentLayout of ['stack', 'grid', 'editorial', 'directory', 'agenda']) {
    const theme = validateTheme({ ...legacy, contentLayout, coverImageUrl: '' });
    assert.equal(theme.contentLayout, contentLayout);
    assert.equal(validateTheme(JSON.parse(JSON.stringify(theme))).coverImageUrl, '');
    assert.equal(theme.bgImageUrl, legacy.bgImageUrl);
  }
  assert.throws(() => validateTheme({ contentLayout: 'masonry' }), /unsupported/);
  assert.throws(() => validateTheme({ coverImageUrl: 'javascript:alert(1)' }), /complete http/);
});

test('explicit cover clearing omits imagery while legacy cover and page background remain independent', () => {
  const base = profile({ headerLayout: 'banner', bgImageUrl: 'https://example.com/background.webp' });
  const render = value => renderToStaticMarkup(React.createElement(ProfileHeader, { profile: value }));
  assert.match(render(base), /src="https:\/\/example.com\/background.webp"/);
  const cleared = render({ ...base, themeConfig: { ...base.themeConfig, coverImageUrl: '' } });
  assert.doesNotMatch(cleared, /background.webp|data-image-fallback/);
  const ownCover = render({ ...base, themeConfig: { ...base.themeConfig, coverImageUrl: 'https://example.com/cover.webp' } });
  assert.match(ownCover, /cover.webp/);
  assert.doesNotMatch(ownCover, /background.webp/);
  assert.equal(base.themeConfig.bgImageUrl, 'https://example.com/background.webp');
});

test('compositions retain content order and render section descriptions in preview and publication', () => {
  for (const contentLayout of [undefined, 'stack', 'grid', 'editorial', 'directory', 'agenda']) {
    const html = renderToStaticMarkup(React.createElement(ProfilePage, { profile: profile({ contentLayout }), layout: 'bento' }));
    assert.match(html, /My own experience, in my own words/);
    assert.ok(html.indexOf('My experience') < html.indexOf('My work'));
    assert.ok(html.indexOf('My work') < html.indexOf('My film'));
    assert.equal(html.includes('data-content-layout='), contentLayout !== undefined);
    assert.doesNotMatch(html, /profile-edit-button/);
  }
});

test('edit regions expose named sibling buttons and leave visitor content inert', () => {
  const { PreviewEditRegion } = loadTs('src/components/profile/PreviewEditRegion.tsx');
  const edits = [];
  const target = { kind: 'block', blockId: 'my-block' };
  const region = PreviewEditRegion({ editing: { onEdit: next => edits.push(next), selectedTarget: target }, target,
    label: 'Edit my work', children: React.createElement('a', { href: 'https://example.com' }, 'My work') });
  const [visual, button] = React.Children.toArray(region.props.children);
  assert.equal(visual.props.inert, true);
  assert.equal(button.type, 'button');
  assert.equal(button.props['aria-label'], 'Edit my work');
  assert.equal(button.props['aria-pressed'], true);
  button.props.onClick();
  assert.equal(edits[0].blockId, 'my-block');
});

test('Studio editing suppresses media and public rendering ignores editor requests', () => {
  const editing = { onEdit() {} };
  const render = props => renderToStaticMarkup(React.createElement(ProfilePage, { profile: profile(), layout: 'bento', editing, ...props }));
  const studio = render({ preview: true, interactivePreview: false });
  assert.match(studio, /Edit name: My own name/);
  assert.match(studio, /Edit My work/);
  assert.match(studio, /inert=""/);
  assert.doesNotMatch(studio, /<iframe|<audio/);
  assert.doesNotMatch(render({ preview: false }), /profile-edit-button|data-editing/);
  assert.doesNotMatch(render({ preview: true, interactivePreview: true }), /profile-edit-button/);
});
