const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

test('home structured data is valid JSON, names the product and cannot close the script tag', () => {
  const { homeStructuredData } = loadTs('src/lib/seo/homeStructuredData.ts');
  const text = homeStructuredData('https://flought.test/');
  assert.equal(text.includes('<'), false);
  const data = JSON.parse(text);
  const types = data['@graph'].map((node) => node['@type']);
  assert.deepEqual(types, ['Organization', 'WebSite', 'SoftwareApplication']);
  assert.equal(data['@graph'][1].url, 'https://flought.test');
  assert.equal(data['@graph'][2].offers.price, '0');
});
