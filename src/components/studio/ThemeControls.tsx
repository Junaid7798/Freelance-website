import { useState, type CSSProperties, type ReactElement } from 'react';
import { FontPicker } from './FontPicker';
import { ThemeConfig, type ArchetypeId } from '@/lib/types';
import { PRESENTATIONS } from '@/lib/themeTypes';
import { BUTTON_STYLES, getButtonInlineStyle } from '@/lib/themePresets';
import { parseThemeColor, pickerHex } from '@/lib/studio/colorInput';
import type { AppearanceScope } from '@/lib/studio/appearanceScope';
import type { PlanStatus } from '@/lib/types';
import { hasPaidAddons } from '@/lib/planGrant';
import type { RandomizeLocks, LockKey } from '@/lib/studio/randomizeColors';
import { backgroundSetByStyle } from '@/lib/studio/randomizeColors';
import { Select, Toggle } from './Fields';
import { ColorLock, type ColorLockState } from './ColorLock';
import { slot, styleShown, type StyleVisible } from './StyleSlot';
import { ImageUpload } from './ImageUpload';
import { LayoutControls } from './LayoutControls';
import { SegmentedChoice } from './inspector/SegmentedChoice';
import { CORNER_OPTIONS, ICON_PLACEMENT_OPTIONS, ICON_STYLE_OPTIONS } from './inspector/linkChoices';

interface Gestures { beginAppearanceEdit?: () => void; endAppearanceEdit?: () => void }
/** `visible` lets the Styles panel show only the controls of the open group and depth; absent shows them all. */
interface Props extends Gestures { theme: ThemeConfig; onChange: (patch: Partial<ThemeConfig>) => void; scope?: AppearanceScope; visible?: StyleVisible }
/** Lock state for Randomize. Absent means the colour fields show no lock toggles. */
export interface ColorLockProps { locks?: RandomizeLocks; onToggleLock?: (key: LockKey) => void }

/** Pages on the older renderer honour every control. */
const FULL_SCOPE: AppearanceScope = { updated: false, motion: true, buttons: true, photo: true, blockShapes: true };

/**
 * Colour picker plus a typed colour. Typing is kept as a local draft and only saved once it is a complete,
 * valid colour, so a half-typed value never reaches the theme.
 */
