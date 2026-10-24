import type { BlockType, ThemeConfig } from '../types';
import { createBrandTheme } from '../brandTheme';
import { validateTheme } from '../validation/theme';
import type { TemplateId } from './catalog';
import type { TemplateStarterBlock } from './types';

export function templateTheme(id: TemplateId, config: ThemeConfig): ThemeConfig {
  return validateTheme({ ...createBrandTheme(), ...config, themePresetId: `template-${id}`, animateEntrance: false });
}

export function starterBlock(key: string, type: BlockType, title: string, subtitle?: string,
  options: Partial<TemplateStarterBlock> = {}): TemplateStarterBlock {
  return { key, type, title, subtitle, isActive: type === 'lead_capture', sortOrder: 0, ...options };
}
