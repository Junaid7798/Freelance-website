const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const React = require('react');
const { loadTs } = require('./helpers.cjs');
const { studioHookHarness, studioElements } = require('./studio-hook-harness.cjs');

function dialogHarness(props = {}) {
  const hooks = studioHookHarness({ cleanup: true, strict: true });
  class Element { constructor() { this.isConnected = true; this.focusCalls = 0; } focus() { this.focusCalls++; } }
  const opener = new Element();
  const document = { activeElement: opener, body: new Element() };
  const initial = new Element();
  const modal = { open: false, opens: 0, closes: 0, showModal() { this.open = true; this.opens++; }, close() { this.closes++; this.open = false; },
    querySelector: selector => (selector === '[data-dialog-initial]' ? initial : null) };
  const { StudioDialog } = loadTs('src/components/studio/StudioDialog.tsx', { react: { ...hooks.react, useId: () => 'title-id' }, __globals: { HTMLElement: Element, document } });
  const closed = [];
  const tree = hooks.render(() => StudioDialog({ title: 'Confirm', onClose: () => closed.push(true), className: 'extra', ...props, children: React.createElement('p', null, 'Body') }),
    result => { result.props.ref.current = modal; });
  return { tree, modal, opener, initial, document, closed, hooks, Element };
}

test('Studio dialog is a labelled native modal that survives Strict Mode effect replay', () => {
  const view = dialogHarness();
  assert.equal(view.tree.type, 'dialog');
  assert.equal(view.tree.props['aria-labelledby'], 'title-id');
  assert.match(view.tree.props.className, /studio-dialog extra/);
  assert.equal(studioElements(view.tree, node => node.type === 'h3')[0].props.id, 'title-id');
  assert.equal(view.modal.open, true, 'opens modally');
  assert.equal(view.modal.opens, 1, 'the replayed effect does not show it twice');
  assert.equal(view.modal.closes, 0, 'effect cleanup never closes the dialog');
  assert.equal(view.initial.focusCalls, 1, 'the marked control receives focus on open');
  assert.ok(view.opener.focusCalls >= 1, 'focus returns to the original opener');
});

test('Studio dialog hands Esc and explicit close to the parent and returns focus when it is removed', () => {
  const view = dialogHarness();
  view.tree.props.onClose();
  assert.deepEqual(view.closed, [true]);
  const before = view.opener.focusCalls;
  view.hooks.unmount();
  assert.equal(view.opener.focusCalls, before + 1);
  assert.equal(view.modal.closes, 0);
});

test('Studio dialog falls back to a stable control when the opener left the page', () => {
  const stable = { isConnected: true, focusCalls: 0, focus() { this.focusCalls++; } };
  const view = dialogHarness({ fallbackFocus: { current: stable } });
  view.opener.isConnected = false;
  view.hooks.unmount();
  assert.equal(stable.focusCalls, 1);
});

test('the avatar crop and the freeform confirmations render inside the dialog', async () => {
  const hooks = studioHookHarness();
  const { ImageUpload } = loadTs('src/components/studio/ImageUpload.tsx', { react: hooks.react,
    '@/lib/profileApi': { uploadImage: async () => '' }, '@/lib/studio/cropImage': { cropImage: async () => null },
    '@/lib/studio/prepareImage': { prepareImage: async file => file, checkDecodable: async () => {}, sizeError: () => '', MAX_IMAGE_EDGE: 1920, MAX_SOURCE_BYTES: 30 * 1024 * 1024 },
    __globals: { URL: { createObjectURL: () => 'blob:crop', revokeObjectURL() {} } } });
  const render = () => hooks.render(() => ImageUpload({ label: 'Photo', value: '', crop: true, operationKey: 'k', onChange() {} }));
  studioElements(render(), node => node.type === 'input' && node.props.type === 'file')[0].props.onChange({ target: { files: [new File(['x'], 'a.png', { type: 'image/png' })], value: '' } });
  await new Promise(resolve => setImmediate(resolve));
  const crop = studioElements(render(), node => node.props?.className === 'studio-crop');
  assert.equal(crop.length, 1);
  assert.equal(crop[0].props.title, 'Crop your image');
  assert.equal(typeof crop[0].props.onClose, 'function');
  crop[0].props.onClose();
  assert.equal(studioElements(render(), node => node.props?.className === 'studio-crop').length, 0, 'Esc cancels the crop');

  const source = fs.readFileSync('src/components/studio/FreeformLayoutControls.tsx', 'utf8');
  assert.match(source, /<StudioDialog title="What will change" className="studio-freeform-dialog" onClose=\{\(\) => setOpen\(false\)\}>/);
  assert.match(source, /data-dialog-initial/);
  assert.doesNotMatch(source, /role="region" aria-label="What will change"/);
});

