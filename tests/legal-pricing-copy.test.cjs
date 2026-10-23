const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const OLD = /founder|lifetime|Free pages? can be published|Free page|up to 25|25 stored|25 subscribers|requires a paid plan|requires Pro|included with Pro and an active trial|slot/i;

test('terms and privacy describe two plans, the trial and export on every plan', () => {
  const terms = read('src/app/terms/page.tsx');
  const privacy = read('src/app/privacy/page.tsx');
  assert.doesNotMatch(terms, OLD);
  assert.doesNotMatch(privacy, OLD);
  assert.match(terms, /14-day Pro trial/);
  assert.match(terms, /stays public/);
  assert.match(terms, /export[^.]*every plan/i);
  assert.match(terms, /30 days/);
  assert.match(terms, /90 days/);
  assert.match(privacy, /export[^.]*every plan/i);
});

test('legal pages do not promise features the product does not have', () => {
  const text = read('src/app/terms/page.tsx') + read('src/app/privacy/page.tsx');
  assert.doesNotMatch(text, /two clicks|renewal reminder|reminder email|remind/i);
});

test('other plan copy no longer calls Linktree import or CSV export a Pro feature', () => {
  for (const file of ['src/components/admin/AdminCodes.tsx', 'src/lib/pricing/catalog.ts', 'src/components/studio/SettingsPanel.tsx', 'src/components/studio/PlanCheckout.tsx']) {
    const source = read(file);
    assert.doesNotMatch(source, /Full subscriber list and CSV export|'Linktree import'|Free is available now|and Linktree import\./, file);
  }
});
