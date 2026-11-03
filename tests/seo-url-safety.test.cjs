const { test } = require('node:test');
const assert = require('node:assert/strict');
const { loadTs } = require('./helpers.cjs');

test('public image helpers upgrade http, absoluteize assets, and drop unsafe values', () => {
  const { preferHttpsForPublicImage, absolutePublicImageUrl, publicSiteOrigin } = loadTs('src/lib/urlSafety.ts');
  const previous = process.env.NEXT_PUBLIC_SITE_URL;
  process.env.NEXT_PUBLIC_SITE_URL = 'https://flought.test';
  try {
    assert.equal(preferHttpsForPublicImage('http://cdn.test/photo.jpg'), 'https://cdn.test/photo.jpg');
    assert.equal(preferHttpsForPublicImage('javascript:alert(1)'), null);
    assert.equal(
      absolutePublicImageUrl('/api/assets/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee', publicSiteOrigin()),
      'https://flought.test/api/assets/aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
    );
    assert.equal(absolutePublicImageUrl('http://cdn.test/avatar.png', publicSiteOrigin()), 'https://cdn.test/avatar.png');
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = previous;
  }
});

test('sitemap lists marketing routes from the configured origin', async () => {
  const previous = process.env.NEXT_PUBLIC_SITE_URL;
  process.env.NEXT_PUBLIC_SITE_URL = 'https://flought.test';
  try {
    const sitemap = loadTs('src/app/sitemap.ts', {
      'next/server': { connection: async () => {} },
      '@/lib/server/profiles': { listPublishedHandles: async () => [] },
    });
    const urls = (await sitemap.default()).map((entry) => entry.url);
    assert.equal(urls.length, 12);
    assert.equal(urls[0], 'https://flought.test');
    assert.equal(urls[1], 'https://flought.test/templates');
    assert.equal(urls[2], 'https://flought.test/pricing');
    assert.equal(urls[4], 'https://flought.test/privacy');
    assert.ok(!urls.some((url) => url.endsWith('/audit')), 'the unmeasured sample audit stays out of the sitemap');
    assert.deepEqual([...urls.slice(5, 8)], ['influencers', 'musicians', 'visual-makers'].map((slug) => 'https://flought.test/for/' + slug));
    assert.deepEqual([...urls.slice(8)], ['/terms/acceptable-use', '/terms/refunds', '/terms/copyright', '/privacy/cookies'].map((route) => 'https://flought.test' + route));
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = previous;
  }
});

test('route metadata helpers always include the default open graph image', () => {
  const { pageMetadata } = loadTs('src/lib/seo/metadata.ts');
  const expectDefaultImage = (metadata) => {
    const image = metadata.openGraph?.images?.[0];
    assert.match(String(image?.url), /\/opengraph-image$/);
    assert.match(String(metadata.twitter?.images?.[0]), /\/opengraph-image$/);
  };
  const routes = [
    pageMetadata({
      title: 'Your world, well linked',
      description: 'A thoughtful home for everything you do.',
      shareTitle: 'Flought — Your world, well linked',
      shareDescription: 'Your links, your work, your little corner of the internet.',
    }),
    loadTs('src/app/pricing/layout.tsx').metadata,
    loadTs('src/app/audit/layout.tsx').metadata,
    loadTs('src/app/account/layout.tsx').metadata,
    loadTs('src/app/analytics/layout.tsx').metadata,
    loadTs('src/app/studio/layout.tsx').metadata,
    pageMetadata({
      title: 'Terms of use',
      description: 'Draft terms describing how Flought handles accounts, published profiles, analytics, and planned billing.',
    }),
    pageMetadata({
      title: 'Privacy notice',
      description: 'Draft privacy notice covering account data, newsletter subscribers, traffic analytics, and creator pixels.',
    }),
  ];
  for (const metadata of routes) expectDefaultImage(metadata);
});

test('opengraph-image exports brand dimensions and png content type', () => {
  const og = loadTs('src/app/opengraph-image.tsx');
  assert.equal(og.contentType, 'image/png');
  assert.equal(og.size.width, 1200);
  assert.equal(og.size.height, 630);
  assert.match(og.alt, /Flought/);
});

test('robots allows public pages and blocks private app routes', () => {
  const robots = loadTs('src/app/robots.ts').default();
  const rule = robots.rules[0];
  assert.equal(rule.userAgent, '*');
  assert.equal(rule.allow, '/');
  for (const path of ['/api/', '/studio$', '/studio/', '/account$', '/account/', '/analytics$', '/analytics/', '/admin$', '/admin/']) assert.ok(rule.disallow.includes(path));
  assert.match(robots.sitemap, /\/sitemap\.xml$/);
});

test('the admin area is kept out of search results', () => {
  const layout = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'src/app/admin/layout.tsx'), 'utf8');
  assert.match(layout, /robots: \{ index: false, follow: false \}/);
  assert.equal(loadTs('src/app/robots.ts').default().rules[0].disallow.includes('/admin'), false);
});

test('a public page without a photo falls back to the default social image', () => {
  const { profileShareImages } = loadTs('src/lib/seo/metadata.ts');
  const own = profileShareImages('https://cdn.test/me.jpg', 'Me');
  assert.equal(own.openGraph[0].url, 'https://cdn.test/me.jpg');
  assert.deepEqual([...own.twitter], ['https://cdn.test/me.jpg']);
  for (const missing of [null, undefined, '']) {
    const fallback = profileShareImages(missing, 'Me');
    assert.match(String(fallback.openGraph[0].url), /\/opengraph-image$/);
    assert.equal(fallback.openGraph[0].width, 1200);
    assert.match(String(fallback.twitter[0]), /\/opengraph-image$/);
  }
});
