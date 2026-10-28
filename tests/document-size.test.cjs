const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { loadTs } = require('./helpers.cjs');

function sizeApi() {
  assert.ok(fs.existsSync('src/lib/studio/documentSize.ts'), 'document size guard must exist');
  return loadTs('src/lib/studio/documentSize.ts');
}

test('compact profile limit counts UTF-8 bytes and accepts its exact boundary', () => {
  const { assertDocumentSize } = sizeApi();
  assert.doesNotThrow(() => assertDocumentSize({ bio: 'x'.repeat(499990) }));
  assert.throws(() => assertDocumentSize({ bio: 'x'.repeat(499991) }), /too large.*unsaved/i);
  assert.throws(() => assertDocumentSize({ bio: '😀'.repeat(125000) }), /too large/i);
});

test('JSONB spaces count separators outside escaped strings', () => {
  const { documentSize } = sizeApi();
  const profile = { text: 'a,b:c\\"d', nested: [1, { a: 'b,c' }] };
  const measured = documentSize(profile);
  assert.equal(measured.compactBytes, Buffer.byteLength(JSON.stringify(profile)));
  assert.equal(measured.jsonbBytes, measured.compactBytes + 5);
});

test('separator-heavy compact documents can exceed the PostgreSQL JSONB limit', () => {
  const { assertDocumentSize } = sizeApi();
  const profile = { values: Array(180000).fill(0) };
  assert.ok(Buffer.byteLength(JSON.stringify(profile)) < 500000);
  assert.throws(() => assertDocumentSize(profile), /too large/i);
});

test('JSONB limit accepts its exact boundary and rejects one additional byte', () => {
  const { assertDocumentSize, documentSize } = sizeApi();
  const profile = { bio: '', values: Array(12000).fill(0) };
  profile.bio = 'x'.repeat(512000 - documentSize(profile).jsonbBytes);
  assert.equal(documentSize(profile).jsonbBytes, 512000);
  assert.doesNotThrow(() => assertDocumentSize(profile));
  profile.bio += 'x';
  assert.ok(documentSize(profile).compactBytes < 500000);
  assert.throws(() => assertDocumentSize(profile), /too large/i);
});

test('JSONB measurement expands finite exponent numbers only outside escaped strings', () => {
  const { documentSize } = sizeApi();
  const profile = { tiny: 5e-324, opacity: 1e-7, large: -1.23e21, text: '5e-324,1e-7:\\"quoted' };
  const measured = documentSize(profile);
  const expanded = JSON.stringify(profile).replace('5e-324', `0.${'0'.repeat(323)}5`)
    .replace('1e-7', '0.0000001').replace('-1.23e+21', '-1230000000000000000000');
  assert.equal(measured.compactBytes, Buffer.byteLength(JSON.stringify(profile)));
  assert.equal(measured.jsonbBytes, Buffer.byteLength(expanded) + 7);
});

test('expanded tiny finite numbers cannot pass the JSONB boundary guard', () => {
  const { assertDocumentSize } = sizeApi();
  const profile = { bio: '', values: Array(12000).fill(0), opacity: 5e-324 };
  const expanded = JSON.stringify(profile).replace('5e-324', `0.${'0'.repeat(323)}5`);
  const separators = 12004;
  profile.bio = 'x'.repeat(512000 - Buffer.byteLength(expanded) - separators);
  assert.doesNotThrow(() => assertDocumentSize(profile));
  profile.bio += 'x';
  assert.ok(Buffer.byteLength(JSON.stringify(profile)) < 500000);
  assert.throws(() => assertDocumentSize(profile), /too large/i);
});

test('request size reserves the actual API envelope as well as profile bytes', () => {
  const { assertDocumentSize, documentSize } = sizeApi();
  const profile = { bio: 'x'.repeat(499000) };
  assert.doesNotThrow(() => assertDocumentSize(profile));
  const options = { publish: false, revision: 1, sourceHandle: 'x'.repeat(14000) };
  assert.ok(documentSize(profile, options).requestBytes > 512000);
  assert.throws(() => assertDocumentSize(profile, options), /too large/i);
});

test('API request limit accepts its exact boundary and rejects one additional byte', () => {
  const { assertDocumentSize, documentSize } = sizeApi();
  const profile = { bio: 'x'.repeat(499000) };
  const options = { publish: false, revision: 1, sourceHandle: '' };
  options.sourceHandle = 'x'.repeat(512000 - documentSize(profile, options).requestBytes);
  assert.equal(documentSize(profile, options).requestBytes, 512000);
  assert.doesNotThrow(() => assertDocumentSize(profile, options));
  options.sourceHandle += 'x';
  assert.throws(() => assertDocumentSize(profile, options), /too large/i);
});
