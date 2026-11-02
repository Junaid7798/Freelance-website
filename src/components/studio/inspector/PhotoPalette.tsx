import { useEffect, useState, type CSSProperties, type ReactElement } from 'react';
import type { ThemeConfig } from '@/lib/types';
import type { PaletteMode } from '@/lib/studio/accentPalette';
import { COLOUR_ROLES, roleColour, withRoleColour } from '@/lib/studio/colourRoles';
import { extractSwatches, paletteFromSwatches, paletteReadable, photoMode, type Swatch } from '@/lib/studio/paletteFromPixels';
import { readPhotoPixels } from '@/lib/studio/photoPixels';

type Source = 'avatar' | 'cover';
const SOURCE_LABELS: Record<Source, string> = { avatar: 'Profile photo', cover: 'Cover image' };

type Reading = { state: 'idle' | 'loading' } | { state: 'error'; message: string } | { state: 'ready'; swatches: Swatch[] };

interface Props {
  theme: ThemeConfig;
  avatarUrl?: string;
  /** One call per apply, so Studio records one undo step. */
  applyTheme: (theme: ThemeConfig) => void;
  onNotice?: (message: string) => void;
}

/** Colours taken from the creator's own pictures: pick a photo, see its five main colours, use one or a whole readable palette. */
export function PhotoPalette({ theme = {}, avatarUrl = '', applyTheme = () => undefined, onNotice }: Props): ReactElement {
  // The cover the page shows: its own picture, or for a cover header the background picture it falls back to.
  const coverUrl = theme.coverImageUrl ?? (theme.headerLayout === 'hero' || theme.headerLayout === 'banner' ? theme.bgImageUrl : '') ?? '';
  const sources = (['avatar', 'cover'] as const).filter(id => Boolean(id === 'avatar' ? avatarUrl : coverUrl));
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<Source | null>(null);
  // Results and choices are tied to the picture they came from, so another picture never shows the previous one's colours.
  const [result, setResult] = useState<{ url: string; value: Reading } | null>(null);
  const [pick, setPick] = useState<{ url: string; index: number; mode: PaletteMode | null } | null>(null);
  const source: Source | null = chosen && sources.includes(chosen) ? chosen : sources[sources.length - 1] ?? null;
  const url = source === 'avatar' ? avatarUrl : source === 'cover' ? coverUrl : '';
  const reading: Reading = !open || !url ? { state: 'idle' } : result && result.url === url ? result.value : { state: 'loading' };
  const here = pick && pick.url === url ? pick : null;

  // Read the picture while the panel is open on it. Closing or switching pictures ignores a read that is still on its way.
  useEffect(() => {
    if (!open || !url) return;
    let current = true;
    void readPhotoPixels(url).then(read => {
      if (!current) return;
      if (!read.ok) { setResult({ url, value: { state: 'error', message: read.message } }); return; }
      const found = extractSwatches(read.data, 5);
      setResult({ url, value: found.length ? { state: 'ready', swatches: found } : { state: 'error', message: 'This picture is empty or fully transparent, so there are no colours to take.' } });
    });
    return () => { current = false; };
  }, [open, url]);

  const swatches = reading.state === 'ready' ? reading.swatches : [];
  const pageMode = here?.mode ?? photoMode(swatches);
  const generated = paletteFromSwatches(swatches, pageMode);
  const readable = generated ? paletteReadable(generated.palette) : false;
  const swatchIndex = here?.index ?? 0;
  const picked = swatches[swatchIndex] ?? swatches[0];
  const choose = (change: { index?: number; mode?: PaletteMode }): void => setPick({ url, index: change.index ?? here?.index ?? 0, mode: change.mode ?? here?.mode ?? null });
  const toggle = (): void => { if (open) setResult(null); setOpen(value => !value); };

  const usePalette = (): void => {
    if (!generated) return;
    applyTheme({ ...theme, ...generated.palette, bgFromBrand: undefined });
    onNotice?.('Palette from your photo applied. Undo is available.');
  };
  const applySwatch = (key: (typeof COLOUR_ROLES)[number]['key'], label: string): void => {
    if (!picked) return;
    applyTheme(withRoleColour(theme, key, picked.hex));
    onNotice?.(`${label} set to ${picked.hex}. Undo is available.`);
  };

  const hintId = 'studio-photo-palette-hint';
  return <div className="studio-photo-palette">
    <button type="button" className="studio-photo-toggle" aria-expanded={open} aria-controls="studio-photo-palette-panel" aria-describedby={sources.length ? undefined : hintId}
      disabled={!sources.length} onClick={toggle}>Palette from photo</button>
    {!sources.length && <small id={hintId} className="studio-hint">Add a profile photo or cover image first, then its colours can become your palette.</small>}
    {open && sources.length > 0 && <div id="studio-photo-palette-panel" className="studio-photo-panel">
      {sources.length > 1 && <div className="studio-photo-sources" role="group" aria-label="Take colours from">
        {sources.map(id => <button key={id} type="button" aria-pressed={source === id} onClick={() => setChosen(id)}>{SOURCE_LABELS[id]}</button>)}
      </div>}
      <p className="studio-photo-status" role="status">
        {reading.state === 'loading' ? 'Reading your picture...' : reading.state === 'error' ? reading.message : reading.state === 'ready' ? `Main colours of your ${source ? SOURCE_LABELS[source].toLowerCase() : 'picture'}` : ''}
      </p>
      {reading.state === 'error' && <button type="button" onClick={() => setOpen(false)}>Close</button>}
      {reading.state === 'ready' && generated && picked && <>
        <ul className="studio-photo-swatches" aria-label="Colours from your picture">{swatches.map((swatch, index) => <li key={swatch.hex}>
          <button type="button" className="studio-colour-swatch" aria-label={`${swatch.hex}, ${Math.round(swatch.share * 100)}% of the picture`} aria-pressed={index === swatchIndex} title={swatch.hex}
            style={{ background: swatch.hex }} onClick={() => choose({ index })} />
        </li>)}</ul>
        <div className="studio-photo-roles" role="group" aria-label={`Use ${picked.hex} for`}>
          <span className="studio-photo-roles-title"><i aria-hidden="true" style={{ background: picked.hex }} />Use this colour for:<small>{picked.hex}</small></span>
          {COLOUR_ROLES.map(role => {
            const now = roleColour(theme, role.key);
            return <button key={role.key} type="button" aria-pressed={now === picked.hex} title={now ? `${role.label} is ${now}` : `${role.label} follows your template`} onClick={() => applySwatch(role.key, role.label)}>
              <i aria-hidden="true" data-empty={now ? undefined : 'true'} style={now ? { background: now } : undefined} />{role.label}</button>;
          })}
        </div>
        <div className="studio-photo-whole">
          <div className="studio-photo-preview" aria-hidden="true" style={{ '--bg': generated.palette.bgColor, '--ink': generated.palette.titleColor, '--muted': generated.palette.bioColor, '--accent': generated.palette.accentColor, '--btn': generated.palette.buttonColor, '--btn-ink': generated.palette.buttonTextColor } as CSSProperties}>
            <strong>Your name</strong><span>A line about you</span><i /><b>A link</b>
          </div>
          <div className="studio-photo-whole-actions">
            <div className="studio-photo-modes" role="group" aria-label="Page style">
              {(['light', 'dark'] as const).map(id => <button key={id} type="button" aria-pressed={pageMode === id} onClick={() => choose({ mode: id })}>{id === 'light' ? 'Light page' : 'Dark page'}</button>)}
            </div>
            <small className="studio-hint">{readable ? 'Text on this palette reads clearly (AA).' : 'Some text on this palette is below 4.5:1. Adjust it after applying.'}</small>
            <button type="button" className="studio-primary" onClick={usePalette}>Use this palette</button>
          </div>
        </div>
      </>}
    </div>}
  </div>;
}
