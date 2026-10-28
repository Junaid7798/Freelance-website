import type { CreatorProfile } from '../types';
import type { ContentLayout } from '../themeTypes';
import { validateTheme } from '../validation/theme';
import { getVisualDesignDefinition } from './definitions';
import type { VisualDesignRevision } from './registry';

export function restyleWithVisualDesign(
  revision: VisualDesignRevision,
  profile: CreatorProfile,
  layout?: ContentLayout,
): CreatorProfile {
  const design = getVisualDesignDefinition(revision);
  if (!design) throw new Error('Choose one of the available visual designs.');
  const prior = profile.themeConfig;
  const contentLayout = layout !== undefined
    ? design.layouts.find(item => item === layout) ?? design.defaultLayout
    : design.layouts.find(item => item === prior.contentLayout) ?? design.defaultLayout;
  const palette = design.palettes[0];
  const fonts = design.fontPairs[0];
  const themeConfig = validateTheme({
    designRevision: design.id,
    contentLayout,
    bgStyle: 'solid', bgColor: palette.background, titleColor: palette.ink, bioColor: palette.ink,
    accentColor: palette.accent, buttonColor: palette.accent, buttonTextColor: '#FFFFFF',
    titleFontFamily: fonts.title, fontFamily: fonts.body, buttonStyle: 'fill', ...design.defaults,
    visualEffect: 'none', animateEntrance: false,
    reduceEffects: prior.reduceEffects,
  });
  if (prior.composition !== undefined) themeConfig.composition = prior.composition;
  if (prior.presentation !== undefined) themeConfig.presentation = prior.presentation;
  if (prior.themePresetId !== undefined) themeConfig.themePresetId = prior.themePresetId;
  for (const key of ['badgeEnabled', 'showVerifiedBadge'] as const) {
    if (prior[key] !== undefined) themeConfig[key] = prior[key];
  }
  if (prior.showTitle !== undefined) themeConfig.showTitle = prior.showTitle;
  if (prior.showBio !== undefined) themeConfig.showBio = prior.showBio;
  if (prior.socialPosition !== undefined) themeConfig.socialPosition = prior.socialPosition;
  if (prior.textSize !== undefined) themeConfig.textSize = prior.textSize;
  if (prior.headerLayout === 'hero' || prior.headerLayout === 'banner') themeConfig.headerLayout = prior.headerLayout;
  if (prior.productView !== undefined) themeConfig.productView = prior.productView;
  if (prior.catalogImageMode !== undefined) themeConfig.catalogImageMode = prior.catalogImageMode;
  if (prior.catalogDensity !== undefined) themeConfig.catalogDensity = prior.catalogDensity;
  if (prior.catalogPosition !== undefined) themeConfig.catalogPosition = prior.catalogPosition;
  for (const key of ['logoUrl', 'bgImageUrl', 'coverImageUrl'] as const) {
    if (prior[key] !== undefined) themeConfig[key] = prior[key];
  }
  if (prior.bgPosition !== undefined) themeConfig.bgPosition = prior.bgPosition;
  if (prior.bgImageUrl && (prior.bgStyle === 'image' || prior.bgStyle === 'blur')) {
    themeConfig.bgStyle = prior.bgStyle;
    if (prior.bgFromBrand !== undefined) themeConfig.bgFromBrand = prior.bgFromBrand;
    if (prior.bgBlur !== undefined) themeConfig.bgBlur = prior.bgBlur;
    if (prior.bgOverlayOpacity !== undefined) themeConfig.bgOverlayOpacity = prior.bgOverlayOpacity;
  }
  return { ...profile, themeConfig };
}
