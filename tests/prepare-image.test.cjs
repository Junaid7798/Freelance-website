const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

class UndecodableImage { set src(value) { this.value = value; } decode() { return Promise.reject(new Error('bad')); } }
const prep = loadTs('src/lib/studio/prepareImage.ts', { __globals: { Image: UndecodableImage } });
const MB = 1024 * 1024;

test('fitWithin shrinks the long edge, keeps the ratio and never upscales', () => {
  assert.deepEqual({ ...prep.fitWithin(4000, 3000, 1920) }, { width: 1920, height: 1440 });
  assert.deepEqual({ ...prep.fitWithin(3000, 4000, 1920) }, { width: 1440, height: 1920 });
  assert.deepEqual({ ...prep.fitWithin(800, 600, 1920) }, { width: 800, height: 600 });
  assert.deepEqual({ ...prep.fitWithin(1920, 1080, 1920) }, { width: 1920, height: 1080 });
  assert.deepEqual({ ...prep.fitWithin(10000, 1, 1920) }, { width: 1920, height: 1 });
});

test('planImage re-encodes large or heavy pictures and leaves small ones and GIFs alone', () => {
  const big = prep.planImage({ width: 4032, height: 3024, bytes: 7.5 * MB, type: 'image/jpeg' });
  assert.deepEqual({ ...big }, { reencode: true, width: 1920, height: 1440 });
  const heavy = prep.planImage({ width: 1600, height: 900, bytes: 1.47 * MB, type: 'image/png' });
  assert.deepEqual({ ...heavy }, { reencode: true, width: 1600, height: 900 });
  const small = prep.planImage({ width: 800, height: 600, bytes: 120 * 1024, type: 'image/jpeg' });
  assert.equal(small.reencode, false);
  const gif = prep.planImage({ width: 5000, height: 4000, bytes: 4 * MB, type: 'image/gif' });
  assert.deepEqual({ ...gif }, { reencode: false, width: 5000, height: 4000 });
  const avatar = prep.planImage({ width: 3000, height: 2000, bytes: 2 * MB, type: 'image/jpeg', maxEdge: 640 });
  assert.deepEqual({ ...avatar }, { reencode: true, width: 640, height: 427 });
});

test('transparency is detected from the alpha channel only', () => {
  assert.equal(prep.hasTransparency([10, 20, 30, 255, 1, 2, 3, 255]), false);
  assert.equal(prep.hasTransparency([10, 20, 30, 255, 1, 2, 3, 0]), true);
  assert.equal(prep.hasTransparency([10, 20, 30, 254]), true);
  assert.equal(prep.hasTransparency([0, 0, 0, 255, 0]), false);
  assert.equal(prep.hasTransparency([]), false);
});

test('output type keeps PNG only for real transparency', () => {
  assert.equal(prep.outputType('image/png', false), 'image/webp');
  assert.equal(prep.outputType('image/jpeg', false), 'image/webp');
  assert.equal(prep.outputType('image/png', true), 'image/png');
  assert.equal(prep.outputType('image/webp', true), 'image/webp');
});

test('a re-encode that did not resize is kept only when it is smaller', () => {
  assert.equal(prep.keepReencoded(1000, 900, false), true);
  assert.equal(prep.keepReencoded(1000, 1000, false), false);
  assert.equal(prep.keepReencoded(1000, 1500, false), false);
  assert.equal(prep.keepReencoded(1000, 1500, true), true);
  assert.equal(prep.keepReencoded(1000, 0, true), false);
});

test('the 5 MB cap applies after downscaling and a 30 MB ceiling applies before decoding', () => {
  assert.equal(prep.sizeError(7.5 * MB, prep.MAX_SOURCE_BYTES), '');
  assert.equal(prep.sizeError(31 * MB, prep.MAX_SOURCE_BYTES), 'This image is over 30 MB. Choose a smaller image.');
  assert.equal(prep.sizeError(400 * 1024, prep.MAX_UPLOAD_BYTES), '');
  assert.equal(prep.sizeError(5 * MB + 1, prep.MAX_UPLOAD_BYTES), 'This image is over 5 MB. Choose a smaller image.');
});

test('output names follow the encoded type', () => {
  assert.equal(prep.outputName('IMG_0042.JPG', 'image/webp'), 'IMG_0042.webp');
  assert.equal(prep.outputName('cover.final.png', 'image/png'), 'cover.final.png');
  assert.equal(prep.outputName('', 'image/jpeg'), 'image.jpg');
});

