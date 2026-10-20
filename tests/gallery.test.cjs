const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

const globals = { crypto, structuredClone };
const { LANDING_EXAMPLES } = loadTs('src/lib/landing/catalog.ts');
const { buildShowcaseProfile, GALLERY_THEMES } = loadTs('src/lib/landing/examples.ts');
const { createExampleDraft, commitExampleDraft } = loadTs('src/lib/landing/draft.ts', { __globals: globals });
const { validateProfile } = loadTs('src/lib/validation/profile.ts');

test('every illustrative example validates in each selected theme without altering its content', () => {
  for (const example of LANDING_EXAMPLES) {
    const first = buildShowcaseProfile(example.key, 'flought-light');
    for (const theme of GALLERY_THEMES) {
      const profile = buildShowcaseProfile(example.key, theme.id);
      assert.equal(validateProfile(profile).themeConfig.themePresetId, theme.id);
      assert.deepEqual(JSON.parse(JSON.stringify(validateProfile(profile).themeConfig)), JSON.parse(JSON.stringify(profile.themeConfig)), `${example.key}/${theme.id} must keep its displayed theme after saving`);
      if (theme.id === 'midnight-pro') assert.equal(profile.themeConfig.titleFontFamily, 'geist');
      assert.equal(profile.archetypeId, example.archetypeId);
      assert.equal(JSON.stringify(profile.blocks), JSON.stringify(first.blocks));
      assert.equal(profile.isVerified, false);
      assert.equal(profile.pixelConfig, undefined);
    }
  }
  assert.throws(() => buildShowcaseProfile('unknown', 'flought-light'), /available examples/);
  assert.throws(() => buildShowcaseProfile('stack', 'unknown'), /available gallery themes/);
});

test('an example draft keeps the displayed design but has independent identities and no owner claims', () => {
  const source = buildShowcaseProfile('shop', 'cream-editorial');
  source.isVerified = true;
  source.customDomain = 'owner.example.com';
  source.importedFrom = 'https://linktr.ee/owner';
  source.pixelConfig = { metaPixelId: '12345678901' };
  source.seoConfig = { metaTitle: 'Previous owner' };
  source.blocks[0].scheduleStart = '2026-10-19T00:00:00Z';
  const snapshot = JSON.stringify(source);
  const draft = createExampleDraft(source);
  const another = createExampleDraft(source);
  assert.equal(JSON.stringify(source), snapshot);
  assert.notEqual(draft.id, source.id);
  assert.notEqual(draft.id, another.id);
  assert.notEqual(draft.username, another.username);
  assert.notEqual(draft.blocks[0].id, source.blocks[0].id);
  assert.equal(draft.themeConfig.themePresetId, 'cream-editorial');
  assert.equal(draft.themeConfig.bgGradient, source.themeConfig.bgGradient);
  assert.equal(draft.blocks[0].scheduleStart, undefined);
  for (const key of ['customDomain', 'importedFrom', 'pixelConfig', 'seoConfig']) assert.equal(draft[key], undefined);
  assert.equal(draft.isVerified, false);
  assert.equal(draft.planStatus, 'free');
  draft.blocks[1].metadata.operatingHours[0].open = '12:00';
  assert.equal(source.blocks[1].metadata.operatingHours[0].open, '09:00');
});

test('only a successful local save produces a Studio destination', () => {
  const profile = buildShowcaseProfile('stack', 'midnight-pro');
  const failure = commitExampleDraft(profile, () => ({ success: false, error: 'Storage is full.' }));
  assert.equal(failure.success, false);
  assert.equal(failure.error, 'Storage is full.');
  assert.equal(failure.href, undefined);
  assert.equal(commitExampleDraft(profile, () => { throw new Error('Storage is blocked.'); }).error, 'Storage is blocked.');
  let saved;
  const result = commitExampleDraft(profile, (draft) => { saved = draft; return { success: true }; });
  assert.equal(result.success, true);
  assert.equal(result.href, `/studio?handle=${saved.username}`);
  assert.equal(saved.themeConfig.themePresetId, 'midnight-pro');
});

test('bundled artwork is accepted only in image fields with an exact safe path', () => {
  const { safeImageUrl } = loadTs('src/lib/urlSafety.ts');
  const { imageUrl, url } = loadTs('src/lib/validation/values.ts');
  for (const extension of ['webp', 'avif', 'jpg', 'png']) {
    const path = `/showcase/stack-work.${extension}`;
    assert.equal(safeImageUrl(path), path);
    assert.equal(imageUrl(path), path);
    assert.throws(() => url(path), /complete http or https URL/);
  }
  for (const path of ['/showcase/../secret.png', '//showcase/stack.png', '/showcase/stack.webp?x=1', '/showcase/stack.webp#x', '/showcase/nested/stack.png', '/showcase/stack.svg', '/showcase/%2e%2e.png']) {
    assert.equal(safeImageUrl(path), null);
    assert.throws(() => imageUrl(path));
  }
  const profile = buildShowcaseProfile('story', 'flought-light');
  assert.equal(validateProfile(profile).themeConfig.bgImageUrl, '/showcase/story-work.webp');
  profile.blocks[0].destinationUrl = '/showcase/story-work.webp';
  assert.throws(() => validateProfile(profile));
});

