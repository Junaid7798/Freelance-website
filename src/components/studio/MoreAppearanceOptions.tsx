import { useEffect, useRef, useState, type ReactElement } from 'react';
import type { CreatorProfile, ThemeConfig } from '@/lib/types';
import { applyThemePreset, THEME_PRESETS } from '@/lib/themePresets';
import { createBrandTheme } from '@/lib/brandTheme';
import { resetThemeSection } from '@/lib/studio/themeReset';
import type { PreviewEditRequest } from '@/lib/studio/previewEditing';
import { BackgroundControls } from './BackgroundControls';
import { HeaderControls, LinkControls, SocialControls, SpacingControls, TypographyControls } from './ThemeControls';
import { Toggle } from './Fields';
import { getVisualDesignMetadata } from '@/lib/visualDesigns/registry';

type OptionGroup = 'Colors & fonts' | 'Header' | 'Background' | 'Links & socials' | 'Spacing & motion';
interface ExpandedOption { group: OptionGroup | null; requestId: number | null }
const GROUPS: readonly OptionGroup[] = ['Colors & fonts', 'Header', 'Background', 'Links & socials', 'Spacing & motion'];
const GROUP_KEYS: Record<OptionGroup, (keyof ThemeConfig)[]> = {
  Header: ['headerLayout', 'profileLayout', 'avatarShape', 'avatarSize', 'avatarBorderColor', 'logoUrl', 'coverImageUrl', 'showTitle', 'showBio', 'showVerifiedBadge'],
  Background: ['bgStyle', 'bgColor', 'bgGradient', 'bgImageUrl', 'bgFromBrand', 'bgBlur', 'bgOverlayOpacity', 'bgPosition'],
  'Colors & fonts': ['fontFamily', 'titleFontFamily', 'titleColor', 'bioColor', 'textSize'],
  'Links & socials': ['buttonStyle', 'buttonShape', 'buttonColor', 'buttonTextColor', 'buttonBorderColor', 'accentColor', 'socialIconStyle', 'socialIconColor', 'socialPosition'],
  'Spacing & motion': ['density', 'contentWidth', 'contentLayout', 'visualEffect', 'animateEntrance', 'badgeEnabled'],
};

interface MoreAppearanceOptionsProps {
  profile: CreatorProfile; applyTheme: (theme: ThemeConfig) => void;
  beginAppearanceEdit: () => void; endAppearanceEdit: () => void; editRequest?: PreviewEditRequest | null;
}

export function MoreAppearanceOptions({ profile, applyTheme, beginAppearanceEdit, endAppearanceEdit, editRequest }: MoreAppearanceOptionsProps): ReactElement {
  const [expanded, setExpanded] = useState<ExpandedOption>({ group: null, requestId: null });
  const header = useRef<HTMLDivElement>(null);
  const theme = profile.themeConfig;
  const resetRequest = useRef(0);
  const currentProfile = useRef({ profile, applyTheme });
  useEffect(() => { currentProfile.current = { profile, applyTheme }; }, [profile, applyTheme]);
  useEffect(() => () => { resetRequest.current++; }, []);
  const [resetNotice, setResetNotice] = useState('');
  const visualDesign = getVisualDesignMetadata(theme.designRevision);
  const change = (patch: Partial<ThemeConfig>): void => { resetRequest.current++; applyTheme({ ...theme, ...patch }); };
  const resetSection = async (keys: (keyof ThemeConfig)[]): Promise<void> => {
    setResetNotice('');
    if (!theme.designRevision) { applyTheme(resetThemeSection(theme, keys)); return; }
    if (!visualDesign) { setResetNotice('This saved visual style is unavailable. Reset the whole theme or choose another style.'); return; }
    const request = ++resetRequest.current;
    const snapshot = theme;
    const profileSnapshot = profile;
    const applyThemeSnapshot = applyTheme;
    try {
      const reset = await (await import('@/lib/visualDesigns/resetSection')).resetVisualDesignSection(theme, keys);
      if (request !== resetRequest.current || currentProfile.current.profile !== profileSnapshot || currentProfile.current.applyTheme !== applyThemeSnapshot || currentProfile.current.profile.themeConfig !== snapshot) return;
      if (reset) applyTheme(reset);
      else setResetNotice('This saved visual style is unavailable. Reset the whole theme or choose another style.');
    } catch { if (request === resetRequest.current && currentProfile.current.profile === profileSnapshot && currentProfile.current.applyTheme === applyThemeSnapshot && currentProfile.current.profile.themeConfig === snapshot) setResetNotice('The visual style could not be reset. Please try again.'); }
  };
  const controls = { theme, onChange: change, beginAppearanceEdit, endAppearanceEdit };
  const coverRequestId = editRequest?.profileId === profile.id && editRequest.target.kind === 'cover' ? editRequest.requestId : null;
  const group = coverRequestId !== null && expanded.requestId !== coverRequestId ? 'Header' : expanded.group;
  useEffect(() => {
    if (group !== 'Header' || editRequest?.profileId !== profile.id || editRequest.target.kind !== 'cover') return;
    header.current?.querySelector<HTMLButtonElement>('.studio-cover-control button')?.focus();
  }, [group, editRequest, profile.id]);

  return <div className="studio-more-options"><p className="studio-hint">Open just the details you want to adjust.</p>{theme.designRevision && !visualDesign && <p className="studio-notice" role="status">This saved visual style is no longer available. You can replace it with a ready style or reset the whole theme.</p>}{resetNotice && <p className="studio-notice" role="status">{resetNotice}</p>}{GROUPS.map(item => <details key={item} open={group === item} className="studio-appearance-accordion">
    <summary onClick={event => { event.preventDefault(); setExpanded({ group: group === item ? null : item, requestId: coverRequestId }); }}>{item}</summary>
    <div className="studio-accordion-content" ref={item === 'Header' ? header : undefined}><div className="studio-section-heading"><h3>{item}</h3><button type="button" onClick={() => void resetSection(GROUP_KEYS[item])}>Reset section</button></div>
      {item === 'Colors & fonts' && <><TypographyControls {...controls} /><details className="studio-advanced"><summary>Replace the whole theme</summary><p className="studio-hint">These legacy presets replace your full appearance. Use Quick style for a change to colors or fonts alone.</p><div className="studio-theme-grid">{THEME_PRESETS.map(preset => <button type="button" key={preset.id} aria-pressed={theme.themePresetId === preset.id} onClick={() => { resetRequest.current++; applyTheme(applyThemePreset(theme, preset)); }}><span className="studio-theme-swatch" style={{ background: preset.preview.bg, color: preset.preview.text }}><span style={{ background: preset.preview.accent }} /><i /><i /></span><strong>{preset.name}</strong></button>)}</div><button type="button" onClick={() => { resetRequest.current++; applyTheme(createBrandTheme()); }}>Reset whole theme to Flought Light</button></details></>}
      {item === 'Header' && <HeaderControls {...controls} avatarUrl={profile.avatarUrl} archetypeId={profile.archetypeId} />}
      {item === 'Background' && <BackgroundControls {...controls} />}
      {item === 'Links & socials' && <><LinkControls {...controls} /><SocialControls {...controls} /></>}
      {item === 'Spacing & motion' && <><SpacingControls {...controls} planStatus={profile.planStatus} planGrant={profile.planGrant} /><Toggle label="Reduce visual effects" checked={theme.reduceEffects === true} onChange={reduceEffects => change({ reduceEffects })} /></>}
    </div>
  </details>)}</div>;
}
