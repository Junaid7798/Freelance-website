const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { loadTs } = require('./helpers.cjs');
const { hooksHarness, elements, content, button } = require('./starter-image-harness.cjs');
const { pickerHarness } = require('./template-setup-harness.cjs');
const globals = { crypto, structuredClone };
const asset = '/api/assets/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const { configureStarterBlocks } = loadTs('src/lib/templates/starterConfiguration.ts', { __globals: globals });
const { getTemplateDefinition } = loadTs('src/lib/templates/model.ts', { __globals: globals });

function imageDefinition() {
  const definition = getTemplateDefinition('frame');
  definition.quickStartFields = [{ key: 'photographs' }, { key: 'work-image', blockKey: 'photographs', property: 'thumbnailUrl', type: 'image', label: 'Your work image', optional: true }];
  definition.coverImageField = { label: 'Your cover', aspect: 16 / 9 };
  return definition;
}

test('starter thumbnails accept declared owner assets while images alone leave links inactive', () => {
  const definition = imageDefinition();
  definition.starterBlocks[0].thumbnailUrl = 'https://fixture.test/example.jpg';
  const blocks = configureStarterBlocks(definition, { blockValues: { photographs: { thumbnailUrl: asset }, 'second-series': { thumbnailUrl: asset } } });
  assert.equal(blocks[0].thumbnailUrl, asset);
  assert.equal(blocks[0].isActive, false);
  assert.equal(blocks[1].thumbnailUrl, undefined);
  assert.doesNotMatch(JSON.stringify(blocks), /fixture\.test/);
  const configured = configureStarterBlocks(definition, { blockValues: { photographs: { thumbnailUrl: asset, url: 'https://owner.test/work' } } });
  assert.equal(configured[0].isActive, true);
  assert.throws(() => configureStarterBlocks(definition, { blockValues: { photographs: { thumbnailUrl: 'javascript:alert(1)' } } }), /complete http/);
});

test('declared covers preserve omission, explicit removal and URL validation', () => {
  const { configureStarterTheme } = loadTs('src/lib/templates/starterTheme.ts');
  const definition = imageDefinition();
  definition.themeConfig.coverImageUrl = asset;
  assert.equal(configureStarterTheme(definition, {}).coverImageUrl, asset);
  assert.equal(configureStarterTheme(definition, { coverImageUrl: '' }).coverImageUrl, '');
  assert.equal(configureStarterTheme(definition, { coverImageUrl: 'https://owner.test/cover.jpg' }).coverImageUrl, 'https://owner.test/cover.jpg');
  assert.throws(() => configureStarterTheme(definition, { coverImageUrl: 'https://user:pass@owner.test/image' }), /complete http/);
  delete definition.coverImageField;
  assert.equal(configureStarterTheme(definition, { coverImageUrl: 'javascript:alert(1)' }).coverImageUrl, asset);
});

test('wide crops preserve their ratio, zoom and edge bounds while square crops stay compatible', () => {
  const { getCropBounds } = loadTs('src/lib/studio/cropImage.ts');
  assert.deepEqual({ ...getCropBounds(1600, 900, 1, 50, 50, 16 / 9) }, { size: 1600, x: 0, y: 0 });
  assert.deepEqual({ ...getCropBounds(1600, 900, 2, 100, 100, 16 / 9) }, { size: 800, x: 800, y: 450 });
  assert.deepEqual({ ...getCropBounds(1200, 800, 1, 50, 50) }, { size: 800, x: 200, y: 0 });
  for (const aspect of [0, -1, NaN, Infinity]) assert.throws(() => getCropBounds(1200, 800, 1, 50, 50, aspect), /aspect ratio/);
});

