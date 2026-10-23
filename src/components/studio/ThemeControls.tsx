import { ReactElement } from 'react';
import { ThemeConfig, type ArchetypeId } from '@/lib/types';
import { PRESENTATIONS } from '@/lib/themeTypes';
import { BUTTON_SHAPES, BUTTON_STYLES, FONT_OPTIONS, getButtonInlineStyle } from '@/lib/themePresets';
import { pickerHex } from '@/lib/studio/colorInput';
import type { PlanStatus } from '@/lib/types';
import { hasPaidAddons } from '@/lib/planGrant';
import { Select, Toggle } from './Fields';
import { ImageUpload } from './ImageUpload';

interface Gestures { beginAppearanceEdit?: () => void; endAppearanceEdit?: () => void }
interface Props extends Gestures { theme: ThemeConfig; onChange: (patch: Partial<ThemeConfig>) => void; }

export function ColorField({ label, value, fallback, onChange, beginAppearanceEdit, endAppearanceEdit }: { label: string; value?: string; fallback: string; onChange: (color: string) => void } & Gestures): ReactElement {
  const color = value || fallback;
  const swatch = pickerHex(color, fallback);
  return <label className="studio-field"><span>{label}</span><span className="studio-color-field"><input onFocus={beginAppearanceEdit} onBlur={endAppearanceEdit} aria-label={`${label} color picker`} type="color" value={swatch} onChange={event => onChange(event.target.value)} /><input onFocus={beginAppearanceEdit} onBlur={endAppearanceEdit} aria-label={`${label} CSS color`} value={color} onChange={event => onChange(event.target.value)} placeholder="#ffffff" /></span></label>;
}

export function HeaderControls({ theme, onChange, avatarUrl = '', archetypeId, ...gesture }: Props & { avatarUrl?: string; archetypeId?: ArchetypeId }): ReactElement {
  const header = theme.headerLayout || (archetypeId === 'editorial' ? 'hero' : 'classic');
  const presentation = PRESENTATIONS.find(item => item === theme.presentation);
  const cover = theme.coverImageUrl ?? (header === 'hero' || header === 'banner' ? theme.bgImageUrl || (presentation ? '' : avatarUrl) : '');
  return <>
    <Select label="Header composition" value={header} options={[{ value: 'classic', label: 'Classic avatar' }, { value: 'hero', label: 'Cover / hero' }, { value: 'banner', label: 'Banner' }]} onChange={headerLayout => onChange({ headerLayout })} />
    <div className="studio-cover-control"><ImageUpload label="Cover image" value={cover} onChange={coverImageUrl => onChange({ coverImageUrl, ...(coverImageUrl && header === 'classic' ? { headerLayout: 'hero' } : {}) })} /><p className="studio-hint">Your cover is separate from your page background.</p></div>
    <Select label="Alignment" value={theme.profileLayout || 'centered'} options={[{ value: 'centered', label: 'Centered' }, { value: 'left-aligned', label: 'Left aligned' }, { value: 'card', label: 'Profile card' }]} onChange={profileLayout => onChange({ profileLayout })} />
    <div className="studio-field-grid"><Select label="Avatar shape" value={theme.avatarShape || 'circle'} options={[{ value: 'circle', label: 'Circle' }, { value: 'rounded', label: 'Rounded' }, { value: 'square', label: 'Square' }]} onChange={avatarShape => onChange({ avatarShape })} />
      <Select label="Avatar size" value={theme.avatarSize || 'medium'} options={[{ value: 'small', label: 'Small' }, { value: 'medium', label: 'Medium' }, { value: 'large', label: 'Large' }]} onChange={avatarSize => onChange({ avatarSize })} /></div>
    <ColorField {...gesture} label="Avatar border" value={theme.avatarBorderColor} fallback="#41454e" onChange={avatarBorderColor => onChange({ avatarBorderColor })} />
    <ImageUpload label="Logo" value={theme.logoUrl || ''} onChange={logoUrl => onChange({ logoUrl })} />
    <Toggle label="Show display name" checked={theme.showTitle !== false} onChange={showTitle => onChange({ showTitle })} />
    <Toggle label="Show bio" checked={theme.showBio !== false} onChange={showBio => onChange({ showBio })} />
    <Toggle label="Show verified badge when eligible" checked={theme.showVerifiedBadge !== false} onChange={showVerifiedBadge => onChange({ showVerifiedBadge })} />
  </>;
}

