const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');
const globals = { crypto, structuredClone };
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: globals });
const { applyTemplateStarter, getTemplateDefinition, restyleWithTemplate, setupInputFromFields } = loadTs('src/lib/templates/model.ts', { __globals: globals });
const { normalizeBlockInput, isBlockConfigured } = loadTs('src/lib/templates/blockConfiguration.ts', { __globals: globals });
const { TEMPLATES, FEATURED_TEMPLATES, TEMPLATE_PROFESSIONS, TEMPLATE_STYLES, filterTemplates } = loadTs('src/lib/templates/catalog.ts');
const block = (profile, title) => profile.blocks.find(item => item.title === title);

test('profession, visual style and search filter independently and combine without mutating the catalog', () => {
  const all = TEMPLATES.map(item => item.id).join(',');
  assert.equal(FEATURED_TEMPLATES.length, 8);
  assert.equal(filterTemplates({ featuredOnly: true }).length, 8);
  assert.equal(filterTemplates({ profession: 'podcaster' })[0].id, 'relay');
  assert.equal(filterTemplates({ profession: 'seller', style: 'warm', search: 'menu' })[0].id, 'table');
  assert.equal(filterTemplates({ profession: 'photographer', style: 'dark' })[0].id, 'frame');
  assert.equal(filterTemplates({ profession: 'photographer', style: 'colorful' }).length, 0);
  assert.equal(filterTemplates({ search: '  RESUME  ' })[0].id, 'resume');
  for (const template of TEMPLATES) {
    assert.ok(template.professions.every(id => TEMPLATE_PROFESSIONS.some(option => option.id === id)));
    assert.ok(template.styles.every(id => TEMPLATE_STYLES.some(option => option.id === id)));
  }
  assert.equal(TEMPLATES.map(item => item.id).join(','), all);
});

test('event essentials configure user date and venue but never manufacture dates or schedules', () => {
  const incomplete = applyTemplateStarter('gather', createBlankProfile(), { blockValues: { rsvp: { url: 'https://creator.test/rsvp' } } });
  assert.equal(incomplete.blocks[0].isActive, false);
  const configured = applyTemplateStarter('gather', createBlankProfile(), { blockValues: {
    rsvp: { url: 'https://creator.test/rsvp', date: '2027-05-21', venue: 'Our own venue' },
    agenda: { subtitle: '18:00 Welcome\n18:30 A short conversation' }, venue: { address: '22 Real Street' },
  } });
  assert.equal(configured.blocks[0].isActive, true);
  assert.equal(configured.blocks[0].metadata.date, '2027-05-21');
  assert.equal(configured.blocks[0].metadata.venue, 'Our own venue');
  assert.equal(block(configured, 'The plan for the day').isActive, true);
  assert.equal(block(configured, 'Getting here').isActive, true);
  assert.ok(configured.blocks.every(item => !item.scheduleStart && !item.scheduleEnd));
  assert.throws(() => applyTemplateStarter('gather', createBlankProfile(), { blockValues: { rsvp: { date: '2027-02-30' } } }), /valid event date/);
});

test('products and menu prices are owner-entered and structural headings appear only with configured content', () => {
  const blank = applyTemplateStarter('table', createBlankProfile());
  assert.ok(blank.blocks.every(item => !item.isActive));
  const menu = applyTemplateStarter('table', createBlankProfile(), { blockValues: { dish: { title: 'My real dish', price: '₹240' } } });
  assert.equal(block(menu, 'My real dish').metadata.price, '₹240');
  assert.equal(block(menu, 'My real dish').isActive, true);
  assert.equal(block(menu, 'On the menu').isActive, true);
  assert.equal(block(menu, 'Plan your visit').isActive, false);
  const market = applyTemplateStarter('market', createBlankProfile(), { blockValues: { product: { title: 'My own product', url: 'https://shop.test/product', price: '$12' } } });
  assert.equal(block(market, 'My own product').isActive, true);
  assert.equal(block(market, 'The collection').isActive, true);
  assert.equal(block(market, 'Another good find').isActive, false);
});

