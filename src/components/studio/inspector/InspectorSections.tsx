import type { ReactElement, ReactNode } from 'react';
import type { ThemeConfig } from '@/lib/types';
import type { AppearanceScope } from '@/lib/studio/appearanceScope';
import type { StyleGroupId } from '@/lib/studio/styleRegistry';
import { InspectorSection } from './InspectorSection';
import { BackgroundPreview, ButtonSample, ColourStrip, LayoutPreview, TypeSpecimen } from './InspectorVisuals';

/**
 * One small wrapper per section. Each is only a visual plus the existing controls of its registry group(s), so a later change
 * (a richer Colour or Layout body, say) replaces the wrapper's body without touching the shell, the nav or the search.
 */
export interface InspectorSectionProps {
  theme: ThemeConfig;
  scope: AppearanceScope;
  archetypeId?: string;
  /** The profile photo, which a cover style falls back to when no cover image is set. */
  avatarUrl?: string;
  /** One registry group's controls with their More options toggle, Reset and unavailable notes. A heading names it when the section holds several. */
  group: (id: StyleGroupId, heading?: string) => ReactNode;
  /** The template card and Quick style that open the Style section. */
  styleSlot?: ReactNode;
  /** The tappable role swatches that stand in for the strip at the head of Colour, and Palette from photo above its colour fields. */
  colourVisual?: ReactNode;
  colourSlot?: ReactNode;
  /** The Readability card, shown straight under the role row. */
  readabilitySlot?: ReactNode;
  /** Jumps to Colour and opens the Button role, for a template that styles its own links. */
  onOpenButtonColour?: () => void;
}

/** Each section takes only the props it reads; the panel hands every one the whole set. */
type SectionProps<K extends keyof InspectorSectionProps> = Readonly<Pick<InspectorSectionProps, K>>;

export function InspectorStyle({ group, styleSlot }: SectionProps<'group' | 'styleSlot'>): ReactElement {
  return <InspectorSection id="style" title="Style">
    {styleSlot}
    {group('effects', 'Effects & badge')}
    {group('start-over', 'Start over')}
  </InspectorSection>;
}

export function InspectorColour({ theme, group, colourVisual, colourSlot, readabilitySlot }: SectionProps<'theme' | 'group' | 'colourVisual' | 'colourSlot' | 'readabilitySlot'>): ReactElement {
  return <InspectorSection id="colour" title="Colour" visual={colourVisual ?? <ColourStrip theme={theme} />}>
    {readabilitySlot}
    {colourSlot}
    {group('colors')}
  </InspectorSection>;
}

export function InspectorType({ theme, group }: SectionProps<'theme' | 'group'>): ReactElement {
  return <InspectorSection id="type" title="Type" visual={<TypeSpecimen theme={theme} />}>
    {group('fonts')}
  </InspectorSection>;
}

export function InspectorBackground({ theme, group }: SectionProps<'theme' | 'group'>): ReactElement {
  return <InspectorSection id="background" title="Background" visual={<BackgroundPreview theme={theme} />}>
    {group('background')}
  </InspectorSection>;
}

export function InspectorLayout({ theme, scope, archetypeId, avatarUrl, group }: SectionProps<'theme' | 'scope' | 'archetypeId' | 'avatarUrl' | 'group'>): ReactElement {
  return <InspectorSection id="layout" title="Layout" visual={<LayoutPreview theme={theme} scope={scope} archetypeId={archetypeId} avatarUrl={avatarUrl} />}>
    {group('header', 'Header')}
    {group('layout', 'Page layout')}
  </InspectorSection>;
}

export function InspectorButtons({ theme, scope, group, onOpenButtonColour }: SectionProps<'theme' | 'scope' | 'group' | 'onOpenButtonColour'>): ReactElement {
  return <InspectorSection id="buttons" title="Links & icons" visual={<ButtonSample theme={theme} scope={scope} onOpenColour={onOpenButtonColour} />}>
    {group('buttons')}
  </InspectorSection>;
}
