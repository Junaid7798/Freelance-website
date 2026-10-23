const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

const { createBlankProfile } = loadTs('src/lib/studio/model.ts');
const { ProfilePage } = loadTs('src/components/profile/ProfilePage.tsx', {
  '@/lib/schedule': { useScheduleNow: () => Date.now() },
});

function previewProfile() {
  return { ...createBlankProfile('example-creator'), displayName: 'Illustrative creator', bio: 'A readable introduction.',
    themeConfig: { presentation: 'portrait' }, socials: [{ platform: 'instagram', url: 'https://example.com/social' }],
    blocks: [
      { id: 'destination', type: 'link', title: 'A useful destination', destinationUrl: 'https://example.com/work' },
      { id: 'letters', type: 'lead_capture', title: 'Letters from the studio' },
      { id: 'audio', type: 'audio_track', title: 'A recording', metadata: { audioUrl: 'https://example.com/audio.mp3' } },
      { id: 'video', type: 'media_embed', title: 'A film', metadata: { embedType: 'youtube', embedId: 'abcdefghi' } },
    ].map((block, index) => ({ ...block, isActive: true, sortOrder: index })),
  };
}

test('gallery exposes creator semantics without adding inactive visitor controls to keyboard navigation', () => {
  const profile = previewProfile();
  const { GalleryPreview } = loadTs('src/components/landing/GalleryPreview.tsx', {
    react: { ...React, useMemo: factory => factory() },
    '@/components/ArchetypeView': { ArchetypeView: props => React.createElement(ProfilePage, { ...props, layout: 'bento' }) },
    '@/lib/templates/model': { buildTemplatePreview: () => profile },
  });
  const html = renderToStaticMarkup(GalleryPreview({ templateId: 'persona' }));
  assert.match(html, /class="gallery-render"><div/);
  assert.match(html, /role="region" aria-label="Example page preview\. Scroll to explore\."/);
  assert.match(html, /class="profile-title"[^>]*>Illustrative creator/);
  assert.match(html, /class="profile-bio">A readable introduction\./);
  const headings = [...html.matchAll(/<h2\b[^>]*>([\s\S]*?)<\/h2>/g)].map(match => match[1].replace(/<[^>]*>/g, '').trim());
  for (const title of profile.blocks.map(block => block.title)) assert.ok(headings.includes(title));
  assert.doesNotMatch(html, /\binert=|<iframe|<audio/);
  const controls = [...html.matchAll(/<(a|input|button)\b[^>]*>/g)];
  assert.ok(controls.some(match => match[1] === 'input'));
  assert.ok(controls.some(match => match[1] === 'button'));
  assert.ok(controls.some(match => match[1] === 'a'));
  for (const [tag, kind] of controls) {
    if (kind === 'a') {
      assert.match(tag, /href="#"/);
      assert.match(tag, /aria-disabled="true"/);
      assert.match(tag, /tabindex="-1"/);
    } else assert.match(tag, /disabled=""/);
  }
});

test('only inactive previews suppress link activation and remove supplied keyboard tab stops', () => {
  const activations = [];
  const { ProfileLink } = loadTs('src/components/profile/ProfileLink.tsx', {
    '@/lib/deepLinks': {
      getSmartLinkHref: destination => destination,
      handleSmartLinkClick: (_, destination, id, options) => activations.push({ destination, id, track: options.track }),
    },
  });
  const profile = previewProfile();
  for (const mode of [{ preview: true }, { preview: true, interactivePreview: true }, { preview: false }]) {
    let prevented = 0;
    const link = ProfileLink({ profile, destination: 'https://example.com/work', linkId: 'destination', tabIndex: 0, ...mode });
    const disabled = mode.preview && !mode.interactivePreview;
    link.props.onClick({ preventDefault: () => prevented++ });
    link.props.onAuxClick({ preventDefault: () => prevented++ });
    assert.equal(link.props.tabIndex, disabled ? -1 : 0);
    assert.equal(link.props.href, disabled ? '#' : 'https://example.com/work');
    assert.equal(prevented, disabled ? 2 : 0);
    const html = renderToStaticMarkup(React.createElement(ProfilePage, { profile, layout: 'bento', ...mode }));
    const input = html.match(/<input\b[^>]*>/)[0];
    assert.equal(/disabled=""/.test(input), Boolean(disabled));
    assert.equal(/<iframe/.test(html), !disabled);
    assert.equal(/<audio/.test(html), !disabled);
  }
  assert.deepEqual(activations, [
    { destination: 'https://example.com/work', id: 'destination', track: false },
    { destination: 'https://example.com/work', id: 'destination', track: true },
  ]);
});