test('podcast URL setup embeds supported media and leaves other providers as ordinary safe links', () => {
  const spotify = applyTemplateStarter('relay', createBlankProfile(), { blockValues: { 'latest-episode': { mediaUrl: 'https://open.spotify.com/episode/ABC123', title: 'My episode' } } });
  assert.equal(spotify.blocks[0].type, 'media_embed');
  assert.equal(spotify.blocks[0].isActive, true);
  assert.equal(spotify.blocks[0].metadata.embedId, 'episode/ABC123');
  const other = applyTemplateStarter('relay', createBlankProfile(), { blockValues: { 'latest-episode': { mediaUrl: 'https://podcasts.example.org/episode', title: 'My episode' } } });
  assert.equal(other.blocks[0].type, 'link');
  assert.equal(other.blocks[0].destinationUrl, 'https://podcasts.example.org/episode');
  assert.equal(other.blocks[0].metadata?.embedId, undefined);
  assert.throws(() => applyTemplateStarter('relay', createBlankProfile(), { blockValues: { 'latest-episode': { mediaUrl: 'javascript:alert(1)' } } }), /complete http/);
});

test('only declared targets enter a starter, never ids, flags, arbitrary metadata, or account configuration', () => {
  const source = createBlankProfile('real-handle');
  const next = applyTemplateStarter('market', source, { blockValues: {
    product: { title: 'My product', url: 'https://shop.test/item', price: '$12', id: 'stolen', type: 'lead_capture', isActive: true,
      metadata: { phone: '1234567', embedId: 'attack' }, phone: '1234567', date: '2027-05-21' },
    shop: { url: 'https://shop.test', title: 'Undeclared title' },
    'not-a-template-block': { url: 'https://evil.test' },
  } });
  const product = block(next, 'My product');
  assert.notEqual(product.id, 'stolen');
  assert.equal(product.type, 'bento_card');
  assert.equal(product.metadata.phone, undefined);
  assert.equal(product.metadata.date, undefined);
  assert.equal(product.metadata.embedId, undefined);
  assert.equal(block(next, 'Explore the whole shop').destinationUrl, 'https://shop.test');
  assert.doesNotMatch(JSON.stringify(next), /Undeclared title|evil\.test|stolen/);
  assert.equal(next.id, source.id);
});

test('declarative setup maps stable field keys and ignores fields from previously chosen templates', () => {
  const definition = getTemplateDefinition('gather');
  const values = setupInputFromFields(definition.quickStartFields, { rsvp: 'https://event.test', 'event-date': '2027-05-21', 'event-venue': 'My venue', 'product-name': 'An old product' });
  assert.equal(values.rsvp.date, '2027-05-21');
  assert.equal(values.rsvp.venue, 'My venue');
  assert.equal(values.product, undefined);
});

test('all templates accept their essentials as user content and keep the complete scaffold inside Free limits', () => {
  for (const { id } of TEMPLATES) {
    const definition = getTemplateDefinition(id);
    const values = Object.fromEntries(definition.quickStartFields.map(field => [field.key,
      field.type === 'date' ? '2027-05-21' : field.type === 'price' ? '$12' : field.type === 'image' ? 'https://creator.test/own-image.webp' : field.type === 'media' ? 'https://youtu.be/AbCdEf12345'
        : !field.type || field.type === 'url' ? `https://creator.test/${field.key}` : 'My own details']));
    const profile = applyTemplateStarter(id, createBlankProfile('owner'), { blockValues: setupInputFromFields(definition.quickStartFields, values) });
    if (id === 'shelf' || id === 'ledger') assert.equal(profile.blocks.length, 0, `${id} starts without using product allowance`);
    else assert.ok(profile.blocks.some(item => item.isActive), `${id} must produce a useful configured section`);
    assert.ok(profile.blocks.filter(item => ['link', 'bento_card'].includes(item.type)).length <= 15);
    assert.ok(profile.blocks.filter(item => item.type === 'lead_capture').length <= 1);
    assert.equal(profile.themeConfig.contentLayout, definition.themeConfig.contentLayout);
  }
});

test('restyling preserves separate covers, empty cover choices and content ordering', () => {
  for (const coverImageUrl of ['', '/api/assets/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa']) {
    const source = { ...createBlankProfile('owner'), themeConfig: { coverImageUrl }, blocks: [{ id: 'one', type: 'header_text', title: 'My heading', subtitle: 'My words', sortOrder: 0, isActive: true }] };
    const styled = restyleWithTemplate('gather', source);
    assert.equal(styled.themeConfig.coverImageUrl, coverImageUrl);
    assert.equal(styled.blocks, source.blocks);
  }
});

test('the shared normalizer returns a new block and reports readiness without mutating visibility', () => {
  const source = { id: 'owned', type: 'media_embed', title: 'My video', sortOrder: 0, isActive: false };
  const configured = normalizeBlockInput(source, { mediaUrl: 'https://youtu.be/AbCdEf12345' });
  assert.equal(configured.id, 'owned');
  assert.equal(configured.isActive, false);
  assert.equal(isBlockConfigured(configured), true);
  assert.equal(source.metadata, undefined);
});
