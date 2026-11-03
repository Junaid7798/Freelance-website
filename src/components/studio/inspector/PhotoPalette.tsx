import { useEffect, useState, type CSSProperties, type ReactElement } from 'react';
import type { ThemeConfig } from '@/lib/types';
import type { PaletteMode } from '@/lib/studio/accentPalette';
import { COLOUR_ROLES, roleColour, withRoleColour } from '@/lib/studio/colourRoles';
import { extractSwatches, paletteFromSwatches, paletteReadable, photoMode, type Swatch } from '@/lib/studio/paletteFromPixels';
import { readPhotoPixels } from '@/lib/studio/photoPixels';
import { focusStyleControl } from './reveal';

type Source = 'avatar' | 'cover';
const SOURCE_LABELS: Record<Source, string> = { avatar: 'Profile photo', cover: 'Cover image' };

type Reading = { state: 'idle' | 'loading' } | { state: 'error'; message: string } | { state: 'ready'; swatches: Swatch[] };

interface Props {
  theme: ThemeConfig;
  avatarUrl?: string;
  /** One call per apply, so Studio records one undo step. */
  applyTheme: (theme: ThemeConfig) => void;
  onNotice?: (message: string) => void;
  /** Runs when the page has no picture yet. Defaults to focusing the Cover image upload. */
  onAddPhoto?: () => void;
}

function addPhoto(): void {
  focusStyleControl('header-cover');
}

type Result = { url: string; value: Reading } | null;
type Chosen = { url: string; index: number; mode: PaletteMode | null } | null;
type RoleKey = (typeof COLOUR_ROLES)[number]['key'];
type Choice = { index?: number; mode?: PaletteMode };

/** The cover the page shows: its own picture, or for a cover header the background picture it falls back to. */
function coverUrlOf(theme: ThemeConfig): string {
  const fallback = theme.headerLayout === 'hero' || theme.headerLayout === 'banner' ? theme.bgImageUrl : '';
  return theme.coverImageUrl ?? fallback ?? '';
}

function chooseSource(chosen: Source | null, sources: readonly Source[]): Source | null {
  if (chosen && sources.includes(chosen)) return chosen;
  return sources.at(-1) ?? null;
}

function urlOfSource(source: Source | null, avatarUrl: string, coverUrl: string): string {
  if (source === 'avatar') return avatarUrl;
  if (source === 'cover') return coverUrl;
  return '';
}

function currentReading(open: boolean, url: string, result: Result): Reading {
  if (!open || !url) return { state: 'idle' };
  return result?.url === url ? result.value : { state: 'loading' };
}

function statusText(reading: Reading, source: Source | null): string {
  if (reading.state === 'loading') return 'Reading your picture...';
  if (reading.state === 'error') return reading.message;
  if (reading.state === 'ready') return `Main colours of your ${source ? SOURCE_LABELS[source].toLowerCase() : 'picture'}`;
  return '';
}

/** Reads the picture while the panel is open on it. Closing or switching pictures ignores a read that is still on its way. */
function usePhotoReading(open: boolean, url: string): { reading: Reading; clear: () => void } {
  // Results are tied to the picture they came from, so another picture never shows the previous one's colours.
  const [result, setResult] = useState<Result>(null);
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
  return { reading: currentReading(open, url, result), clear: () => setResult(null) };
}

type Generated = NonNullable<ReturnType<typeof paletteFromSwatches>>;

function PhotoSwatchList({ swatches, swatchIndex, onChoose }: Readonly<{ swatches: Swatch[]; swatchIndex: number; onChoose: (change: Choice) => void }>): ReactElement {
  return <ul className="studio-photo-swatches" aria-label="Colours from your picture">{swatches.map((swatch, index) => <li key={swatch.hex}>
    <button type="button" className="studio-colour-swatch" aria-label={`${swatch.hex}, ${Math.round(swatch.share * 100)}% of the picture`} aria-pressed={index === swatchIndex} title={swatch.hex}
      style={{ background: swatch.hex }} onClick={() => onChoose({ index })} />
  </li>)}</ul>;
}

function PhotoRoleButtons({ theme, picked, onApplySwatch }: Readonly<{ theme: ThemeConfig; picked: Swatch; onApplySwatch: (key: RoleKey, label: string) => void }>): ReactElement {
  return <div className="studio-photo-roles" role="group" aria-label={`Use ${picked.hex} for`}>
    <span className="studio-photo-roles-title"><i aria-hidden="true" style={{ background: picked.hex }} />Use this colour for:<small>{picked.hex}</small></span>
    {COLOUR_ROLES.map(role => {
      const now = roleColour(theme, role.key);
      return <button key={role.key} type="button" aria-pressed={now === picked.hex} title={now ? `${role.label} is ${now}` : `${role.label} follows your template`} onClick={() => onApplySwatch(role.key, role.label)}>
        <i aria-hidden="true" data-empty={now ? undefined : 'true'} style={now ? { background: now } : undefined} />{role.label}</button>;
    })}
  </div>;
}

interface WholePaletteProps { generated: Generated; pageMode: PaletteMode; readable: boolean; onChoose: (change: Choice) => void; onUsePalette: () => void }

