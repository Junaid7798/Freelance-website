const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
const { createBlankProfile } = loadTs('src/lib/studio/model.ts');
const { ProfilePage } = loadTs('src/components/profile/ProfilePage.tsx');
const { samePreviewTarget, previewEditAnnotation } = loadTs('src/lib/studio/previewEditing.ts');
const section = (id, extra = {}) => ({ id, name: `PRIVATE ${id}`, arrangement: 'grid', columns: 4,
  mobileColumns: 2, aspect: 'square', gap: 'normal', align: 'start', spaceAbove: 'm', surface: 'none', width: 'content', ...extra });
const block = (id, type = 'link', metadata = {}, extra = {}) => ({ id, type, title: `Visible ${id}`,
  destinationUrl: 'https://example.com', isActive: true, sortOrder: 99, metadata, ...extra });
const profile = (blocks = [], sections = [section('first')], extra = {}) => ({ ...createBlankProfile('custom'), blocks,
  pageLayout: { version: 1, enabled: true, sections }, ...extra });
const render = (value, props = {}) => renderToStaticMarkup(React.createElement(ProfilePage, { profile: value, layout: 'bento', ...props }));

test('builder canvas renders existing blocks in source order with a safe server fallback', () => {
  const value = profile([block('one'), block('two')]);
  value.pageLayout = { version: 2, enabled: true, sections: [section('first')], canvas: { version: 1, sections: [{ sectionId: 'first', elements: [{ blockId: 'two', desktop: { xPercent: 0, yPx: 20, widthPercent: 100, minHeightPx: 60, rotation: 0, layer: 1 } }] }] } };
  const html = render(value);
  assert.match(html, /freeform-section-v2/);
  assert.match(html, /data-positioning="flow"/);
  assert.ok(html.indexOf('Visible one') < html.indexOf('Visible two'));
  assert.match(html, /data-desktop-placement="true"/);
  assert.doesNotMatch(render(profile()), /freeform-section-v2/);
});

test('custom is the first opt-in branch, preserves section/block order and never mutates input', () => {
  const value = profile([block('second', 'link', { section: 'second' }), block('fallback'), block('unknown', 'link', { section: 'absent' }), block('last', 'link', { section: 'first' })],
    [section('first'), section('second')]);
  value.themeConfig.composition = 'frame-v2';
  const before = JSON.stringify(value);
  const html = render(value);
  assert.match(html, /data-custom="1"/);
  assert.match(html, /--custom-mobile-columns:2;--custom-wide-columns:4/);
  assert.doesNotMatch(html, /data-engine|PRIVATE|data-edit-target/);
  assert.ok(html.indexOf('Visible fallback') < html.indexOf('Visible unknown'));
  assert.ok(html.indexOf('Visible unknown') < html.indexOf('Visible last'));
  assert.ok(html.indexOf('Visible last') < html.indexOf('Visible second'));
  assert.equal(JSON.stringify(value), before);
});

test('custom headings and functional full rows retain their shared block rendering', () => {
  const html = render(profile([block('heading', 'header_text'), block('only'), block('form', 'lead_capture'),
    block('audio', 'audio_track'), block('hours', 'store_hours'), block('social', 'social_strip'), block('video', 'media_embed')]));
  assert.equal((html.match(/<h2 class="profile-section-title">Visible heading<\/h2>/g) || []).length, 1);
  assert.match(html, /data-block-id="heading"[^>]*data-full-row="true"/);
  assert.match(html, /data-block-id="only"[^>]*data-full-row="true"/);
  for (const id of ['form', 'audio', 'hours', 'social', 'video']) assert.match(html, new RegExp(`data-block-id="${id}"[^>]*data-full-row="true"`));
  assert.match(html, /<form/);
  assert.match(html, /profile-audio/);
  assert.match(html, /Hours have not been provided/);
});

