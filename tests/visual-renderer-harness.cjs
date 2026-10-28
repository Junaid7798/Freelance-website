const React = require('react');
const { loadTs } = require('./helpers.cjs');

const component = (name, tag = 'section') => props => React.createElement(tag, { 'data-rendered-block': name }, props.block?.title || name);
const noopImage = props => props.src ? React.createElement('img', { src: props.src, alt: props.alt, className: props.className }) : React.createElement('div', { 'data-image-fallback': true });
const { LeadCapture } = loadTs('src/components/profile/LeadCapture.tsx', {
  '@/lib/leads': { captureLead: async () => ({ success: true }) },
  '@/lib/themePresets': { getButtonInlineStyle: () => ({}) },
  '@phosphor-icons/react/dist/csr/EnvelopeSimple': { EnvelopeSimple: () => null },
});
const previewEditing = loadTs('src/lib/studio/previewEditing.ts');
const sharedMocks = {
  '@/components/SafeImage': { SafeImage: noopImage, BrandMark: () => null, ProductThumb: noopImage },
  '@/lib/studio/previewEditing': previewEditing,
  '@/lib/deepLinks': { getSmartLinkHref: (destination, options) => `${destination}${options.appendUtm ? '?utm_source=flought' : ''}`, handleSmartLinkClick: () => {} },
  '@/lib/themePresets': { getButtonInlineStyle: () => ({ '--visual-action-bg': '#275BC2' }), getBackgroundStyle: () => ({ backgroundColor: '#fff' }), getFontFamily: id => id || 'inter' },
  '@/lib/schedule': { useScheduleNow: () => Date.parse('2026-10-24T12:00:00Z') },
  '@/lib/planGrant': { showsFloughtBadge: () => false },
  '@/lib/types': { isBlockActive: block => block.isActive !== false },
  '@/components/profile/PreviewEditRegion': { PreviewEditRegion: props => props.editing
    ? React.createElement('div', { className: `profile-edit-region ${props.className || ''}`, 'data-edit-target': previewEditing.previewEditAnnotation?.(props.editing, props.target) }, props.children)
    : React.createElement(React.Fragment, null, props.children) },
  '../PreviewEditRegion': { PreviewEditRegion: props => props.editing
    ? React.createElement('div', { className: `profile-edit-region ${props.className || ''}` }, props.children)
    : React.createElement(React.Fragment, null, props.children) },
  '../SocialLinks': { SocialLinks: () => React.createElement('nav', { className: 'profile-socials' }) },
  '../AudioTrack': { AudioTrack: component('audio_track', 'audio') },
  '../BusinessHours': { BusinessHours: component('store_hours') },
  '../LeadCapture': { LeadCapture },
  '../MediaEmbed': { MediaEmbed: component('media_embed', 'iframe') },
};
const { VisualProfilePage } = loadTs('src/components/profile/visual/VisualProfilePage.tsx', sharedMocks);
const { VisualBlocks } = loadTs('src/components/profile/visual/VisualBlocks.tsx', sharedMocks);
const { VisualCard: FailedVisualCard } = loadTs('src/components/profile/visual/VisualCard.tsx', {
  ...sharedMocks,
  '../engine/useEngineImage': { useEngineImage: () => ({ source: undefined, onError: () => {}, imageRef: () => {} }) },
});

function profile(designRevision, extra = {}) {
  return { id: 'owner-page', username: 'owner', displayName: 'The Actual Creator', bio: 'A real creator bio.', isVerified: true,
    avatarUrl: '', timezone: 'UTC', socials: [], planStatus: 'free',
    themeConfig: { designRevision, contentLayout: 'grid', showTitle: true, showBio: true, showVerifiedBadge: true, ...extra }, blocks: [] };
}

module.exports = { VisualProfilePage, VisualBlocks, FailedVisualCard, profile, previewEditing };