test('a file that is not an image is refused with the decode message', async () => {
  const text = new File(['hello, I am not a picture'], 'cover.jpg', { type: 'image/jpeg' });
  await assert.rejects(prep.checkDecodable(text), /The source image cannot be decoded\./);
  await assert.rejects(prep.prepareImage(text), /The source image cannot be decoded\./);
});

test('files over the 30 MB ceiling are refused before decoding', async () => {
  const huge = { size: 31 * MB, type: 'image/jpeg', name: 'huge.jpg' };
  await assert.rejects(prep.checkDecodable(huge), /over 30 MB/);
  await assert.rejects(prep.prepareImage(huge), /over 30 MB/);
});

function fakeBrowser({ width, height, encoded, pixels }) {
  const calls = { drawn: null, encodedAs: [], closed: 0 };
  const canvas = {
    width: 0, height: 0,
    getContext: () => ({
      drawImage: (_source, x, y, w, h) => { calls.drawn = [x, y, w, h]; },
      getImageData: () => ({ data: pixels ?? [1, 2, 3, 255] }),
    }),
    toBlob: (resolve, type) => { calls.encodedAs.push(type); resolve(encoded(type)); },
  };
  return {
    calls, canvas,
    globals: {
      document: { createElement: () => canvas },
      createImageBitmap: async (_file, options) => { calls.options = options; return { width, height, close: () => { calls.closed += 1; } }; },
    },
  };
}

test('a large photo is downscaled, re-encoded to WebP and then fits the 5 MB cap', async () => {
  const fake = fakeBrowser({ width: 4032, height: 3024, encoded: type => new Blob([new Uint8Array(300 * 1024)], { type }) });
  const { prepareImage } = loadTs('src/lib/studio/prepareImage.ts', { __globals: fake.globals });
  const source = new File([new Uint8Array(7.5 * MB)], 'IMG_1.jpg', { type: 'image/jpeg' });
  const result = await prepareImage(source);
  assert.equal(result.type, 'image/webp');
  assert.equal(result.name, 'IMG_1.webp');
  assert.ok(result.size < 5 * MB);
  assert.deepEqual(fake.calls.drawn, [0, 0, 1920, 1440]);
  assert.equal(fake.calls.options.imageOrientation, 'from-image');
  assert.equal(fake.calls.closed, 1);
});

test('a picture with real transparency stays PNG', async () => {
  const fake = fakeBrowser({ width: 3000, height: 2000, pixels: [0, 0, 0, 0], encoded: type => new Blob([new Uint8Array(900 * 1024)], { type }) });
  const { prepareImage } = loadTs('src/lib/studio/prepareImage.ts', { __globals: fake.globals });
  const result = await prepareImage(new File([new Uint8Array(3 * MB)], 'logo.png', { type: 'image/png' }));
  assert.equal(result.type, 'image/png');
  assert.deepEqual(fake.calls.encodedAs, ['image/png']);
});

test('a browser that cannot encode WebP falls back to JPEG for opaque pictures', async () => {
  const fake = fakeBrowser({ width: 3000, height: 2000, encoded: type => new Blob([new Uint8Array(200 * 1024)], { type: type === 'image/webp' ? 'image/png' : type }) });
  const { prepareImage } = loadTs('src/lib/studio/prepareImage.ts', { __globals: fake.globals });
  const result = await prepareImage(new File([new Uint8Array(2 * MB)], 'a.jpg', { type: 'image/jpeg' }));
  assert.equal(result.type, 'image/jpeg');
  assert.deepEqual(fake.calls.encodedAs, ['image/webp', 'image/jpeg']);
});

test('a failed encode falls back to the original, and the cap then applies to it', async () => {
  const fake = fakeBrowser({ width: 3000, height: 2000, encoded: () => null });
  const { prepareImage } = loadTs('src/lib/studio/prepareImage.ts', { __globals: fake.globals });
  const small = new File([new Uint8Array(2 * MB)], 'a.jpg', { type: 'image/jpeg' });
  assert.equal(await prepareImage(small), small);
  const big = new File([new Uint8Array(7 * MB)], 'b.jpg', { type: 'image/jpeg' });
  await assert.rejects(prepareImage(big), /over 5 MB/);
});

test('a small picture within the edge limit is uploaded untouched', async () => {
  const fake = fakeBrowser({ width: 800, height: 600, encoded: () => null });
  const { prepareImage } = loadTs('src/lib/studio/prepareImage.ts', { __globals: fake.globals });
  const source = new File([new Uint8Array(100 * 1024)], 'a.jpg', { type: 'image/jpeg' });
  assert.equal(await prepareImage(source), source);
  assert.equal(fake.calls.drawn, null);
});
