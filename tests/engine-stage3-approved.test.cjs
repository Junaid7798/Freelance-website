const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

const NOW = Date.parse('2026-10-24T12:00:00Z');
const fixture = require('./fixtures/engine-stage3-approved.json');
const imageMocks = {
  SafeImage: props => props.src ? React.createElement('img', { src: props.src, alt: props.alt, className: props.className, width: props.width, height: props.height }) : React.createElement('div', { 'data-image-fallback': true }),
  BrandMark: () => null,
  ProductThumb: () => null,
};
const { EngineProfilePage } = loadTs('src/components/profile/engine/EngineProfilePage.tsx', {
  '@/components/SafeImage': imageMocks,
  '@/lib/schedule': { useScheduleNow: () => NOW },
});

function render(profile, mode) {
  const props = mode === 'published' ? {} : mode === 'preview' ? { preview: true }
    : mode === 'interactive' ? { preview: true, interactivePreview: true }
      : { preview: true, editing: { onEdit: () => {} } };
  return renderToStaticMarkup(React.createElement(EngineProfilePage, { profile, layout: profile.archetypeId, ...props }));
}

function digest(markup) {
  return crypto.createHash('sha256').update(markup).digest('hex');
}

test('approved Stage 3 previews and owned-content profiles keep their frozen SSR output', () => {
  assert.equal(fixture.profiles.length, 8);
  const modes = ['published', 'preview', 'interactive', 'editing'];
  for (const profile of fixture.profiles) {
    const actual = Object.fromEntries(modes.map(mode => [mode, digest(render(profile, mode))]));
    assert.deepEqual(actual, fixture.expected[profile.id], profile.id);
  }
});

