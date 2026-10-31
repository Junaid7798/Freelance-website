const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const React = require('react');
const { loadTs } = require('./helpers.cjs');

const walk = node => (!node || typeof node !== 'object' ? [] : [node, ...React.Children.toArray(node.props?.children).flatMap(walk)]);
const find = (tree, predicate) => walk(tree).filter(node => node.props && predicate(node));
const text = node => React.Children.toArray(node?.props?.children ?? []).map(child => (typeof child === 'object' ? text(child) : String(child))).join('');
const read = file => fs.readFileSync(file, 'utf8');

const { studioShareModel } = loadTs('src/lib/studio/shareBar.ts');
const { StudioShareBar } = loadTs('src/components/studio/StudioShareBar.tsx');

test('share model: before the first publish it names the address the page will get', () => {
  const draft = studioShareModel({ published: false, liveHandle: '', draftHandle: 'Maya_O', dirty: true });
  assert.equal(draft.live, false);
  assert.equal(draft.label, 'Not published yet');
  assert.equal(draft.address, 'flought.com/maya_o');
  assert.equal(draft.path, '');
  const none = studioShareModel({ published: false, liveHandle: '', draftHandle: '', dirty: false });
  assert.equal(none.address, 'Add your handle in Settings');
  assert.equal(studioShareModel({ published: false, liveHandle: '', draftHandle: 'admin', dirty: false }).handle, '', 'reserved handles are not promised');
});

test('share model: once published it uses the live handle, not the one being edited', () => {
  const live = studioShareModel({ published: true, liveHandle: 'maya', draftHandle: 'renamed', dirty: false });
  assert.deepEqual({ ...live }, { live: true, handle: 'maya', label: 'Live', address: 'flought.com/maya', path: '/maya' });
  assert.equal(studioShareModel({ published: true, liveHandle: 'maya', draftHandle: 'maya', dirty: true }).label, 'Live · unpublished edits');
  assert.equal(studioShareModel({ published: true, liveHandle: '', draftHandle: 'maya', dirty: false }).live, false, 'published without a live handle is not shareable');
});

test('share bar: copy announces "Copied", open leaves the editor, and an unpublished page offers neither', () => {
  const live = studioShareModel({ published: true, liveHandle: 'maya', draftHandle: 'maya', dirty: false });
  let copies = 0;
  const idle = StudioShareBar({ share: live, copied: false, onCopy: () => { copies++; } });
  const copy = find(idle, node => node.type === 'button')[0];
  assert.match(copy.props['aria-label'], /^Copy live link flought\.com\/maya/);
  assert.equal(text(find(copy, node => node.props.className === 'studio-share-label')[0]), 'Copy');
  copy.props.onClick();
  assert.equal(copies, 1);
  const open = find(idle, node => node.type === 'a')[0];
  assert.equal(open.props.href, '/maya');
  assert.equal(open.props.target, '_blank');
  assert.match(open.props.rel, /noopener/);
  assert.match(open.props['aria-label'], /new tab/);
  const status = find(idle, node => node.props.role === 'status')[0];
  assert.equal(status.props['aria-live'], 'polite');
  assert.equal(text(status), '');

  const done = StudioShareBar({ share: live, copied: true, onCopy() {} });
  assert.equal(text(find(done, node => node.props.role === 'status')[0]), 'Copied');
  const copied = find(done, node => node.type === 'button')[0];
  assert.match(copied.props.className, /is-copied/);
  assert.equal(text(find(copied, node => node.props.className === 'studio-share-label')[0]), 'Copied');

  const draft = StudioShareBar({ share: studioShareModel({ published: false, liveHandle: '', draftHandle: 'maya', dirty: false }), copied: false, onCopy() {} });
  assert.equal(find(draft, node => node.type === 'button' || node.type === 'a').length, 0);
  assert.equal(draft.props['data-live'], 'false');
  assert.match(text(find(draft, node => node.props.className === 'studio-share-text')[0]), /Not published yet.*flought\.com\/maya/);
});

test('toolbar carries the share bar next to the view switch and passes the live state through', () => {
  const { StudioToolbar } = loadTs('src/components/studio/StudioToolbar.tsx', { 'next/link': props => React.createElement('a', props) });
  const calls = [];
  const tree = StudioToolbar({ state: { canEdit: true, status: 'Published', published: true, liveHandle: 'maya', saveConflict: false, lastSaveAttempt: null }, dirty: false, saving: false, publishReason: null,
    view: 'edit', onChangeView() {}, toolbarRef: { current: null }, profiles: [], currentKnown: false, profileUsername: 'maya', profileLabel: 'Maya', draftHandle: 'maya', copied: true, onCopyLink: () => calls.push('copy'),
    onSwitch() {}, onSaveDraft() {}, onPublish() {} });
  const row = find(tree, node => node.props.className === 'studio-toolbar-viewrow')[0];
  assert.ok(row, 'the share bar and the view switch share one row');
  const bar = find(row, node => node.props.share)[0];
  assert.equal(bar.props.share.address, 'flought.com/maya');
  assert.equal(bar.props.copied, true);
  bar.props.onCopy();
  assert.deepEqual(calls, ['copy']);
  assert.equal(find(row, node => node.type === 'nav').length, 1);
  assert.equal(find(tree, node => node.type === 'nav').length, 1, 'the toolbar still has exactly one Edit / Preview switch of its own');
});

