const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
const NOW = Date.parse('2026-10-24T12:00:00Z');
const imageMocks = {
  SafeImage: props => props.src ? React.createElement('img', { src: props.src, alt: props.alt, className: props.className }) : null,
  BrandMark: () => null,
};
const mocks = { '@/components/SafeImage': imageMocks, '@/lib/schedule': { useScheduleNow: () => NOW } };
const { EngineProfilePage } = loadTs('src/components/profile/engine/EngineProfilePage.tsx', mocks);
const { blockPlan } = loadTs('src/components/profile/engine/stage4Layout.ts');
const { createBlankProfile } = loadTs('src/lib/studio/model.ts');
const TEMPLATES = ['canvas', 'learn', 'index', 'press', 'motion', 'relay', 'corner', 'launch', 'club', 'practice'];
const block = (id, type = 'link', extra = {}) => ({ id, type, title: id, destinationUrl: `https://example.com/${id}`, sortOrder: 0, isActive: true, ...extra });
function profile(template, theme = {}) {
  return { ...createBlankProfile('own-page'), displayName: 'An Actual Person', bio: 'A statement in the creator’s own words.', avatarUrl: '',
    themeConfig: { composition: `${template}:v2`, headerLayout: 'hero', ...theme }, blocks: [] };
}
function render(own, props = {}) {
  return renderToStaticMarkup(React.createElement(EngineProfilePage, { profile: own, layout: own.archetypeId, ...props }));
}

test('each third-batch composition has its own header and card anatomy driven by actual content', () => {
  const anatomy = { canvas: 'engine-plate', learn: 'engine-lesson', index: 'engine-index-row', press: 'engine-clipping', motion: 'engine-feature',
    relay: 'engine-episode-row', corner: 'engine-postcard', launch: 'engine-launch-feature', club: 'engine-ticket', practice: 'engine-service' };
  for (const template of TEMPLATES) {
    const own = profile(template);
    own.blocks = [block('Creator selected work', 'bento_card', { thumbnailUrl: 'https://example.com/work.webp', subtitle: 'An owned description', metadata: { price: '$49' } })];
    const before = JSON.stringify(own);
    const html = render(own);
    assert.match(html, new RegExp(`data-engine="2" data-template="${template}"`));
    assert.match(html, new RegExp(`engine-${template}-header`));
    assert.match(html, new RegExp(anatomy[template]));
    assert.match(html, /Creator selected work/);
    assert.match(html, /An owned description/);
    assert.match(html, /\$49/);
    assert.match(html, /https:\/\/example.com\/work.webp/);
    assert.equal(JSON.stringify(own), before);
  }
});

