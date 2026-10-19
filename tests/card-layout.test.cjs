const { test } = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { loadTs } = require('./helpers.cjs');

test('compact and wide cards use distinct image layouts in every profile layout', () => {
  const icons = new Proxy({}, { get: (_, name) => () => React.createElement('svg', { 'data-icon': name }) });
  const { ProfilePage } = loadTs('src/components/profile/ProfilePage.tsx', { './profile.css': {}, '@phosphor-icons/react': icons });
  const fixture = loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex;
  const renderCard = (layout, colSpan) => renderToStaticMarkup(React.createElement(ProfilePage, {
    layout, profile: { ...fixture, blocks: [{ id: 'card', type: 'bento_card', title: 'Featured work',
      destinationUrl: 'https://example.com/work', thumbnailUrl: 'https://example.com/work.jpg',
      isActive: true, sortOrder: 0, metadata: { colSpan } }] },
  }));
  for (const layout of ['bento', 'editorial', 'sonic', 'local']) {
    const compact = renderCard(layout, 1);
    const wide = renderCard(layout, 2);
    assert.match(compact, /class="profile-thumb"/, layout);
    assert.doesNotMatch(compact, /class="profile-card-cover"/, layout);
    assert.match(wide, /class="profile-card-cover"/, layout);
    assert.doesNotMatch(wide, /class="profile-thumb"/, layout);
    for (const html of [compact, wide]) assert.match(html, /example\.com\/work\?utm_source=flought/, layout);
  }
});
