const assert = require('node:assert/strict');

async function runAssetParityScenarios(ctx) {
  const { assets, profiles, ownerA, ownerB, draft, asFreeProfile } = ctx;
  const bytes = Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]);
  const url = await assets.storeImage(bytes, ownerA);
  const id = url.split('/').pop();
  const readPrivate = ctx.readPrivateAsset || ((assetId, owner) => assets.readImage(assetId, owner));
  const stranger = await readPrivate(id, ownerB).then(() => true).catch(() => false);
  assert.equal(stranger, false);
  const ownerView = await readPrivate(id, ownerA);
  assert.equal(ownerView.mime, 'image/png');
  assert.equal(Buffer.from(ownerView.bytes).equals(Buffer.from(bytes)), true);
  assert.equal(ownerView.isPublic, false);

  const profile = asFreeProfile({ ...draft, username: 'parity-asset-pub', avatarUrl: url, blocks: [] });
  await profiles.saveEditorProfile(profile, ownerA, true, 0);
  const published = await readPrivate(id);
  assert.equal(published.isPublic, true);
  await assert.rejects(assets.storeImage(new Uint8Array(), ownerA), (error) => error.status === 413);
  await assert.rejects(assets.storeImage(Uint8Array.from([1, 2, 3]), ownerA), (error) => error.status === 415);
}

module.exports = { runAssetParityScenarios };
