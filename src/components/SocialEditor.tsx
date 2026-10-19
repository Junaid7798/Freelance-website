'use client';

import { ReactElement, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash } from '@phosphor-icons/react';
import { SocialLink, SocialPlatform } from '@/lib/types';
import { isSafeUrl } from '@/lib/deepLinks';
import { platformFromUrl, SOCIAL_PLATFORMS, socialLabel } from '@/lib/socials';
import { reorder } from '@/lib/studio/model';
import { SocialIcon } from './SocialIcon';

interface Props { socials: SocialLink[]; onChange: (next: SocialLink[]) => void; }
const MAX_SOCIALS = 25;

export function SocialEditor({ socials, onChange }: Props): ReactElement {
  const [platform, setPlatform] = useState<SocialPlatform>('instagram');
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const update = (index: number, patch: Partial<SocialLink>): void => onChange(socials.map((social, position) => position === index ? { ...social, ...patch } : social));
  const add = (): void => {
    if (socials.length >= MAX_SOCIALS) { setError(`Use at most ${MAX_SOCIALS} social links.`); return; }
    if (!isSafeUrl(url.trim())) { setError('Enter a complete http or https social URL.'); return; }
    onChange([...socials, { platform: platformFromUrl(url.trim()) || platform, url: url.trim() }]);
    setUrl(''); setError('');
  };
  return <div className="studio-social-editor">
    <ul className="studio-social-list">{socials.map((social, index) => <li key={index}>
      <div className="studio-inline"><SocialIcon platform={social.platform} size={19} />
        <label className="studio-field"><span className="studio-sr-only">Platform for social {index + 1}</span><select value={social.platform} onChange={event => update(index, { platform: event.target.value as SocialPlatform })}>{SOCIAL_PLATFORMS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
        <div className="studio-social-actions"><button type="button" disabled={index === 0} aria-label={`Move ${socialLabel(social.platform)} up`} onClick={() => onChange(reorder(socials, index, -1))}><ArrowUp size={16} /></button>
          <button type="button" disabled={index === socials.length - 1} aria-label={`Move ${socialLabel(social.platform)} down`} onClick={() => onChange(reorder(socials, index, 1))}><ArrowDown size={16} /></button>
          <button type="button" aria-label={`Remove ${socialLabel(social.platform)}`} onClick={() => onChange(socials.filter((_, position) => position !== index))}><Trash size={16} /></button></div>
      </div>
      <label className="studio-field"><span className="studio-sr-only">{socialLabel(social.platform)} URL</span><input type="url" value={social.url} onChange={event => update(index, { url: event.target.value })} /></label>
      {!isSafeUrl(social.url) && <small className="studio-error">Enter a complete http or https URL.</small>}
    </li>)}</ul>
    <div className="studio-social-add">
      <label className="studio-field"><span>Platform</span><select value={platform} onChange={event => setPlatform(event.target.value as SocialPlatform)}>{SOCIAL_PLATFORMS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
      <label className="studio-field"><span>Social URL</span><input type="url" value={url} placeholder="https://instagram.com/you" onChange={event => { setUrl(event.target.value); setError(''); const detected = platformFromUrl(event.target.value); if (detected) setPlatform(detected); }} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); add(); } }} /></label>
      <button type="button" disabled={socials.length >= MAX_SOCIALS} onClick={add}><Plus size={17} />Add social</button>
    </div>{error && <p role="alert" className="studio-error">{error}</p>}
  </div>;
}