test('Saving an unfinished draft retains valid partial essentials and refuses invalid nonempty values', async () => {
  const picker = pickerHarness('frame'); picker.details(); picker.click('Continue to essentials');
  const label = getTemplateDefinition('frame').quickStartFields.find(field => !field.type || field.type === 'url').label;
  picker.find(label).props.onChange('https://owner.test/work');
  picker.click('Save draft & open Studio'); await new Promise(resolve => setImmediate(resolve));
  assert.equal(picker.saves, 1);
  assert.ok(picker.profile.blocks.some(block => block.destinationUrl === 'https://owner.test/work'));
  const invalid = pickerHarness('frame'); invalid.details(); invalid.click('Continue to essentials');
  invalid.find(label).props.onChange('invalid-value');
  invalid.click('Save draft & open Studio'); await new Promise(resolve => setImmediate(resolve));
  assert.equal(invalid.saves, 0);
  assert.match(content(invalid.render()), /fix|clear/i);
});

function uploadHarness({ crop = true, cropResult } = {}) {
  const state = hooksHarness(); const changes = []; const busy = []; let uploads = 0; let resolveUpload; let rejectUpload; let operationKey = 'owner:frame:cover';
  const { ImageUpload } = loadTs('src/components/studio/ImageUpload.tsx', { react: state.hooks,
    '@/lib/profileApi': { uploadImage: () => { uploads++; return new Promise((resolve, reject) => { resolveUpload = resolve; rejectUpload = reject; }); } },
    '@/lib/studio/cropImage': { cropImage: async () => cropResult || new File(['image'], 'crop.jpg', { type: 'image/jpeg' }) },
    '@/lib/studio/prepareImage': { prepareImage: async file => file, checkDecodable: async () => {}, sizeError: () => '', MAX_IMAGE_EDGE: 1920, MAX_SOURCE_BYTES: 30 * 1024 * 1024 },
    __globals: { URL: { createObjectURL: () => 'blob:crop', revokeObjectURL() {} } } });
  const render = () => state.render(() => ImageUpload({ label: 'Cover image', value: '', crop, cropAspect: 16 / 9,
    operationKey, onChange: value => changes.push(value), onBusyChange: value => busy.push(value) }));
  // Choosing a file decodes it first, so the crop dialog or the upload begins a moment later.
  const select = async () => { elements(render(), node => node.type === 'input' && node.props.type === 'file')[0].props.onChange({ target: { files: [new File(['image'], 'photo.jpg', { type: 'image/jpeg' })], value: '' } }); await new Promise(resolve => setImmediate(resolve)); };
  return { render, select, changes, busy, resolve: value => resolveUpload(value), reject: error => rejectUpload(error),
    scope: value => { operationKey = value; render(); }, unmount: state.unmount,
    get uploads() { return uploads; }, get writesAfterUnmount() { return state.writesAfterUnmount; } };
}

test('an open crop reports busy and cancel releases the setup navigation gate', async () => {
  const upload = uploadHarness(); await upload.select();
  assert.equal(upload.busy.at(-1), 'cropping');
  assert.equal(elements(upload.render(), node => node.props?.className === 'studio-crop-preview')[0].props.style.aspectRatio, 16 / 9);
  button(upload.render(), 'Cancel').props.onClick();
  assert.equal(upload.busy.at(-1), 'idle');
  assert.equal(elements(upload.render(), node => node.props?.className === 'studio-crop').length, 0);
});

test('uploads lock URL edits and stale upload success cannot attach to another field scope', async () => {
  const upload = uploadHarness({ crop: false }); await upload.select();
  assert.equal(upload.busy.at(-1), 'uploading');
  assert.equal(elements(upload.render(), node => node.props?.label === 'Cover image URL')[0].props.disabled, true);
  upload.scope('owner:journal:cover'); upload.resolve(asset); await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(upload.changes, []);
  assert.equal(upload.busy.at(-1), 'idle');
});

test('upload failures after unmount cannot emit errors or update a later operation', async () => {
  const upload = uploadHarness({ crop: false }); await upload.select(); upload.unmount();
  const count = upload.busy.length;
  upload.reject(new Error('Old upload failed')); await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(upload.changes, []);
  assert.equal(upload.busy.length, count);
  assert.equal(upload.writesAfterUnmount, 0);
});

test('changing an image field scope invalidates the old crop even after returning to that scope', async () => {
  const upload = uploadHarness(); await upload.select(); upload.render();
  upload.scope('owner:journal:cover'); upload.scope('owner:frame:cover');
  assert.equal(elements(upload.render(), node => node.props?.className === 'studio-crop').length, 0);
});

