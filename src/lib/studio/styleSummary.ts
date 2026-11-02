import type { ThemeConfig } from '../types';
import { BUTTON_STYLES, FONT_OPTIONS } from '../themePresets';
import type { AppearanceScope } from './appearanceScope';
import type { StyleGroupId } from './styleRegistry';

const BACKGROUND_NAMES: Record<string, string> = { solid: 'Solid', gradient: 'Gradient', image: 'Image', blur: 'Blurred image', mesh: 'Mesh' };
const HEADER_NAMES = { classic: 'Avatar on top', hero: 'Large cover', banner: 'Slim cover' } as const;
const HEADER_NAMES_UPDATED = { classic: 'No cover image', hero: 'Large cover', banner: 'Slim cover' } as const;
const ALIGNMENT_NAMES = { centered: 'Centered', 'left-aligned': 'Left aligned', card: 'Profile card' } as const;
const ARRANGEMENT_NAMES = { stack: 'Stack', grid: 'Grid', editorial: 'Magazine', directory: 'List', agenda: 'Schedule' } as const;
const EFFECT_NAMES = { none: 'No effect', sparkle: 'Sparkle', 'gradient-shift': 'Gradient shift', glow: 'Glow' } as const;

export function fontName(id: string | undefined, fallback = 'geist'): string {
  return FONT_OPTIONS.find(font => font.id === (id || fallback))?.name ?? 'Geist Sans';
}
export function backgroundName(theme: ThemeConfig): string {
  return BACKGROUND_NAMES[theme.bgStyle || 'solid'] ?? 'Solid';
}
export function buttonStyleName(theme: ThemeConfig): string {
  return BUTTON_STYLES.find(item => item.id === (theme.buttonStyle || 'fill'))?.name ?? 'Fill';
}

function headerPreviewText(theme: ThemeConfig, scope: AppearanceScope, archetypeId?: string): string {
  const layout = theme.headerLayout || (archetypeId === 'editorial' ? 'hero' : 'classic');
  return `${(scope.updated ? HEADER_NAMES_UPDATED : HEADER_NAMES)[layout]} · ${ALIGNMENT_NAMES[theme.profileLayout || 'centered']}`;
}

function effectsPreviewText(theme: ThemeConfig, scope: AppearanceScope): string {
  return `${scope.motion ? EFFECT_NAMES[theme.visualEffect || 'none'] : 'Template motion'} · ${theme.badgeEnabled === false ? 'Badge hidden' : 'Badge shown'}`;
}

/** The short current-value line shown under a group name. Colors and Buttons are drawn instead of written. */
export function groupPreviewText(group: StyleGroupId, theme: ThemeConfig, scope: AppearanceScope, archetypeId?: string): string {
  switch (group) {
    case 'colors': return 'Background, title, text, accent';
    case 'fonts': return `${fontName(theme.titleFontFamily || theme.fontFamily)} / ${fontName(theme.fontFamily)}`;
    case 'background': return backgroundName(theme);
    case 'header': return headerPreviewText(theme, scope, archetypeId);
    case 'layout': return `${ARRANGEMENT_NAMES[theme.contentLayout || 'stack']} · ${theme.density === 'compact' ? 'Tight' : 'Comfortable'}`;
    case 'buttons': return scope.buttons ? buttonStyleName(theme) : 'Follows your template';
    case 'effects': return effectsPreviewText(theme, scope);
    case 'start-over': return 'Older themes, full reset';
  }
}

export function settingCount(count: number): string {
  return `${count} ${count === 1 ? 'setting' : 'settings'}`;
}
