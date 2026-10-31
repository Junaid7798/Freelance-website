import type { ThemeConfig } from '../types';
import { EXTENDED_FONT_IDS } from '../extendedFontCatalog';
import { MESH_MOTIONS, MESH_VARIANTS, PRESENTATIONS } from '../themeTypes';
import { MESH_SCALE_MAX, MESH_SCALE_MIN, MESH_SEED_MAX, parseMeshColors } from '../meshBackground';
import { choice, imageUrl, optionalRecord, text } from './values';
import { resolveComposition } from '../templates/composition';

/** Limits the editor sliders must match, or a value the creator sees is quietly changed on save. */
export const BG_BLUR_MAX = 30;
export const BG_OVERLAY_MAX = 0.9;
/** The overlay the renderers apply when none is saved. */
export const BG_OVERLAY_DEFAULT = 0.42;

export function validateTheme(value: unknown): ThemeConfig {
  const record = optionalRecord(value);
  const result: ThemeConfig = {};
  if (typeof record.designRevision === 'string' && /^[a-z][a-z0-9-]{0,39}:v[1-9]\d{0,3}$/.test(record.designRevision)) {
    result.designRevision = record.designRevision;
  }
  const composition = resolveComposition(record.composition);
  if (composition) result.composition = composition.id;
  const presentation = PRESENTATIONS.find(item => item === record.presentation);
  if (presentation) result.presentation = presentation;
  const colors = ['accentColor', 'bgColor', 'buttonColor', 'buttonTextColor', 'buttonBorderColor', 'titleColor', 'bioColor', 'avatarBorderColor', 'socialIconColor'] as const;
  for (const key of colors) {
    if (record[key] == null || record[key] === '') continue;
    const color = text(record[key], 100);
    if (!/^(#[a-f0-9]{3,8}|rgba?\([\d\s.,%]+\)|transparent)$/i.test(color)) throw new Error('Use a valid hex or RGB color.');
    result[key] = color;
  }
  const flags = ['glassmorphism', 'badgeEnabled', 'showVerifiedBadge', 'animateEntrance', 'showTitle', 'showBio', 'reduceEffects'] as const;
  for (const key of flags) if (typeof record[key] === 'boolean') result[key] = record[key];
  for (const key of ['bgImageUrl', 'logoUrl'] as const) if (record[key]) result[key] = imageUrl(record[key]);
  if (record.coverImageUrl !== undefined) result.coverImageUrl = imageUrl(record.coverImageUrl);
  if (record.contentLayout !== undefined) result.contentLayout = choice(record.contentLayout, ['stack', 'grid', 'editorial', 'directory', 'agenda'], 'stack');
  if (record.productView !== undefined) {
    const found = (['showcase', 'compact', 'price-list'] as const).find(option => option === record.productView);
    if (!found) throw new Error('An unsupported option was selected.');
    result.productView = found;
  }
  if (record.catalogImageMode !== undefined) {
    const found = (['auto', 'hide'] as const).find(option => option === record.catalogImageMode);
    if (!found) throw new Error('An unsupported option was selected.');
    result.catalogImageMode = found;
  }
  if (record.catalogDensity !== undefined) {
    const found = (['comfortable', 'compact'] as const).find(option => option === record.catalogDensity);
    if (!found) throw new Error('An unsupported option was selected.');
    result.catalogDensity = found;
  }
  if (record.catalogPosition !== undefined) {
    const found = (['before', 'after'] as const).find(option => option === record.catalogPosition);
    if (!found) throw new Error('An unsupported option was selected.');
    result.catalogPosition = found;
  }
  if (record.bgGradient) {
    const gradient = text(record.bgGradient, 500);
    if (!/^(linear|radial)-gradient\([#\w\s.,%()-]+\)$/.test(gradient)) throw new Error('Choose a valid gradient.');
    result.bgGradient = gradient;
  }
  const fonts = ['geist', 'inter', 'playfair', 'space-grotesk', 'dm-serif', 'jetbrains', 'outfit', 'crimson', 'instrument-serif', 'fraunces', 'big-shoulders', ...EXTENDED_FONT_IDS] as const;
  result.fontFamily = choice(record.fontFamily, fonts, 'geist');
  result.titleFontFamily = choice(record.titleFontFamily, fonts, result.fontFamily);
  result.bgStyle = choice(record.bgStyle, ['solid', 'gradient', 'image', 'blur', 'mesh'], 'solid');
  result.buttonStyle = choice(record.buttonStyle, ['fill', 'outline', 'glass', 'hard-shadow', 'soft-shadow'], 'fill');
  result.buttonShape = choice(record.buttonShape, ['pill', 'rounded', 'square', 'rounded-lg'], 'rounded');
  result.profileLayout = choice(record.profileLayout, ['centered', 'left-aligned', 'card'], 'centered');
  result.avatarShape = choice(record.avatarShape, ['circle', 'rounded', 'square'], 'circle');
  result.socialIconStyle = choice(record.socialIconStyle, ['circle', 'pill', 'minimal', 'colored'], 'circle');
  result.visualEffect = choice(record.visualEffect, ['none', 'sparkle', 'gradient-shift', 'glow'], 'none');
  result.headerLayout = choice(record.headerLayout, ['classic', 'hero', 'banner'], 'classic');
  result.avatarSize = choice(record.avatarSize, ['small', 'medium', 'large'], 'medium');
  result.density = choice(record.density, ['compact', 'comfortable'], 'comfortable');
  result.contentWidth = choice(record.contentWidth, ['compact', 'comfortable', 'wide'], 'comfortable');
  result.socialPosition = choice(record.socialPosition, ['above', 'below'], 'above');
  result.textSize = choice(record.textSize, ['small', 'medium', 'large'], 'medium');
  if (record.bgFromBrand) result.bgFromBrand = choice(record.bgFromBrand, ['fill', 'wash', 'photo', 'logo'], 'fill');
  if (record.bgPosition) {
    const position = text(record.bgPosition, 40);
    if (!/^(center|top|bottom|left|right|[\d.]+%)(\s+(center|top|bottom|left|right|[\d.]+%))?$/.test(position)) throw new Error('Choose a valid image position.');
    result.bgPosition = position;
  }
  if (typeof record.bgBlur === 'number') result.bgBlur = Math.max(0, Math.min(BG_BLUR_MAX, record.bgBlur));
  if (typeof record.bgOverlayOpacity === 'number') result.bgOverlayOpacity = Math.max(0, Math.min(BG_OVERLAY_MAX, record.bgOverlayOpacity));
  const meshColors = parseMeshColors(record.bgMeshColors);
  if (meshColors.length) result.bgMeshColors = meshColors.join(',');
  const meshVariant = MESH_VARIANTS.find(item => item === record.bgMeshVariant);
  if (meshVariant) result.bgMeshVariant = meshVariant;
  if (typeof record.bgMeshScale === 'number' && Number.isFinite(record.bgMeshScale)) result.bgMeshScale = Math.max(MESH_SCALE_MIN, Math.min(MESH_SCALE_MAX, record.bgMeshScale));
  if (typeof record.bgMeshIntensity === 'number' && Number.isFinite(record.bgMeshIntensity)) result.bgMeshIntensity = Math.max(0, Math.min(1, record.bgMeshIntensity));
  const meshMotion = MESH_MOTIONS.find(item => item === record.bgMeshMotion);
  if (meshMotion) result.bgMeshMotion = meshMotion;
  if (typeof record.bgMeshSeed === 'number' && Number.isFinite(record.bgMeshSeed)) result.bgMeshSeed = Math.max(0, Math.min(MESH_SEED_MAX, Math.round(record.bgMeshSeed)));
  if (record.themePresetId) result.themePresetId = text(record.themePresetId, 80);
  return result;
}
