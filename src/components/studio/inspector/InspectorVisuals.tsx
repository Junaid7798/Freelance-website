import type { CSSProperties, ReactElement } from 'react';
import type { ContentLayout, ProfileLayout } from '@/lib/themeTypes';
import type { ThemeConfig } from '@/lib/types';
import { FONT_OPTIONS, getBackgroundStyle, getButtonInlineStyle } from '@/lib/themePresets';
import type { AppearanceScope } from '@/lib/studio/appearanceScope';
import { backgroundName, buttonStyleName, fontName, groupPreviewText } from '@/lib/studio/styleSummary';
import { headerSummary, resolveHeader, shownHeader } from '@/lib/studio/layoutOptions';
import { thumbPalette } from './LayoutThumbs';

/** The small picture at the head of each Design section: what the current value looks like, drawn from the theme itself. */

const COLOUR_ROLES: readonly { label: string; key: 'bgColor' | 'titleColor' | 'bioColor' | 'accentColor' | 'buttonColor' }[] = [
  { label: 'Background', key: 'bgColor' }, { label: 'Title', key: 'titleColor' }, { label: 'Text', key: 'bioColor' }, { label: 'Accent', key: 'accentColor' }, { label: 'Button', key: 'buttonColor' },
];

const CORNER_NAMES = { pill: 'Pill', square: 'Square', 'rounded-lg': 'Slightly rounded', rounded: 'Rounded' } as const;

export function ColourStrip({ theme }: { readonly theme: ThemeConfig }): ReactElement {
  // Button only appears once it differs from the accent it would otherwise follow.
  const roles = COLOUR_ROLES.filter(role => role.key !== 'buttonColor' || (theme.buttonColor && theme.buttonColor !== theme.accentColor));
  return <ul className="studio-inspector-colours" aria-label="Current colours">
    {roles.map(role => {
      const value = theme[role.key];
      return <li key={role.key}>
        <i aria-hidden="true" data-empty={value ? undefined : 'true'} style={value ? { background: value } : undefined} />
        <span>{role.label}</span>
        <small>{value ? value.toLowerCase() : 'Template'}</small>
      </li>;
    })}
  </ul>;
}

export function TypeSpecimen({ theme }: { readonly theme: ThemeConfig }): ReactElement {
  const headingId = theme.titleFontFamily || theme.fontFamily || 'geist';
  const bodyId = theme.fontFamily || 'geist';
  const heading = FONT_OPTIONS.find(font => font.id === headingId)?.cssFamily;
  const body = FONT_OPTIONS.find(font => font.id === bodyId)?.cssFamily;
  return <div className="studio-inspector-specimen">
    <span className="studio-inspector-aa" aria-hidden="true" style={{ fontFamily: heading }}>Aa</span>
    <span className="studio-inspector-fonts">
      <strong style={{ fontFamily: heading }}>{fontName(headingId)}</strong>
      <span style={{ fontFamily: body }}>{headingId === bodyId ? 'Headings and body' : `${fontName(bodyId)} for body text`}</span>
    </span>
  </div>;
}

export function BackgroundPreview({ theme }: { readonly theme: ThemeConfig }): ReactElement {
  const picture = theme.bgStyle === 'image' || theme.bgStyle === 'blur';
  return <div className="studio-inspector-bgpreview">
    <span className="studio-inspector-bgchip" aria-hidden="true" style={getBackgroundStyle(theme, { swatch: true })} />
    <span className="studio-inspector-caption"><strong>{backgroundName(theme)}</strong><small>{picture && !theme.bgImageUrl ? 'No picture yet' : 'Current background'}</small></span>
  </div>;
}

const BUTTON_COLOUR_HINT = 'This template styles ordinary links itself. Featured links and sign-up forms use these colours.';

