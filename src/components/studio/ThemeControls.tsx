import { useState, type ReactElement } from 'react';
import { ThemeConfig, type ArchetypeId } from '@/lib/types';
import { PRESENTATIONS } from '@/lib/themeTypes';
import { BUTTON_SHAPES, BUTTON_STYLES, FONT_OPTIONS, getButtonInlineStyle } from '@/lib/themePresets';
import { parseThemeColor, pickerHex } from '@/lib/studio/colorInput';
import type { AppearanceScope } from '@/lib/studio/appearanceScope';
import type { PlanStatus } from '@/lib/types';
import { hasPaidAddons } from '@/lib/planGrant';
import { Select, Toggle } from './Fields';
import { ImageUpload } from './ImageUpload';
import { LayoutControls } from './LayoutControls';

interface Gestures { beginAppearanceEdit?: () => void; endAppearanceEdit?: () => void }
interface Props extends Gestures { theme: ThemeConfig; onChange: (patch: Partial<ThemeConfig>) => void; scope?: AppearanceScope }

/** Pages on the older renderer honour every control. */
const FULL_SCOPE: AppearanceScope = { updated: false, motion: true, buttons: true, photo: true };

/**
 * Colour picker plus a typed colour. Typing is kept as a local draft and only saved once it is a complete,
 * valid colour, so a half-typed value never reaches the theme.
 */
