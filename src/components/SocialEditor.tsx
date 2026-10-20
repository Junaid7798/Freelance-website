'use client';

import { ReactElement, useEffect, useRef, useState } from 'react';
import { applySocialFocusTarget, socialFocusAfterRemove } from '@/lib/studio/socialEditorFocus';
import { ArrowDown } from '@phosphor-icons/react/dist/csr/ArrowDown';
import { ArrowUp } from '@phosphor-icons/react/dist/csr/ArrowUp';
import { Plus } from '@phosphor-icons/react/dist/csr/Plus';
import { Trash } from '@phosphor-icons/react/dist/csr/Trash';
import { SocialLink, SocialPlatform } from '@/lib/types';
import { isSafeUrl } from '@/lib/deepLinks';
import { platformFromUrl, SOCIAL_PLATFORMS, socialLabel } from '@/lib/socials';
import { reorder } from '@/lib/studio/model';
import { SocialIcon } from './SocialIcon';

interface Props { socials: SocialLink[]; onChange: (next: SocialLink[]) => void; profileId: string; socialsRevision: number; }
const MAX_SOCIALS = 25;

function nextRowId(): string {
  return typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `social-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function freshRowIds(count: number): string[] {
  return Array.from({ length: count }, () => nextRowId());
}

export function SocialEditor({ socials, onChange, profileId, socialsRevision }: Props): ReactElement {
  const [rowIds, setRowIds] = useState<string[]>(() => freshRowIds(socials.length));
  const [platform, setPlatform] = useState<SocialPlatform>('instagram');
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const rowUrlRefs = useRef<(HTMLInputElement | null)[]>([]);
  const addUrlRef = useRef<HTMLInputElement | null>(null);
  const focusFrameRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (focusFrameRef.current !== null) window.cancelAnimationFrame(focusFrameRef.current);
  }, []);

  useEffect(() => {
    const count = socials.length;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset stable keys when the profile or server revision changes
    setRowIds(freshRowIds(count));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- length is read when profileId/socialsRevision changes, not on each local edit
  }, [profileId, socialsRevision]);

  const update = (index: number, patch: Partial<SocialLink>): void => onChange(socials.map((social, position) => position === index ? { ...social, ...patch } : social));
  const scheduleRowFocus = (target: ReturnType<typeof socialFocusAfterRemove>): void => {
    if (focusFrameRef.current !== null) window.cancelAnimationFrame(focusFrameRef.current);
    focusFrameRef.current = window.requestAnimationFrame(() => {
      focusFrameRef.current = null;
      applySocialFocusTarget(target, rowUrlRefs.current, addUrlRef.current);
    });
  };
  const remove = (index: number): void => {
    const focusTarget = socialFocusAfterRemove(index, socials.length);
    setRowIds(previous => previous.filter((_, position) => position !== index));
    onChange(socials.filter((_, position) => position !== index));
    rowUrlRefs.current.splice(index, 1);
    rowUrlRefs.current.length = socials.length - 1;
    scheduleRowFocus(focusTarget);
  };
  const move = (index: number, delta: -1 | 1): void => {
    setRowIds(previous => reorder(previous, index, delta));
    onChange(reorder(socials, index, delta));
  };
  const add = (): void => {
    if (socials.length >= MAX_SOCIALS) { setError(`Use at most ${MAX_SOCIALS} social links.`); return; }
    const trimmed = url.trim();
    if (!trimmed) { setError('Enter a social URL before adding.'); return; }
    if (!isSafeUrl(trimmed)) { setError('Enter a complete http or https social URL.'); return; }
    setRowIds(previous => [...previous, nextRowId()]);
    onChange([...socials, { platform: platformFromUrl(trimmed) || platform, url: trimmed }]);
    setUrl(''); setError('');
  };
  return <div className="studio-social-editor">
    <ul className="studio-social-list">{socials.map((social, index) => <li key={rowIds[index] || `${index}-pending`}>
      <div className="studio-inline"><SocialIcon platform={social.platform} size={19} />
        <label className="studio-field"><span className="studio-sr-only">Platform for social {index + 1}</span><select value={social.platform} onChange={event => update(index, { platform: event.target.value as SocialPlatform })}>{SOCIAL_PLATFORMS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
        <div className="studio-social-actions"><button type="button" disabled={index === 0} aria-label={`Move ${socialLabel(social.platform)} up`} onClick={() => move(index, -1)}><ArrowUp size={16} /></button>
          <button type="button" disabled={index === socials.length - 1} aria-label={`Move ${socialLabel(social.platform)} down`} onClick={() => move(index, 1)}><ArrowDown size={16} /></button>
          <button type="button" aria-label={`Remove ${socialLabel(social.platform)}`} onClick={() => remove(index)}><Trash size={16} /></button></div>
      </div>
      <label className="studio-field"><span className="studio-sr-only">{socialLabel(social.platform)} URL</span><input type="url" ref={element => { rowUrlRefs.current[index] = element; rowUrlRefs.current.length = socials.length; }} value={social.url} onChange={event => update(index, { url: event.target.value })} /></label>
      {!isSafeUrl(social.url) && <small className="studio-error">Enter a complete http or https URL.</small>}
    </li>)}</ul>
    <div className="studio-social-add">
      <label className="studio-field"><span>Platform</span><select value={platform} onChange={event => setPlatform(event.target.value as SocialPlatform)}>{SOCIAL_PLATFORMS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
      <label className="studio-field"><span>Social URL</span><input type="url" ref={addUrlRef} value={url} placeholder="https://instagram.com/you" onChange={event => { setUrl(event.target.value); setError(''); const detected = platformFromUrl(event.target.value); if (detected) setPlatform(detected); }} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); add(); } }} /></label>
      <button type="button" disabled={socials.length >= MAX_SOCIALS} onClick={add}><Plus size={17} />Add social</button>
    </div>{error && <p role="alert" className="studio-error">{error}</p>}
  </div>;
}
