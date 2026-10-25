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
const { createBlankProfile } = loadTs('src/lib/studio/model.ts');
const TEMPLATES = ['persona', 'market', 'gather', 'resume'];
const block = (id, type = 'link', extra = {}) => ({ id, type, title: id, destinationUrl: `https://example.com/${id}`, sortOrder: 0, isActive: true, ...extra });
function profile(template, theme = {}) {
  return { ...createBlankProfile('own-page'), displayName: 'An Actual Person', bio: 'A statement in the creator’s own words.', avatarUrl: '',
    themeConfig: { composition: `${template}:v2`, headerLayout: 'hero', ...theme }, blocks: [] };
}
function render(own, props = {}) {
  return renderToStaticMarkup(React.createElement(EngineProfilePage, { profile: own, layout: own.archetypeId, ...props }));
}

test('the next four compositions have distinct headers and card anatomy driven by actual content', () => {
  const anatomy = { persona: 'engine-persona-story', market: 'engine-product', gather: 'engine-event-entry', resume: 'engine-dossier-entry' };
  for (const template of TEMPLATES) {
    const own = profile(template);
    own.blocks = [block('Creator selected work', 'bento_card', { thumbnailUrl: 'https://example.com/work.webp', subtitle: 'An owned description', metadata: { price: '$49', date: '2026-11-06', venue: 'Owned Hall' } })];
    if (template === 'gather') own.blocks[0].type = 'tour_date';
    const before = JSON.stringify(own);
    const html = render(own);
    assert.match(html, new RegExp(`data-engine="2" data-template="${template}"`));
    assert.match(html, new RegExp(`engine-${template}-header`));
    assert.match(html, new RegExp(anatomy[template]));
    assert.match(html, /Creator selected work/);
    assert.match(html, /An owned description/);
    assert.match(html, /https:\/\/example.com\/work.webp/);
    assert.equal(JSON.stringify(own), before);
  }
});

