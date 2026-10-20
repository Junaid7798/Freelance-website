const { test } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const { assertOutputPathOutsideData } = require('../scripts/migrate/lib/paths.mjs');

test('rejects checkpoint paths inside the data directory', () => {
  const dataDir = path.join(os.tmpdir(), 'flought-data-root');
  const inside = path.join(dataDir, 'checkpoint.json');
  assert.throws(() => assertOutputPathOutsideData(inside, dataDir), /outside the data directory/);
  const outside = path.join(os.tmpdir(), 'flought-checkpoint.json');
  assert.doesNotThrow(() => assertOutputPathOutsideData(outside, dataDir));
});
