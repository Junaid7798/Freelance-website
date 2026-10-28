const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
const { studioElements } = require('./studio-hook-harness.cjs');

const globals = { crypto: require('node:crypto'), structuredClone };
const { buildTemplatePreview } = loadTs('src/lib/templates/model.ts', { __globals: globals });
const { ProfilePage } = loadTs('src/components/profile/ProfilePage.tsx', { __globals: globals });
const render = profile => renderToStaticMarkup(React.createElement(ProfilePage, { profile, layout: profile.archetypeId }));

function productProfile(mode) {
  const profile = buildTemplatePreview('market');
  if (mode === 'legacy') profile.themeConfig = { bgColor: '#ffffff', accentColor: '#244bff' };
  if (mode === 'custom') profile.pageLayout = { version: 1, enabled: true, sections: [{ id: 'first', arrangement: 'grid', columns: 2, mobileColumns: 1, aspect: 'square', gap: 'normal', align: 'start', spaceAbove: 'none', surface: 'none', width: 'content' }] };
  profile.blocks = [{ id: 'product', type: 'link', title: 'A useful item', destinationUrl: 'https://example.com/item', isActive: true, sortOrder: 0,
    metadata: { product: { v: 1, relationship: 'sponsored' } } }];
  return profile;
}

test('legacy, engine and custom pages disclose visible compensated products exactly once', () => {
  for (const mode of ['legacy', 'engine', 'custom']) {
    const html = render(productProfile(mode));
    assert.equal((html.match(/data-product-disclosure=/g) || []).length, 1, mode);
    assert.match(html, /Some items are sponsored or were gifted to me\./, mode);
    assert.ok(html.indexOf('data-product-disclosure=') < html.indexOf('data-product="true"'), mode);
  }
});

test('hidden, scheduled-out and own products have no disclosure; legacy pages remain opt-in', () => {
  for (const patch of [{ isActive: false }, { scheduleStart: '2099-01-01T00:00:00Z' }, { metadata: { product: { v: 1, relationship: 'own' } } }, { metadata: {} }]) {
    const profile = productProfile('engine');
    profile.blocks[0] = { ...profile.blocks[0], ...patch };
    assert.doesNotMatch(render(profile), /data-product-disclosure/);
  }
});

test('custom disclosure is escaped and clearing it restores accurate default text', () => {
  const profile = productProfile('engine');
  profile.commerce = { disclosureText: '<script>unsafe</script>' };
  assert.match(render(profile), /&lt;script&gt;unsafe&lt;\/script&gt;/);
  assert.doesNotMatch(render(profile), /<script>unsafe/);
  profile.commerce.disclosureText = '  ';
  assert.match(render(profile), /Some items are sponsored or were gifted to me\./);
});

test('disclosure settings keep the page intact and blank input restores the automatic notice', () => {
  const { ProductDisclosureSettings } = loadTs('src/components/studio/product/ProductDisclosureSettings.tsx');
  let profile = productProfile('custom');
  const originalBlocks = profile.blocks;
  const originalLayout = profile.pageLayout;
  const render = () => ProductDisclosureSettings({ profile, onChange: next => { profile = next; } });
  const field = () => studioElements(render(), element => element.props.label === 'Disclosure text')[0];
  assert.equal(field().props.maxLength, 280);
  field().props.onChange('I received this item as a gift.');
  assert.equal(profile.commerce.disclosureText, 'I received this item as a gift.');
  assert.equal(profile.blocks, originalBlocks);
  assert.equal(profile.pageLayout, originalLayout);
  field().props.onChange('  ');
  assert.equal(Object.hasOwn(profile, 'commerce'), false);
  assert.match(renderToStaticMarkup(React.createElement(ProductDisclosureSettings, { profile, onChange() {} })), /Some items are sponsored or were gifted/);
});