test('sparse compositions retain owned typography without fabricated images or factual labels', () => {
  for (const template of TEMPLATES) {
    const own = profile(template);
    own.blocks = [block('Only my destination')];
    const html = render(own);
    assert.match(html, /An Actual Person/);
    assert.match(html, /Only my destination/);
    assert.doesNotMatch(html, /<img|engine-cover|engine-avatar |engine-price|engine-event-meta|Add to cart|SOLD OUT|Experience|Selected work|NEW COLLECTION|RSVP|2026-/);
    assert.match(html, /href="https:\/\/example.com\/Only/);
  }
});

test('header photographs, avatar roles and an explicitly cleared cover remain separate', () => {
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

test('Gather exposes only the first active event’s supplied date and venue without inventing an agenda', () => {
  const own = profile('gather');
  own.blocks = [block('Hidden event', 'tour_date', { isActive: false, metadata: { date: '2026-12-01', venue: 'Hidden Hall' } }),
    block('My event', 'tour_date', { sortOrder: 1, metadata: { date: '2026-11-06', venue: 'Owned Hall', city: 'Own City' } })];
  const html = render(own);
  assert.match(html, /engine-event-meta/);
  assert.match(html, /2026-11-06/);
  assert.match(html, /Owned Hall/);
  assert.doesNotMatch(html, /Hidden Hall|2026-12-01|Doors open|Schedule|Agenda/);
  assert.match(html, /aria-label="My event: 2026-11-06: Owned Hall: Own City"/);
});

test('Gather shows the supplied date readably, keeps invalid dates verbatim and marks only long names', () => {
  const own = profile('gather');
  own.blocks = [block('My event', 'tour_date', { metadata: { date: '2026-11-06', venue: 'Owned Hall' } })];
  let html = render(own);
  assert.match(html, /<time datetime="2026-11-06">6 November 2026<\/time>/i);
  assert.doesNotMatch(html, /data-name-length/);
  html = render({ ...own, displayName: 'A considerably longer creator name for the event' });
  assert.match(html, /data-name-length="long"/);
  own.blocks = [block('My event', 'tour_date', { metadata: { date: '2026-02-31', venue: 'Owned Hall' } })];
  html = render(own);
  assert.match(html, /<time datetime="2026-02-31">2026-02-31<\/time>/i);
});

test('an undated Gather event uses a complete content column without an empty date rail', () => {
  const own = profile('gather');
  own.blocks = [block('An undated event', 'tour_date', { thumbnailUrl: 'https://example.com/event.webp' })];
  const html = render(own);
  assert.match(html, /class="engine-event-entry engine-event-undated"/);
  assert.doesNotMatch(html, /class="engine-event-date"|engine-event-meta/);
  assert.match(html, /src="https:\/\/example.com\/event.webp"/);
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

test('Market pairs products in a grid and spans isolated products without stretching the first pair', () => {
  const own = profile('market', { contentLayout: 'grid' });
  own.blocks = [1, 2, 3].map(index => block(`Product ${index}`, 'bento_card', { sortOrder: index, thumbnailUrl: `https://example.com/product-${index}.webp` }));
  const html = render(own);
  const entries = [...html.matchAll(/<div class="engine-content-item"[^>]+>/g)].map(match => match[0]);
  assert.equal(entries.length, 3);
  assert.doesNotMatch(entries[0], /data-full-width/);
  assert.doesNotMatch(entries[1], /data-full-width/);
  assert.match(entries[2], /data-full-width="true"/);
});

test('uploaded audio artwork remains visible in every new family', () => {
  for (const template of TEMPLATES) {
    const own = profile(template);
    own.blocks = [block('My audio', 'audio_track', { thumbnailUrl: 'https://example.com/owned-audio.webp' })];
    assert.match(render(own), /src="https:\/\/example.com\/owned-audio.webp"/);
  }
});

test('owned appearance choices and accessible primary actions survive each new family', () => {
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

test('every new family stylesheet is strictly scoped to its own engine template', () => {
  for (const template of TEMPLATES) {
    const file = `src/components/profile/engine/${template}.css`;
    assert.ok(fs.existsSync(file), `${template} stylesheet`);
    const css = fs.readFileSync(file, 'utf8');
    for (const line of css.split(/\r?\n/).filter(line => line.includes('{') && !line.trim().startsWith('@'))) {
      assert.match(line, new RegExp(`^\\s*\\[data-engine="2"\\]\\[data-template="${template}"\\]`));
    }
  }
});

test('Gather and Market name each destination action without inventing labels for non-actions', () => {
  const gather = profile('gather');
  gather.blocks = [block('Plain event', 'tour_date'), block('Ticketed event', 'tour_date', { sortOrder: 1, metadata: { ticketStatus: 'on_sale' } }),
    block('Full event', 'tour_date', { sortOrder: 2, metadata: { ticketStatus: 'sold_out' } }), block('No link', 'tour_date', { sortOrder: 3, destinationUrl: undefined })];
  const html = render(gather);
  assert.equal((html.match(/engine-event-cta/g) || []).length, 2);
  assert.match(html, /<span>RSVP<\/span>/);
  assert.match(html, /<span>Get tickets<\/span>/);
  const market = profile('market');
  market.blocks = [block('Priced', 'bento_card', { metadata: { price: '$20' } }), block('Unpriced', 'link', { sortOrder: 1 })];
  const shop = render(market);
  assert.match(shop, /<span>Buy<\/span>/);
  assert.match(shop, /<span>View<\/span>/);
});

test('Resume gives the primary action its own treatment and numbers only the entries after it', () => {
  const own = profile('resume');
  own.blocks = [block('Primary', 'link', { isSpotlight: true }), block('Second', 'link', { sortOrder: 1 })];
  const html = render(own);
  assert.match(html, /engine-dossier-primary/);
  assert.equal((html.match(/engine-dossier-index/g) || []).length, 1);
});

test('creator-supplied time and date lines become rows and everything else stays a plain section', () => {
  const { parseTimelineLines, renderStage3Section } = loadTs('src/components/profile/engine/EngineStage3Card.tsx', mocks);
  assert.deepEqual(JSON.parse(JSON.stringify(parseTimelineLines('18:30 Doors\n19:00 – Talks\nBring a friend', 'time'))), [
    { when: '18:30', role: 'Doors' }, { when: '19:00', role: 'Talks' }, { role: 'Bring a friend' }]);
  assert.deepEqual(JSON.parse(JSON.stringify(parseTimelineLines('2019 – Present · Designer · Own Studio\nMar 2015 - 2019: Maker', 'date'))), [
    { when: '2019 – Present', role: 'Designer', place: 'Own Studio' }, { when: 'Mar 2015 - 2019', role: 'Maker' }]);
  assert.equal(parseTimelineLines('Senior designer in my own practice.', 'date'), null);
  assert.equal(parseTimelineLines('2015 marked my move into design.\nI have worked on small teams ever since.', 'date'), null);
  assert.equal(parseTimelineLines('2020: Designer', 'date')?.length, 1);
  assert.equal(parseTimelineLines('2020 – Designer · Studio', 'date')?.length, 1);
  assert.equal(parseTimelineLines('2020 Designer', 'date'), null);
  assert.equal(parseTimelineLines(undefined, 'time'), null);
  const section = block('Experience', 'header_text', { subtitle: '2020 Designer\n2018 Maker' });
  assert.match(renderToStaticMarkup(renderStage3Section('resume', section)), /engine-timeline-when">2020</);
  assert.equal(renderStage3Section('resume', block('Experience', 'header_text', { subtitle: 'No dates' })), null);
  assert.equal(renderStage3Section('persona', section), null);
});