/** The Button colour as a swatch row that opens the Button role's colour popover. Nothing is shown without a way to open it. */
function ButtonColourRow({ colour, onOpen, hint, hintId }: { readonly colour?: string; readonly onOpen?: () => void; readonly hint?: string; readonly hintId?: string }): ReactElement | null {
  if (!onOpen) return null;
  return <button type="button" className="studio-inspector-buttoncolour" aria-haspopup="dialog" onClick={onOpen} title={hint} aria-describedby={hint ? hintId : undefined}>
    <i aria-hidden="true" data-empty={colour ? undefined : 'true'} style={colour ? { background: colour } : undefined} />
    <span>Button colour</span>
    <small>{colour ? colour.toLowerCase() : 'Template default'}</small>
  </button>;
}

export function ButtonSample({ theme, scope, onOpenColour }: { readonly theme: ThemeConfig; readonly scope: AppearanceScope; readonly onOpenColour?: () => void }): ReactElement {
  // The one place the Links & icons section says why its link-button settings are off. A template that styles its own links still has a Button colour, so offer it.
  if (!scope.buttons) return <div className="studio-inspector-quiet">
    {/* The explanation is a tooltip on the Button colour row and stays available to screen readers, so the row is not followed by a two-line excuse. */}
    <p className="studio-inspector-note studio-sr-only" id="studio-button-colour-hint">{BUTTON_COLOUR_HINT}</p>
    <ButtonColourRow colour={theme.buttonColor} onOpen={onOpenColour} hint={BUTTON_COLOUR_HINT} hintId="studio-button-colour-hint" />
  </div>;
  return <div className="studio-inspector-buttonsample">
    <span className="studio-inspector-stage" aria-hidden="true" style={getBackgroundStyle(theme, { swatch: true })}>
      <span className="studio-inspector-samplebtn" style={getButtonInlineStyle(theme) as CSSProperties}>Sample link</span>
    </span>
    <span className="studio-inspector-caption"><strong>{buttonStyleName(theme)}</strong><small>{CORNER_NAMES[theme.buttonShape || 'rounded']} corners</small></span>
  </div>;
}

type HeaderKind = 'classic' | 'hero' | 'banner';

/** A schematic of the header and the arrangement, not a mockup of the page: bars stand in for text and cards. */
function coverHeight(headerLayout: HeaderKind): number {
  if (headerLayout === 'hero') return 26;
  return headerLayout === 'banner' ? 12 : 0;
}

function avatarLeft(profileLayout: ProfileLayout): number {
  if (profileLayout === 'card') return 14;
  return profileLayout === 'centered' ? 30 : 12;
}

/** Where the thumbnail puts the cover, avatar and first content bar for a header and an alignment. */
function thumbGeometry(headerLayout: HeaderKind, profileLayout: ProfileLayout): { cover: number; avatarR: number; avatarX: number; avatarY: number; lineY: number; top: number } {
  const cover = coverHeight(headerLayout);
  const avatarR = headerLayout === 'banner' ? 5 : 6;
  const avatarY = cover ? cover + (headerLayout === 'hero' ? 2 : 3) : 13;
  const lineY = avatarY + avatarR + 5;
  return { cover, avatarR, avatarX: avatarLeft(profileLayout), avatarY, lineY, top: Math.max(lineY + 14, 52) };
}

/** The name and handle bars beside the avatar: next to it on a card, under it otherwise (left aligned or centred). */
function thumbIdentity(profileLayout: ProfileLayout, avatarY: number, lineY: number): ReactElement {
  if (profileLayout === 'card') return <><rect x="24" y={avatarY - 4} width="20" height="2.8" rx="1.4" className="studio-thumb-ink" /><rect x="24" y={avatarY + 1} width="26" height="2" rx="1" className="studio-thumb-bar" /></>;
  const left = profileLayout !== 'centered';
  return <><rect x={left ? 22 : 19} y={lineY - 4} width="22" height="2.8" rx="1.4" className="studio-thumb-ink" /><rect x={left ? 22 : 15} y={lineY + 1} width="30" height="2" rx="1" className="studio-thumb-bar" /></>;
}