export function TypographyControls({ theme, onChange, ...gesture }: Props): ReactElement {
  const options = FONT_OPTIONS.map(font => ({ value: font.id, label: `${font.name} · ${font.category}` }));
  return <>
    <Select label="Heading font" value={theme.titleFontFamily || theme.fontFamily || 'geist'} options={options} onChange={titleFontFamily => onChange({ titleFontFamily })} />
    <p className="studio-font-preview" style={{ fontFamily: FONT_OPTIONS.find(item => item.id === (theme.titleFontFamily || theme.fontFamily || 'geist'))?.cssFamily }}>Your name, your way.</p>
    <Select label="Body font" value={theme.fontFamily || 'geist'} options={options} onChange={fontFamily => onChange({ fontFamily })} />
    <p style={{ fontFamily: FONT_OPTIONS.find(item => item.id === (theme.fontFamily || 'geist'))?.cssFamily }}>A little about you. A place for everything you make.</p>
    <Select label="Text size" value={theme.textSize || 'medium'} options={[{ value: 'small', label: 'Small' }, { value: 'medium', label: 'Medium' }, { value: 'large', label: 'Large' }]} onChange={textSize => onChange({ textSize })} />
    <div className="studio-field-grid"><ColorField {...gesture} label="Title color" value={theme.titleColor} fallback="#f7f5f0" onChange={titleColor => onChange({ titleColor })} />
      <ColorField {...gesture} label="Bio color" value={theme.bioColor} fallback="#bdc0c7" onChange={bioColor => onChange({ bioColor })} /></div>
  </>;
}

export function LinkControls({ theme, onChange, ...gesture }: Props): ReactElement {
  return <>
    <span className="studio-link-sample" style={getButtonInlineStyle(theme)} aria-hidden="true">Sample link</span>
    <Select label="Link style" value={theme.buttonStyle || 'fill'} options={BUTTON_STYLES.map(item => ({ value: item.id, label: item.name }))} onChange={buttonStyle => onChange({ buttonStyle })} />
    <Select label="Corners" value={theme.buttonShape || 'rounded'} options={BUTTON_SHAPES.map(item => ({ value: item.id, label: item.name }))} onChange={buttonShape => onChange({ buttonShape })} />
    <div className="studio-field-grid"><ColorField {...gesture} label="Link background" value={theme.buttonColor} fallback="#22252b" onChange={buttonColor => onChange({ buttonColor })} />
      <ColorField {...gesture} label="Link text" value={theme.buttonTextColor} fallback="#f7f5f0" onChange={buttonTextColor => onChange({ buttonTextColor })} />
      <ColorField {...gesture} label="Link border" value={theme.buttonBorderColor} fallback="#41454e" onChange={buttonBorderColor => onChange({ buttonBorderColor })} />
      <ColorField {...gesture} label="Accent" value={theme.accentColor} fallback="#e9b86b" onChange={accentColor => onChange({ accentColor })} /></div>
  </>;
}

export function SocialControls({ theme, onChange, ...gesture }: Props): ReactElement {
  return <>
    <Select label="Icon style" value={theme.socialIconStyle || 'minimal'} options={[{ value: 'minimal', label: 'Minimal' }, { value: 'circle', label: 'Circle' }, { value: 'pill', label: 'Pill' }, { value: 'colored', label: 'Platform colors' }]} onChange={socialIconStyle => onChange({ socialIconStyle })} />
    <ColorField {...gesture} label="Icon color" value={theme.socialIconColor} fallback="#f7f5f0" onChange={socialIconColor => onChange({ socialIconColor })} />
    <Select label="Icon placement" value={theme.socialPosition || 'above'} options={[{ value: 'above', label: 'Above content' }, { value: 'below', label: 'Below content' }]} onChange={socialPosition => onChange({ socialPosition })} />
  </>;
}

export function SpacingControls({ theme, onChange, planStatus = 'free', planGrant }: Props & { planStatus?: PlanStatus; planGrant?: string | null }): ReactElement {
  const canHideBadge = hasPaidAddons({ planStatus, planGrant });
  return <>
    <Select label="Content spacing" value={theme.density || 'comfortable'} options={[{ value: 'compact', label: 'Compact' }, { value: 'comfortable', label: 'Comfortable' }]} onChange={density => onChange({ density })} />
    <Select label="Content width" value={theme.contentWidth || 'comfortable'} options={[{ value: 'compact', label: 'Narrow' }, { value: 'comfortable', label: 'Comfortable' }, { value: 'wide', label: 'Wide' }]} onChange={contentWidth => onChange({ contentWidth })} />
    <Select label="Visual effect" value={theme.visualEffect || 'none'} options={[{ value: 'none', label: 'None' }, { value: 'sparkle', label: 'Sparkle' }, { value: 'gradient-shift', label: 'Gradient shift' }, { value: 'glow', label: 'Glow' }]} onChange={visualEffect => onChange({ visualEffect })} />
    <Toggle label="Animate page entrance" checked={theme.animateEntrance !== false} onChange={animateEntrance => onChange({ animateEntrance })} />
    <Toggle label="Show Flought badge" checked={canHideBadge ? theme.badgeEnabled !== false : true} disabled={!canHideBadge} onChange={badgeEnabled => onChange({ badgeEnabled })} />
    {planGrant === 'trial' && <p className="studio-hint">The Flought name can stay hidden until this trial ends.</p>}
    {!canHideBadge && <p className="studio-hint">{planGrant === 'gift' ? 'A gift year keeps the Flought name on the page.' : 'Hiding the Flought name needs a paid subscription.'}</p>}
  </>;
}
