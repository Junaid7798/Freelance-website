const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

const { VisualProfilePage, VisualBlocks, FailedVisualCard, profile } = require('./visual-renderer-harness.cjs');
const render = (element) => renderToStaticMarkup(element);


test('family defaults and explicit compact or wide content widths stay container based', () => {
  const wide = render(React.createElement(VisualProfilePage, { profile: profile('lens:v1', { contentWidth: 'wide', profileLayout: 'card' }), layout: 'bento' }));
  assert.match(wide, /visual-width-wide/);
  assert.match(wide, /visual-alignment-card/);
  const layout = fs.readFileSync('src/components/profile/visual/layout.css', 'utf8');
  const base = fs.readFileSync('src/components/profile/visual/visual.css', 'utf8');
  assert.match(layout, /visual-width-wide\s*\{\s*--visual-content-max:\s*1080px/);
  assert.match(layout, /visual-width-compact\s*\{\s*--visual-content-max:\s*560px/);
  assert.match(layout, /visual-density-compact \.visual-blocks[\s\S]*--visual-density-scale: \.72/);
  assert.match(layout, /visual-alignment-card \.visual-header[\s\S]*background: var\(--visual-surface\)/);
  assert.match(base, /width:calc\(100% - var\(--visual-content-gutter,32px\)\);max-width:var\(--visual-content-max,760px\)/);
  assert.match(base, /\.visual-font-scope\.visual-preview\{display:flex;min-height:100%;height:100%;flex-direction:column\}/);
  const mallow = render(React.createElement(VisualProfilePage, { profile: profile('mallow:v1', { avatarShape: 'square', avatarSize: 'large' }), layout: 'bento' }));
  assert.match(mallow, /--visual-avatar-radius:2px/);
  assert.match(mallow, /--visual-avatar-size:112px/);
  const outline = render(React.createElement(VisualProfilePage, { profile: profile('lens:v1', { buttonStyle: 'outline' }), layout: 'bento' }));
  assert.match(outline, /data-visual-outline-actions="true"/);
  const lens = fs.readFileSync('src/components/profile/visual/lens.css', 'utf8');
  assert.match(lens, /background:var\(--visual-action-bg\)/);
  const mallowCss = fs.readFileSync('src/components/profile/visual/mallow.css', 'utf8');
  assert.match(mallowCss, /inset -\d+px -\d+px \d+px color-mix\(in srgb,#fff/);
  assert.match(mallowCss, /inset \d+px \d+px \d+px color-mix\(in srgb,#754f43/);
});

test('four visual revisions render distinct header compositions and correct public and preview headings', () => {
  const classes = { 'signal:v1': 'visual-signal-header', 'relief:v1': 'visual-relief-header', 'mallow:v1': 'visual-mallow-header', 'lens:v1': 'visual-lens-header' };
  const layouts = { 'signal:v1': 'grid', 'relief:v1': 'stack', 'mallow:v1': 'grid', 'lens:v1': 'stack' };
  for (const revision of Object.keys(classes)) {
    const own = profile(revision, { contentLayout: layouts[revision] });
    const page = render(React.createElement(VisualProfilePage, { profile: own, layout: 'bento' }));
    assert.match(page, new RegExp(`data-visual-design="${revision}"`));
    assert.match(page, new RegExp(classes[revision]));
    assert.match(page, /<h1[^>]*class="visual-name"[^>]*>The Actual Creator/);
    assert.match(page, new RegExp(`data-content-layout="${layouts[revision]}"`));
    const preview = render(React.createElement(VisualProfilePage, { profile: own, layout: 'bento', preview: true }));
    assert.match(preview, /<p[^>]*class="visual-name"[^>]*>The Actual Creator/);
    if (revision === 'lens:v1') assert.match(page, /class="visual-lens-details"/);
  }
});

test('visual avatars honor an explicit border color and keep the family default when it is absent', () => {
  const explicit = render(React.createElement(VisualProfilePage, {
    profile: profile('signal:v1', { avatarBorderColor: '#5123ab' }), layout: 'bento',
  }));
  const inherited = render(React.createElement(VisualProfilePage, { profile: profile('signal:v1'), layout: 'bento' }));
  assert.match(explicit, /class="visual-avatar visual-avatar-circle visual-avatar-medium" style="border-color:#5123ab"/);
  assert.doesNotMatch(inherited, /class="visual-avatar[^\"]*" style=/);
});

test('visual block dispatch preserves order, ids, link semantics, full rows, semantic blocks and preview disabling', () => {
  const blocks = [
    { id: 'first', type: 'link', title: 'First link', destinationUrl: 'https://example.com/first', sortOrder: 1, isActive: true },
    { id: 'section', type: 'header_text', title: 'My section', sortOrder: 2, isActive: true },
    { id: 'visit', type: 'map_location', title: 'Visit', sortOrder: 3, isActive: true, metadata: { address: '10 Creator Road' } },
    { id: 'sold', type: 'tour_date', title: 'Sold show', sortOrder: 4, isActive: true, metadata: { ticketStatus: 'sold_out' } },
    ...['lead_capture', 'audio_track', 'media_embed', 'store_hours', 'social_strip'].map((type, index) => ({ id: type, type, title: type, sortOrder: index + 5, isActive: true })),
    { id: 'inactive', type: 'link', title: 'Hidden', sortOrder: 20, isActive: false },
  ];
  const own = profile('signal:v1');
  own.blocks = blocks;
  own.seoConfig = { appendUtmParams: true };
  const html = render(React.createElement(VisualBlocks, { profile: own, designId: 'signal:v1', layout: 'grid' }));
  assert.deepEqual([...html.matchAll(/data-block-id="([^"]+)"/g)].map(match => match[1]), blocks.filter(block => block.isActive).map(block => block.id));
  assert.match(html, /href="https:\/\/example.com\/first\?utm_source=flought"/);
  assert.match(html, /type="email"/);
  assert.match(html, /data-rendered-block="audio_track"/);
  assert.match(html, /data-rendered-block="media_embed"/);
  assert.match(html, /data-rendered-block="store_hours"/);
  assert.match(html, /aria-label="social_strip"/);
  assert.match(html, /Visit[\s\S]*10 Creator Road/);
  assert.match(html, /Sold out/);
  assert.match(html, /data-full-width=/);
  const preview = render(React.createElement(VisualBlocks, { profile: own, designId: 'signal:v1', layout: 'stack', preview: true }));
  assert.match(preview, /aria-disabled="true" tabindex="-1"/);
  assert.match(preview, /type="email"[^>]*disabled=""/);
  assert.doesNotMatch(preview, /href="https:\/\/example.com\/first/);
});

test('creator visibility, cover clearing, effect preference and image fallback stay explicit', () => {
  const own = profile('lens:v1', { showTitle: false, showBio: false, socialPosition: 'below', coverImageUrl: '', reduceEffects: true, bgStyle: 'blur' });
  own.avatarUrl = '';
  own.blocks = [{ id: 'no-image', type: 'link', title: 'Text destination', sortOrder: 0, isActive: true }];
  const html = render(React.createElement(VisualProfilePage, { profile: own, layout: 'bento' }));
  assert.doesNotMatch(html, /class="visual-name"|class="visual-bio"|creator\.example\/avatar/);
  assert.match(html, /data-reduce-effects="true"/);
  assert.match(html, /--visual-background-blur:0px/);
  assert.match(html, /aria-pressed="true" disabled="">Visual effects reduced/);
  assert.match(html, /visual-bottom-socials/);
  assert.match(html, /Text destination/);
  assert.doesNotMatch(html, /<img/);
  const hook = fs.readFileSync('src/components/profile/engine/useEngineImage.ts', 'utf8');
  assert.match(hook, /node\?\.complete && node\.naturalWidth === 0/);
  const effects = fs.readFileSync('src/components/profile/visual/effects.css', 'utf8');
  assert.match(effects, /prefers-reduced-motion: reduce/);
  assert.match(effects, /prefers-reduced-transparency: reduce/);
  assert.match(effects, /forced-colors: active/);
  assert.doesNotMatch(effects, /!important/);
  assert.match(effects, /visual-profile\.visual-lens \.profile-card\[data-primary\] \.visual-card-arrow[\s\S]*backdrop-filter: none/);
  const visitorPreference = render(React.createElement(VisualProfilePage, { profile: profile('lens:v1'), layout: 'bento' }));
  assert.match(visitorPreference, /aria-pressed="false">Reduce visual effects/);
});

test('visual hero headers do not promote a profile avatar into a cover image', () => {
  const own = profile('mallow:v1', { headerLayout: 'hero' });
  own.avatarUrl = 'https://creator.example/avatar.webp';
  const html = render(React.createElement(VisualProfilePage, { profile: own, layout: 'bento' }));
  assert.match(html, /class="visual-avatar/);
  assert.doesNotMatch(html, /class="visual-cover/);
  assert.equal((html.match(/<img[^>]+src="https:\/\/creator\.example\/avatar\.webp"/g) || []).length, 1);
});

test('cover layout wrapper stays stable between public and editing renders', () => {
  const own = profile('signal:v1', { headerLayout: 'hero', coverImageUrl: 'https://creator.example/cover.webp' });
  const publicMarkup = render(React.createElement(VisualProfilePage, { profile: own, layout: 'bento' }));
  const editingMarkup = render(React.createElement(VisualProfilePage, { profile: own, layout: 'bento', preview: true,
    editing: { onEdit: () => {}, selectedTarget: { kind: 'cover' } } }));
  assert.match(publicMarkup, /class="visual-cover-edit"><div class="visual-cover"/);
  assert.match(editingMarkup, /class="visual-cover-edit"><div class="profile-edit-region[^"]*">/);
});

test('visual edit regions retain overlay behavior outside the frozen profile-page scope', () => {
  const { PreviewEditRegion } = loadTs('src/components/profile/PreviewEditRegion.tsx', {
    '@/lib/studio/previewEditing': { samePreviewTarget: () => true },
  });
  const html = render(React.createElement('article', { className: 'visual-profile' },
    React.createElement(PreviewEditRegion, { editing: { onEdit: () => {} }, target: { kind: 'cover' }, label: 'Edit cover', children: 'cover content' })));
  const css = fs.readFileSync('src/components/profile/visual/visual.css', 'utf8');
  assert.match(html, /class="profile-edit-button"/);
  assert.match(css, /\.visual-profile \.profile-edit-region>\.profile-edit-button\{position:absolute/);
  assert.match(css, /\.visual-profile \.profile-edit-region>\.profile-edit-button:hover/);
});

test('photo backgrounds keep creator images and give open identity copy an opaque reading plate', () => {
  for (const [revision, background] of [['signal:v1', '#fff'], ['relief:v1', '#172231'], ['mallow:v1', '#fff'], ['lens:v1', '#172231']]) {
    const own = profile(revision, { bgStyle: 'image', bgImageUrl: 'https://creator.example/photo.webp', bgColor: background });
    const html = render(React.createElement(VisualProfilePage, { profile: own, layout: 'bento' }));
    assert.match(html, /data-visual-photo-background="true"/);
    assert.match(html, /visual-header/);
  }
  const base = fs.readFileSync('src/components/profile/visual/visual.css', 'utf8');
  const relief = fs.readFileSync('src/components/profile/visual/relief.css', 'utf8');
  const lens = fs.readFileSync('src/components/profile/visual/lens.css', 'utf8');
  assert.match(base, /data-visual-photo-background\] \.visual-section-copy,[\s\S]*data-visual-photo-background\] \.visual-footer[\s\S]*data-visual-photo-background\] \.visual-preferences/);
  assert.match(relief, /data-visual-photo-background.*visual-relief-well/);
  assert.match(lens, /data-visual-photo-background.*visual-lens-header/);
});

test('failed card imagery removes the art slot and reflows authored copy', () => {
  const own = profile('signal:v1');
  const html = render(React.createElement(FailedVisualCard, { profile: own, designId: 'signal:v1',
    block: { id: 'work', type: 'link', title: 'My own work', thumbnailUrl: 'https://creator.example/broken.webp', isActive: true, sortOrder: 0 } }));
  assert.match(html, /My own work/);
  assert.doesNotMatch(html, /visual-card-art|creator\.example\/broken\.webp/);
  const lens = fs.readFileSync('src/components/profile/visual/lens.css', 'utf8');
  assert.match(lens, /background:var\(--visual-action-bg\)/);
  assert.match(lens, /height:8px/);
  assert.match(lens, /visual-card-arrow\{position:absolute/);
  assert.doesNotMatch(lens, /profile-card\.profile-spotlight::after/);
  assert.match(lens, /visual-lens-byline \.profile-social\{min-width:44px;min-height:44px/);
  assert.match(lens, /@container \(max-width:520px\)/);
  for (const family of ['signal', 'relief', 'mallow']) assert.match(fs.readFileSync(`src/components/profile/visual/${family}.css`, 'utf8'), /@container \(max-width:\s*520px\)/);
});
