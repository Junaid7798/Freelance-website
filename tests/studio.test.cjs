const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');

const globals = { crypto, structuredClone };
const model = loadTs('src/lib/studio/model.ts', { __globals: globals });
const scheduling = loadTs('src/lib/studio/scheduling.ts');
const recovery = loadTs('src/lib/studio/recovery.ts');
const { getCropBounds } = loadTs('src/lib/studio/cropImage.ts');
const { contrastWarning } = loadTs('src/lib/studio/contrast.ts');

test('new pages start with a unique identity and no unrelated creator content', () => {
  const first = model.createBlankProfile();
  const second = model.createBlankProfile();
  assert.notEqual(first.id, second.id);
  for (const key of ['username', 'displayName', 'bio', 'avatarUrl']) assert.equal(first[key], '');
  assert.equal(first.blocks.length, 0);
  assert.equal(first.socials.length, 0);
  assert.equal(scheduling.isTimezone(first.timezone), true);
});

test('reordering preserves entries and rejects invalid positions without corrupting content', () => {
  const source = ['one', 'two', 'three'];
  assert.equal(model.reorder(source, 0, -1), source);
  assert.equal(model.reorder(source, 2, 1), source);
  assert.equal(model.reorder(source, -1, 1), source);
  assert.equal(model.reorder(source, 0.5, 1), source);
  assert.equal(model.reorder(source, 1, -1).join(','), 'two,one,three');
  assert.equal(source.join(','), 'one,two,three');
});

test('duplication keeps specialized metadata independent and preserves one featured action', () => {
  const block = { ...model.createBlock('store_hours', 0), isSpotlight: true,
    metadata: { operatingHours: [{ days: 'Mon', open: '09:00', close: '17:00' }] } };
  const duplicated = model.duplicateBlock([block], block.id);
  assert.equal(duplicated.length, 2);
  assert.notEqual(duplicated[0].id, duplicated[1].id);
  assert.equal(duplicated[0].isSpotlight, true);
  assert.equal(duplicated[1].isSpotlight, false);
  assert.equal(duplicated.map(item => item.sortOrder).join(','), '0,1');
  duplicated[1].metadata.operatingHours[0].open = '10:00';
  assert.equal(block.metadata.operatingHours[0].open, '09:00');
  assert.equal(model.duplicateBlock([block], 'missing').length, 1);
});

test('schedule editing round trips fractional offsets and date boundaries in UTC', () => {
  const timestamp = scheduling.toUtc('2026-10-19T00:15', 'Asia/Kolkata');
  assert.equal(timestamp, '2026-10-18T18:45:00.000Z');
  assert.equal(scheduling.toLocalInput(timestamp, 'Asia/Kolkata'), '2026-10-19T00:15');
  assert.equal(scheduling.toUtc('2026-07-01T12:00', 'America/New_York'), '2026-07-01T16:00:00.000Z');
  assert.equal(scheduling.toUtc('', 'UTC'), undefined);
});

test('nonexistent daylight-saving times, invalid zones and invalid dates cannot silently shift a schedule', () => {
  assert.throws(() => scheduling.toUtc('2026-03-08T02:30', 'America/New_York'), /clocks change/);
  assert.throws(() => scheduling.toUtc('2026-10-19T12:00', 'Not/AZone'), /timezone/);
  assert.throws(() => scheduling.toUtc('2026-02-30T12:00', 'UTC'));
  assert.equal(scheduling.toLocalInput('invalid-date', 'UTC'), '');
});

test('browser recovery retains incomplete identity while validating every other profile field', () => {
  const profile = model.createBlankProfile();
  profile.bio = 'Work in progress';
  const decoded = recovery.decodeRecovery({ profile, revision: 0 });
  assert.ok(decoded);
  assert.equal(decoded.profile.username, '');
  assert.equal(decoded.profile.displayName, '');
  assert.equal(decoded.profile.bio, 'Work in progress');
  assert.equal(recovery.decodeRecovery({ profile, revision: Infinity }), null);
  assert.equal(recovery.decodeRecovery({ profile: { ...profile, avatarUrl: 'javascript:alert(1)' }, revision: 1 }), null);
  assert.equal(recovery.decodeRecovery({ profile: { ...profile, blocks: 'invalid' }, revision: 1 }), null);
});

test('browser recovery reports storage failures and does not clear a previous usable draft', () => {
  const saved = new Map();
  const storage = { getItem: key => saved.get(key) || null, setItem: (key, value) => saved.set(key, value), removeItem: key => saved.delete(key) };
  const local = loadTs('src/lib/studio/recovery.ts', { __globals: { localStorage: storage } });
  const profile = model.createBlankProfile();
  local.writeRecovery('new', { profile, revision: 0 });
  assert.equal(local.readRecovery('new').profile.id, profile.id);
  assert.throws(() => local.writeRecovery('new', { profile: { ...profile, avatarUrl: 'https://' }, revision: 0 }), /last complete browser draft/);
  assert.equal(local.readRecovery('new').profile.id, profile.id);
  local.clearRecovery('new');
  assert.equal(local.readRecovery('new'), null);
  const denied = loadTs('src/lib/studio/recovery.ts', { __globals: { localStorage: { ...storage, setItem: () => { throw new Error('Quota exceeded'); } } } });
  assert.throws(() => denied.writeRecovery('new', { profile, revision: 0 }), /Quota exceeded/);
});

test('square avatar crops match zoom and focal points for both landscape and portrait images', () => {
  assert.deepEqual({ ...getCropBounds(1200, 800, 1, 50, 50) }, { size: 800, x: 200, y: 0 });
  assert.deepEqual({ ...getCropBounds(800, 1200, 2, 100, 100) }, { size: 400, x: 400, y: 800 });
  assert.deepEqual({ ...getCropBounds(800, 1200, 2, 0, 0) }, { size: 400, x: 0, y: 0 });
  assert.throws(() => getCropBounds(0, 800, 1, 50, 50), /valid image/);
  assert.throws(() => getCropBounds(800, 800, 0, 50, 50), /crop position/);
  assert.throws(() => getCropBounds(800, 800, 1, 101, 50), /crop position/);
});

test('contrast assistance flags unreadable custom colors and permits readable combinations', () => {
  assert.match(contrastWarning('#ffffff', '#eeeeee', 'Bio'), /4.5:1/);
  assert.equal(contrastWarning('#ffffff', '#101114', 'Bio'), null);
});
