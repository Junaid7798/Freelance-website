import { PRESENTATIONS, type Presentation } from '@/lib/themeTypes';
import type { CreatorProfile, ProfileBlock, ThemeConfig } from '@/lib/types';

type CoverSource = 'explicit' | 'background' | 'avatar' | 'none';
type HeaderLayout = NonNullable<ThemeConfig['headerLayout']>;
export type CardTreatment = 'image' | 'menu' | 'row' | 'action';

export interface ProfileCover {
  url?: string;
  source: CoverSource;
  header: HeaderLayout;
  visible: boolean;
}

export function getPresentation(value: unknown): Presentation | undefined {
  return PRESENTATIONS.find(presentation => presentation === value);
}

export function resolveProfileCover(profile: CreatorProfile): ProfileCover {
  const theme = profile.themeConfig;
  const header = theme.headerLayout || (profile.archetypeId === 'editorial' ? 'hero' : 'classic');
  const source: CoverSource = theme.coverImageUrl !== undefined ? (theme.coverImageUrl ? 'explicit' : 'none')
    : theme.bgImageUrl ? 'background' : profile.avatarUrl ? 'avatar' : 'none';
  const url = theme.coverImageUrl ?? (theme.bgImageUrl || profile.avatarUrl);
  const premium = Boolean(getPresentation(theme.presentation));
  const usable = premium ? source === 'explicit' || source === 'background' : true;
  return { url, source, header: premium && !usable ? 'classic' : header, visible: header !== 'classic' && usable };
}

export function isVisualLink(block: ProfileBlock): boolean {
  return Boolean(block.thumbnailUrl) && (block.type === 'bento_card' || block.type === 'link');
}

export function cardTreatment(presentation: Presentation, block: ProfileBlock): CardTreatment {
  if (presentation === 'hospitality' && block.type === 'bento_card' && block.metadata?.price) return 'menu';
  if (isVisualLink(block) && ['portfolio', 'media', 'commerce', 'poster'].includes(presentation)) return 'image';
  return block.isSpotlight ? 'action' : 'row';
}

export function isGridCard(block: ProfileBlock): boolean {
  return ['bento_card', 'link', 'whatsapp_chat'].includes(block.type);
}

export function fullWidthGridCards(blocks: readonly ProfileBlock[], presentation?: Presentation): ReadonlySet<string> {
  const fullWidth = new Set<string>();
  if (!presentation) return fullWidth;
  const firstVisual = blocks.find(isVisualLink)?.id;
  let unpaired: string | undefined;
  for (const block of blocks) {
    const spansRow = !isGridCard(block) || block.metadata?.colSpan === 2 || block.isSpotlight || block.id === firstVisual
      || (presentation === 'portfolio' && !isVisualLink(block));
    if (spansRow) {
      if (unpaired) fullWidth.add(unpaired);
      unpaired = undefined;
      if (isGridCard(block)) fullWidth.add(block.id);
      continue;
    }
    unpaired = unpaired ? undefined : block.id;
  }
  if (unpaired) fullWidth.add(unpaired);
  return fullWidth;
}
