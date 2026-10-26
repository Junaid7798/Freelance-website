const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

const NOW = Date.parse('2026-10-24T12:00:00Z');
const imageMocks = {
  SafeImage: props => props.src ? React.createElement('img', { src: props.src, alt: props.alt, className: props.className }) : null,
  BrandMark: () => null,
};
const mocks = { '@/components/SafeImage': imageMocks, '@/lib/schedule': { useScheduleNow: () => NOW } };
const { EngineProfilePage } = loadTs('src/components/profile/engine/EngineProfilePage.tsx', mocks);
const { createBlankProfile } = loadTs('src/lib/studio/model.ts');

const block = (id, type = 'link', extra = {}) => ({ id, type, title: id, destinationUrl: `https://example.com/${id}`, sortOrder: 0, isActive: true, ...extra });

function profile(template, theme = {}) {
  return { ...createBlankProfile('own-page'), displayName: 'An Actual Person', bio: 'A statement in the creator’s own words.', avatarUrl: '',
    themeConfig: { composition: `${template}:v2`, headerLayout: 'hero', ...theme }, blocks: [] };
}

function render(own, props = {}) {
  return renderToStaticMarkup(React.createElement(EngineProfilePage, { profile: own, layout: own.archetypeId, ...props }));
}

module.exports = { mocks, block, profile, render };
