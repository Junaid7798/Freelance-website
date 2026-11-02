import type { CSSProperties, ReactElement } from 'react';
import type { ContentLayout, ProfileLayout } from '@/lib/themeTypes';
import type { ThemeConfig } from '@/lib/types';
import type { HeaderStyle } from '@/lib/studio/layoutOptions';
import { contrastRatio } from '@/lib/studio/accentPalette';

const HEX = /^#[0-9a-f]{6}$/i;
const LIGHT_INK = '#f4f4ef';
const DARK_INK = '#17191f';

/** Mixes two six-digit hex colours; `amount` is how much of `to` there is (0 to 1). Anything that is not a six-digit hex returns `from` unchanged. */
export function mixHex(from: string, to: string, amount: number): string {
  if (!HEX.test(from) || !HEX.test(to)) return from;
  const channel = (hex: string, index: number): number => Number.parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16);
  const part = (index: number): string => Math.round(channel(from, index) * (1 - amount) + channel(to, index) * amount).toString(16).padStart(2, '0');
  return `#${part(0)}${part(1)}${part(2)}`;
}

/** Whichever of the two stock inks reads better on this background. */
function readableInk(bg: string): string {
  return contrastRatio(DARK_INK, bg) >= contrastRatio(LIGHT_INK, bg) ? DARK_INK : LIGHT_INK;
}

/**
 * The page's own background, ink and accent as CSS variables, so the Layout schematics (here and in the summary picture) read as this page
 * and not as a light grey stand-in. The ink is swapped for a readable one when the page's title colour would vanish on its background.
 */
export function thumbPalette(theme: Pick<ThemeConfig, 'bgColor' | 'titleColor' | 'accentColor'>): CSSProperties {
  const bg = theme.bgColor && HEX.test(theme.bgColor) ? theme.bgColor : '#ffffff';
  const wanted = theme.titleColor && HEX.test(theme.titleColor) ? theme.titleColor : null;
  const ink = wanted && contrastRatio(wanted, bg) >= 3 ? wanted : readableInk(bg);
  const accent = theme.accentColor && HEX.test(theme.accentColor) && contrastRatio(theme.accentColor, bg) >= 1.6 ? theme.accentColor : ink;
  return { '--thumb-bg': bg, '--thumb-ink': ink, '--thumb-accent': accent } as CSSProperties;
}

/**
 * Small schematics for the Layout pickers, drawn with the same bars-and-circles language as the section picture (studio-thumb-* classes):
 * a header or a run of items, never a mockup of the page. Every schematic shares one 64 by 48 frame, so neighbouring tiles line up edge to edge.
 */
const FRAME = { width: 64, height: 48 } as const;

const COVER_HEIGHT: Record<HeaderStyle, number> = { hero: 24, banner: 12, classic: 0 };

/** Where the photo, name and line sit in the 64 by 48 frame for one header style and alignment. */
function headerGeometry(style: HeaderStyle, align: ProfileLayout) {
  const cover = COVER_HEIGHT[style] ?? 0;
  const radius = 5;
  const card = align === 'card';
  const left = align !== 'centered'; // the card is left-set too
  const cardTop = cover ? cover + 5 : 6;
  // The photo sits on the cover's lower edge; without a cover it sits near the top. A card holds the photo beside the name instead.
  const cy = card ? cardTop + 10 : (cover || 12);
  const cx = photoX(card, left);
  const lineY = card ? cy - 4 : cy + radius + 4;
  const lineX = lineStart(card, left);
  return { cover, radius, card, left, cardTop, cy, cx, lineY, lineX };
}

function photoX(card: boolean, left: boolean): number {
  if (card) return 15;
  return left ? 14 : 32;
}

function lineStart(card: boolean, left: boolean): number {
  if (card) return 25;
  return left ? 8 : 20;
}

export function HeaderArt({ style = 'classic', align = 'centered', palette }: { readonly style?: HeaderStyle; readonly align?: ProfileLayout; readonly palette?: CSSProperties }): ReactElement {
  const { cover, radius, card, left, cardTop, cy, cx, lineY, lineX } = headerGeometry(style, align);
  return <svg className="studio-pick-art" viewBox={`0 0 ${FRAME.width} ${FRAME.height}`} aria-hidden="true" focusable="false" style={palette} data-header={style} data-align={align}>
    <rect x="0.5" y="0.5" width="63" height="47" rx="6" className="studio-thumb-frame" />
    {cover > 0 && <path className="studio-thumb-cover" d={`M1 ${cover}V7a6 6 0 0 1 6-6h50a6 6 0 0 1 6 6v${cover - 7}Z`} />}
    {card && <rect x="6" y={cardTop} width="52" height="20" rx="4" className="studio-thumb-card" />}
    <circle cx={cx} cy={cy} r={radius} className="studio-thumb-avatar" strokeWidth="1.2" />
    <rect x={left ? lineX : 20} y={lineY} width={card ? 22 : 24} height="2.8" rx="1.4" className="studio-thumb-ink" />
    <rect x={left ? lineX : 15} y={lineY + 5} width={card ? 28 : 34} height="2" rx="1" className="studio-thumb-bar" />
  </svg>;
}

export function ArrangementArt({ layout = 'stack', palette }: { readonly layout?: ContentLayout; readonly palette?: CSSProperties }): ReactElement {
  return <svg className="studio-pick-art" viewBox={`0 0 ${FRAME.width} ${FRAME.height}`} aria-hidden="true" focusable="false" style={palette} data-content={layout}>
    <rect x="0.5" y="0.5" width="63" height="47" rx="6" className="studio-thumb-frame" />
    <g className="studio-thumb-blocks">{blocks(layout)}</g>
  </svg>;
}

function blocks(layout: ContentLayout): ReactElement {
  switch (layout) {
    case 'grid': return <>{[0, 1, 2, 3].map(index => <rect key={index} x={index % 2 ? 34 : 6} y={5 + Math.floor(index / 2) * 20} width="24" height="17" rx="3" />)}</>;
    case 'editorial': return <><rect x="6" y="5" width="52" height="17" rx="3" />{[0, 1, 2].map(index => <rect key={index} x="14" y={27 + index * 7} width="44" height="4.5" rx="2" />)}</>;
    case 'directory': return <>{[0, 1, 2, 3, 4].map(index => <g key={index}><circle cx="9.5" cy={7.5 + index * 8.5} r="1.7" /><rect x="15" y={5.5 + index * 8.5} width="43" height="4" rx="2" /></g>)}</>;
    case 'agenda': return <>{[0, 1, 2].map(index => <g key={index}><circle cx="10" cy={10 + index * 14} r="2.4" /><rect x="17" y={5 + index * 14} width="41" height="10" rx="3" /></g>)}</>;
    default: return <>{[0, 1, 2].map(index => <rect key={index} x="6" y={5 + index * 14} width="52" height="10" rx="3" />)}</>;
  }
}