export function ColorField({ label, value, fallback, onChange, beginAppearanceEdit, endAppearanceEdit }: { label: string; value?: string; fallback: string; onChange: (color: string) => void } & Gestures): ReactElement {
  const color = value || fallback;
  const swatch = pickerHex(color, fallback);
  const [draft, setDraft] = useState<{ text: string; from: string } | null>(null);
  const typing = draft && draft.from === color ? draft.text : null;
  const invalid = typing !== null && parseThemeColor(typing) === null;
  const errorId = `studio-color-${label.replace(/\s+/g, '-').toLowerCase()}-error`;
  return <label className="studio-field"><span>{label}</span><span className="studio-color-field">
    <input onFocus={beginAppearanceEdit} onBlur={endAppearanceEdit} aria-label={`${label} color picker`} type="color" value={swatch} onChange={event => { setDraft(null); onChange(event.target.value); }} />
    <input onFocus={beginAppearanceEdit} onBlur={() => { setDraft(null); endAppearanceEdit?.(); }} aria-label={`${label} color code`} value={typing ?? color} placeholder="#ffffff" maxLength={100} autoComplete="off" spellCheck={false}
      aria-invalid={invalid || undefined} aria-describedby={invalid ? errorId : undefined}
      onChange={event => { const text = event.target.value; setDraft({ text, from: color }); const parsed = parseThemeColor(text); if (parsed) onChange(parsed); }} />
  </span>{invalid && <small id={errorId} className="studio-error" role="alert">Use a color like #1a2b3c. Your last good color is kept.</small>}</label>;
}

export function HeaderControls({ theme, onChange, avatarUrl = '', archetypeId, scope = FULL_SCOPE, ...gesture }: Props & { avatarUrl?: string; archetypeId?: ArchetypeId }): ReactElement {
  const header = theme.headerLayout || (archetypeId === 'editorial' ? 'hero' : 'classic');
  const presentation = PRESENTATIONS.find(item => item === theme.presentation);
  const cover = theme.coverImageUrl ?? (header === 'hero' || header === 'banner' ? theme.bgImageUrl || (presentation ? '' : avatarUrl) : '');
  const updated = scope.updated;
  return <>
    <Select label={updated ? 'Cover photo' : 'Header style'} value={header}
      options={updated ? [{ value: 'classic', label: 'Hide cover photo' }, { value: 'hero', label: 'Show large cover photo' }, { value: 'banner', label: 'Show slim cover photo' }]
        : [{ value: 'classic', label: 'Avatar on top' }, { value: 'hero', label: 'Cover / hero' }, { value: 'banner', label: 'Banner' }]} onChange={headerLayout => onChange({ headerLayout })} />
    {updated && header !== 'classic' && !cover && <p className="studio-hint">Add a cover image below to show it.</p>}
    <div className="studio-cover-control"><ImageUpload label="Cover image" value={cover} onChange={coverImageUrl => onChange({ coverImageUrl, ...(coverImageUrl && header === 'classic' ? { headerLayout: 'hero' } : {}) })} /><p className="studio-hint">Your cover is separate from your page background.</p></div>
    <Select label="Alignment" value={theme.profileLayout || 'centered'} options={[{ value: 'centered', label: 'Centered' }, { value: 'left-aligned', label: 'Left aligned' }, { value: 'card', label: 'Profile card' }]} onChange={profileLayout => onChange({ profileLayout })} />
    {scope.photo ? <>
      <div className="studio-field-grid"><Select label="Photo shape" value={theme.avatarShape || 'circle'} options={[{ value: 'circle', label: 'Circle' }, { value: 'rounded', label: 'Rounded' }, { value: 'square', label: 'Square' }]} onChange={avatarShape => onChange({ avatarShape })} />
        <Select label="Photo size" value={theme.avatarSize || 'medium'} options={[{ value: 'small', label: 'Small' }, { value: 'medium', label: 'Medium' }, { value: 'large', label: 'Large' }]} onChange={avatarSize => onChange({ avatarSize })} /></div>
      <ColorField {...gesture} label="Photo border" value={theme.avatarBorderColor} fallback="#41454e" onChange={avatarBorderColor => onChange({ avatarBorderColor })} />
    </> : <p className="studio-hint">Add a profile photo in Content to choose its shape, size and border.</p>}
    <ImageUpload label="Logo" value={theme.logoUrl || ''} onChange={logoUrl => onChange({ logoUrl })} />
    <Toggle label="Show display name" checked={theme.showTitle !== false} onChange={showTitle => onChange({ showTitle })} />
    <Toggle label="Show bio" checked={theme.showBio !== false} onChange={showBio => onChange({ showBio })} />
    <Toggle label="Show verified badge when eligible" checked={theme.showVerifiedBadge !== false} onChange={showVerifiedBadge => onChange({ showVerifiedBadge })} />
  </>;
}

/** The core colours of the page, together: background, title, text and accent. */
export function ColorControls({ theme, onChange, scope = FULL_SCOPE, ...gesture }: Props): ReactElement {
  return <>
    <div className="studio-field-grid">
      <ColorField {...gesture} label="Background" value={theme.bgColor} fallback="#101114" onChange={bgColor => onChange({ bgColor, bgFromBrand: undefined })} />
      <ColorField {...gesture} label="Title" value={theme.titleColor} fallback="#f7f5f0" onChange={titleColor => onChange({ titleColor })} />
      <ColorField {...gesture} label="Text" value={theme.bioColor} fallback="#bdc0c7" onChange={bioColor => onChange({ bioColor })} />
      <ColorField {...gesture} label="Accent" value={theme.accentColor} fallback="#e9b86b" onChange={accentColor => onChange({ accentColor })} />
    </div>
    <p className="studio-hint">{scope.updated ? 'Accent colors the rules, numbers and highlights on your page.' : 'Accent colors highlights such as links and badges.'}</p>
  </>;
}

export function TypographyControls({ theme, onChange, scope = FULL_SCOPE }: Props): ReactElement {
  const options = FONT_OPTIONS.map(font => ({ value: font.id, label: `${font.name} · ${font.category}` }));
  return <>
    <Select label="Heading font" value={theme.titleFontFamily || theme.fontFamily || 'geist'} options={options} onChange={titleFontFamily => onChange({ titleFontFamily })} />
    <p className="studio-font-preview" style={{ fontFamily: FONT_OPTIONS.find(item => item.id === (theme.titleFontFamily || theme.fontFamily || 'geist'))?.cssFamily }}>Your name, your way.</p>
    <Select label="Body font" value={theme.fontFamily || 'geist'} options={options} onChange={fontFamily => onChange({ fontFamily })} />
    <p style={{ fontFamily: FONT_OPTIONS.find(item => item.id === (theme.fontFamily || 'geist'))?.cssFamily }}>A little about you. A place for everything you make.</p>
    <Select label={scope.updated ? 'Body text size' : 'Text size'} value={theme.textSize || 'medium'} options={[{ value: 'small', label: 'Small' }, { value: 'medium', label: 'Medium' }, { value: 'large', label: 'Large' }]} onChange={textSize => onChange({ textSize })} />
  </>;
}

export function LinkControls({ theme, onChange, scope = FULL_SCOPE, ...gesture }: Props): ReactElement {
  if (scope.updated && !scope.buttons) return <p className="studio-hint">Your template styles ordinary links itself. Button options appear here once you mark a link as featured or add a sign-up form.</p>;
  const featured = scope.updated;
  return <>
    {featured && <p className="studio-hint">These options style your featured link and sign-up buttons. Other links follow your template.</p>}
    <span className="studio-link-sample" style={getButtonInlineStyle(theme)} aria-hidden="true">{featured ? 'Featured link' : 'Sample link'}</span>
    <Select label={featured ? 'Button style' : 'Link style'} value={theme.buttonStyle || 'fill'} options={BUTTON_STYLES.map(item => ({ value: item.id, label: item.name }))} onChange={buttonStyle => onChange({ buttonStyle })} />
    <Select label={featured ? 'Button corners' : 'Corners'} value={theme.buttonShape || 'rounded'} options={BUTTON_SHAPES.map(item => ({ value: item.id, label: item.name }))} onChange={buttonShape => onChange({ buttonShape })} />
    <div className="studio-field-grid"><ColorField {...gesture} label={featured ? 'Button background' : 'Link background'} value={theme.buttonColor} fallback="#22252b" onChange={buttonColor => onChange({ buttonColor })} />
      <ColorField {...gesture} label={featured ? 'Button text' : 'Link text'} value={theme.buttonTextColor} fallback="#f7f5f0" onChange={buttonTextColor => onChange({ buttonTextColor })} />
      <ColorField {...gesture} label={featured ? 'Button border' : 'Link border'} value={theme.buttonBorderColor} fallback="#41454e" onChange={buttonBorderColor => onChange({ buttonBorderColor })} /></div>
  </>;
}

export function SocialControls({ theme, onChange, ...gesture }: Props): ReactElement {
  return <>
    <Select label="Icon style" value={theme.socialIconStyle || 'minimal'} options={[{ value: 'minimal', label: 'Minimal' }, { value: 'circle', label: 'Circle' }, { value: 'pill', label: 'Pill' }, { value: 'colored', label: 'Platform colors' }]} onChange={socialIconStyle => onChange({ socialIconStyle })} />
    <ColorField {...gesture} label="Icon color" value={theme.socialIconColor} fallback="#f7f5f0" onChange={socialIconColor => onChange({ socialIconColor })} />
    <Select label="Icon placement" value={theme.socialPosition || 'above'} options={[{ value: 'above', label: 'Above content' }, { value: 'below', label: 'Below content' }]} onChange={socialPosition => onChange({ socialPosition })} />
  </>;
}

export function SpacingControls({ theme, onChange, scope = FULL_SCOPE, planStatus = 'free', planGrant }: Props & { planStatus?: PlanStatus; planGrant?: string | null }): ReactElement {
  const canHideBadge = hasPaidAddons({ planStatus, planGrant });
  return <>
    <LayoutControls theme={theme} onChange={onChange} />
    {scope.motion && <>
      <Select label="Visual effect" value={theme.visualEffect || 'none'} options={[{ value: 'none', label: 'None' }, { value: 'sparkle', label: 'Sparkle' }, { value: 'gradient-shift', label: 'Gradient shift' }, { value: 'glow', label: 'Glow' }]} onChange={visualEffect => onChange({ visualEffect })} />
      <Toggle label="Animate page entrance" checked={theme.animateEntrance !== false} onChange={animateEntrance => onChange({ animateEntrance })} />
    </>}
    <Toggle label="Show Flought badge" checked={canHideBadge ? theme.badgeEnabled !== false : true} disabled={!canHideBadge} onChange={badgeEnabled => onChange({ badgeEnabled })} />
    {planGrant === 'trial' && <p className="studio-hint">The Flought name can stay hidden until this trial ends.</p>}
    {!canHideBadge && <p className="studio-hint">{planGrant === 'gift' ? 'A gift year keeps the Flought name on the page.' : 'Hiding the Flought name needs a paid subscription.'}</p>}
  </>;
}
