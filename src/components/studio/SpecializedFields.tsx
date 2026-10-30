import { ReactElement } from 'react';
import { BlockMetadata, ProfileBlock } from '@/lib/types';
import { Field, Select, TextArea } from './Fields';

interface Props { block: ProfileBlock; onChange: (updates: Partial<ProfileBlock>) => void; }

export function SpecializedFields({ block, onChange }: Props): ReactElement | null {
  const metadata = block.metadata || {};
  const update = (patch: Partial<BlockMetadata>): void => onChange({ metadata: { ...metadata, ...patch } });
  if (metadata.product && ['link', 'bento_card'].includes(block.type)) return null;
  if (block.type === 'bento_card') return <div className="studio-field-grid">
    <Field label="Price" value={metadata.price || ''} maxLength={300} onChange={price => update({ price })} hint="Optional. Shown as entered, such as $24 or Free." />
    <Field label="Label" value={metadata.badgeText || ''} maxLength={300} onChange={badgeText => update({ badgeText })} hint="Optional, such as New or Limited edition." />
  </div>;
  if (block.type === 'audio_track') return <div className="studio-field-grid">
    <Field label="Audio file URL" type="url" value={metadata.audioUrl || ''} placeholder="https://…/track.mp3" onChange={audioUrl => update({ audioUrl })} hint="Use a direct MP3, WAV or OGG file URL." />
    <Field label="Duration" value={metadata.duration || ''} placeholder="3:42" onChange={duration => update({ duration })} />
  </div>;
  if (block.type === 'tour_date') return <div className="studio-field-grid">
    <Field label="Event date" type="date" value={(metadata.date || '').slice(0, 10)} onChange={date => update({ date })} />
    <Select label="Ticket status" value={metadata.ticketStatus || 'on_sale'} options={[{ value: 'on_sale', label: 'On sale' }, { value: 'selling_fast', label: 'Selling fast' }, { value: 'sold_out', label: 'Sold out' }]} onChange={ticketStatus => update({ ticketStatus })} />
    <Field label="Venue" value={metadata.venue || ''} onChange={venue => update({ venue })} />
    <Field label="City" value={metadata.city || ''} onChange={city => update({ city })} />
  </div>;
  if (block.type === 'map_location') return <>
    <TextArea label="Street address" value={metadata.address || ''} onChange={address => update({ address })} />
    <Field label="Contact phone" type="tel" value={metadata.phone || ''} onChange={phone => update({ phone })} />
  </>;
  if (block.type === 'whatsapp_chat') return <>
    <Field label="WhatsApp phone" type="tel" value={metadata.phone || ''} placeholder="+919876543210" hint="Include your country code." onChange={phone => update({ phone })} />
    <TextArea label="Prefilled message" value={metadata.prefilledMessage || ''} onChange={prefilledMessage => update({ prefilledMessage })} />
  </>;
  if (block.type === 'media_embed') return <>
    <Select label="Provider" value={metadata.embedType || 'youtube'} options={[{ value: 'youtube', label: 'YouTube' }, { value: 'spotify', label: 'Spotify' }, { value: 'apple_music', label: 'Apple Music' }, { value: 'soundcloud', label: 'SoundCloud' }]} onChange={embedType => update({ embedType })} />
    <Field label="Media ID or embed path" value={metadata.embedId || ''} placeholder={metadata.embedType === 'spotify' ? 'track/…' : 'Video or media ID'} onChange={embedId => update({ embedId })} hint="Required for the embedded player. The destination URL adds an Open media link." />
  </>;
  if (block.type !== 'store_hours') return null;
  const hours = metadata.operatingHours || [];
  return <div className="studio-hours"><p className="studio-hint">Times use your profile timezone. Omit days when you are closed.</p>
    {hours.map((row, index) => <div className="studio-hours-row" key={index}>
      <Field label={`Days ${index + 1}`} value={row.days} placeholder="Mon – Fri" onChange={days => update({ operatingHours: hours.map((item, position) => position === index ? { ...item, days } : item) })} />
      <Field label="Opens" type="time" value={row.open} onChange={open => update({ operatingHours: hours.map((item, position) => position === index ? { ...item, open } : item) })} />
      <Field label="Closes" type="time" value={row.close} onChange={close => update({ operatingHours: hours.map((item, position) => position === index ? { ...item, close } : item) })} />
      <button type="button" aria-label={`Remove hours ${index + 1}`} onClick={() => update({ operatingHours: hours.filter((_, position) => position !== index) })}>Remove</button>
    </div>)}
    <button type="button" onClick={() => update({ operatingHours: [...hours, { days: '', open: '09:00', close: '17:00' }] })}>Add opening hours</button>
  </div>;
}
