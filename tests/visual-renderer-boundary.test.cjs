const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');
const render = element => renderToStaticMarkup(element);

function profile(designRevision, extra = {}) {
  return { id: 'owner-page', username: 'owner', displayName: 'The Actual Creator', bio: 'A real creator bio.', isVerified: true,
    avatarUrl: '', timezone: 'UTC', socials: [], planStatus: 'free',
    themeConfig: { designRevision, contentLayout: 'grid', showTitle: true, showBio: true, showVerifiedBadge: true, ...extra }, blocks: [] };
}


test('known visual revisions use the lazy boundary while absent and unknown revisions preserve identical legacy markup', () => {
  const dynamicMock = () => props => React.createElement('lazy-visual-boundary', { 'data-revision': props.profile.themeConfig.designRevision });
  const legacyMocks = {
    'next/dynamic': dynamicMock,
    '@/lib/visualDesigns/registry': { resolveVisualDesign: value => ['signal:v1', 'relief:v1', 'mallow:v1', 'lens:v1'].includes(value) ? { id: value } : undefined },
    './ProfileBlocks': { ProfileBlocks: () => React.createElement('div', null, 'legacy blocks') },
    './ProfileHeader': { ProfileHeader: () => React.createElement('header', null, 'legacy header') },
    './SocialLinks': { SocialLinks: () => null },
    './engine/EngineProfilePage': { EngineProfilePage: () => React.createElement('div', null, 'engine') },
    '@/lib/fonts': { creatorFontVariables: '' }, '@/lib/newCreatorFonts': { additionalCreatorFontVariables: () => '' },
    '@/lib/themePresets': { isLightTheme: () => true, getFontFamily: () => 'inter', getBackgroundStyle: () => ({}) },
    '@/lib/planGrant': { showsFloughtBadge: () => false },
    '@/lib/templates/composition': { resolveComposition: () => undefined },
  };
  const { ProfilePage } = loadTs('src/components/profile/ProfilePage.tsx', legacyMocks);
  const legacy = render(React.createElement(ProfilePage, { profile: profile(undefined), layout: 'bento' }));
  const unknown = render(React.createElement(ProfilePage, { profile: profile('future:v99'), layout: 'bento' }));
  const visual = render(React.createElement(ProfilePage, { profile: profile('signal:v1'), layout: 'bento' }));
  assert.equal(legacy, unknown);
  assert.match(visual, /<lazy-visual-boundary data-revision="signal:v1"><\/lazy-visual-boundary>/);
  const source = fs.readFileSync('src/components/profile/ProfilePage.tsx', 'utf8');
  assert.match(source, /dynamic\(\(\) => import\('\.\/visual\/VisualProfilePage'\)/);
  assert.ok(source.indexOf('resolveVisualDesign(profile.themeConfig.designRevision)') < source.indexOf('resolveComposition(profile.themeConfig.composition)'));
});