test('the old bottom-of-page share actions are gone so the address appears once', () => {
  const page = read('src/app/studio/page.tsx');
  assert.doesNotMatch(page, /ShareActions/);
  assert.doesNotMatch(read('src/components/studio/StudioPageChrome.tsx'), /ShareActions|Copy live link|View live/);
  assert.match(page, /draftHandle=\{profile\.username\} copied=\{copied\} onCopyLink=/);
  assert.match(page, /reportFunnel\('shared', audience\)/);
  assert.match(page, /\{shareError && <p className="studio-error studio-controller-notice" role="alert">/);
  assert.match(page, /setTimeout\(\(\) => setCopiedHandle\(''\), 2500\)/);
});

test('the identity row says which page is being edited and keeps the new-page action', () => {
  const page = read('src/app/studio/page.tsx');
  const row = read('src/components/studio/StudioIdentity.tsx');
  assert.doesNotMatch(page, /Your page, your world/);
  assert.match(page, /<StudioIdentity name=\{profile\.displayName \|\| ''\} handle=\{handle \|\| ''\}[^>]*onNew=\{\(\) => startNew\(false\)\}/);
  assert.match(row, /<h1 id="studio-editor-title" tabIndex=\{-1\}>/);
  assert.match(row, /name\.trim\(\) \|\| 'Untitled page'/);
  assert.match(row, /handle \? `@\$\{handle\}` : 'No address yet'/);
  assert.match(row, /aria-label="Start a new page"[^>]*>.*New page/s);
  assert.match(read('src/components/studio/useStudioPreviewController.ts'), /getElementById\('studio-editor-title'\)/, 'focus still lands on the heading');
});

const chrome = () => loadTs('src/components/studio/StudioPageChrome.tsx', { 'next/link': props => React.createElement('a', props), 'next/image': props => React.createElement('img', props) });

test('start wall shows the template named in the address, with its real thumbnail', () => {
  const { StartShell, StartTemplateCard } = chrome();
  const { getTemplateMetadata } = loadTs('src/lib/templates/catalog.ts');
  const persona = getTemplateMetadata('persona');
  const tree = StartShell({ template: persona, children: React.createElement('section', { id: 'form' }) });
  const slot = find(tree, node => node.type === StartTemplateCard)[0];
  assert.equal(slot.props.template, persona);
  const card = StartTemplateCard(slot.props);
  assert.match(card.props['aria-label'], /Persona/);
  assert.equal(find(card, node => node.props.src)[0].props.src, persona.thumbnail);
  assert.match(text(find(card, node => node.type === 'p')[0]), /You are starting withPersona/);
  const stage = find(tree, node => node.props.id === 'studio-start-content')[0];
  assert.match(stage.props.className, /studio-start-stage-template/);
  assert.equal(find(tree, node => node.props.id === 'form').length, 1);
});

test('start wall without a template (or with an unknown one) renders no template card', () => {
  const { StartShell, StartTemplateCard } = chrome();
  const { getTemplateMetadata } = loadTs('src/lib/templates/catalog.ts');
  assert.equal(getTemplateMetadata('nope'), undefined);
  const tree = StartShell({ children: null });
  assert.equal(find(tree, node => node.type === StartTemplateCard).length, 0);
  assert.equal(find(tree, node => node.props.id === 'studio-start-content')[0].props.className, 'studio-start-stage');
  const page = read('src/app/studio/page.tsx');
  assert.match(page, /<StartShell template=\{selectedTemplate \? getTemplateMetadata\(selectedTemplate\) : undefined\}><StudioStart/);
  assert.match(page, /const selectedTemplate = params\.get\('blank'\) === '1' \? undefined : getTemplateMetadata\(params\.get\('template'\)\)\?\.id/);
});

test('start wall header uses the shared lockup inside a 44px home link', () => {
  const source = read('src/components/studio/StudioPageChrome.tsx');
  assert.match(source, /<Link href="\/" aria-label="Flought home"><BrandIdentity size="studio" decorative \/><\/Link>/);
  assert.doesNotMatch(source, /flought<span>\.<\/span>/);
  const css = read('src/components/studio/studio.css');
  assert.match(css, /\.studio-start-shell \.studio-toolbar-brand>a\{[^}]*min-height:44px/);
});

test('share and identity styles keep the toolbar to one row of controls and respect narrow screens', () => {
  const css = read('src/components/studio/studio-share.css');
  assert.match(read('src/app/studio/page.tsx'), /import '@\/components\/studio\/studio-share\.css';/);
  // Phones: switch and share bar share a row, buttons stay 44px, the live address text yields to the buttons below 430px.
  assert.match(css, /\.studio-toolbar-viewrow\{grid-column:1\/-1;display:flex;/);
  assert.match(css, /min-width:44px;min-height:44px/);
  assert.match(css, /@media\(max-width:429px\)\{\.studio-share-bar\[data-live=true\] \.studio-share-text\{display:none\}\}/);
  assert.match(css, /\.studio-share-label\{display:none\}/);
  // Desktop: the wrapper dissolves so the share bar joins the single toolbar row.
  assert.match(css, /@media\(min-width:1024px\)\{[^@]*\.studio-toolbar-viewrow\{display:contents\}/);
  // Narrow headings drop the separator and put the handle under the name.
  assert.match(css, /@media\(max-width:559px\)\{\.studio-identity-dot\{display:none\}/);
  // The generic Studio button rule and its preview exclusion are untouched and low in specificity.
  assert.match(read('src/components/studio/studio.css'), /\.studio-shell button:where\(:not\(\.studio-preview-column button,\.studio-appearance-preview button\)\)[,{]/);
  assert.doesNotMatch(css, /:where\(/);
});