export function LayoutThumb({ headerLayout = 'classic', profileLayout = 'centered', contentLayout = 'stack', theme }: { readonly headerLayout?: HeaderKind; readonly profileLayout?: ProfileLayout; readonly contentLayout?: ContentLayout; readonly theme?: Pick<ThemeConfig, 'bgColor' | 'titleColor' | 'accentColor'> }): ReactElement {
  const card = profileLayout === 'card';
  const { cover, avatarR, avatarX, avatarY, lineY, top } = thumbGeometry(headerLayout, profileLayout);
  return <svg className="studio-inspector-thumb" viewBox="0 0 60 96" width="60" height="96" aria-hidden="true" focusable="false" style={theme ? thumbPalette(theme) : undefined} data-header={headerLayout} data-content={contentLayout}>
    <rect x="0.5" y="0.5" width="59" height="95" rx="7" className="studio-thumb-frame" />
    {cover > 0 && <path className="studio-thumb-cover" d={`M1 ${cover}V8a7 7 0 0 1 7-7h44a7 7 0 0 1 7 7V${cover}Z`} />}
    {card && <rect x="6" y={avatarY - avatarR - 3} width="48" height={avatarR * 2 + 6} rx="4" className="studio-thumb-card" />}
    <circle cx={avatarX} cy={avatarY} r={avatarR} className="studio-thumb-avatar" />
    {thumbIdentity(profileLayout, avatarY, lineY)}
    {contentBars(contentLayout, top)}
  </svg>;
}

function contentBars(layout: ContentLayout, top: number): ReactElement {
  switch (layout) {
    case 'grid': return <g className="studio-thumb-blocks">{[0, 1, 2, 3].map(index => <rect key={index} x={index % 2 ? 31 : 6} y={top + Math.floor(index / 2) * 16} width="23" height="13" rx="3" />)}</g>;
    case 'editorial': return <g className="studio-thumb-blocks"><rect x="6" y={top} width="48" height="16" rx="3" />{[0, 1, 2].map(index => <rect key={index} x="14" y={top + 21 + index * 8} width="40" height="5" rx="2" />)}</g>;
    case 'directory': return <g className="studio-thumb-blocks">{[0, 1, 2, 3, 4].map(index => <g key={index}><circle cx="8" cy={top + 2 + index * 8} r="1.6" /><rect x="13" y={top + index * 8} width="41" height="4" rx="2" /></g>)}</g>;
    case 'agenda': return <g className="studio-thumb-blocks">{[0, 1, 2].map(index => <g key={index}><circle cx="9" cy={top + 5 + index * 13} r="2.2" /><rect x="16" y={top + index * 13} width="38" height="10" rx="3" /></g>)}</g>;
    default: return <g className="studio-thumb-blocks">{[0, 1, 2].map(index => <rect key={index} x="6" y={top + index * 12} width="48" height="9" rx="3" />)}</g>;
  }
}

export function LayoutPreview({ theme, scope, archetypeId, avatarUrl }: { readonly theme: ThemeConfig; readonly scope: AppearanceScope; readonly archetypeId?: string; readonly avatarUrl?: string }): ReactElement {
  // A cover style with no cover image draws the plain header, so the picture and its caption say so.
  // The picture is dashed in the same case the chosen cover tile is (LayoutPickers): chosen, but nothing to show yet.
  const resolved = resolveHeader(theme, avatarUrl, archetypeId);
  const headerLayout = shownHeader(resolved);
  const inactive = resolved.header !== headerLayout;
  return <div className="studio-inspector-layoutpreview" data-inactive={inactive ? 'true' : undefined}>
    <LayoutThumb headerLayout={headerLayout} profileLayout={theme.profileLayout || 'centered'} contentLayout={theme.contentLayout || 'stack'} theme={theme} />
    <span className="studio-inspector-caption">
      <strong>{headerSummary(theme, scope, avatarUrl, archetypeId)}</strong>
      <small>{groupPreviewText('layout', theme, scope, archetypeId)}</small>
    </span>
  </div>;
}
