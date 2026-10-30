// Guard: every registered composition must reach a renderer that produces a real page. A composition that is registered
// (and so selected by `<id>:v2`) but unknown to the engine used to render an empty fragment without any error.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

const NOW = Date.parse('2026-10-24T12:00:00Z');
const globals = { crypto, structuredClone };
const imageMocks = {
  SafeImage: props => props.src ? React.createElement('img', { src: props.src, alt: props.alt || '', className: props.className }) : null,
  BrandMark: () => null,
  ProductThumb: props => props.src ? React.createElement('img', { src: props.src, className: 'profile-thumb', alt: '' }) : null,
};
const mocks = { '@/components/SafeImage': imageMocks, '@/lib/schedule': { useScheduleNow: () => NOW }, __globals: globals };
const { ProfilePage } = loadTs('src/components/profile/ProfilePage.tsx', mocks);
const { COMPOSITIONS } = loadTs('src/lib/templates/composition.ts');
const { applyTemplateStarter, buildTemplatePreview } = loadTs('src/lib/templates/model.ts', { __globals: globals });
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: globals });
const { isFlagship } = loadTs('src/components/profile/engine/theme.ts');

const IDS = COMPOSITIONS.map(composition => composition.templateId);
const block = (id, type = 'link', extra = {}) => ({ id, type, title: id, destinationUrl: `https://example.com/${id}`, sortOrder: 0, isActive: true, ...extra });
const render = (profile, props = {}) => renderToStaticMarkup(React.createElement(ProfilePage, { profile, layout: profile.archetypeId, ...props }));

function starter(id) {
  return applyTemplateStarter(id, createBlankProfile('own-page'), { displayName: 'Ari Lane' });
}

function assertEnginePage(html, id, label) {
  assert.ok(html.length > 500, `${label}: markup is not empty`);
  assert.match(html, new RegExp(`data-engine="2" data-template="${id}"`), `${label}: engine page for ${id}`);
  assert.match(html, /<header class="engine-header /, `${label}: header`);
  assert.match(html, /class="engine-blocks"/, `${label}: block list`);
  assert.doesNotMatch(html, /class="profile-page /, `${label}: not the legacy page`);
}

test('the registry only names templates the engine can render', () => {
  assert.ok(IDS.length >= 20);
  for (const id of IDS) assert.ok(isFlagship(id), `${id} has an engine theme`);
});

test('every composition starter renders through the real profile page, bare and with minimal content', () => {
  for (const id of IDS) {
    const own = starter(id);
    assert.equal(own.themeConfig.composition, `${id}:v2`, `${id} starter selects its composition`);
    const bare = render(own);
    assertEnginePage(bare, id, `${id} starter`);
    assert.match(bare, /Ari Lane/);

    const minimal = { ...own, blocks: [block('Only my destination')] };
    const html = render(minimal);
    assertEnginePage(html, id, `${id} minimal`);
    assert.match(html, /Only my destination/);
    assert.match(html, /href="https:\/\/example.com\/Only/);
  }
});

test('every composition preview renders through the real profile page, in the gallery and editing preview', () => {
  for (const id of IDS) {
    const preview = buildTemplatePreview(id);
    assert.equal(preview.themeConfig.composition, `${id}:v2`);
    for (const props of [{ preview: true }, { preview: true, interactivePreview: true }, {}]) {
      const html = render(preview, props);
      assertEnginePage(html, id, `${id} preview ${JSON.stringify(props)}`);
      assert.ok(html.includes(preview.displayName.replace(/&/g, '&amp;').replace(/'/g, '&#x27;')) || html.includes(preview.displayName), `${id}: preview shows its display name`);
    }
  }
});

test('every composition keeps rich creator content: images, prices, headings, audio, events and manual order', () => {
  const types = ['header_text', 'link', 'bento_card', 'audio_track', 'tour_date', 'whatsapp_chat', 'map_location', 'lead_capture', 'store_hours', 'social_strip', 'media_embed'];
  for (const id of IDS) {
    const own = starter(id);
    own.avatarUrl = 'https://example.com/avatar.webp';
    own.bio = 'A statement in the creator’s own words.';
    own.themeConfig = { ...own.themeConfig, coverImageUrl: 'https://example.com/cover.webp', headerLayout: 'hero' };
    own.blocks = types.map((type, index) => block(`own-${type}`, type, {
      sortOrder: index, subtitle: `Owned ${type}`, thumbnailUrl: ['link', 'bento_card', 'audio_track', 'media_embed'].includes(type) ? `https://example.com/${type}.webp` : undefined,
      metadata: { price: '$49', address: 'Owned address', phone: '+44 123 456', date: '2026-11-06' },
    })).reverse();
    own.blocks.push(block('hidden', 'link', { isActive: false, sortOrder: 99 }));
    const html = render(own);
    assertEnginePage(html, id, `${id} rich`);
    assert.deepEqual([...html.matchAll(/data-block-id="([^"]+)"/g)].map(match => match[1]), types.map(type => `own-${type}`), `${id}: manual order`);
    assert.doesNotMatch(html, /data-block-id="hidden"/);
    for (const text of ['Owned bento_card', '$49', 'https://example.com/bento_card.webp', 'https://example.com/avatar.webp']) assert.ok(html.includes(text), `${id}: ${text}`);
  }
});

test('a registered composition without an engine renderer falls back to the legacy page, never an empty one', () => {
  const ghostMocks = { ...mocks, '@/lib/templates/composition': { resolveComposition: value => value === 'ghost:v2' ? { id: 'ghost:v2', templateId: 'ghost', presentation: 'portfolio' } : undefined } };
  const { ProfilePage: GhostPage } = loadTs('src/components/profile/ProfilePage.tsx', ghostMocks);
  const { EngineProfilePage } = loadTs('src/components/profile/engine/EngineProfilePage.tsx', ghostMocks);
  const own = { ...createBlankProfile('own-page'), displayName: 'Ari Lane', blocks: [block('Only my destination')], themeConfig: { composition: 'ghost:v2' } };
  const page = renderToStaticMarkup(React.createElement(GhostPage, { profile: own, layout: own.archetypeId }));
  assert.match(page, /class="profile-page /);
  assert.match(page, /Only my destination/);
  const direct = renderToStaticMarkup(React.createElement(EngineProfilePage, { profile: own, layout: own.archetypeId }));
  assert.match(direct, /data-engine-unavailable/);
  assert.match(direct, /role="status"/);
  const unregistered = render({ ...own, themeConfig: { composition: 'nope:v2' } });
  assert.match(unregistered, /class="profile-page /);
});
