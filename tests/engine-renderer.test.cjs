const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
const NOW = Date.parse('2026-10-24T12:00:00Z');
const imageMocks = {
  SafeImage: props => props.src ? React.createElement('img', { src: props.src, alt: props.alt, className: props.className, width: props.width, height: props.height }) : React.createElement('div', { 'data-image-fallback': true }),
  BrandMark: () => null,
  ProductThumb: () => null,
};
const mocks = { '@/components/SafeImage': imageMocks, '@/lib/schedule': { useScheduleNow: () => NOW } };
const { EngineProfilePage } = loadTs('src/components/profile/engine/EngineProfilePage.tsx', mocks);
const { EngineBlocks } = loadTs('src/components/profile/engine/EngineBlocks.tsx', mocks);
const { EngineName, EngineBio } = loadTs('src/components/profile/engine/EngineIdentity.tsx', mocks);
const { createBlankProfile } = loadTs('src/lib/studio/model.ts');
const TEMPLATES = ['frame', 'journal', 'sound', 'table'];
const block = (id, type = 'link', extra = {}) => ({ id, type, title: id, destinationUrl: `https://example.com/${id}`, sortOrder: 0, isActive: true, ...extra });
function profile(template, extra = {}) {
  return { ...createBlankProfile('own-page'), displayName: 'The Actual Creator', bio: 'Words written by the creator.',
    themeConfig: { composition: `${template}:v2`, headerLayout: 'classic', ...extra },
    blocks: [block('The Actual Work', 'bento_card', { thumbnailUrl: 'https://example.com/work.webp' }), block('Contact', 'link', { sortOrder: 1 })] };
}
function render(own, props = {}) {
  return renderToStaticMarkup(React.createElement(EngineProfilePage, { profile: own, layout: own.archetypeId, ...props }));
}
test('the four engine families have different header and link anatomy without presentation selectors', () => {
  const anatomy = { frame: 'engine-project', journal: 'engine-reading-entry', sound: 'engine-release', table: 'engine-menu-entry' };
  for (const template of TEMPLATES) {
    const own = profile(template);
    own.blocks[0].subtitle = 'An owned description';
    own.blocks[0].metadata = { price: '$18' };
    const before = JSON.stringify(own);
    const html = render(own);
    assert.match(html, new RegExp(`data-engine="2" data-template="${template}"`));
    assert.match(html, new RegExp(`engine-${template}-header`));
    assert.match(html, new RegExp(anatomy[template]));
    assert.doesNotMatch(html, /data-presentation=|class="profile-page/);
    assert.match(html, /The Actual Creator/);
    assert.match(html, /The Actual Work/);
    const link = html.match(/<a\b[^>]*class="engine-link-card"[^>]*>/)?.[0];
    const label = link?.match(/aria-label="([^"]+)"/)?.[1];
    assert.ok(label?.includes('The Actual Work') && label.includes('An owned description') && label.includes('$18'));
    if (template === 'table') {
      assert.match(html, /class="engine-menu-entry"><img[^>]+class="engine-link-thumb"/);
      const textOnly = render({ ...own, blocks: [{ ...own.blocks[0], thumbnailUrl: undefined }] });
      assert.match(textOnly, /class="engine-menu-entry"[\s\S]*class="engine-price">\$18/); assert.doesNotMatch(textOnly, /<img|data-image-fallback/);
    }
    assert.equal(JSON.stringify(own), before);
  }
});
test('all block types retain active schedule filtering, identifiers and sort order in each family', () => {
  const types = ['header_text', 'link', 'bento_card', 'media_embed', 'lead_capture', 'social_strip', 'whatsapp_chat', 'audio_track', 'tour_date', 'store_hours', 'map_location'];
  for (const template of TEMPLATES) for (const contentLayout of ['stack', 'grid', 'editorial', 'directory', 'agenda']) {
    const own = profile(template, { contentLayout });
    own.blocks = types.map((type, index) => block(`own-${type}`, type, { sortOrder: index, metadata: { address: 'Creator address' } })).reverse();
    own.blocks.push(block('inactive', 'link', { isActive: false }), block('future', 'link', { scheduleStart: '2027-01-01T00:00:00Z' }), block('ended', 'link', { scheduleEnd: '2026-01-01T00:00:00Z' }));
    const html = render(own);
    assert.deepEqual([...html.matchAll(/data-block-id="([^"]+)"/g)].map(match => match[1]), types.map(type => `own-${type}`));
    assert.doesNotMatch(html, /data-block-id="(?:inactive|future|ended)"/);
  }
});
test('sparse pages use actual typography and omit absent imagery, covers, prices and demo claims', () => {
  for (const template of TEMPLATES) {
    const own = profile(template);
    own.avatarUrl = '';
    own.blocks = [block('My release or project')];
    const html = render(own);
    assert.match(html, /The Actual Creator/);
    assert.match(html, /My release or project/);
    assert.doesNotMatch(html, /<img|engine-cover|engine-avatar |engine-price|data-image-fallback|NEW RELEASE|Bristol|Example Lane/);
    assert.doesNotMatch(html, /engine-release-artwork|engine-project-image/);
    if (template === 'sound') { assert.match(html, /engine-release-typography/); assert.doesNotMatch(html, /engine-release-artist/); assert.equal((html.match(/The Actual Creator/g) || []).length, 1); }
    if (template === 'frame') assert.match(html, /engine-work-number"[^>]*>01/);
  }
});
test('classic hides an owned cover; hero and banner use its crop without upscaling the avatar', () => {
  for (const template of TEMPLATES) {
    const own = profile(template, { coverImageUrl: 'https://example.com/cover.webp', bgPosition: '30% 70%' });
    own.avatarUrl = 'https://example.com/avatar.webp';
    assert.doesNotMatch(render(own), /src="https:\/\/example.com\/cover.webp"/);
    for (const headerLayout of ['hero', 'banner']) {
      const html = render({ ...own, themeConfig: { ...own.themeConfig, headerLayout } });
      assert.match(html, /src="https:\/\/example.com\/cover.webp"/);
      assert.match(html, /--engine-cover-position:30% 70%/);
      assert.equal((html.match(/src="https:\/\/example.com\/avatar.webp"/g) || []).length, 1);
    }
    const cleared = render({ ...own, themeConfig: { ...own.themeConfig, headerLayout: 'hero', coverImageUrl: '', bgImageUrl: 'https://example.com/background.webp' } });
    assert.doesNotMatch(cleared, /class="engine-cover"/);
  }
});

test('visibility, alignment, width, density and avatar choices remain creator controlled', () => {
  for (const template of TEMPLATES) {
    const own = profile(template, { showTitle: false, showBio: false, socialPosition: 'below', profileLayout: 'centered', contentWidth: 'compact', density: 'compact', avatarShape: 'square', avatarSize: 'large' });
    own.avatarUrl = 'https://example.com/avatar.webp';
    const html = render(own);
    assert.doesNotMatch(html, /class="engine-name"|class="engine-bio"/);
    assert.match(html, /engine-width-compact engine-density-compact engine-alignment-centered/);
    assert.match(html, /engine-avatar-square engine-avatar-large/);
    assert.match(html, /engine-bottom-socials/);
  }
});

test('links retain UTM, WhatsApp, map, sold-out and preview behavior', () => {
  const own = profile('table');
  own.blocks = [block('contact', 'whatsapp_chat', { destinationUrl: undefined, metadata: { phone: '+44 123 456', prefilledMessage: 'A table, please' } }),
    block('visit', 'map_location', { destinationUrl: undefined, metadata: { address: 'My own address' } }),
    block('sold', 'tour_date', { metadata: { ticketStatus: 'sold_out', date: '2026-11-05', venue: 'Actual Venue' } })];
  const html = render(own);
  assert.match(html, /https:\/\/wa.me\/44123456\?text=A\+table%2C\+please/);
  assert.match(html, /google.com\/maps\/search\/?\?api=1/);
  assert.match(html, /utm_source=flought/);
  const soldLabel = html.match(/<section\b[^>]*aria-label="([^\"]*sold[^\"]*)"/)?.[1];
  assert.ok(soldLabel?.includes('2026-11-05') && soldLabel.includes('Actual Venue') && /sold out/i.test(soldLabel));
  assert.doesNotMatch(html, /href="https:\/\/example.com\/sold/);
  const preview = render(own, { preview: true });
  assert.match(preview, /aria-disabled="true" tabindex="-1"/);
  assert.doesNotMatch(preview, /href="https:\/\/(?:wa.me|www.google.com)/);
});

test('Studio targets call the correct editor fields, and only noninteractive previews expose them', () => {
  const own = profile('sound');
  own.blocks.push(block('audio', 'audio_track'), block('film', 'media_embed'), block('mail', 'lead_capture'));
  const edits = [];
  const editing = { onEdit: target => edits.push(target) };
  for (const Component of [EngineName, EngineBio]) {
    const element = Component({ profile: own, editing });
    const region = element.type(element.props);
    const button = React.Children.toArray(region.props.children).find(child => child.type === 'button');
    button.props.onClick();
  }
  const blocks = EngineBlocks({ profile: own, template: 'sound', editing });
  const entry = React.Children.toArray(blocks.props.children)[0];
  const editRegion = entry.props.children;
  const button = React.Children.toArray(editRegion.type(editRegion.props).props.children).find(child => child.type === 'button');
  button.props.onClick();
  assert.deepEqual(edits.map(target => target.kind), ['name', 'bio', 'block']);
  assert.equal(edits[2].blockId, own.blocks[0].id);
  const preview = render(own, { preview: true, editing });
  assert.match(preview, /inert=""/);
  assert.match(preview, /Edit The Actual Work/);
  assert.match(preview, /Edit profile photo/);
  assert.doesNotMatch(preview, /<audio|<iframe/);
  assert.match(preview, /type="email"[^>]*disabled=""/);
  assert.doesNotMatch(render(own, { editing }), /profile-edit-button|data-editing/);
  assert.doesNotMatch(render(own, { preview: true, interactivePreview: true, editing }), /profile-edit-button|data-editing/);
});

test('featured links consume creator fill, outline and shadow choices in every family', () => {
  for (const template of TEMPLATES) {
    const styles = ['fill', 'outline', 'soft-shadow'].map(buttonStyle => {
      const own = profile(template, { buttonStyle, buttonColor: '#334455', buttonTextColor: '#ffffff', buttonBorderColor: '#789abc', buttonShape: 'rounded' });
      own.blocks = [block('My primary action', 'link', { isSpotlight: true })];
      const anchor = render(own).match(/<a\b[^>]*class="engine-link-card"[^>]*>/)?.[0];
      const style = anchor?.match(/style="([^"]+)"/)?.[1];
      assert.ok(style?.includes('border-radius:16px'), template);
      return style;
    });
    assert.equal(new Set(styles).size, 3, template);
    assert.match(styles[0], /background-color:#334455/);
    assert.match(styles[1], /background-color:transparent/);
    assert.match(styles[2], /box-shadow:/);
  }
});

test('sparse previews have a fixed minimum and stretch to the containing Studio frame', () => {
  const own = profile('frame');
  own.blocks = [];
  const preview = EngineProfilePage({ profile: own, layout: own.archetypeId, preview: true });
  assert.equal(preview.props.style.minHeight, '650px');
  assert.equal(preview.props.style.height, '100%');
  assert.equal(preview.props.style.display, 'grid');
  const css = fs.readFileSync('src/components/profile/engine/engine.css', 'utf8'); assert.match(css, /\.engine-content \{ width: 100%; max-width: 780px/); assert.match(css, /engine-width-wide \.engine-content \{ max-width: 1080px/); assert.match(css, /engine-width-compact \.engine-content \{ max-width: 620px/);
  assert.equal(EngineProfilePage({ profile: own, layout: own.archetypeId }).props.style.minHeight, '100svh');
});

test('failed image state is keyed to its URL and cannot suppress a replacement image', () => {
  let failed;
  const { useEngineImage } = loadTs('src/components/profile/engine/useEngineImage.ts', { react: { useCallback: callback => callback, useState: () => [failed, next => { failed = next; }] } });
  const first = useEngineImage('https://example.com/a.webp');
  assert.equal(first.source, 'https://example.com/a.webp'); first.onError();
  assert.equal(useEngineImage('https://example.com/a.webp').source, undefined);
  assert.equal(useEngineImage('https://example.com/b.webp').source, 'https://example.com/b.webp');
  first.onError(); assert.equal(useEngineImage('https://example.com/b.webp').source, 'https://example.com/b.webp');
  const cached = useEngineImage('https://example.com/cached.webp'); cached.imageRef(null); cached.imageRef({ complete: false, naturalWidth: 0 }); cached.imageRef({ complete: true, naturalWidth: 100 }); assert.equal(failed, 'https://example.com/a.webp');
  cached.imageRef({ complete: true, naturalWidth: 0 }); assert.equal(useEngineImage('https://example.com/cached.webp').source, undefined);
});
test('long owned text remains intact and menu prices prohibit breaking digits', () => {
  const own = profile('table');
  own.displayName = 'A very long restaurant name written by its owners';
  own.bio = 'Long creator text '.repeat(40);
  own.blocks = [block('Long dish name '.repeat(12), 'bento_card', { metadata: { price: '$1,299.00' } })];
  const html = render(own);
  assert.match(html, /A very long restaurant name written by its owners/);
  assert.match(html, /class="engine-price">\$1,299.00<\/span>/);
  assert.match(fs.readFileSync('src/components/profile/engine/engine.css', 'utf8'), /\.engine-price\s*\{[^}]*white-space:\s*nowrap/);
});
