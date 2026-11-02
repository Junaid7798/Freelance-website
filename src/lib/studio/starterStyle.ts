import type { CreatorProfile } from '../types';
import type { TemplateId } from '../templates/catalog';
import { validateTheme } from '../validation/theme';
import { recommendedFontPairs, recommendedPalettes } from './quickStyle';

export interface StarterStyleRequest { palette?: string | null; font?: string | null }

/**
 * The colours and type the landing editor carries in the Studio address (`palette=` and `font=`). They are the ids of Quick style's
 * own choices for that template, and anything that is not one of them is ignored, so a hand-edited address can never reach the theme.
 */
export function starterStylePatch(templateId: TemplateId, request?: StarterStyleRequest): Record<string, unknown> {
  if (!request) return {};
  const palette = request.palette ? recommendedPalettes(templateId).find(choice => choice.id === request.palette) : undefined;
  const font = request.font ? recommendedFontPairs(templateId).find(choice => choice.id === request.font) : undefined;
  return { ...palette?.patch, ...font?.patch };
}

/** The new page with the carried colours and type applied, through the same validation Quick style uses. Unchanged when nothing validates. */
export function applyStarterStyle(profile: CreatorProfile, templateId: TemplateId, request?: StarterStyleRequest): CreatorProfile {
  const patch = starterStylePatch(templateId, request);
  if (!Object.keys(patch).length) return profile;
  return { ...profile, themeConfig: validateTheme({ ...profile.themeConfig, ...patch }) };
}