test('a crop that finishes after changing scope never starts an upload', async () => {
  let finishCrop;
  const upload = uploadHarness({ cropResult: new Promise(resolve => { finishCrop = resolve; }) });
  await upload.select(); button(upload.render(), 'Use this crop').props.onClick();
  upload.scope('owner:journal:cover'); finishCrop(new File(['image'], 'crop.jpg', { type: 'image/jpeg' }));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(upload.uploads, 0);
  assert.deepEqual(upload.changes, []);
});

test('canceling a pending crop releases busy state and ignores its late completion', async () => {
  let finishCrop;
  const upload = uploadHarness({ cropResult: new Promise(resolve => { finishCrop = resolve; }) });
  await upload.select(); button(upload.render(), 'Use this crop').props.onClick();
  assert.notEqual(button(upload.render(), 'Cancel').props.disabled, true);
  button(upload.render(), 'Cancel').props.onClick();
  finishCrop(new File(['image'], 'crop.jpg', { type: 'image/jpeg' })); await new Promise(resolve => setImmediate(resolve));
  assert.equal(upload.uploads, 0);
  assert.equal(upload.busy.at(-1), 'idle');
  assert.equal(elements(upload.render(), node => node.type === 'progress').length, 0);
});

test('Saving an unfinished draft retains owner covers and thumbnails without activating unfinished links', async () => {
  const picker = pickerHarness('frame'); picker.details(); picker.click('Continue to essentials');
  const definition = getTemplateDefinition('frame');
  const cover = picker.find(definition.coverImageField.label);
  const image = picker.find(definition.quickStartFields.find(field => field.type === 'image').label);
  cover.props.onChange(asset);
  image.props.onChange('https://owner.test/work.jpg');
  picker.click('Save draft & open Studio'); await new Promise(resolve => setImmediate(resolve));
  assert.equal(picker.saves, 1);
  assert.equal(picker.profile.themeConfig.coverImageUrl, asset);
  assert.ok(picker.profile.blocks.some(block => block.thumbnailUrl === 'https://owner.test/work.jpg' && !block.isActive));
});

test('setup values are cached per template while profile identity stays shared', () => {
  const picker = pickerHarness('frame'); picker.details(); picker.find('Profile photo').props.onChange(asset);
  picker.click('Continue to essentials');
  const frame = getTemplateDefinition('frame'); const table = getTemplateDefinition('table');
  picker.find(frame.coverImageField.label).props.onChange('https://owner.test/frame.jpg');
  const change = name => { picker.click('Back'); picker.click('Change template'); picker.click(name); picker.click('Make it yours');
    assert.equal(picker.find('Profile photo').props.value, asset); picker.click('Continue to essentials'); };
  change('Table'); assert.equal(picker.find(table.coverImageField.label).props.value, '');
  picker.find(table.coverImageField.label).props.onChange('https://owner.test/table.jpg');
  change('Frame'); assert.equal(picker.find(frame.coverImageField.label).props.value, 'https://owner.test/frame.jpg');
});

test('crop and upload states gate setup navigation and the private draft finish action', () => {
  const picker = pickerHarness('frame'); picker.details();
  picker.find('Profile photo').props.onBusyChange('cropping');
  assert.equal(button(picker.render(), 'Change template').props.disabled, true);
  assert.equal(button(picker.render(), 'Continue to essentials').props.disabled, true);
  picker.find('Profile photo').props.onBusyChange('idle'); picker.click('Continue to essentials');
  const cover = getTemplateDefinition('frame').coverImageField.label;
  picker.find(cover).props.onBusyChange('uploading');
  for (const label of ['Back', 'Save draft & open Studio']) assert.equal(button(picker.render(), label).props.disabled, true);
  assert.match(content(picker.render()), /Wait for your image upload/);
  picker.find(cover).props.onBusyChange('idle');
  assert.equal(button(picker.render(), 'Save draft & open Studio').props.disabled, false);
});
