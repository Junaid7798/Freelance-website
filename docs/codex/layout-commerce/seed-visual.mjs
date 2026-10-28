import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { loadTs } from '../../../tests/helpers.cjs';

process.env.FLOUGHT_DATA_BACKEND = 'sqlite';
process.env.FLOUGHT_DATA_DIR = path.resolve('.data/layout-commerce-verification');
process.env.FLOUGHT_PERSISTENT_VOLUME = 'true';
const globals = { crypto, structuredClone };
const { buildTemplatePreview } = loadTs('src/lib/templates/model.ts', { __globals: globals });
const { createBrandTheme } = loadTs('src/lib/brandTheme.ts');
const { sqliteProfiles } = loadTs('src/lib/server/repositories/sqliteProfiles.ts', { __globals: globals });
const images = ['/showcase/original-v2/market-product-v2.webp', '/showcase/premium/market-work-1.webp',
  '/showcase/premium/market-work-2.webp', '/showcase/premium/canvas-work-1.webp'];
const owner = 'local-commerce-visual-evidence';
const fixtures = [];

function section(id, arrangement, extras = {}) {
  return { id, arrangement, columns: 4, mobileColumns: 2, aspect: 'square', gap: 'normal', align: 'start',
    spaceAbove: 'm', surface: 'none', width: 'full-bleed', ...extras };
}

function fixture(mode, dark = false, state = 'finished') {
  const profile = buildTemplatePreview('market');
  profile.id = `commerce-visual-${mode}-${dark ? 'dark' : 'light'}-${state}`;
  profile.username = profile.id;
  profile.displayName = 'Studio objects';
  profile.bio = 'Illustrative local showcase. Each destination opens an external shop.';
  profile.socials = [];
  if (mode !== 'engine') profile.themeConfig = createBrandTheme();
  if (dark) profile.themeConfig = { ...profile.themeConfig, bgColor: '#14201B', titleColor: '#F8FAF5', bioColor: '#CFD8CD',
    accentColor: '#D4ECC4', buttonColor: '#203128', buttonTextColor: '#F8FAF5', buttonBorderColor: '#58705E' };
  profile.blocks = Array.from({ length: state === 'minimal' ? 1 : 5 }, (_, index) => ({
    id: `product-${index}`, type: 'link', title: state === 'long' ? 'An exceptionally considered printed study with a very long unbroken destination name' : ['A study in colour', 'Soft edges', 'Evening light', 'Another way of seeing', 'A small edition'][index],
    subtitle: state === 'minimal' ? '' : state === 'long' ? 'A detailed description that remains readable across every layout. '.repeat(4) : 'Archival paper, carefully selected colours. An illustrative item.',
    destinationUrl: `https://example.com/products/${index}?tag=illustrative`, thumbnailUrl: images[index % images.length],
    isActive: true, sortOrder: index, metadata: { section: 'first', badgeText: index === 0 ? 'Small edition' : '', product: {
      v: 1, relationship: index === 0 ? 'affiliate' : index === 1 ? 'sponsored' : 'own',
      price: { amount: 2400 + index * 600, currency: 'USD' }, compareAt: { amount: 4800 + index * 600, currency: 'USD' },
      merchant: 'The independent studio', cta: 'Explore this piece', availability: index === 4 ? 'sold_out' : 'in_stock',
      images: state === 'minimal' ? undefined : images.map((url, imageIndex) => ({ url, alt: `Illustrative artwork, view ${imageIndex + 1}` })),
      imageAlt: 'Illustrative artwork',
    } },
  }));
  if (mode === 'custom') {
    profile.pageLayout = { version: 1, enabled: true, sections: [section('first', 'grid'), section('second', 'carousel', { surface: 'inverse', columns: 2, mobileColumns: 1 })] };
    if (state !== 'minimal') profile.blocks[3].metadata.section = profile.blocks[4].metadata.section = 'second';
  }
  return profile;
}

(async () => {
  for (const mode of ['legacy', 'engine', 'custom']) for (const dark of [false, true]) for (const state of ['finished', 'minimal', 'long']) {
    const profile = fixture(mode, dark, state);
    const fixtureOwner = fixtures.length === 0 ? owner : `${owner}:${profile.id}`;
    const previous = await sqliteProfiles.getEditorProfile(profile.username, fixtureOwner);
    if (previous.profile && (!previous.canEdit || previous.profile.id !== profile.id)) throw new Error('A visual fixture handle is already owned by another record.');
    const result = await sqliteProfiles.saveEditorProfile(profile, fixtureOwner, true, previous.revision);
    fixtures.push({ handle: profile.username, mode, dark, state, profile: result.profile });
  }
  fs.writeFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'visual-fixtures.json'), JSON.stringify(fixtures, null, 2) + '\n');
  console.log(JSON.stringify({ seededLocalProfiles: fixtures.length, dataDirectory: process.env.FLOUGHT_DATA_DIR }));
})().catch(error => { console.error(error.message); process.exitCode = 1; });
