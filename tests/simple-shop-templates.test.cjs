const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');
const globals = { crypto, structuredClone };
const { createBlankProfile } = loadTs('src/lib/studio/model.ts', { __globals: globals });
const { getTemplateDefinition, applyTemplateStarter, buildTemplatePreview, restyleWithTemplate } = loadTs('src/lib/templates/model.ts', { __globals: globals });

for (const [id, view] of [['shelf', 'compact'], ['ledger', 'price-list']]) {
  test(`${id} uses existing product views and keeps demonstration products out of starters`, () => {
    const definition = getTemplateDefinition(id);
    assert.equal(definition.themeConfig.productView, view);
    assert.equal(definition.themeConfig.composition, `${id}:v2`);
    assert.ok(definition.quickStartFields.every(field => field.optional && !field.property));
    const starter = applyTemplateStarter(id, createBlankProfile('my-shop'), {
      displayName: 'My own shop', linkUrls: { questions: 'https://my-shop.test/contact' },
      blockValues: { 'first-product': { title: 'Unapproved product', price: '$999', url: 'https://example.com/item' } },
    });
    assert.equal(starter.blocks.length, 0, 'empty starter leaves the Free allowance available for products');
    assert.ok(starter.blocks.every(block => !block.metadata?.product && !block.metadata?.price));
    assert.doesNotMatch(JSON.stringify(starter), /Unapproved|\$999|example\.com|showcase|USD/);
    const preview = buildTemplatePreview(id);
    const products = preview.blocks.filter(block => block.metadata?.product);
    assert.equal(products.length, 3);
    assert.ok(products.every(block => block.destinationUrl.startsWith('https://example.com/')));
    assert.equal(products.filter(block => block.thumbnailUrl).length, id === 'shelf' ? 2 : 1);
    const source = createBlankProfile('legacy');
    source.blocks = [{ id: 'owned', type: 'link', title: 'Old link', destinationUrl: 'https://owned.test', isActive: true, sortOrder: 0 }];
    const before = JSON.stringify(source.blocks);
    assert.equal(JSON.stringify(restyleWithTemplate(id, source).blocks), before);
  });
}
