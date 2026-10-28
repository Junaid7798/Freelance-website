import type { PageLayout, ThemeConfig } from '../types';
import { FLOUGHT_LIGHT_THEME } from '../brandTheme';
import { usesLegacyTemplate } from '../templates/composition';
import { currentTemplate } from './quickStyle';

export interface AppearanceContent {
  pageLayout?: PageLayout;
  blocks?: readonly { type: string; isSpotlight?: boolean; isActive?: boolean }[];
  avatarUrl?: string;
}

/** Which appearance controls change something visible on this page. Pages using the older renderer keep every control. */
export interface AppearanceScope {
  /** Page uses an updated template design. */
  updated: boolean;
  /** Page effects and entrance animation (older renderer only). */
  motion: boolean;
  /** Link button style, corners and colours. */
  buttons: boolean;
  /** Profile photo shape, size and border. */
  photo: boolean;
  /** Per-block shapes (Row, Thumbnail, Big image, Half width): older renderer with the single-column arrangement. */
  blockShapes: boolean;
}

export function appearanceScope(theme: ThemeConfig, content: AppearanceContent = {}): AppearanceScope {
  if (content.pageLayout?.enabled) return { updated: false, motion: true, buttons: true, photo: true, blockShapes: false };
  if (usesLegacyTemplate(theme)) return { updated: false, motion: true, buttons: true, photo: true, blockShapes: !theme.contentLayout || theme.contentLayout === 'stack' };
  return {
    updated: true,
    motion: false,
    // Updated templates style only a featured link and form buttons; ordinary links follow the template.
    buttons: Boolean(content.blocks?.some(block => block.isActive !== false && (block.isSpotlight || block.type === 'lead_capture'))),
    photo: Boolean(content.avatarUrl?.trim()),
    blockShapes: false,
  };
}

/** A brand-new page that still has the untouched Flought Light starting look. */
export function isBlankAppearance(theme: ThemeConfig): boolean {
  if (theme.themePresetId !== FLOUGHT_LIGHT_THEME.themePresetId || currentTemplate(theme).id !== null) return false;
  const keys = new Set<keyof ThemeConfig>([...Object.keys(FLOUGHT_LIGHT_THEME), ...Object.keys(theme)] as (keyof ThemeConfig)[]);
  return [...keys].every(key => theme[key] === FLOUGHT_LIGHT_THEME[key]);
}