function PhotoWholePalette({ generated, pageMode, readable, onChoose, onUsePalette }: Readonly<WholePaletteProps>): ReactElement {
  const { palette } = generated;
  return <div className="studio-photo-whole">
    <div className="studio-photo-preview" aria-hidden="true" style={{ '--bg': palette.bgColor, '--ink': palette.titleColor, '--muted': palette.bioColor, '--accent': palette.accentColor, '--btn': palette.buttonColor, '--btn-ink': palette.buttonTextColor } as CSSProperties}>
      <strong>Your name</strong><span>A line about you</span><i /><b>A link</b>
    </div>
    <div className="studio-photo-whole-actions">
      <div className="studio-photo-modes" role="group" aria-label="Page style">
        {(['light', 'dark'] as const).map(id => <button key={id} type="button" aria-pressed={pageMode === id} onClick={() => onChoose({ mode: id })}>{id === 'light' ? 'Light page' : 'Dark page'}</button>)}
      </div>
      <small className="studio-hint">{readable ? 'Text on this palette reads clearly (AA).' : 'Some text on this palette is below 4.5:1. Adjust it after applying.'}</small>
      <button type="button" className="studio-primary" onClick={onUsePalette}>Use this palette</button>
    </div>
  </div>;
}

interface ResultsProps extends WholePaletteProps {
  theme: ThemeConfig;
  swatches: Swatch[];
  swatchIndex: number;
  picked: Swatch;
  onApplySwatch: (key: RoleKey, label: string) => void;
}

function PhotoResults({ theme, swatches, swatchIndex, picked, generated, pageMode, readable, onChoose, onApplySwatch, onUsePalette }: Readonly<ResultsProps>): ReactElement {
  return <>
    <PhotoSwatchList swatches={swatches} swatchIndex={swatchIndex} onChoose={onChoose} />
    <PhotoRoleButtons theme={theme} picked={picked} onApplySwatch={onApplySwatch} />
    <PhotoWholePalette generated={generated} pageMode={pageMode} readable={readable} onChoose={onChoose} onUsePalette={onUsePalette} />
  </>;
}

/** Colours taken from the creator's own pictures: pick a photo, see its five main colours, use one or a whole readable palette. */
export function PhotoPalette({ theme = {}, avatarUrl = '', applyTheme = () => undefined, onNotice, onAddPhoto = addPhoto }: Readonly<Props>): ReactElement {
  const coverUrl = coverUrlOf(theme);
  const sources = (['avatar', 'cover'] as const).filter(id => Boolean(id === 'avatar' ? avatarUrl : coverUrl));
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<Source | null>(null);
  // Choices are tied to the picture they came from, like the colours read from it.
  const [pick, setPick] = useState<Chosen>(null);
  const source = chooseSource(chosen, sources);
  const url = urlOfSource(source, avatarUrl, coverUrl);
  const { reading, clear } = usePhotoReading(open, url);
  const here = pick?.url === url ? pick : null;

  const swatches = reading.state === 'ready' ? reading.swatches : [];
  const pageMode = here?.mode ?? photoMode(swatches);
  const generated = paletteFromSwatches(swatches, pageMode);
  const readable = generated ? paletteReadable(generated.palette) : false;
  const swatchIndex = here?.index ?? 0;
  const picked = swatches[swatchIndex] ?? swatches[0];
  const choose = (change: Choice): void => setPick({ url, index: change.index ?? here?.index ?? 0, mode: change.mode ?? here?.mode ?? null });
  // With no picture yet the button leads to the upload instead of opening an empty panel.
  const toggle = (): void => {
    if (!sources.length) { onAddPhoto(); return; }
    if (open) clear();
    setOpen(value => !value);
  };

  const usePalette = (): void => {
    if (!generated) return;
    applyTheme({ ...theme, ...generated.palette, bgFromBrand: undefined });
    onNotice?.('Palette from your photo applied. Undo is available.');
  };
  const applySwatch = (key: RoleKey, label: string): void => {
    if (!picked) return;
    applyTheme(withRoleColour(theme, key, picked.hex));
    onNotice?.(`${label} set to ${picked.hex}. Undo is available.`);
  };

  const hintId = 'studio-photo-palette-hint';
  return <div className="studio-photo-palette">
    <button type="button" className="studio-photo-toggle" aria-expanded={sources.length ? open : undefined} aria-controls={sources.length ? 'studio-photo-palette-panel' : undefined} aria-describedby={sources.length ? undefined : hintId}
      onClick={toggle}>Palette from photo</button>
    {!sources.length && <small id={hintId} className="studio-hint">Add a cover photo and its colours can become your palette.</small>}
    {open && sources.length > 0 && <div id="studio-photo-palette-panel" className="studio-photo-panel">
      {sources.length > 1 && <div className="studio-photo-sources" role="group" aria-label="Take colours from">
        {sources.map(id => <button key={id} type="button" aria-pressed={source === id} onClick={() => setChosen(id)}>{SOURCE_LABELS[id]}</button>)}
      </div>}
      <p className="studio-photo-status" role="status">{statusText(reading, source)}</p>
      {reading.state === 'error' && <button type="button" onClick={() => setOpen(false)}>Close</button>}
      {reading.state === 'ready' && generated && picked && <PhotoResults theme={theme} swatches={swatches} swatchIndex={swatchIndex} picked={picked} generated={generated}
        pageMode={pageMode} readable={readable} onChoose={choose} onApplySwatch={applySwatch} onUsePalette={usePalette} />}
    </div>}
  </div>;
}
