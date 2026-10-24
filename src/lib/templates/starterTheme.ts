import type { ThemeConfig } from '../types';
import { validateTheme } from '../validation/theme';
import { imageUrl } from '../validation/values';
import type { TemplateDefinition, TemplateStarterInput } from './types';

export function configureStarterTheme(definition: TemplateDefinition, input: TemplateStarterInput): ThemeConfig {
  const theme = { ...definition.themeConfig };
  if (definition.coverImageField && input.coverImageUrl !== undefined) theme.coverImageUrl = imageUrl(input.coverImageUrl);
  return validateTheme(theme);
}
