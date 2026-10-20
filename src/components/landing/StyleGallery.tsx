'use client';

import { useMemo, useRef, useState, type CSSProperties, type ReactElement } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight } from '@phosphor-icons/react/dist/csr/ArrowRight';
import { ArrowUpRight } from '@phosphor-icons/react/dist/csr/ArrowUpRight';
import { LANDING_EXAMPLES, type ExampleKey } from '@/lib/landing/catalog';
import { buildShowcaseProfile, GALLERY_THEMES, type GalleryPresetId } from '@/lib/landing/examples';
import { commitExampleDraft, type DraftResult } from '@/lib/landing/draft';
import { saveProfile } from '@/lib/profileDraftStorage';
import { GalleryPreview } from './GalleryPreview';
import './gallery.css';

export function StyleGallery(): ReactElement {
  const router = useRouter();
  const [selectedKey, setSelectedKey] = useState<ExampleKey>('stack');
  const [presetId, setPresetId] = useState<GalleryPresetId>('flought-light');
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [savedHref, setSavedHref] = useState('');
  const creatingDraft = useRef(false);
  const example = LANDING_EXAMPLES.find((item) => item.key === selectedKey) ?? LANDING_EXAMPLES[0];
  const index = LANDING_EXAMPLES.indexOf(example);
  const theme = GALLERY_THEMES.find((item) => item.id === presetId) ?? GALLERY_THEMES[0];
  const profile = useMemo(() => buildShowcaseProfile(selectedKey, presetId), [selectedKey, presetId]);
  const createDraft = (): void => {
    if (creatingDraft.current) return;
    creatingDraft.current = true;
    setCreating(true);
    setError('');
    const result: DraftResult = savedHref ? { success: true, href: savedHref } : commitExampleDraft(profile, saveProfile);
    if (result.success) {
      try { router.push(result.href); return; }
      catch {
        setSavedHref(result.href);
        setError('Your draft is saved. Open it below to continue in Studio.');
      }
    } else setError(result.error);
    creatingDraft.current = false;
    setCreating(false);
  };
  return (
    <section id="examples" className="gallery-scene" data-motion-scene="gallery" aria-labelledby="gallery-title">
      <div className="gallery-intro">
        <h2 id="gallery-title">One link.<br /><span>Entirely you.</span></h2>
        <p>A first impression with a point of view. Find a starting place that feels like you.</p>
      </div>
      <div className="gallery-stage" style={{ '--gallery-paper': example.color } as CSSProperties}>
        <div className="gallery-index" role="group" aria-label="Choose a profile layout">
          {LANDING_EXAMPLES.map((item, itemIndex) => <button key={item.key} type="button" className="gallery-index-button"
            aria-pressed={selectedKey === item.key} aria-controls="gallery-selected" onClick={() => { setSelectedKey(item.key); setError(''); setSavedHref(''); }}>
            <span className="gallery-number">0{itemIndex + 1}</span><span>{item.label}</span><ArrowUpRight size={22} className="gallery-index-arrow" aria-hidden="true" />
          </button>)}
          <p className="gallery-index-note">Four ways in.<br />Make any of them your own.</p>
        </div>
        <div className="gallery-display" id="gallery-selected">
          <div className="gallery-canvas-label"><span>{example.name}</span><span>0{index + 1} / 04</span></div>
          <GalleryPreview key={`${selectedKey}-${presetId}`} profile={profile} artwork={example.artwork} label={`${example.label}, ${theme.name}`} />
          <p className="gallery-demo-note">Illustrative example · Links and forms are inactive</p>
        </div>
        <div className="gallery-details">
          <h3>{example.heading}</h3>
          <p className="gallery-category">{example.category}</p>
          <p className="gallery-description">{example.description}</p>
          <fieldset className="gallery-themes">
            <legend>Make it feel like you</legend>
            <div className="gallery-swatch-row">{GALLERY_THEMES.map((item) => <label key={item.id} className="gallery-swatch" style={{ '--swatch-bg': item.background, '--swatch-ink': item.ink } as CSSProperties}>
              <input type="radio" name="gallery-theme" value={item.id} checked={presetId === item.id} onChange={() => { setPresetId(item.id); setError(''); setSavedHref(''); }} />
              <span aria-hidden="true">Aa</span><span className="gallery-sr-only">{item.name}</span>
            </label>)}</div>
            <p aria-live="polite">{theme.name}</p>
          </fieldset>
          <button type="button" className="gallery-use" onClick={createDraft} disabled={creating}>{creating ? 'Creating your draft…' : 'Use this example'}<ArrowUpRight size={18} aria-hidden="true" /></button>
          <Link className="gallery-blank" href="/studio?new=1&blank=1">Or start with a blank page <ArrowRight size={16} aria-hidden="true" /></Link>
          {error && <p className="gallery-error" role="alert">{error}</p>}
          {savedHref && <a href={savedHref} className="gallery-saved">Open your saved draft <ArrowRight size={16} aria-hidden="true" /></a>}
        </div>
      </div>
    </section>
  );
}