test('custom respects visibility, schedule SSR safety, empty sections and editor-only targets', () => {
  const value = profile([block('hidden', 'link', {}, { isActive: false }), block('scheduled', 'link', {}, { scheduleStart: '2020-01-01T00:00:00Z' })]);
  assert.doesNotMatch(render(value), /Visible hidden|Visible scheduled|custom-section/);
  const html = render(value, { preview: true, editing: { onEdit() {}, annotate: true, selectedTarget: { kind: 'section', sectionId: 'first' } } });
  assert.match(html, /aria-label="Edit Section 1"/);
  assert.match(html, /data-edit-target="section:first"/);
  assert.match(html, /aria-pressed="true"/);
  assert.doesNotMatch(html, /PRIVATE/);
});

test('section target equality compares ids and annotations are explicit', () => {
  assert.equal(samePreviewTarget({ kind: 'section', sectionId: 'a' }, { kind: 'section', sectionId: 'b' }), false);
  assert.equal(samePreviewTarget({ kind: 'section', sectionId: 'a' }, { kind: 'section', sectionId: 'a' }), true);
  assert.equal(previewEditAnnotation({ annotate: true }, { kind: 'section', sectionId: 'a' }), 'section:a');
  assert.equal(previewEditAnnotation({}, { kind: 'section', sectionId: 'a' }), undefined);
});

test('custom respects theme semantics while avoiding an avatar-only cover', () => {
  const value = profile([block('one')], undefined, { avatarUrl: 'https://example.com/avatar.webp',
    themeConfig: { bgColor: '#fafafa', accentColor: '#456789', titleColor: '#102030', bioColor: '#304050',
      headerLayout: 'hero', presentation: 'commerce', fontFamily: 'crimson', showTitle: false, showBio: false, buttonStyle: 'outline' } });
  const html = render(value);
  assert.match(html, /--profile-accent:#456789/);
  assert.match(html, /--profile-ink:#102030/);
  assert.doesNotMatch(html, /class="profile-cover"[^>]*><img|<h1|profile-bio|data-presentation/);
  assert.equal(value.themeConfig.coverImageUrl, undefined);
  value.themeConfig.coverImageUrl = '';
  assert.doesNotMatch(render(value), /class="profile-cover"[^>]*><img/);
  value.themeConfig.coverImageUrl = 'https://example.com/cover.webp';
  assert.match(render(value), /class="profile-cover"/);
});

test('carousel keeps forms and headings in order outside consecutive card runs', () => {
  const value = profile([block('a'), block('b'), block('form', 'lead_capture'), block('c'), block('heading', 'header_text'), block('d')], [section('first', { arrangement: 'carousel' })]);
  const html = render(value);
  assert.equal((html.match(/class="custom-carousel-track"/g) || []).length, 3);
  assert.ok(html.indexOf('Visible b') < html.indexOf('Visible form'));
  assert.ok(html.indexOf('Visible form') < html.indexOf('Visible c'));
  assert.match(html, /role="region"[^>]*aria-label="Visible heading cards"[^>]*tabindex="0"/);
  assert.match(html, /aria-label="Previous cards"/);
  assert.doesNotMatch(render(value, { preview: true }), /aria-label="Previous cards"/);
  const editing = render(value, { preview: true, editing: { onEdit() {}, annotate: true } });
  assert.doesNotMatch(editing, /aria-label="Previous cards"|<form[^>]*>[\s\S]*<button[^>]*class="custom-section-edit"/);
  assert.match(editing, /data-edit-target="block:a"/);
  assert.match(editing, /Email address/);
  assert.match(render(value, { preview: true, interactivePreview: true, editing: { onEdit() {}, annotate: true } }), /aria-label="Previous cards"/);
});

test('minimal and long custom profiles retain content and non-custom pages remain opted out', () => {
  assert.match(render(profile()), /data-custom="1"/);
  const title = 'A very long creator-owned product title '.repeat(15);
  const html = render(profile([block('long', 'link', { span: 4, product: { v: 1, relationship: 'affiliate' } }, { title })]));
  assert.ok(html.includes(title.trim()));
  assert.match(html, /Affiliate link/);
  const value = profile([block('legacy')]);
  value.pageLayout.enabled = false;
  assert.doesNotMatch(render(value), /data-custom|custom-section/);
});
