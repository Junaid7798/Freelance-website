import { PRESENTATIONS, type Presentation } from '@/lib/themeTypes';
import type { BlockLayout } from '@/lib/blockTypes';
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

/**
 * Walks the blocks in order, pairing consecutive blocks that do not span the row. A spanning block ends the run and leaves a lone
 * block before it unpaired. Returns the unpaired blocks plus every spanning block that `markSpanning` accepts, in encounter order.
 */
function pairRuns(blocks: readonly ProfileBlock[], spansRow: (block: ProfileBlock) => boolean, markSpanning: (block: ProfileBlock) => boolean): Set<string> {
  const result = new Set<string>();
  let unpaired: string | undefined;
  for (const block of blocks) {
    if (spansRow(block)) {
      if (unpaired) result.add(unpaired);
      unpaired = undefined;
      if (markSpanning(block)) result.add(block.id);
      continue;
    }
    unpaired = unpaired ? undefined : block.id;
  }
  if (unpaired) result.add(unpaired);
  return result;
}

export function fullWidthGridCards(blocks: readonly ProfileBlock[], presentation?: Presentation): ReadonlySet<string> {
  if (!presentation) return new Set<string>();
  const firstVisual = blocks.find(isVisualLink)?.id;
  return pairRuns(blocks, block => !isGridCard(block) || block.metadata?.colSpan === 2 || block.isSpotlight || block.id === firstVisual
    || (presentation === 'portfolio' && !isVisualLink(block)), isGridCard);
}

/**
 * The shape a block is drawn in, or undefined for the page's own look. Shapes belong to links and cards and apply only to the
 * single-column arrangement. A thumbnail or big-image shape without a picture is drawn as a plain row.
 */
export function resolveBlockShape(block: ProfileBlock, contentLayout: ThemeConfig['contentLayout']): BlockLayout | undefined {
  if (contentLayout && contentLayout !== 'stack') return undefined;
  if (block.type !== 'link' && block.type !== 'bento_card') return undefined;
  const layout = block.metadata?.layout;
  if (!layout) return undefined;
  if ((layout === 'thumbnail' || layout === 'feature') && !block.thumbnailUrl) return 'list';
  return layout;
}

/** Half-width blocks that have no neighbour to sit beside and so take the whole row. Hidden blocks are ignored. */
export function pairHalves(blocks: readonly ProfileBlock[], shapeOf: (block: ProfileBlock) => BlockLayout | undefined = block => resolveBlockShape(block, undefined)): ReadonlySet<string> {
  return pairRuns(blocks.filter(block => block.isActive !== false), block => shapeOf(block) !== 'half', () => false);
}