function galleryHarness(save, navigationError) {
  const values = [];
  const refs = [];
  const navigation = [];
  let stateIndex = 0;
  let refIndex = 0;
  const GalleryPreview = () => React.createElement('div', { 'data-preview': true });
  const hooks = { ...React, useMemo: (factory) => factory(), useState: (initial) => {
    const index = stateIndex++;
    if (!(index in values)) values[index] = initial;
    return [values[index], (value) => { values[index] = value; }];
  }, useRef: (initial) => { const index = refIndex++; return refs[index] ||= { current: initial }; } };
  const { StyleGallery } = loadTs('src/components/landing/StyleGallery.tsx', {
    react: hooks, './gallery.css': {}, './GalleryPreview': { GalleryPreview },
    'next/navigation': { useRouter: () => ({ push: (href) => { if (navigationError) throw navigationError; navigation.push(href); } }) },
    '@phosphor-icons/react/dist/csr/ArrowRight': { ArrowRight: (props) => React.createElement('svg', props) },
    '@phosphor-icons/react/dist/csr/ArrowUpRight': { ArrowUpRight: (props) => React.createElement('svg', props) },
    'next/link': (props) => React.createElement('a', props), '@/lib/profileDraftStorage': { saveProfile: save }, __globals: globals,
  });
  return { navigation, GalleryPreview, render: () => { stateIndex = 0; refIndex = 0; return StyleGallery(); } };
}

function findAll(element, predicate) {
  if (!element || typeof element !== 'object') return [];
  return [...(predicate(element) ? [element] : []), ...React.Children.toArray(element.props?.children).flatMap((child) => findAll(child, predicate))];
}

test('gallery controls expose selection, render one preview, and keep chosen appearance on handoff', () => {
  let saved;
  const view = galleryHarness((profile) => { saved = profile; return { success: true }; });
  let tree = view.render();
  const layouts = findAll(tree, (item) => item.type === 'button' && item.props['aria-controls']);
  assert.equal(layouts.length, 4);
  assert.equal(layouts.filter((item) => item.props['aria-pressed']).length, 1);
  layouts[1].props.onClick();
  tree = view.render();
  findAll(tree, (item) => item.type === 'input' && item.props.value === 'cream-editorial')[0].props.onChange();
  tree = view.render();
  const previews = findAll(tree, (item) => item.type === view.GalleryPreview);
  assert.equal(previews.length, 1);
  assert.equal(previews[0].props.profile.archetypeId, 'editorial');
  assert.equal(previews[0].props.profile.themeConfig.themePresetId, 'cream-editorial');
  findAll(tree, (item) => item.props.className === 'gallery-use')[0].props.onClick();
  assert.equal(saved.themeConfig.themePresetId, 'cream-editorial');
  assert.equal(saved.archetypeId, 'editorial');
  assert.equal(view.navigation[0], `/studio?handle=${saved.username}`);
});

test('gallery storage failure remains visible and does not navigate', () => {
  const view = galleryHarness(() => ({ success: false, error: 'Storage unavailable.' }));
  findAll(view.render(), (item) => item.props.className === 'gallery-use')[0].props.onClick();
  const html = renderToStaticMarkup(view.render());
  assert.match(html, /role="alert">Storage unavailable/);
  assert.equal(view.navigation.length, 0);
  assert.match(html, /href="\/studio\?new=1&amp;blank=1"/);
});

test('gallery renderer always protects examples and removes their actions from keyboard navigation', () => {
  const ArchetypeView = () => null;
  const { GalleryPreview } = loadTs('src/components/landing/GalleryPreview.tsx', {
    react: { ...React, useState: () => [true, () => {}], useRef: () => ({ current: null }), useEffect: () => {} },
    '@/components/ArchetypeView': { ArchetypeView },
  });
  const tree = GalleryPreview({ profile: buildShowcaseProfile('stack', 'flought-light'), artwork: '/showcase/stack-work.webp', label: 'Stack' });
  const views = findAll(tree, (item) => item.type === ArchetypeView);
  assert.equal(views.length, 1);
  assert.equal(views[0].props.preview, true);
  assert.equal(views[0].props.interactivePreview, false);
  assert.equal(findAll(tree, (item) => item.props.className === 'gallery-render')[0].props.inert, true);
  assert.equal(tree.props.tabIndex, 0);
});

test('failed navigation retains the saved draft, releases the action, and offers native navigation', () => {
  let saves = 0;
  const view = galleryHarness(() => { saves++; return { success: true }; }, new Error('Router unavailable'));
  findAll(view.render(), (item) => item.props.className === 'gallery-use')[0].props.onClick();
  let tree = view.render();
  assert.equal(findAll(tree, (item) => item.props.className === 'gallery-use')[0].props.disabled, false);
  const link = findAll(tree, (item) => item.props.className === 'gallery-saved')[0];
  assert.match(link.props.href, /^\/studio\?handle=my-page-/);
  assert.match(renderToStaticMarkup(tree), /Your draft is saved/);
  findAll(tree, (item) => item.props.className === 'gallery-use')[0].props.onClick();
  assert.equal(saves, 1);
  tree = view.render();
  findAll(tree, (item) => item.type === 'input' && item.props.value === 'cream-editorial')[0].props.onChange();
  assert.equal(findAll(view.render(), (item) => item.props.className === 'gallery-saved').length, 0);
});
