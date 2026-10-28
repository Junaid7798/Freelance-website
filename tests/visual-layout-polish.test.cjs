const test = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { VisualProfilePage } = require('./visual-renderer-harness.cjs');
const render = element => renderToStaticMarkup(element);
const profile = (designRevision, extra = {}) => ({ id: 'owner-page', username: 'owner', displayName: 'The Actual Creator', bio: 'A real creator bio.', isVerified: true,
  avatarUrl: '', timezone: 'UTC', socials: [], planStatus: 'free',
  themeConfig: { designRevision, contentLayout: 'grid', showTitle: true, showBio: true, showVerifiedBadge: true, ...extra }, blocks: [] });

test('Signal groups avatar and cover separately from the creator identity', () => {
  const own = profile('signal:v1', { headerLayout: 'hero', coverImageUrl: 'https://creator.example/cover.webp' });
  own.avatarUrl = 'https://creator.example/avatar.webp';
  const html = render(React.createElement(VisualProfilePage, { profile: own, layout: 'bento' }));
  assert.match(html, /<header class="visual-header visual-signal-header"><div class="visual-signal-topline">[\s\S]*visual-avatar[\s\S]*visual-cover-edit[\s\S]*<\/div><div class="visual-identity">/);
});

test('title font weights use native serif weight while retaining Big Shoulders', () => {
  const serif = render(React.createElement(VisualProfilePage, {
    profile: profile('lens:v1', { titleFontFamily: 'dm-serif' }), layout: 'bento',
  }));
  const display = render(React.createElement(VisualProfilePage, {
    profile: profile('lens:v1', { titleFontFamily: 'big-shoulders' }), layout: 'bento',
  }));
  const mono = render(React.createElement(VisualProfilePage, {
    profile: profile('lens:v1', { titleFontFamily: 'jetbrains' }), layout: 'bento',
  }));
  assert.match(serif, /--visual-title-weight:400;--visual-heading-weight:400/);
  assert.match(display, /--visual-title-weight:700;--visual-heading-weight:600/);
  assert.match(mono, /--visual-title-weight:600;--visual-heading-weight:600/);
});
