'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactElement } from 'react';
import { ArchetypeView } from '@/components/ArchetypeView';
import { creatorFontVariables } from '@/lib/fonts';
import { buildTemplatePreview } from '@/lib/templates/model';
import { getTemplateMetadata, templateStudioHref, type TemplateId } from '@/lib/templates/catalog';
import { recommendedFontPairs, recommendedPalettes } from '@/lib/studio/quickStyle';
import { validateTheme } from '@/lib/validation/theme';
import { dropRedundantCardLabels } from './cardLabels';
import { LandingIcon } from './LandingIcon';
import { PLAYGROUND_LOOKS } from './playgroundLooks';

const RENDER_WIDTH = 390;

/**
 * The real renderer, the real template previews and the same curated "Quick style" colours and type pairs Studio
 * offers, restyled live. Nothing here is a mockup: it is the page a visitor would start from.
 */
export function PlaygroundApp(): ReactElement {
  const [lookId, setLookId] = useState<TemplateId>(PLAYGROUND_LOOKS[0]);
  const [paletteIndex, setPaletteIndex] = useState(0);
  const [fontIndex, setFontIndex] = useState(0);
  const [scale, setScale] = useState(0.8);
  const screen = useRef<HTMLDivElement>(null);
  const palettes = useMemo(() => recommendedPalettes(lookId), [lookId]);
  const fonts = useMemo(() => recommendedFontPairs(lookId), [lookId]);
  const profile = useMemo(() => {
    const base = buildTemplatePreview(lookId);
    return { ...base, themeConfig: validateTheme({ ...base.themeConfig, ...palettes[paletteIndex].patch, ...fonts[fontIndex].patch }) };
  }, [lookId, paletteIndex, fontIndex, palettes, fonts]);
  useEffect(() => {
    const node = screen.current;
    if (!node) return;
    const measure = (): void => setScale(Math.min(1, node.clientWidth / RENDER_WIDTH));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  // The example cards are named by their visible text, so a label in the name matches what is on screen.
  useEffect(() => { if (screen.current) dropRedundantCardLabels(screen.current); }, [profile]);
  const choose = (id: TemplateId): void => { setLookId(id); setPaletteIndex(0); setFontIndex(0); scrollToTop(screen.current); };
  const metadata = getTemplateMetadata(lookId);
  const name = metadata?.name ?? 'Template';
  return <div className="pg-layout">
    <div className="pg-controls">
      <fieldset className="pg-group"><legend><span>01</span>Pick a look</legend>
        <div className="pg-looks">{PLAYGROUND_LOOKS.map(id => {
          const item = getTemplateMetadata(id);
          return <button type="button" key={id} aria-pressed={id === lookId} onClick={() => choose(id)}>
            <Image src={`/templates/${id}.webp`} alt="" width={39} height={65} unoptimized /><span>{item?.name ?? id}</span>
          </button>;
        })}</div>
      </fieldset>
      <fieldset className="pg-group"><legend><span>02</span>Choose colors</legend>
        <div className="pg-chips">{palettes.map((palette, index) => <button type="button" key={palette.id} aria-pressed={index === paletteIndex} onClick={() => setPaletteIndex(index)}>
          <i aria-hidden="true" style={{ background: palette.patch.bgColor }}><b style={{ background: palette.patch.accentColor }} /><b style={{ background: palette.patch.titleColor }} /></i><span>{palette.name}</span>
        </button>)}</div>
      </fieldset>
      <fieldset className="pg-group"><legend><span>03</span>Set the type</legend>
        <div className="pg-chips">{fonts.map((pair, index) => <button type="button" key={pair.id} aria-pressed={index === fontIndex} onClick={() => setFontIndex(index)}><span>{pair.name}</span></button>)}</div>
      </fieldset>
      <div className="pg-cta">
        <Link className="landing-button pg-use" href={templateStudioHref(lookId, { palette: palettes[paletteIndex].id, font: fonts[fontIndex].id })} prefetch={false}>Start with {name} <LandingIcon /></Link>
        <Link className="landing-text-link pg-all" href="/templates" prefetch={false}>See all 20 templates <LandingIcon /></Link>
      </div>
    </div>
    <div className="pg-device">
      <div className="pg-phone">
        <div className={`pg-screen creator-font-scope ${creatorFontVariables}`} ref={screen} tabIndex={0} role="region" aria-label={`${name} example page, live. Scroll to explore.`}>
          <div className="pg-render" style={{ zoom: scale, '--pg-zoom': scale, '--pg-bg': profile.themeConfig.bgColor } as CSSProperties}><ArchetypeView profile={profile} preview interactivePreview={false} /></div>
        </div>
      </div>
      <p className="pg-caption" aria-live="polite">{name}. Example page, made-up details.</p>
    </div>
  </div>;
}

/** Brings the new page back to its top so a different look always starts from its best part. */
function scrollToTop(element: HTMLElement | null): void { element?.scrollTo({ top: 0 }); }
