const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

const { validateTheme } = loadTs('src/lib/validation/theme.ts');
const { PRESENTATIONS } = loadTs('src/lib/themeTypes.ts');
const { createBlankProfile } = loadTs('src/lib/studio/model.ts');
const { resolveProfileCover, fullWidthGridCards } = loadTs('src/components/profile/presentation.ts');
const { applyThemePreset } = loadTs('src/lib/themePresets.ts');
const { createBrandTheme } = loadTs('src/lib/brandTheme.ts');
const { resetThemeSection } = loadTs('src/lib/studio/themeReset.ts');
const imageMocks = {
  SafeImage: props => props.src ? React.createElement('img', { src: props.src, alt: props.alt || '', className: props.className, width: props.width, height: props.height }) : React.createElement('div', { 'data-image-fallback': true }),
  BrandMark: () => null,
  ProductThumb: props => props.src ? React.createElement('img', { src: props.src, className: 'profile-thumb', alt: '' }) : null,
};
const mocks = { '@/components/SafeImage': imageMocks, '@/lib/schedule': { useScheduleNow: () => Date.now() } };
const { ProfilePage } = loadTs('src/components/profile/ProfilePage.tsx', mocks);
const { ProfileHeader } = loadTs('src/components/profile/ProfileHeader.tsx', mocks);

function profile(theme = {}, blocks) {
  return { ...createBlankProfile('my-page'), displayName: 'My own name', bio: 'My own introduction', avatarUrl: 'https://example.com/avatar.webp',
    themeConfig: { ...validateTheme(theme), ...theme }, blocks: blocks || [
      { id: 'heading', type: 'header_text', title: 'Selected work', sortOrder: 0, isActive: true },
      { id: 'work', type: 'bento_card', title: 'My own project', thumbnailUrl: 'https://example.com/work.webp', destinationUrl: 'https://example.com/work', sortOrder: 1, isActive: true },
      { id: 'contact', type: 'link', title: 'Contact me', destinationUrl: 'mailto:hello@example.com', sortOrder: 2, isActive: true },
    ] };
}

function render(value, props = {}) {
  return renderToStaticMarkup(React.createElement(ProfilePage, { profile: value, layout: 'bento', ...props }));
}

test('presentation is explicit, validated and backward compatible', () => {
  for (const presentation of PRESENTATIONS) {
    assert.equal(validateTheme({ presentation }).presentation, presentation);
    assert.equal(validateTheme(JSON.parse(JSON.stringify({ presentation }))).presentation, presentation);
  }
  for (const value of [{}, { presentation: 'future-family' }, { presentation: null }, { presentation: 2 }, { themePresetId: 'template-persona' }]) {
    assert.equal(Object.hasOwn(validateTheme(value), 'presentation'), false);
    assert.doesNotMatch(render(profile(value)), /data-presentation=/);
  }
});

test('legacy covers retain avatar fallback and explicit clearing while new covers never upscale the avatar', () => {
  const base = profile({ headerLayout: 'hero' });
  const legacy = renderToStaticMarkup(React.createElement(ProfileHeader, { profile: base }));
  assert.match(legacy, /profile-header-hero/);
  assert.equal((legacy.match(/src="https:\/\/example.com\/avatar.webp"/g) || []).length, 2);
  for (const presentation of PRESENTATIONS) {
    const next = { ...base, themeConfig: { ...base.themeConfig, presentation } };
    assert.equal(resolveProfileCover(next).source, 'avatar');
    assert.equal(resolveProfileCover(next).visible, false);
    const html = renderToStaticMarkup(React.createElement(ProfileHeader, { profile: next }));
    assert.match(html, /profile-header-classic/);
    assert.equal((html.match(/src="https:\/\/example.com\/avatar.webp"/g) || []).length, 1);
    assert.doesNotMatch(html, /class="profile-cover"/);
  }
});

test('new explicit covers and page background fallback are independent, with cleared covers compact', () => {
  const base = profile({ presentation: 'portrait', headerLayout: 'hero', bgImageUrl: 'https://example.com/background.webp' });
  assert.equal(resolveProfileCover(base).source, 'background');
  assert.equal(resolveProfileCover(base).visible, true);
  const ownCover = { ...base, themeConfig: { ...base.themeConfig, coverImageUrl: 'https://example.com/cover.webp' } };
  assert.equal(resolveProfileCover(ownCover).source, 'explicit');
  assert.equal(resolveProfileCover(ownCover).url, 'https://example.com/cover.webp');
  const cleared = { ...base, themeConfig: validateTheme({ ...base.themeConfig, coverImageUrl: '' }) };
  assert.equal(resolveProfileCover(cleared).source, 'none');
  assert.equal(resolveProfileCover(cleared).visible, false);
  assert.equal(cleared.themeConfig.bgImageUrl, base.themeConfig.bgImageUrl);
});

