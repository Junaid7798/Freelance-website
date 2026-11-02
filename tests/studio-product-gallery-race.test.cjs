const test = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');
const { hooksHarness, elements } = require('./starter-image-harness.cjs');
const find = (tree, predicate) => elements(tree, predicate)[0];

function fixture() {
  const parent = hooksHarness();
  const { ProductFields } = loadTs('src/components/studio/product/ProductFields.tsx', { react: parent.hooks });
  const { ProductDetailFields } = loadTs('src/components/studio/product/ProductDetailFields.tsx');
  const { ProductGalleryFields } = loadTs('src/components/studio/product/ProductGalleryFields.tsx');
  const props = { profileId: 'first', block: { id: 'product', type: 'link', title: 'Item', sortOrder: 0, isActive: true,
    metadata: { product: { v: 1, relationship: 'own', images: [{ url: '', alt: 'A' }, { url: '', alt: 'B' }] } } }, onChange() {} };
  const render = () => parent.render(() => ProductFields(props));
  const details = () => find(render(), element => Boolean(element.props.draft));
  const detailFields = () => ProductDetailFields(details().props);
  const gallery = () => ProductGalleryFields(find(detailFields(), element => Array.isArray(element.props.images)).props);
  const upload = async index => {
    const state = hooksHarness();
    let resolve;
    const { ImageUpload } = loadTs('src/components/studio/ImageUpload.tsx', { react: state.hooks,
      '@/lib/profileApi': { uploadImage: () => new Promise(done => { resolve = done; }) },
      '@/lib/studio/prepareImage': { prepareImage: async file => file, checkDecodable: async () => {}, sizeError: () => '', MAX_IMAGE_EDGE: 1920, MAX_SOURCE_BYTES: 30 * 1024 * 1024 } });
    const uploadProps = elements(gallery(), element => Boolean(element.props.operationKey))[index].props;
    const tree = state.render(() => ImageUpload(uploadProps));
    find(tree, element => element.type === 'input' && element.props.type === 'file').props.onChange({
      target: { files: [new File(['image'], `product-${index}.jpg`, { type: 'image/jpeg' })], value: '' },
    });
    await new Promise(done => setImmediate(done));
    return { finish: url => resolve(url), state };
  };
  return { props, details, gallery, detailFields, upload };
}

test('concurrent gallery uploads merge into the latest draft and retain intervening alt and price edits', async () => {
  const f = fixture();
  const first = await f.upload(0);
  const second = await f.upload(1);
  find(f.gallery(), element => element.props.label === 'Image 1 description').props.onChange('Edited alt');
  find(f.detailFields(), element => element.props.label === 'Price amount').props.onChange('12.50');
  first.finish('https://images.test/first.jpg');
  second.finish('https://images.test/second.jpg');
  await new Promise(resolve => setImmediate(resolve));
  const draft = f.details().props.draft;
  assert.equal(draft.images[0].url, 'https://images.test/first.jpg');
  assert.equal(draft.images[1].url, 'https://images.test/second.jpg');
  assert.equal(draft.images[0].alt, 'Edited alt');
  assert.equal(draft.amount, '12.50');
});

test('gallery completion callbacks from the previous profile cannot update the new draft', async () => {
  const f = fixture();
  const first = await f.upload(0);
  f.props.profileId = 'second';
  f.props.block = { ...f.props.block, id: 'another', metadata: { product: { v: 1, relationship: 'own' } } };
  f.details();
  first.finish('https://images.test/stale.jpg');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(f.details().props.draft.images.length, 0);
  assert.equal(f.details().props.busy, false);
});