test('dialog styles are real modal styles with a backdrop and no display override on the closed element', () => {
  const css = fs.readFileSync('src/components/studio/studio.css', 'utf8');
  assert.match(css, /\.studio-dialog\{[^}]*margin:auto[^}]*\}/);
  assert.match(css, /\.studio-dialog::backdrop\{/);
  assert.doesNotMatch(css.match(/\.studio-dialog\{[^}]*\}/)[0], /display:/);
  assert.match(fs.readFileSync('src/components/studio/section-editor.css', 'utf8'), /\.studio-freeform-dialog\[open\] \{ display: grid/);
});

test('template notes tell a freeform creator that placement is kept and the look changes', () => {
  const { templateLayoutNote } = loadTs('src/components/studio/StudioPreview.tsx', { '@/components/ArchetypeView': { ArchetypeView: () => null } });
  for (const [freeform, paused, shop] of [[true, false, false], [true, true, false], [false, true, false], [true, false, true]]) {
    const note = templateLayoutNote(freeform, paused, shop);
    assert.match(note, /look changes to the template's style/);
    assert.match(note, /Undo is available/);
    assert.doesNotMatch(note, /keeps your (fonts|colou?rs)/i);
    assert.equal(/where you placed it/.test(note), freeform);
  }
  assert.match(templateLayoutNote(true, true, false), /^Layout changes are paused\./);
  const controls = fs.readFileSync('src/components/studio/CustomLayoutControls.tsx', 'utf8');
  assert.match(controls, /Freeform placement keeps your content and where you placed it\. Applying a template later changes the look/);
});

test('the Studio toolbar keeps a usable profile select and a contained status pill from 320 to 759px', () => {
  const base = fs.readFileSync('src/components/studio/studio.css', 'utf8');
  const premium = fs.readFileSync('src/components/studio/premium-studio.css', 'utf8');
  assert.doesNotMatch(base, /@media\(min-width:400px\)\{\.studio-toolbar/, 'no three-column toolbar squeezes the select between 400 and 759px');
  const narrow = premium.match(/@media\(max-width:759px\)\{(.*)\}\r?\n/)[1];
  assert.match(narrow, /grid-template-columns:auto minmax\(120px,1fr\)/);
  assert.match(narrow, /\.studio-profile-switch\{min-width:120px/);
  assert.match(narrow, /\.studio-status-chip\{[^}]*white-space:normal/);
  assert.match(base, /\.studio-profile-switch select\{[^}]*text-overflow:ellipsis/);
  assert.match(base, /\.studio-shell button:where\(:not\(\.studio-preview-column button,\.studio-appearance-preview button\)\)[,{]/, 'generic button selectors keep the preview exclusion inside :where()');
});

test('the freeform placement and style panels reuse the Studio field, hint and error classes', () => {
  const inspector = fs.readFileSync('src/components/studio/CanvasPlacementInspector.tsx', 'utf8');
  assert.match(inspector, /className="studio-field studio-canvas-field"/);
  assert.match(inspector, /<span id=\{hintId\} className="studio-hint">/);
  assert.match(inspector, /role="alert" className="studio-error"/);
  const css = fs.readFileSync('src/components/studio/section-editor.css', 'utf8');
  assert.match(css, /\.studio-canvas-fields \{[^}]*repeat\(auto-fit, minmax\(150px, 1fr\)\)/, 'two columns only when the container is wide enough');
  assert.match(css, /\.studio-canvas-field input\[aria-invalid="true"\]/);
  assert.match(css, /\.studio-appearance-color > label \{/);
});

test('a plain link with no destination shows no open-link arrow, while a real link keeps it', () => {
  const content = block => {
    const { LinkCardContent } = loadTs('src/components/profile/LinkCardContent.tsx', { '@/components/SafeImage': { ProductThumb: () => null, SafeImage: () => null } });
    return studioElements(LinkCardContent({ block, soldOut: false, wide: false }), node => node.props?.className === 'profile-card-arrow').length;
  };
  assert.equal(content({ id: 'a', type: 'link', title: 'Plain title only' }), 0);
  assert.equal(content({ id: 'b', type: 'link', title: 'Real', destinationUrl: 'https://example.com' }), 1);
  assert.equal(content({ id: 'c', type: 'tour_date', title: 'Show' }), 1, 'other block types keep their existing markup');
});
