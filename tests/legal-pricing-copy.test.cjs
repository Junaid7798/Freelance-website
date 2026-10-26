const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const OLD = /founder|lifetime|Free pages? can be published|up to 25|25 stored|25 subscribers|requires a paid plan|requires Pro|included with Pro and an active trial|slot/i;

test('terms and privacy describe the current offer without promoting unavailable plans', () => {
  const terms = read('src/app/terms/page.tsx');
  const privacy = read('src/app/privacy/page.tsx');
  assert.doesNotMatch(terms, OLD);
  assert.doesNotMatch(privacy, OLD);
  assert.match(terms, /14-day Pro trial/);
  assert.doesNotMatch(terms, /custom domain|own domain/i);
  assert.match(terms, /stays public/);
  assert.match(terms, /export[^.]*every plan/i);
  assert.match(terms, /30 days/);
  assert.match(terms, /90 days/);
  assert.match(privacy, /export[^.]*every plan/i);
});

test('the renewal reminder and two-click cancel promises are stated only where the product does them', () => {
  const terms = read('src/app/terms/page.tsx');
  const pricing = read('src/app/pricing/page.tsx');
  for (const text of [terms, pricing]) {
    assert.match(text, /7 days before an annual plan renews/);
    assert.match(text, /two clicks/);
    assert.match(text, /While your subscription is active/);
    assert.match(text, /contact us and we will cancel it/);
    assert.match(text, /until the end of the period you have paid for/);
  }
  assert.doesNotMatch(terms + pricing, /monthly[^.]*remind|remind[^.]*monthly/i, 'reminders are annual only');
  // Backed by code: the reminder queue job and the cancel route exist.
  assert.match(read('src/app/api/jobs/mail/route.ts'), /deliverRenewalReminders/);
  assert.match(read('src/app/api/billing/cancel/route.ts'), /confirm/);
  assert.match(read('src/app/account/page.tsx'), /BillingPanel/);
});

test('other plan copy no longer calls Linktree import or CSV export a Pro feature', () => {
  for (const file of ['src/components/admin/AdminCodes.tsx', 'src/lib/pricing/catalog.ts', 'src/components/studio/SettingsPanel.tsx', 'src/components/studio/PlanCheckout.tsx']) {
    const source = read(file);
    assert.doesNotMatch(source, /Full subscriber list and CSV export|'Linktree import'|Free is available now|and Linktree import\./, file);
  }
});
