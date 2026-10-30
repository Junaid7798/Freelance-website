import type { CreatorProfile, PixelConfig, SocialLink } from '../types';
import { isRecord, normalizeHandle } from '../handles';
import { validateBlocks } from './blocks';
import { validateTheme } from './theme';
import { validatePageLayout } from './pageLayout';
import { canvasReferencesMatchProfile } from './canvasReferences';
import { appearanceReferencesMatchProfile } from './appearanceReferences';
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
  if (isRecord(value.pageLayout) && typeof value.pageLayout.version === 'number' && value.pageLayout.version > 2) {
    throw new Error('This page uses a newer layout. Update Flought Studio before editing or saving it.');
  }
  if (isRecord(value.pageLayout) && value.pageLayout.version !== 2 && (Object.hasOwn(value.pageLayout, 'canvas') || Object.hasOwn(value.pageLayout, 'appearance'))) {
    throw new Error('Invalid builder layout version.');
  }
  const pageLayout = value.pageLayout === undefined ? undefined : validatePageLayout(value.pageLayout);
  if (isRecord(value.pageLayout) && value.pageLayout.version === 2 && !pageLayout) throw new Error('Invalid builder layout.');
  const blocks = validateBlocks(value.blocks);
  if (pageLayout?.version === 2 && Array.isArray(value.blocks)) {
    const sectionIds = new Set(pageLayout.sections.map(section => section.id));
    for (const [index, raw] of value.blocks.entries()) {
      if (!isRecord(raw) || raw.id !== blocks[index].id) throw new Error('Invalid builder block identifier.');
      if (!isRecord(raw.metadata) || !Object.hasOwn(raw.metadata, 'section')) continue;
      const section = blocks[index].metadata?.section;
      if (raw.metadata.section !== section || !section || !sectionIds.has(section)) throw new Error('Invalid builder section reference.');
    }
  }
  if (pageLayout?.version === 2 && pageLayout.canvas && !canvasReferencesMatchProfile(pageLayout.canvas, { pageLayout: { ...pageLayout, enabled: true }, blocks })) {
    throw new Error('The builder layout refers to content that is missing or moved.');
  }
  if (pageLayout?.version === 2 && pageLayout.appearance && !appearanceReferencesMatchProfile(pageLayout.appearance, { pageLayout, blocks })) {
    throw new Error('The builder styling refers to content that is missing.');
  }
  const commerce = validateCommerce(value.commerce);
  return {
    id: text(value.id, 100, username), username, displayName,
    bio: text(value.bio, 500), avatarUrl: imageUrl(value.avatarUrl),
    archetypeId: choice(value.archetypeId, ['bento', 'editorial', 'sonic', 'local'], 'bento'),
    planStatus: choice(value.planStatus === 'lifetime' ? 'pro' : value.planStatus, ['trial', 'free', 'pro'], 'free'),
    planGrant: value.planGrant === 'paid' || value.planGrant === 'trial' || value.planGrant === 'gift' || value.planGrant === 'free' ? value.planGrant : undefined,
    trialEndsAt: text(value.trialEndsAt, 50), isVerified: value.isVerified === true,
    timezone: timezone(value.timezone), socials, blocks,
    themeConfig: validateTheme(value.themeConfig), pixelConfig: pixels(value.pixelConfig),
    seoConfig: { metaTitle: text(seo.metaTitle, 150), metaDescription: text(seo.metaDescription, 320), ogImageUrl: imageUrl(seo.ogImageUrl), appendUtmParams: seo.appendUtmParams !== false },
    importedFrom: text(value.importedFrom, 2048),
    ...(pageLayout ? { pageLayout } : {}),
    ...(commerce ? { commerce } : {}),
  };
}

export interface StoredProfileRead {
  profile: CreatorProfile;
  /** True when the stored page layout was invalid and the profile is returned in a simpler layout (or none). */
  layoutDegraded: boolean;
}

/**
 * Reads a profile that was stored earlier. A profile that is invalid ONLY because of its page layout (freeform canvas,
 * appearance, sections) is returned with the canvas and appearance dropped (responsive flow), or with no layout if even that fails.
 * Anything else that is invalid still throws, and a layout from a newer Studio version is never silently discarded.
 * For reading only: never write the result back, since it omits what could not be validated.
 */
export function validateStoredProfile(value: unknown): StoredProfileRead {
  try { return { profile: validateProfile(value), layoutDegraded: false }; }
  catch (error) {
    if (!isRecord(value) || value.pageLayout === undefined) throw error;
    const layout = value.pageLayout;
    if (isRecord(layout) && typeof layout.version === 'number' && layout.version > 2) throw error;
    const withoutLayout = Object.fromEntries(Object.entries(value).filter(([key]) => key !== 'pageLayout'));
    if (isRecord(layout) && layout.version === 2) {
      const flow = Object.fromEntries(Object.entries(layout).filter(([key]) => key !== 'canvas' && key !== 'appearance'));
      try { return { profile: validateProfile({ ...withoutLayout, pageLayout: { ...flow, version: 1 } }), layoutDegraded: true }; }
      catch { /* fall back to no layout */ }
    }
    try { return { profile: validateProfile(withoutLayout), layoutDegraded: true }; }
    catch { throw error; }
  }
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
