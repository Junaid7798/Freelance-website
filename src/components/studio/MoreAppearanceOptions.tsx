import { useEffect, useRef, useState, type ReactElement } from 'react';
import type { CreatorProfile, ThemeConfig } from '@/lib/types';
import { applyThemePreset, THEME_PRESETS } from '@/lib/themePresets';
import { createBrandTheme } from '@/lib/brandTheme';
import { resetThemeSection } from '@/lib/studio/themeReset';
import type { PreviewEditRequest } from '@/lib/studio/previewEditing';
import { BackgroundControls } from './BackgroundControls';
import { appearanceScope } from '@/lib/studio/appearanceScope';
import { ColorControls, HeaderControls, LinkControls, SocialControls, SpacingControls, TypographyControls } from './ThemeControls';

type OptionGroup = 'Colors & fonts' | 'Header' | 'Background' | 'Links & socials' | 'Layout & extras';
interface ExpandedOption { group: OptionGroup | null; requestId: number | null }
const GROUPS: readonly OptionGroup[] = ['Colors & fonts', 'Header', 'Background', 'Links & socials', 'Layout & extras'];
const GROUP_KEYS: Record<OptionGroup, (keyof ThemeConfig)[]> = {
  Header: ['headerLayout', 'profileLayout', 'avatarShape', 'avatarSize', 'avatarBorderColor', 'logoUrl', 'coverImageUrl', 'showTitle', 'showBio', 'showVerifiedBadge'],
  Background: ['bgStyle', 'bgColor', 'bgGradient', 'bgImageUrl', 'bgFromBrand', 'bgBlur', 'bgOverlayOpacity', 'bgPosition'],
  'Colors & fonts': ['bgColor', 'accentColor', 'titleColor', 'bioColor', 'fontFamily', 'titleFontFamily', 'textSize'],
  'Links & socials': ['buttonStyle', 'buttonShape', 'buttonColor', 'buttonTextColor', 'buttonBorderColor', 'socialIconStyle', 'socialIconColor', 'socialPosition'],
  'Layout & extras': ['density', 'contentWidth', 'contentLayout', 'visualEffect', 'animateEntrance', 'badgeEnabled'],
};

interface MoreAppearanceOptionsProps {
  profile: CreatorProfile; applyTheme: (theme: ThemeConfig) => void;
  beginAppearanceEdit: () => void; endAppearanceEdit: () => void; editRequest?: PreviewEditRequest | null;
}

export function MoreAppearanceOptions({ profile, applyTheme, beginAppearanceEdit, endAppearanceEdit, editRequest }: MoreAppearanceOptionsProps): ReactElement {
  const [expanded, setExpanded] = useState<ExpandedOption>({ group: null, requestId: null });
  const header = useRef<HTMLDivElement>(null);
  const theme = profile.themeConfig;
  const change = (patch: Partial<ThemeConfig>): void => applyTheme({ ...theme, ...patch });
  const scope = appearanceScope(theme, { blocks: profile.blocks, avatarUrl: profile.avatarUrl });
  const controls = { theme, onChange: change, beginAppearanceEdit, endAppearanceEdit, scope };
  const coverRequestId = editRequest?.profileId === profile.id && editRequest.target.kind === 'cover' ? editRequest.requestId : null;
  const group = coverRequestId !== null && expanded.requestId !== coverRequestId ? 'Header' : expanded.group;
  useEffect(() => {
    if (group !== 'Header' || editRequest?.profileId !== profile.id || editRequest.target.kind !== 'cover') return;
    header.current?.querySelector<HTMLButtonElement>('.studio-cover-control button')?.focus();
  }, [group, editRequest, profile.id]);

  return <div className="studio-more-options"><p className="studio-hint">Open just the details you want to adjust.</p>{GROUPS.map(item => <details key={item} open={group === item} className="studio-appearance-accordion">
    <summary onClick={event => { event.preventDefault(); setExpanded({ group: group === item ? null : item, requestId: coverRequestId }); }}>{item}</summary>
    <div className="studio-accordion-content" ref={item === 'Header' ? header : undefined}><div className="studio-section-heading"><h3>{item}</h3><button type="button" title="Restores this section's styling. Your uploaded pictures are kept." onClick={() => applyTheme(resetThemeSection(theme, GROUP_KEYS[item]))}>Reset section</button></div>
      {item === 'Colors & fonts' && <><ColorControls {...controls} /><TypographyControls {...controls} />{!scope.updated && <details className="studio-advanced"><summary>Replace the whole theme</summary><p className="studio-hint">These older presets replace your whole look, including header and layout choices. Use Quick style for a change to colors or fonts alone. You can undo.</p><div className="studio-theme-grid">{THEME_PRESETS.map(preset => <button type="button" key={preset.id} aria-pressed={theme.themePresetId === preset.id} onClick={() => applyTheme(applyThemePreset(theme, preset))}><span className="studio-theme-swatch" style={{ background: preset.preview.bg, color: preset.preview.text }}><span style={{ background: preset.preview.accent }} /><i /><i /></span><strong>{preset.name}</strong></button>)}</div><button type="button" onClick={() => applyTheme(createBrandTheme())}>Reset whole theme to Flought Light</button></details>}</>}
      {item === 'Header' && <HeaderControls {...controls} avatarUrl={profile.avatarUrl} archetypeId={profile.archetypeId} />}
      {item === 'Background' && <BackgroundControls {...controls} />}
      {item === 'Links & socials' && <><LinkControls {...controls} /><SocialControls {...controls} /></>}
      {item === 'Layout & extras' && <SpacingControls {...controls} planStatus={profile.planStatus} planGrant={profile.planGrant} />}
    </div>
  </details>)}</div>;
}
