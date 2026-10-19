import { ReactElement, useState } from 'react';
import { ArrowCounterClockwise } from '@phosphor-icons/react';
import { CreatorProfile, ThemeConfig } from '@/lib/types';
import { applyThemePreset, THEME_PRESETS } from '@/lib/themePresets';
import { LAYOUTS } from '@/lib/studio/model';
import { createBrandTheme, FLOUGHT_LIGHT_THEME } from '@/lib/brandTheme';
import { resetThemeSection } from '@/lib/studio/themeReset';
import { contrastWarning } from '@/lib/studio/contrast';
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

export function AppearancePanel({ profile, onChange }: { profile: CreatorProfile; onChange: (profile: CreatorProfile) => void }): ReactElement {
  const [group, setGroup] = useState<Group>('Layout');
  const [previous, setPrevious] = useState<ThemeConfig | null>(null);
  const theme = profile.themeConfig;
  const apply = (next: ThemeConfig): void => { setPrevious(theme); onChange({ ...profile, themeConfig: next }); };
  const change = (patch: Partial<ThemeConfig>): void => apply({ ...theme, ...patch });
  const preset = THEME_PRESETS.find(item => item.id === theme.themePresetId);
  const presetConfig = preset ? validateTheme(preset.config) : {};
  const customized = !preset || Object.entries(theme).some(([key, value]) => key !== 'themePresetId' && value !== presetConfig[key as keyof ThemeConfig]);
  const reset = (): void => {
    const keys = GROUP_KEYS[group];
    if (!keys) return;
    apply(resetThemeSection(theme, keys));
  };
  const background = theme.bgColor || FLOUGHT_LIGHT_THEME.bgColor || '#FAFAF6';
  const pageWarning = theme.bgStyle === 'solid' || !theme.bgStyle ? contrastWarning(theme.bioColor || '#62665E', background, 'Bio text') : null;
  const titleWarning = theme.bgStyle === 'solid' || !theme.bgStyle ? contrastWarning(theme.titleColor || '#20251F', background, 'Title') : null;
  const buttonWarning = contrastWarning(theme.buttonTextColor || '#20251F', theme.buttonStyle === 'outline' ? background : theme.buttonColor || '#FFFFFF', 'Link text');
  const controls = { theme, onChange: change };
  return <>
    <Section title="Appearance" description="Find a direction. Then make it your own." action={previous && <button type="button" onClick={() => { const next = previous; setPrevious(theme); onChange({ ...profile, themeConfig: next }); }}><ArrowCounterClockwise size={16} />Undo change</button>}>
      <nav className="studio-group-nav" aria-label="Appearance sections">{GROUPS.map(item => <button key={item} type="button" aria-pressed={group === item} onClick={() => setGroup(item)}>{item}</button>)}</nav>
      <div className="studio-focused-panel"><div className="studio-section-heading"><h3>{group}</h3>{GROUP_KEYS[group] && <button type="button" onClick={reset}>Reset section</button>}</div>
        {group === 'Layout' && <div className="studio-layout-grid">{LAYOUTS.map(layout => <button type="button" key={layout.id} aria-pressed={profile.archetypeId === layout.id} onClick={() => onChange({ ...profile, archetypeId: layout.id })}><span className={`studio-layout-drawing layout-${layout.id}`} aria-hidden="true"><i /><i /><i /></span><strong>{layout.label}</strong><span>{layout.description}</span></button>)}</div>}
        {group === 'Themes' && <><p className="studio-hint">{customized ? `Customized${preset ? ` from ${preset.name}` : ' · your colors, type and styles'}` : `Current theme: ${preset?.name}`}</p><div className="studio-theme-grid">{THEME_PRESETS.map(item => <button type="button" key={item.id} aria-pressed={theme.themePresetId === item.id} onClick={() => apply(applyThemePreset(theme, item))}><span className="studio-theme-swatch" style={{ background: item.preview.bg, color: item.preview.text }}><span style={{ background: item.preview.accent }} /><i /><i /></span><strong>{item.name}</strong></button>)}</div><button type="button" onClick={() => apply(createBrandTheme())}>Reset entire theme</button></>}
        {group === 'Header' && <HeaderControls {...controls} />}
        {group === 'Background' && <BackgroundControls {...controls} />}
        {group === 'Typography' && <TypographyControls {...controls} />}
        {group === 'Links' && <LinkControls {...controls} />}
        {group === 'Social icons' && <SocialControls {...controls} />}
        {group === 'Spacing & effects' && <SpacingControls {...controls} />}
      </div>
      {(pageWarning || titleWarning || buttonWarning) && <div role="status" className="studio-warning">{[titleWarning, pageWarning, buttonWarning].filter(Boolean).map(warning => <p key={warning}>{warning}</p>)}</div>}
      {(theme.bgStyle === 'image' || theme.bgStyle === 'blur' || theme.bgStyle === 'gradient') && <p className="studio-hint">Check text against every part of your background. An image overlay can improve readability.</p>}
    </Section>
  </>;
}