test('minimal new pages omit empty avatar decoration while retaining the editor target', () => {
  const own = { ...profile({ presentation: 'portrait' }), avatarUrl: '' };
  const publicHtml = renderToStaticMarkup(React.createElement(ProfileHeader, { profile: own }));
  assert.doesNotMatch(publicHtml, /class="profile-avatar|data-image-fallback/);
  const editor = renderToStaticMarkup(React.createElement(ProfileHeader, { profile: own, editing: { onEdit() {} } }));
  assert.match(editor, /Edit profile photo/);
  assert.match(editor, /class="profile-avatar/);
  const legacy = renderToStaticMarkup(React.createElement(ProfileHeader, { profile: { ...own, themeConfig: {} } }));
  assert.match(legacy, /class="profile-avatar/);
});

test('new compositions mark the first visual and full-width grid item without changing order or data', () => {
  const own = profile({ presentation: 'portfolio', contentLayout: 'grid' });
  const original = JSON.stringify(own);
  const html = render(own);
  assert.match(html, /data-first-visual="true"/);
  assert.match(html, /data-card-treatment="image"/);
  assert.match(html, /class="profile-card-cover"/);
  assert.ok(html.indexOf('Selected work') < html.indexOf('My own project'));
  assert.ok(html.indexOf('My own project') < html.indexOf('Contact me'));
  const sparse = render({ ...own, blocks: own.blocks.slice(0, 2) });
  assert.match(sparse, /data-full-width="true"/);
  const missingImage = render({ ...own, blocks: [{ ...own.blocks[1], thumbnailUrl: undefined }] });
  assert.match(missingImage, /data-card-treatment="row"/);
  assert.doesNotMatch(missingImage, /profile-card-cover|profile-thumb|data-image-fallback/);
  assert.equal(JSON.stringify(own), original);
});

test('grid rows span unpaired cards around full-width content while keeping visual pairs and reading order', () => {
  const card = id => ({ id, type: 'bento_card', title: id, thumbnailUrl: `https://example.com/${id}.webp`, isActive: true, sortOrder: 0 });
  const blocks = [card('featured'), card('pair-a'), card('pair-b'), card('before-heading'),
    { id: 'heading', type: 'header_text', title: 'More work', isActive: true, sortOrder: 0 },
    card('after-heading-a'), card('after-heading-b'), card('last')];
  const original = JSON.stringify(blocks);
  assert.deepEqual([...fullWidthGridCards(blocks, 'commerce')], ['featured', 'before-heading', 'last']);
  assert.equal(JSON.stringify(blocks), original);
  assert.deepEqual([...fullWidthGridCards(blocks, undefined)], []);
});

test('portfolio text destinations stay full-width without flattening paired image projects', () => {
  const card = (id, image = true) => ({ id, type: 'bento_card', title: id, thumbnailUrl: image ? `https://example.com/${id}.webp` : undefined, isActive: true, sortOrder: 0 });
  const blocks = [card('featured'), card('project-a'), card('project-b'), card('collaborations', false), card('contact', false)];
  assert.deepEqual([...fullWidthGridCards(blocks, 'portfolio')], ['featured', 'collaborations', 'contact']);
  const spotlight = [{ ...card('primary', false), isSpotlight: true }, card('paired-a', false), card('paired-b', false)];
  assert.deepEqual([...fullWidthGridCards(spotlight, 'commerce')], ['primary']);
});

test('hospitality prices become menu rows while legacy prices keep their badge treatment', () => {
  const dish = { id: 'dish', type: 'bento_card', title: 'My own dish', destinationUrl: 'https://example.com/menu', thumbnailUrl: 'https://example.com/dish.webp', isActive: true, sortOrder: 0, metadata: { price: '$21', badgeText: 'Seasonal' } };
  const menu = render(profile({ presentation: 'hospitality' }, [dish]));
  assert.match(menu, /data-card-treatment="menu"/);
  assert.match(menu, /class="profile-card-price">\$21<\/span>/);
  assert.match(menu, /class="profile-card-badge">Seasonal<\/span>/);
  const legacy = render(profile({}, [dish]));
  assert.match(legacy, /class="profile-card-badge">Seasonal · \$21<\/span>/);
  assert.doesNotMatch(legacy, /profile-card-price|data-card-treatment/);
});

test('portrait destinations remain compact thumbnail actions even for wide creator cards', () => {
  const own = profile({ presentation: 'portrait' });
  own.blocks[1].metadata = { colSpan: 2 };
  const html = render(own);
  assert.match(html, /data-card-treatment="row"/);
  assert.match(html, /class="profile-thumb"/);
  assert.doesNotMatch(html, /class="profile-card-cover"/);
  assert.match(html, /My own project/);
});

test('every presentation preserves visitor semantics and controlled editing behavior', () => {
  for (const presentation of PRESENTATIONS) {
    const own = profile({ presentation });
    const publicHtml = render(own, { editing: { onEdit() {} } });
    assert.match(publicHtml, /href="https:\/\/example.com\/work\?utm_source=flought/);
    assert.doesNotMatch(publicHtml, /profile-edit-button/);
    const preview = render(own, { preview: true, editing: { onEdit() {} } });
    assert.match(preview, /Edit My own project/);
    assert.match(preview, /inert=""/);
    assert.doesNotMatch(preview, /<a[^>]*href="https:\/\/example.com\/work/);
  }
});

test('whole theme replacements clear presentation and section resets retain it', () => {
  const own = { ...createBrandTheme(), presentation: 'portrait', contentLayout: 'grid', themePresetId: 'template-persona', bgColor: '#112233' };
  const section = resetThemeSection(own, ['bgColor', 'bgStyle']);
  assert.equal(section.presentation, 'portrait');
  assert.equal(section.contentLayout, 'grid');
  assert.equal(applyThemePreset(own, { id: 'legacy', config: { bgColor: '#ffffff' } }).presentation, undefined);
  assert.equal(createBrandTheme().presentation, undefined);
});
