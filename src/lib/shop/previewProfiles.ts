import type { CreatorProfile, ProductInfo } from '../types';
import { buildTemplatePreview } from '../templates/model';

const EXAMPLE = 'https://example.com/item';

export const SHELF_PALETTES = [
  { porcelain: '#FAFAF7', ink: '#1D2420', cobalt: '#3159D8', buttonText: '#FFFFFF', bio: '#3E4A44' },
  { sand: '#F6F1E7', forest: '#1F3D32', accent: '#2F6B4F', buttonText: '#F6F1E7', bio: '#3E5348' },
  { graphite: '#1C1F1E', pale: '#D7E8D4', accent: '#9BBF9A', buttonText: '#1C1F1E', bio: '#D5DDD4' },
] as const;

export const SHELF_FONTS = [
  { titleFontFamily: 'space-grotesk' as const, fontFamily: 'geist' as const },
  { titleFontFamily: 'fraunces' as const, fontFamily: 'geist' as const },
  { titleFontFamily: 'outfit' as const, fontFamily: 'inter' as const },
] as const;

export const LEDGER_PALETTES = [
  { paper: '#FAF6ED', ink: '#2A231E', accent: '#8D3A2D', buttonText: '#FAF6ED', bio: '#5C5148' },
  { mist: '#F3F6F6', teal: '#1E4D4A', accent: '#1E6B66', buttonText: '#F3F6F6', bio: '#3E5553' },
  { midnight: '#14181F', cream: '#F4EBD8', accent: '#E7D3B0', buttonText: '#14181F', bio: '#D9D0C4' },
] as const;

export const LEDGER_FONTS = [
  { titleFontFamily: 'instrument-serif' as const, fontFamily: 'geist' as const },
  { titleFontFamily: 'fraunces' as const, fontFamily: 'geist' as const },
  { titleFontFamily: 'playfair' as const, fontFamily: 'crimson' as const },
] as const;

function product(overrides: Partial<ProductInfo> = {}): ProductInfo {
  return { v: 1, relationship: 'own', merchant: 'Illustrative studio', cta: 'View piece',
    price: { amount: 4200, currency: 'USD' }, images: [{ url: '/showcase/original-v2/market-product-v2.webp', alt: 'Illustrative product' }],
    ...overrides };
}

function blocks(subtitle: string, hideImages = false): CreatorProfile['blocks'] {
  const pictures = [
    { url: '/showcase/original-v2/market-product-v2.webp', alt: 'A framed geometric print' },
    { url: '/showcase/premium/market-work-1.webp', alt: 'A printed study on paper' },
    { url: '/showcase/premium/market-work-2.webp', alt: 'A small edition print' },
  ];
  const rows = [
    { id: 'one', title: 'Framed print', subtitle, relationship: 'own' as const, sortOrder: 0 },
    { id: 'two', title: 'Printed study', subtitle: 'Archival stock with soft colour.', relationship: 'affiliate' as const, sortOrder: 1 },
    { id: 'three', title: 'Edition print', subtitle: 'Small batch, illustrative only.', relationship: 'sponsored' as const, sortOrder: 2 },
  ];
  return rows.map((row, index) => {
    const picture = hideImages ? undefined : pictures[index];
    return { id: row.id, type: 'link' as const, title: row.title, subtitle: row.subtitle, destinationUrl: EXAMPLE, sortOrder: row.sortOrder, isActive: true,
      metadata: { product: product({ relationship: row.relationship, images: picture ? [picture] : undefined }) },
      thumbnailUrl: picture?.url ?? '' };
  });
}

const longCopy = 'A detailed illustrative description that stays readable across compact and price-list layouts, with a second sentence so the preview can expand it.';

export function shopPreviewMarket(): CreatorProfile {
  const profile = buildTemplatePreview('market');
  profile.username = 'shop-preview-market';
  profile.displayName = 'Illustrative market preview';
  profile.bio = 'Preview profile for shop presentation. Destinations are examples only.';
  profile.themeConfig = { ...profile.themeConfig, headerLayout: 'hero', coverImageUrl: '/showcase/original-v2/market-product-v2.webp',
    productView: 'showcase', catalogImageMode: 'auto', catalogDensity: 'comfortable' };
  profile.blocks = blocks('Made for a local preview grid, not a live shop.');
  return profile;
}

export function shopPreviewShelf(missingImages = false): CreatorProfile {
  const palette = SHELF_PALETTES[0];
  const fonts = SHELF_FONTS[0];
  const profile = buildTemplatePreview('canvas');
  profile.username = missingImages ? 'shop-preview-shelf-missing' : 'shop-preview-shelf';
  profile.displayName = missingImages ? 'Illustrative shelf (no images)' : 'Illustrative shelf preview';
  profile.bio = 'Compact shop presentation preview. Example destinations only.';
  profile.themeConfig = { ...profile.themeConfig, ...fonts, headerLayout: 'classic', avatarSize: 'small', coverImageUrl: '',
    density: 'compact',     bgColor: palette.porcelain, titleColor: palette.ink, bioColor: palette.bio, accentColor: palette.cobalt,
    buttonColor: '#FFFFFF', buttonTextColor: palette.ink, buttonBorderColor: '#D5DBD6', productView: 'compact', catalogImageMode: 'auto', catalogDensity: 'compact' };
  delete profile.themeConfig.composition;
  delete profile.themeConfig.designRevision;
  profile.blocks = blocks('Row layout with a single primary thumbnail.', missingImages);
  return profile;
}

export function shopPreviewLedger(longText = false): CreatorProfile {
  const palette = LEDGER_PALETTES[0];
  const fonts = LEDGER_FONTS[0];
  const profile = buildTemplatePreview('gather');
  profile.username = longText ? 'shop-preview-ledger-long' : 'shop-preview-ledger';
  profile.displayName = longText ? 'Illustrative ledger (long copy)' : 'Illustrative ledger preview';
  profile.bio = 'Text-first shop preview. Prices and names are fictional.';
  profile.themeConfig = { ...profile.themeConfig, ...fonts, headerLayout: 'classic', profileLayout: 'left-aligned', density: 'compact', coverImageUrl: '', bgColor: palette.paper,
    titleColor: palette.ink, bioColor: palette.bio, accentColor: palette.accent, buttonColor: palette.paper, buttonTextColor: palette.ink, buttonBorderColor: '#E6DCC8',
    productView: 'price-list', catalogImageMode: 'hide', catalogDensity: 'compact' };
  delete profile.themeConfig.composition;
  delete profile.themeConfig.designRevision;
  profile.avatarUrl = '';
  profile.blocks = blocks(longText ? longCopy : 'Price list with no imagery in this preview.');
  return profile;
}

export const SHOP_PREVIEW_BUILDERS = {
  market: shopPreviewMarket,
  shelf: () => shopPreviewShelf(false),
  shelfMissing: () => shopPreviewShelf(true),
  ledger: () => shopPreviewLedger(false),
  ledgerLong: () => shopPreviewLedger(true),
} as const;
