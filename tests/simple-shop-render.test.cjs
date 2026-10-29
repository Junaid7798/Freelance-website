const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');
const { render } = require('./engine-render-harness.cjs');
const { buildTemplatePreview } = loadTs('src/lib/templates/model.ts', { __globals: { crypto, structuredClone } });

test('shop template previews render their identity and example product', () => {
  for (const id of ['shelf', 'ledger']) {
    const profile = buildTemplatePreview(id);
    const html = render(profile, { preview: true });
    assert.match(html, new RegExp(`data-template="${id}"`));
    assert.ok(html.includes(profile.displayName.replaceAll('&', '&amp;')));
    assert.ok(html.includes('Color study No. 04'));
  }
});
