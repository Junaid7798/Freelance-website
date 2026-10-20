const { test } = require('node:test');
const assert = require('node:assert/strict');
const { compareHomeScriptBudget } = require('../scripts/home-budget.mjs');

test('homepage script budget allows growth up to five percent', () => {
  const baseline = { totals: { scripts: { gzipBytes: 200_000 } } };
  assert.equal(compareHomeScriptBudget(baseline, { totals: { scripts: { gzipBytes: 210_000 } } }).ok, true);
  assert.equal(compareHomeScriptBudget(baseline, { totals: { scripts: { gzipBytes: 210_001 } } }).ok, false);
  assert.equal(compareHomeScriptBudget(baseline, { totals: { scripts: { gzipBytes: 199_000 } } }).ok, true);
});

test('homepage script budget rejects missing measurements', () => {
  assert.equal(compareHomeScriptBudget({}, { totals: { scripts: { gzipBytes: 1 } } }).ok, false);
});
