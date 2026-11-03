import type { ReactElement, ReactNode } from 'react';
import type { CreatorProfile, ThemeConfig } from '@/lib/types';
import { applyThemePreset, FONT_OPTIONS, THEME_PRESETS } from '@/lib/themePresets';
import { createBrandTheme } from '@/lib/brandTheme';
import { recommendedFontPairs, recommendedPalettes, matchesThemePatch, currentTemplate } from '@/lib/studio/quickStyle';
import type { AppearanceScope } from '@/lib/studio/appearanceScope';
import type { StyleGroupId } from '@/lib/studio/styleRegistry';
import { BackgroundControls } from './BackgroundControls';
import { RandomizeColors, type ColorTools } from './RandomizeColors';
import { ColorControls, HeaderControls, LinkControls, SocialControls, SpacingControls, TypographyControls } from './ThemeControls';
import { slot, type StyleVisible } from './StyleSlot';
import { ArrangementPicker, HeaderPickers } from './inspector/LayoutPickers';
import { PageLayoutControls } from './inspector/LayoutSliders';
import { thumbPalette } from './inspector/LayoutThumbs';
import { ColourFromOne } from './inspector/ColourFromOne';

interface SuggestionProps { theme: ThemeConfig; onChange: (patch: Partial<ThemeConfig>) => void }

/** Palettes that suit the current template. Only the colours change; images and the background type stay. */
export function PaletteSuggestions({ theme, onChange }: SuggestionProps): ReactElement {
  const palettes = recommendedPalettes(currentTemplate(theme).id ?? 'canvas', theme);
  return <div className="studio-style-suggestions">
    <p className="studio-hint">Three palettes to suit your template. Your images and background type stay as you set them.</p>
    <div className="studio-palette-options">{palettes.map(item => <button type="button" key={item.id} aria-pressed={matchesThemePatch(theme, item.patch)} onClick={() => onChange(item.patch)}>
      <span aria-hidden="true">{[item.patch.bgColor, item.patch.accentColor, item.patch.titleColor].map((color, index) => <i key={index} style={{ background: color }} />)}</span><strong>{item.name}</strong></button>)}</div>
  </div>;
}

/** Each specimen is set on the page's own background in its own text colour, so it shows how the pairing will look on this page. */
export function FontPairings({ theme, onChange }: SuggestionProps): ReactElement {
  const pairs = recommendedFontPairs(currentTemplate(theme).id ?? 'canvas', theme);
  return <div className="studio-font-pairs" style={thumbPalette(theme)}>{pairs.map(item => <button type="button" key={item.id} aria-pressed={matchesThemePatch(theme, item.patch)} onClick={() => onChange(item.patch)}>
    <span style={{ fontFamily: FONT_OPTIONS.find(font => font.id === item.patch.titleFontFamily)?.cssFamily }}>Your own point of view.</span>
    <small style={{ fontFamily: FONT_OPTIONS.find(font => font.id === item.patch.fontFamily)?.cssFamily }}>A little about you. A place for your work.</small><strong>{item.name}</strong></button>)}</div>;
}

/** Older presets replace the whole look, so they are an explicit way to start over rather than a style choice. */
export function StartOver({ theme, applyTheme }: { theme: ThemeConfig; applyTheme: (theme: ThemeConfig) => void }): ReactElement {
  return <div className="studio-style-start-over"><p className="studio-style-subhead">Replace the whole theme</p>
    <p className="studio-hint">These older themes replace your whole look, including header and layout choices. To change only colours or fonts, use Colour or Type instead. You can undo.</p>
    <div className="studio-theme-grid" data-style-id="start-over-themes">{THEME_PRESETS.map(preset => <button type="button" key={preset.id} aria-pressed={theme.themePresetId === preset.id} onClick={() => applyTheme(applyThemePreset(theme, preset))}>
      <span className="studio-theme-swatch" style={{ background: preset.preview.bg, color: preset.preview.text }}><span style={{ background: preset.preview.accent }} /><i /><i /></span><strong>{preset.name}</strong></button>)}</div>
    <div data-style-id="start-over-flought-light"><button type="button" onClick={() => applyTheme(createBrandTheme())}>Reset whole theme to Flought Light</button></div>
  </div>;
}

interface GroupBodyProps {
  layoutControls?: ReactNode;
  group: StyleGroupId; profile: CreatorProfile; scope: AppearanceScope; visible: StyleVisible;
  applyTheme: (theme: ThemeConfig) => void; beginAppearanceEdit: () => void; endAppearanceEdit: () => void;
  /** Randomize and lock state. Absent in tests and previews, where the colour fields then show no locks. */
  tools?: ColorTools; onOpenColors?: () => void;
}

/** The controls of one group. Each control component hides what `visible` does not allow. */
export function GroupBody({ group, profile, scope, visible, applyTheme, beginAppearanceEdit, endAppearanceEdit, tools, onOpenColors, layoutControls }: GroupBodyProps): ReactElement | null {
  const theme = profile.themeConfig;
  const onChange = (patch: Partial<ThemeConfig>): void => applyTheme({ ...theme, ...patch });
  const controls = { theme, onChange, beginAppearanceEdit, endAppearanceEdit, scope, visible };
  const colorControls = { ...controls, locks: tools?.locks, onToggleLock: tools?.onToggleLock };
  switch (group) {
    case 'colors': return <>{slot(visible, 'colors-suggestions', <PaletteSuggestions theme={theme} onChange={onChange} />)}{tools && slot(visible, 'colors-randomize', <RandomizeColors tools={tools} />)}{slot(visible, 'colors-from-one', <ColourFromOne theme={theme} applyTheme={applyTheme} />)}<ColorControls {...colorControls} /></>;
    case 'fonts': return <>{slot(visible, 'fonts-pairings', <FontPairings theme={theme} onChange={onChange} />)}<TypographyControls {...controls} /></>;
    case 'background': return <BackgroundControls theme={theme} onChange={onChange} beginAppearanceEdit={beginAppearanceEdit} endAppearanceEdit={endAppearanceEdit} visible={visible} linkButtons={scope.buttons} tools={tools} onOpenColors={onOpenColors} />;
    case 'header': return <>
      <HeaderPickers theme={theme} scope={scope} avatarUrl={profile.avatarUrl} archetypeId={profile.archetypeId} visible={visible} onChange={onChange} />
      <HeaderControls {...controls} visible={id => id !== 'header-style' && id !== 'header-alignment' && visible(id)} avatarUrl={profile.avatarUrl} archetypeId={profile.archetypeId} />
    </>;
    case 'layout': return <>{layoutControls}{!profile.pageLayout?.enabled && <>
      <ArrangementPicker theme={theme} visible={visible} onChange={onChange} applyTheme={applyTheme} />
      <PageLayoutControls theme={theme} scope={scope} visible={visible} onChange={onChange} beginAppearanceEdit={beginAppearanceEdit} endAppearanceEdit={endAppearanceEdit} />
    </>}</>;
    case 'effects': return <SpacingControls {...controls} planStatus={profile.planStatus} planGrant={profile.planGrant} />;
    case 'buttons': return <><LinkControls {...controls} /><SocialControls {...controls} /></>;
    case 'start-over': return scope.updated ? null : <StartOver theme={theme} applyTheme={applyTheme} />;
  }
}