export function ColorField({ label, value, fallback, onChange, beginAppearanceEdit, endAppearanceEdit, lock }: { label: string; value?: string; fallback: string; onChange: (color: string) => void; lock?: ColorLockState } & Gestures): ReactElement {
  const color = value || fallback;
  // Shown in lowercase like every other hex in the Studio; what is saved is whatever the creator typed or picked.
  const shown = /^#[0-9a-f]{3,8}$/i.test(color) ? color.toLowerCase() : color;
  const swatch = pickerHex(color, fallback);
  const [draft, setDraft] = useState<{ text: string; from: string } | null>(null);
  const typing = draft && draft.from === color ? draft.text : null;
  const invalid = typing !== null && parseThemeColor(typing) === null;
  const errorId = `studio-color-${label.replace(/\s+/g, '-').toLowerCase()}-error`;
  const field = <label className="studio-field"><span>{label}</span><span className="studio-color-field">
    <input onFocus={beginAppearanceEdit} onBlur={endAppearanceEdit} aria-label={`${label} colour picker`} type="color" value={swatch} onChange={event => { setDraft(null); onChange(event.target.value); }} />
    <input onFocus={beginAppearanceEdit} onBlur={() => { setDraft(null); endAppearanceEdit?.(); }} aria-label={`${label} colour code`} value={typing ?? shown} placeholder="#ffffff" maxLength={100} autoComplete="off" spellCheck={false}
      aria-invalid={invalid || undefined} aria-describedby={invalid ? errorId : undefined}
      onChange={event => { const text = event.target.value; setDraft({ text, from: color }); const parsed = parseThemeColor(text); if (parsed) onChange(parsed); }} />
  </span>{invalid && <small id={errorId} className="studio-error" role="alert">Use a colour like #1a2b3c. Your last good colour is kept.</small>}</label>;
  return lock ? <div className="studio-color-lockable">{field}<ColorLock label={label} {...lock} /></div> : field;
}

export function HeaderControls({ theme, onChange, avatarUrl = '', archetypeId, scope = FULL_SCOPE, visible, ...gesture }: Props & { avatarUrl?: string; archetypeId?: ArchetypeId }): ReactElement {
  const header = theme.headerLayout || (archetypeId === 'editorial' ? 'hero' : 'classic');
  const presentation = PRESENTATIONS.find(item => item === theme.presentation);
  const cover = theme.coverImageUrl ?? (header === 'hero' || header === 'banner' ? theme.bgImageUrl || (presentation ? '' : avatarUrl) : '');
  const updated = scope.updated;
  return <>
    {slot(visible, 'header-style', <>
      <Select label={updated ? 'Cover photo' : 'Header style'} value={header}
        options={updated ? [{ value: 'classic', label: 'Hide cover photo' }, { value: 'hero', label: 'Show large cover photo' }, { value: 'banner', label: 'Show slim cover photo' }]
          : [{ value: 'classic', label: 'Avatar on top' }, { value: 'hero', label: 'Cover / hero' }, { value: 'banner', label: 'Banner' }]} onChange={headerLayout => onChange({ headerLayout })} />
      {updated && header !== 'classic' && !cover && <p className="studio-hint">Add a cover image below to show it.</p>}
    </>)}
    {slot(visible, 'header-cover', <div className="studio-cover-control"><ImageUpload label="Cover image" value={cover} onChange={coverImageUrl => onChange({ coverImageUrl, ...(coverImageUrl && header === 'classic' ? { headerLayout: 'hero' } : {}) })} /><p className="studio-hint">Your cover is separate from your page background.</p></div>)}
    {slot(visible, 'header-alignment', <Select label="Alignment" value={theme.profileLayout || 'centered'} options={[{ value: 'centered', label: 'Centered' }, { value: 'left-aligned', label: 'Left aligned' }, { value: 'card', label: 'Profile card' }]} onChange={profileLayout => onChange({ profileLayout })} />)}
    {scope.photo ? <>
      {(styleShown(visible, 'header-photo-shape') || styleShown(visible, 'header-photo-size')) && <div className="studio-field-grid">
        {slot(visible, 'header-photo-shape', <Select label="Photo shape" value={theme.avatarShape || 'circle'} options={[{ value: 'circle', label: 'Circle' }, { value: 'rounded', label: 'Rounded' }, { value: 'square', label: 'Square' }]} onChange={avatarShape => onChange({ avatarShape })} />)}
        {slot(visible, 'header-photo-size', <Select label="Photo size" value={theme.avatarSize || 'medium'} options={[{ value: 'small', label: 'Small' }, { value: 'medium', label: 'Medium' }, { value: 'large', label: 'Large' }]} onChange={avatarSize => onChange({ avatarSize })} />)}
      </div>}
      {slot(visible, 'header-photo-border', <ColorField {...gesture} label="Photo border" value={theme.avatarBorderColor} fallback="#41454e" onChange={avatarBorderColor => onChange({ avatarBorderColor })} />)}
    </> : !visible && <p className="studio-hint">Add a profile photo in Content to choose its shape, size and border.</p>}
    {slot(visible, 'header-logo', <ImageUpload label="Logo" value={theme.logoUrl || ''} onChange={logoUrl => onChange({ logoUrl })} />)}
    {slot(visible, 'header-show-name', <Toggle label="Show display name" checked={theme.showTitle !== false} onChange={showTitle => onChange({ showTitle })} />)}
    {slot(visible, 'header-show-bio', <Toggle label="Show bio" checked={theme.showBio !== false} onChange={showBio => onChange({ showBio })} />)}
    {slot(visible, 'header-show-verified', <Toggle label="Show verified badge when eligible" checked={theme.showVerifiedBadge !== false} onChange={showVerifiedBadge => onChange({ showVerifiedBadge })} />)}
  </>;
}

/** The core colours of the page, together: background, title, text and accent. */
export function ColorControls({ theme, onChange, scope = FULL_SCOPE, visible, locks, onToggleLock, ...gesture }: Props & ColorLockProps): ReactElement {
  const lockOf = (key: LockKey): ColorLockState | undefined => {
    if (!onToggleLock) return undefined;
    // An image, blur or gradient background is not generated, so Randomize keeps it and the lock shows as set.
    if (key === 'bgColor' && backgroundSetByStyle(theme)) return { locked: true, disabled: true, reason: 'Set by your background', onToggle: () => undefined };
    return { locked: Boolean(locks?.[key]), onToggle: () => onToggleLock(key) };
  };
  return <>
    <div className="studio-field-grid">
      {slot(visible, 'colors-background', <ColorField {...gesture} lock={lockOf('bgColor')} label="Background" value={theme.bgColor} fallback="#101114" onChange={bgColor => onChange({ bgColor, bgFromBrand: undefined })} />)}
      {slot(visible, 'colors-title', <ColorField {...gesture} lock={lockOf('titleColor')} label="Title" value={theme.titleColor} fallback="#f7f5f0" onChange={titleColor => onChange({ titleColor })} />)}
      {slot(visible, 'colors-text', <ColorField {...gesture} lock={lockOf('bioColor')} label="Text" value={theme.bioColor} fallback="#bdc0c7" onChange={bioColor => onChange({ bioColor })} />)}
      {slot(visible, 'colors-accent', <ColorField {...gesture} lock={lockOf('accentColor')} label="Accent" value={theme.accentColor} fallback="#e9b86b" onChange={accentColor => onChange({ accentColor })} />)}
    </div>
    <p className="studio-hint">{scope.updated ? 'Accent colours the rules, numbers and highlights on your page.' : 'Accent colours highlights such as links and badges.'}</p>
  </>;
}

export function TypographyControls({ theme, onChange, scope = FULL_SCOPE, visible }: Props): ReactElement {
  return <>
    {slot(visible, 'fonts-heading', <FontPicker label="Heading font" value={theme.titleFontFamily || theme.fontFamily || 'geist'} sample="Your name, your way." onChange={titleFontFamily => onChange({ titleFontFamily })} />)}
    {slot(visible, 'fonts-body', <FontPicker label="Body font" value={theme.fontFamily || 'geist'} sample="A little about you." onChange={fontFamily => onChange({ fontFamily })} />)}
    {slot(visible, 'fonts-size', <Select label={scope.updated ? 'Body text size' : 'Text size'} value={theme.textSize || 'medium'} options={[{ value: 'small', label: 'Small' }, { value: 'medium', label: 'Medium' }, { value: 'large', label: 'Large' }]} onChange={textSize => onChange({ textSize })} />)}
  </>;
}

/** An outline button has no fill, so its label would take the page's light button text onto the white tile and vanish: on this style the tile reads in the Studio's own ink. */
function tileStyle(theme: ThemeConfig, id: NonNullable<ThemeConfig['buttonStyle']>): CSSProperties {
  const style = getButtonInlineStyle({ ...theme, buttonStyle: id });
  return id === 'outline' ? { ...style, color: 'var(--studio-text)' } : style;
}

/** Every button style as a tile that previews itself on this page's colors. */
export function ButtonStyleTiles({ label, theme, featured, onChange }: { label: string; theme: ThemeConfig; featured: boolean; onChange: (patch: Partial<ThemeConfig>) => void }): ReactElement {
  const selected = theme.buttonStyle || 'fill';
  return <fieldset className="studio-button-choices"><legend>{label}</legend>
    {BUTTON_STYLES.map(item => <button type="button" key={item.id} aria-pressed={selected === item.id} onClick={() => onChange({ buttonStyle: item.id })}>
      <span style={tileStyle(theme, item.id)}>{featured ? 'Featured link' : 'Your next destination'}</span><strong>{item.name}</strong>
    </button>)}
  </fieldset>;
}

export function LinkControls({ theme, onChange, scope = FULL_SCOPE, visible, ...gesture }: Props): ReactElement | null {
  // Inside the Styles panel the unavailable-settings row already explains this, so the panel hides the controls and this note.
  if (scope.updated && !scope.buttons) return visible ? null : <p className="studio-hint">Your template styles ordinary links itself. Button options appear here once you mark a link as featured or add a sign-up form.</p>;
  const featured = scope.updated;
  const colors = ['buttons-background', 'buttons-text', 'buttons-border'].some(id => styleShown(visible, id));
  return <>
    {featured && styleShown(visible, 'buttons-style') && <p className="studio-hint">These options style your featured link and sign-up buttons. Other links follow your template.</p>}
    {slot(visible, 'buttons-style', <ButtonStyleTiles label={featured ? 'Button style' : 'Link style'} theme={theme} featured={featured} onChange={onChange} />)}
    {slot(visible, 'buttons-corners', <SegmentedChoice label={featured ? 'Button corners' : 'Corners'} value={theme.buttonShape || 'rounded'} options={CORNER_OPTIONS} onChange={buttonShape => onChange({ buttonShape })} />)}
    {colors && <div className="studio-field-grid">
      {slot(visible, 'buttons-background', <ColorField {...gesture} label={featured ? 'Button background' : 'Link background'} value={theme.buttonColor} fallback="#22252b" onChange={buttonColor => onChange({ buttonColor })} />)}
      {slot(visible, 'buttons-text', <ColorField {...gesture} label={featured ? 'Button text' : 'Link text'} value={theme.buttonTextColor} fallback="#f7f5f0" onChange={buttonTextColor => onChange({ buttonTextColor })} />)}
      {slot(visible, 'buttons-border', <ColorField {...gesture} label={featured ? 'Button border' : 'Link border'} value={theme.buttonBorderColor} fallback="#41454e" onChange={buttonBorderColor => onChange({ buttonBorderColor })} />)}
    </div>}
  </>;
}

export function SocialControls({ theme, onChange, visible, ...gesture }: Props): ReactElement {
  return <>
    {slot(visible, 'buttons-icon-style', <SegmentedChoice label="Icon style" value={theme.socialIconStyle || 'minimal'} options={ICON_STYLE_OPTIONS} onChange={socialIconStyle => onChange({ socialIconStyle })} />)}
    {slot(visible, 'buttons-icon-color', <ColorField {...gesture} label="Icon colour" value={theme.socialIconColor} fallback="#f7f5f0" onChange={socialIconColor => onChange({ socialIconColor })} />)}
    {slot(visible, 'buttons-icon-placement', <SegmentedChoice label="Icon placement" value={theme.socialPosition || 'above'} options={ICON_PLACEMENT_OPTIONS} onChange={socialPosition => onChange({ socialPosition })} />)}
  </>;
}

export function SpacingControls({ theme, onChange, scope = FULL_SCOPE, planStatus = 'free', planGrant, visible }: Props & { planStatus?: PlanStatus; planGrant?: string | null }): ReactElement {
  const canHideBadge = hasPaidAddons({ planStatus, planGrant });
  return <>
    <LayoutControls theme={theme} onChange={onChange} visible={visible} />
    {scope.motion && <>
      {slot(visible, 'effects-visual', <Select label="Visual effect" value={theme.visualEffect || 'none'} options={[{ value: 'none', label: 'None' }, { value: 'sparkle', label: 'Sparkle' }, { value: 'gradient-shift', label: 'Gradient shift' }, { value: 'glow', label: 'Glow' }]} onChange={visualEffect => onChange({ visualEffect })} />)}
      {slot(visible, 'effects-entrance', <Toggle label="Animate page entrance" checked={theme.animateEntrance !== false} onChange={animateEntrance => onChange({ animateEntrance })} />)}
    </>}
    {slot(visible, 'effects-badge', <>
      <Toggle label="Show Flought badge" checked={canHideBadge ? theme.badgeEnabled !== false : true} disabled={!canHideBadge} onChange={badgeEnabled => onChange({ badgeEnabled })} />
      {planGrant === 'trial' && <p className="studio-hint">The Flought name can stay hidden until this trial ends.</p>}
      {!canHideBadge && <p className="studio-hint">{planGrant === 'gift' ? 'A gift year keeps the Flought name on the page.' : 'Hiding the Flought name needs a paid subscription.'}</p>}
    </>)}
  </>;
}