test('headers and card anatomies are structurally distinct from one another', () => {
  const signatures = new Set();
  for (const template of TEMPLATES) {
    const own = profile(template);
    own.blocks = [block('A', 'bento_card', { thumbnailUrl: 'https://example.com/a.webp' }), block('B')];
    const html = render(own);
    const classes = [...new Set([...html.matchAll(/class="(engine-(?:canvas|learn|index|press|motion|relay|corner|launch|club|practice)-[a-z-]+|engine-(?:plate|lesson|enroll|clipping|feature|credit|index-row|episode|postcard|chip|ticket|service)[a-z-]*)/g)].map(match => match[1]))].sort().join(',');
    assert.ok(classes.length > 20, template);
    signatures.add(classes);
  }
  assert.equal(signatures.size, TEMPLATES.length);
});

test('sparse compositions stay credible without fabricated images, facts or labels', () => {
  for (const template of TEMPLATES) {
    const own = profile(template);
    own.blocks = [block('Only my destination')];
    const html = render(own);
    assert.match(html, /An Actual Person/);
    assert.match(html, /Only my destination/);
    assert.doesNotMatch(html, /<img|engine-cover|engine-avatar |engine-price|Add to cart|SOLD OUT|NEW COLLECTION|RSVP|Playback|2026-/);
    assert.match(html, /href="https:\/\/example.com\/Only/);
  }
});

test('cover photographs, avatar roles and an explicitly cleared cover remain separate', () => {
  for (const template of TEMPLATES) {
    const own = profile(template, { coverImageUrl: 'https://example.com/cover.webp', bgPosition: '25% 65%' });
    own.avatarUrl = 'https://example.com/avatar.webp';
    let html = render(own);
    assert.equal((html.match(/src="https:\/\/example.com\/avatar.webp"/g) || []).length, 1);
    assert.equal((html.match(/src="https:\/\/example.com\/cover.webp"/g) || []).length, 1);
    assert.match(html, /--engine-cover-position:25% 65%/);
    html = render({ ...own, themeConfig: { ...own.themeConfig, headerLayout: 'classic' } });
    assert.doesNotMatch(html, /src="https:\/\/example.com\/cover.webp"/);
    html = render({ ...own, themeConfig: { ...own.themeConfig, coverImageUrl: '', bgImageUrl: 'https://example.com/background.webp' } });
    assert.doesNotMatch(html, /class="engine-cover"/);
  }
});

test('all block types retain manual order, schedule filtering and every content layout', () => {
  const types = ['header_text', 'link', 'bento_card', 'media_embed', 'lead_capture', 'social_strip', 'whatsapp_chat', 'audio_track', 'tour_date', 'store_hours', 'map_location'];
  for (const template of TEMPLATES) for (const contentLayout of ['stack', 'grid', 'editorial', 'directory', 'agenda']) {
    const own = profile(template, { contentLayout });
    own.blocks = types.map((type, index) => block(`own-${type}`, type, { sortOrder: index, metadata: { address: 'Owned address' } })).reverse();
    own.blocks.push(block('future', 'link', { scheduleStart: '2027-01-01T00:00:00Z' }), block('ended', 'link', { scheduleEnd: '2026-01-01T00:00:00Z' }));
    const html = render(own);
    assert.deepEqual([...html.matchAll(/data-block-id="([^"]+)"/g)].map(match => match[1]), types.map(type => `own-${type}`));
    assert.doesNotMatch(html, /data-block-id="(?:future|ended)"/);
  }
});

test('the Canvas gallery pairs plates in alternating widths and gives isolated plates a side-by-side caption', () => {
  const plate = (id, extra = {}) => block(id, 'bento_card', { thumbnailUrl: `https://example.com/${id}.webp`, ...extra });
  const plan = blockPlan('canvas', [plate('lead', { isSpotlight: true }), plate('a'), plate('b'), plate('c'), plate('d'), plate('e'), block('text')]);
  assert.equal(plan.get('lead').span, 'full');
  assert.deepEqual(['a', 'b', 'c', 'd'].map(id => plan.get(id).span), ['wide', 'narrow', 'narrow', 'wide']);
  assert.equal(plan.get('e').span, 'solo');
  assert.equal(plan.get('text').span, undefined);
  const lone = blockPlan('canvas', [plate('x'), block('between'), plate('y')]);
  assert.deepEqual([lone.get('x').span, lone.get('y').span], ['solo', 'solo-flip']);
  const own = profile('canvas', { contentLayout: 'grid' });
  own.blocks = [plate('a'), plate('b')];
  assert.match(render(own), /data-span="wide"[\s\S]*data-span="narrow"/);
});

test('Index counts only visible destinations and groups them beneath their own headings', () => {
  const blocks = [block('Start', 'header_text', { destinationUrl: undefined }), block('One'), block('Two', 'bento_card'), block('Next', 'header_text', { destinationUrl: undefined }), block('Three')];
  const plan = blockPlan('index', blocks);
  assert.equal(plan.get('Start').groupCount, 2);
  assert.equal(plan.get('Next').groupCount, 1);
  const own = profile('index');
  own.blocks = [...blocks.map((item, index) => ({ ...item, sortOrder: index })), block('Hidden', 'link', { isActive: false, sortOrder: 9 })];
  const html = render(own);
  assert.match(html, /<span>Entries<\/span><b>03<\/b>/);
  assert.match(html, /engine-section-count">02</);
  assert.doesNotMatch(html, /Hidden/);
});

test('Learn numbers only non-primary destinations and Press keeps the press kit as the one primary action', () => {
  const learn = profile('learn');
  learn.blocks = [block('Enroll', 'link', { isSpotlight: true }), block('Lesson A', 'link', { sortOrder: 1 }), block('Lesson B', 'link', { sortOrder: 2 })];
  const html = render(learn);
  assert.match(html, /engine-enroll/);
  assert.deepEqual([...html.matchAll(/engine-lesson-node" aria-hidden="true">(\d+)</g)].map(match => match[1]), ['1', '2']);
  const press = profile('press');
  press.blocks = [block('Kit', 'link', { isSpotlight: true }), block('Coverage', 'link', { sortOrder: 1 })];
  const pressHtml = render(press);
  assert.match(pressHtml, /engine-press-kit/);
  assert.equal((pressHtml.match(/class="engine-clipping"/g) || []).length, 1);
});

test('uploaded audio artwork remains visible in every third-batch family', () => {
  for (const template of TEMPLATES) {
    const own = profile(template);
    own.blocks = [block('My audio', 'audio_track', { thumbnailUrl: 'https://example.com/owned-audio.webp' })];
    assert.match(render(own), /src="https:\/\/example.com\/owned-audio.webp"/);
  }
});

test('owned appearance choices and accessible primary actions survive each family', () => {
  for (const template of TEMPLATES) {
    const own = profile(template, { showTitle: false, showBio: false, socialPosition: 'below', profileLayout: 'centered', density: 'compact', contentWidth: 'compact', buttonStyle: 'outline', buttonColor: '#334455', buttonTextColor: '#223344', buttonBorderColor: '#789abc', buttonShape: 'rounded', avatarShape: 'square', avatarSize: 'large' });
    own.avatarUrl = 'https://example.com/avatar.webp';
    own.blocks = [block('My primary action', 'link', { isSpotlight: true, subtitle: 'Owned reason', metadata: { price: '$200' } })];
    const html = render(own);
    assert.doesNotMatch(html, /class="engine-name"|class="engine-bio"/);
    assert.match(html, /engine-width-compact engine-density-compact engine-alignment-centered/);
    assert.match(html, /engine-avatar-square engine-avatar-large/);
    assert.match(html, /engine-bottom-socials/);
    assert.match(html, /aria-label="My primary action: Owned reason: \$200"/);
    assert.match(html, /border-radius:16px/);
    assert.match(html, /background-color:transparent/);
    assert.match(html, /border-color:#789abc/);
  }
});

test('visitor destinations, sold-out events and private preview form behavior are preserved', () => {
  for (const template of TEMPLATES) {
    const own = profile(template);
    own.blocks = [block('Chat', 'whatsapp_chat', { destinationUrl: undefined, metadata: { phone: '+44 123 456' } }),
      block('Visit', 'map_location', { destinationUrl: undefined, metadata: { address: 'Owned address' } }),
      block('Sold event', 'tour_date', { metadata: { ticketStatus: 'sold_out', date: '2026-11-06' } }), block('My mailing list', 'lead_capture')];
    let html = render(own);
    assert.match(html, /https:\/\/wa.me\/44123456/);
    assert.match(html, /google.com\/maps\/search/);
    assert.doesNotMatch(html, /href="https:\/\/example.com\/Sold/);
    html = render(own, { preview: true, editing: { onEdit: () => {} } });
    assert.match(html, /Edit My mailing list/);
    assert.match(html, /aria-disabled="true" tabindex="-1"/);
    assert.match(html, /type="email"[^>]*disabled=""/);
    assert.match(html, /inert=""/);
  }
});

test('long names are marked so the display type can scale down without clipping', () => {
  for (const template of TEMPLATES) {
    const own = profile(template);
    own.displayName = 'A considerably longer creator name for this composition';
    assert.match(render(own), /data-name-length="long"/);
    own.displayName = 'Ari Lane';
    assert.doesNotMatch(render(own), /data-name-length/);
  }
});

test('every third-batch stylesheet is strictly scoped to its own engine template', () => {
  for (const template of TEMPLATES) {
    const file = `src/components/profile/engine/${template}.css`;
    assert.ok(fs.existsSync(file), `${template} stylesheet`);
    const css = fs.readFileSync(file, 'utf8');
    for (const line of css.split(/\r?\n/).filter(line => line.includes('{') && !line.trim().startsWith('@'))) {
      for (const selector of line.slice(0, line.indexOf('{')).split(',').map(part => part.trim())) {
        assert.match(selector, new RegExp(`^\\[data-engine="2"\\]\\[data-template="${template}"\\]`), `${template}: ${selector}`);
      }
    }
  }
});
