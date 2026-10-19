const { test } = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

test('media creation and an omitted legacy provider both use the displayed YouTube default', () => {
  const { createBlock } = loadTs('src/lib/studio/model.ts', { __globals: { crypto: globalThis.crypto } });
  assert.equal(createBlock('media_embed', 0).metadata.embedType, 'youtube');
  const { MediaEmbed } = loadTs('src/components/profile/MediaEmbed.tsx');
  const profile = loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex;
  const block = { ...createBlock('media_embed', 0), metadata: { embedId: 'dQw4w9WgXcQ' } };
  const html = renderToStaticMarkup(React.createElement(MediaEmbed, { profile, block }));
  assert.match(html, /youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/);
});
