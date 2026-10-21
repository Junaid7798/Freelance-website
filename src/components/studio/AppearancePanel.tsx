import { ReactElement, useState } from 'react';
import { CreatorProfile, ThemeConfig } from '@/lib/types';
import { applyThemePreset, THEME_PRESETS } from '@/lib/themePresets';
import { LAYOUTS } from '@/lib/studio/model';
import { createBrandTheme } from '@/lib/brandTheme';
import { resetThemeSection } from '@/lib/studio/themeReset';
import { themeContrastWarnings } from '@/lib/studio/contrast';
import { validateTheme } from '@/lib/validation/theme';
import { Section } from './Fields';
import { BackgroundControls } from './BackgroundControls';
import { HeaderControls, LinkControls, SocialControls, SpacingControls, TypographyControls } from './ThemeControls';

type Group = 'Layout' | 'Themes' | 'Header' | 'Background' | 'Typography' | 'Links' | 'Social icons' | 'Spacing & effects';
const GROUPS: Group[] = ['Layout', 'Themes', 'Header', 'Background', 'Typography', 'Links', 'Social icons', 'Spacing & effects'];
const GROUP_KEYS: Partial<Record<Group, (keyof ThemeConfig)[]>> = {
  Header: ['headerLayout', 'profileLayout', 'avatarShape', 'avatarSize', 'avatarBorderColor', 'logoUrl', 'showTitle', 'showBio', 'showVerifiedBadge'],
  Background: ['bgStyle', 'bgColor', 'bgGradient', 'bgImageUrl', 'bgFromBrand', 'bgBlur', 'bgOverlayOpacity', 'bgPosition'],
  Typography: ['fontFamily', 'titleFontFamily', 'titleColor', 'bioColor', 'textSize'],
  Links: ['buttonStyle', 'buttonShape', 'buttonColor', 'buttonTextColor', 'buttonBorderColor', 'accentColor'],
  'Social icons': ['socialIconStyle', 'socialIconColor', 'socialPosition'],
  'Spacing & effects': ['density', 'contentWidth', 'visualEffect', 'animateEntrance', 'badgeEnabled'],
};

export function AppearancePanel({ profile, onChange, applyTheme, canUndoTheme, undoTheme }: {
  profile: CreatorProfile; onChange: (profile: CreatorProfile) => void;
  applyTheme: (next: ThemeConfig) => void; canUndoTheme: boolean; undoTheme: () => void;
}): ReactElement {
  const [group, setGroup] = useState<Group>('Layout');
  const theme = profile.themeConfig;
  const change = (patch: Partial<ThemeConfig>): void => applyTheme({ ...theme, ...patch });
  const preset = THEME_PRESETS.find(item => item.id === theme.themePresetId);
  const presetConfig = preset ? validateTheme(preset.config) : {};
  const customized = !preset || Object.entries(theme).some(([key, value]) => key !== 'themePresetId' && value !== presetConfig[key as keyof ThemeConfig]);
  const reset = (): void => {
    const keys = GROUP_KEYS[group];
    if (!keys) return;
    applyTheme(resetThemeSection(theme, keys));
  };
  const warnings = themeContrastWarnings(theme);
  const controls = { theme, onChange: change };
  return <>
    <Section title="Appearance" description="Find a direction. Then make it your own." action={canUndoTheme && <button type="button" onClick={undoTheme}>Undo change</button>}>
      <nav className="studio-group-nav" aria-label="Appearance sections">{GROUPS.map(item => <button key={item} type="button" aria-pressed={group === item} onClick={() => setGroup(item)}>{item}</button>)}</nav>
      <div className="studio-focused-panel"><div className="studio-section-heading"><h3>{group}</h3>{GROUP_KEYS[group] && <button type="button" onClick={reset}>Reset section</button>}</div>
        {group === 'Layout' && <div className="studio-layout-grid">{LAYOUTS.map(layout => <button type="button" key={layout.id} aria-pressed={profile.archetypeId === layout.id} onClick={() => onChange({ ...profile, archetypeId: layout.id })}><span className={`studio-layout-drawing layout-${layout.id}`} aria-hidden="true"><i /><i /><i /></span><strong>{layout.label}</strong><span>{layout.description}</span></button>)}</div>}
        {group === 'Themes' && <><p className="studio-hint">{customized ? `Customized${preset ? ` from ${preset.name}` : ' · your colors, type and styles'}` : `Current theme: ${preset?.name}`}</p><div className="studio-theme-grid">{THEME_PRESETS.map(item => <button type="button" key={item.id} aria-pressed={theme.themePresetId === item.id} onClick={() => applyTheme(applyThemePreset(theme, item))}><span className="studio-theme-swatch" style={{ background: item.preview.bg, color: item.preview.text }}><span style={{ background: item.preview.accent }} /><i /><i /></span><strong>{item.name}</strong></button>)}</div><button type="button" onClick={() => applyTheme(createBrandTheme())}>Reset entire theme</button></>}
        {group === 'Header' && <HeaderControls {...controls} />}
        {group === 'Background' && <BackgroundControls {...controls} />}
        {group === 'Typography' && <TypographyControls {...controls} />}
        {group === 'Links' && <LinkControls {...controls} />}
        {group === 'Social icons' && <SocialControls {...controls} />}
        {group === 'Spacing & effects' && <SpacingControls {...controls} planStatus={profile.planStatus} planGrant={profile.planGrant} />}
      </div>
      {warnings.length > 0 && <div role="status" className="studio-warning">{warnings.map(warning => <p key={warning}>{warning}</p>)}</div>}
      {(theme.bgStyle === 'image' || theme.bgStyle === 'blur' || theme.bgStyle === 'gradient') && !warnings.some(item => item.includes('Check readability')) && <p className="studio-hint">Check text against every part of your background. An image overlay can improve readability.</p>}
    </Section>
  </>;
}
