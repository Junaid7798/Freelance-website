import type { CreatorProfile, PixelConfig, SocialLink } from '../types';
import { isRecord, normalizeHandle } from '../handles';
import { validateBlocks } from './blocks';
import { validateTheme } from './theme';
import { validatePageLayout } from './pageLayout';
import { choice, imageUrl, optionalRecord, text, timezone, url } from './values';

const PLATFORMS = ['instagram', 'twitter', 'tiktok', 'youtube', 'snapchat', 'facebook', 'threads', 'linkedin', 'pinterest', 'whatsapp', 'telegram', 'discord', 'twitch', 'reddit', 'github', 'spotify', 'soundcloud', 'amazon', 'shopify', 'etsy', 'paypal', 'stripe', 'shop'] as const;

function pixels(value: unknown): PixelConfig {
  const record = optionalRecord(value);
  const result: PixelConfig = {};
  const rules = { metaPixelId: /^\d{8,22}$/, tiktokPixelId: /^[a-z0-9_-]{10,32}$/i, ga4MeasurementId: /^G-[a-z0-9]{4,16}$/i };
  for (const key of Object.keys(rules) as (keyof PixelConfig)[]) {
    const id = text(record[key], 40);
    if (!id) continue;
    if (!rules[key].test(id)) throw new Error(`Check your ${key} tracking identifier.`);
    result[key] = id;
  }
  return result;
}

export function validateProfile(value: unknown): CreatorProfile {
  if (!isRecord(value)) throw new Error('Invalid profile.');
  const username = normalizeHandle(value.username);
  if (!username) throw new Error('Choose a valid, available handle. App route names are reserved.');
  const displayName = text(value.displayName, 100);
  if (!displayName) throw new Error('Add your display name.');
  if (!Array.isArray(value.socials) || value.socials.length > 25) throw new Error('Use at most 25 social links.');
  const socials = value.socials.map((item: unknown): SocialLink => {
    if (!isRecord(item)) throw new Error('Invalid social link.');
    return { platform: choice(item.platform, PLATFORMS, 'shop'), url: url(item.url), handle: text(item.handle, 100) };
  });
  const seo = optionalRecord(value.seoConfig);
  const pageLayout = value.pageLayout === undefined ? undefined : validatePageLayout(value.pageLayout);
  const commerce = validateCommerce(value.commerce);
  return {
    id: text(value.id, 100, username), username, displayName,
    bio: text(value.bio, 500), avatarUrl: imageUrl(value.avatarUrl),
    archetypeId: choice(value.archetypeId, ['bento', 'editorial', 'sonic', 'local'], 'bento'),
    planStatus: choice(value.planStatus === 'lifetime' ? 'pro' : value.planStatus, ['trial', 'free', 'pro'], 'free'),
    planGrant: value.planGrant === 'paid' || value.planGrant === 'trial' || value.planGrant === 'gift' || value.planGrant === 'free' ? value.planGrant : undefined,
    trialEndsAt: text(value.trialEndsAt, 50), isVerified: value.isVerified === true,
    timezone: timezone(value.timezone), socials, blocks: validateBlocks(value.blocks),
    themeConfig: validateTheme(value.themeConfig), pixelConfig: pixels(value.pixelConfig),
    seoConfig: { metaTitle: text(seo.metaTitle, 150), metaDescription: text(seo.metaDescription, 320), ogImageUrl: imageUrl(seo.ogImageUrl), appendUtmParams: seo.appendUtmParams !== false },
    importedFrom: text(value.importedFrom, 2048),
    ...(pageLayout ? { pageLayout } : {}),
    ...(commerce ? { commerce } : {}),
  };
}

function validateCommerce(value: unknown): CreatorProfile['commerce'] | undefined {
  if (!isRecord(value) || typeof value.disclosureText !== 'string') return undefined;
  const disclosureText = value.disclosureText.trim();
  return disclosureText && disclosureText.length <= 280 ? { disclosureText } : undefined;
}

export function isCreatorProfile(value: unknown): value is CreatorProfile {
  try { validateProfile(value); return true; }
  catch { return false; }
}
