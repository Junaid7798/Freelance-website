const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadTs } = require('./helpers.cjs');
const { asFreeProfile } = require('./freeProfile.cjs');

test('listPublishedHandles returns sqlite publications and excludes flagship fixtures', async () => {
  const previousDirectory = process.env.FLOUGHT_DATA_DIR;
  const previousBackend = process.env.FLOUGHT_DATA_BACKEND;
  process.env.FLOUGHT_DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'flought-sitemap-'));
  delete process.env.FLOUGHT_DATA_BACKEND;
  const profiles = loadTs('src/lib/server/profiles.ts');
  const fixture = loadTs('src/lib/mockData.ts').FLAGSHIP_PROFILES.alex;
  const draft = asFreeProfile({ ...fixture, username: 'sitemap-creator', id: 'profile-sitemap-creator' });
  try {
    await profiles.saveEditorProfile(draft, 'owner-sitemap', true, 0);
    const handles = await profiles.listPublishedHandles(5000);
    assert.ok(handles.some((entry) => entry.username === 'sitemap-creator'));
    assert.ok(!handles.some((entry) => entry.username === 'alexrivera'));
  } finally {
    if (previousDirectory === undefined) delete process.env.FLOUGHT_DATA_DIR;
    else process.env.FLOUGHT_DATA_DIR = previousDirectory;
    if (previousBackend === undefined) delete process.env.FLOUGHT_DATA_BACKEND;
    else process.env.FLOUGHT_DATA_BACKEND = previousBackend;
  }
});

test('sitemap appends published profile urls with lastModified', async () => {
  const previous = process.env.NEXT_PUBLIC_SITE_URL;
  process.env.NEXT_PUBLIC_SITE_URL = 'https://flought.test';
  try {
    const sitemap = loadTs('src/app/sitemap.ts', {
      'next/server': { connection: async () => {} },
      '@/lib/server/profiles': {
        listPublishedHandles: async () => [{ username: 'sitemap-creator', updatedAt: '2026-10-20T12:00:00.000Z' }],
      },
    });
    const entries = await sitemap.default();
    const profile = entries.find((entry) => entry.url === 'https://flought.test/sitemap-creator');
    assert.ok(profile);
    assert.equal(new Date(profile.lastModified).toISOString(), '2026-10-20T12:00:00.000Z');
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = previous;
  }
});

test('sitemap lists marketing routes and real published pages but never qa- pages', async () => {
  const previous = process.env.NEXT_PUBLIC_SITE_URL;
  process.env.NEXT_PUBLIC_SITE_URL = 'https://flought.test';
  try {
    const sitemap = loadTs('src/app/sitemap.ts', {
      'next/server': { connection: async () => {} },
      '@/lib/server/profiles': {
        listPublishedHandles: async () => ['qa-t6a-persona', 'QA-upper', 'real-creator', 'qatar-studio'].map((username) => ({ username, updatedAt: '2026-10-20T12:00:00.000Z' })),
      },
    });
    const urls = (await sitemap.default()).map((entry) => entry.url);
    assert.ok(urls.includes('https://flought.test'));
    assert.ok(urls.includes('https://flought.test/pricing'));
    assert.ok(urls.includes('https://flought.test/real-creator'));
    assert.ok(urls.includes('https://flought.test/qatar-studio'), 'only the qa- prefix is excluded');
    assert.ok(!urls.some((url) => /\/qa-/i.test(url)), 'qa- handles are excluded');
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = previous;
  }
});
