import { ReactElement, useState } from 'react';
import type { BlockLayout } from '@/lib/blockTypes';
import { ProfileBlock } from '@/lib/types';
import { showsCardSize, supportsShape, type ShapeGate } from '@/lib/studio/blockShapes';
import { toLocalInput, toUtc } from '@/lib/studio/scheduling';
import { BlockLayoutStrip } from './BlockLayoutStrip';
import { Field, Select, TextArea, Toggle } from './Fields';
import { ImageUpload } from './ImageUpload';
import { SpecializedFields } from './SpecializedFields';
import { ProductFields, type ProductPendingChange } from './product/ProductFields';
import { productMetadata } from './product/productEditor';

export interface BlockShapeControls { gate: ShapeGate; onShape: (layout: BlockLayout) => void; onSwitchToStack?: () => void; }

export function BlockEditor({ block, timezone, onChange, shapes, commerceEnabled = false, profileId = '', onProductPendingChange, customLayout = false }: { block: ProfileBlock; timezone: string; onChange: (updates: Partial<ProfileBlock>) => void; shapes?: BlockShapeControls; commerceEnabled?: boolean; profileId?: string; onProductPendingChange?: ProductPendingChange; customLayout?: boolean }): ReactElement {
  const [scheduleError, setScheduleError] = useState('');
  const schedule = (key: 'scheduleStart' | 'scheduleEnd', value: string): void => {
    try {
      const timestamp = toUtc(value, timezone);
      const start = key === 'scheduleStart' ? timestamp : block.scheduleStart;
      const end = key === 'scheduleEnd' ? timestamp : block.scheduleEnd;
      if (start && end && start >= end) { setScheduleError('The end must be after the start.'); return; }
      setScheduleError(''); onChange({ [key]: timestamp });
    } catch (error) { setScheduleError(error instanceof Error ? error.message : 'Choose a valid schedule.'); }
  };
  const hasDestination = !['header_text', 'social_strip', 'store_hours', 'lead_capture'].includes(block.type);
  const strip = !customLayout && shapes && supportsShape(block) ? shapes : undefined;
  const product = ['link', 'bento_card'].includes(block.type) ? block.metadata?.product : undefined;
  const changeDestination = (destinationUrl: string): void => {
    const metadata = product && commerceEnabled ? productMetadata({ ...block, destinationUrl }, product) : undefined;
    onChange(metadata ? { destinationUrl, metadata } : { destinationUrl });
  };
  return <div className="studio-block-editor">
    {strip && <BlockLayoutStrip block={block} gate={strip.gate} onShape={strip.onShape} onSwitchToStack={strip.onSwitchToStack} />}
    <Field label={block.type === 'header_text' ? 'Heading' : 'Title'} value={block.title} maxLength={150} onChange={title => onChange({ title })} />
    {block.type !== 'social_strip' && <TextArea label={block.type === 'lead_capture' ? 'Signup message' : 'Description'} value={block.subtitle || ''} maxLength={300} onChange={subtitle => onChange({ subtitle })} />}
    {hasDestination && <Field label={block.type === 'tour_date' ? 'Ticket URL' : 'Destination URL'} type="url" value={block.destinationUrl || ''} maxLength={2048} placeholder="https://" onChange={changeDestination} />}
    <SpecializedFields block={block} onChange={onChange} />
    {product && commerceEnabled && <ProductFields key={`${profileId}:${block.id}`} block={block} profileId={profileId} onChange={onChange} onPendingChange={onProductPendingChange} />}
    {['link', 'bento_card', 'audio_track', 'media_embed', 'tour_date'].includes(block.type) && <ImageUpload label="Thumbnail" value={block.thumbnailUrl || ''} onChange={thumbnailUrl => onChange({ thumbnailUrl })} />}
    <div className="studio-inline"><Toggle label="Visible on your page" checked={block.isActive} onChange={isActive => onChange({ isActive })} />
      {['link', 'bento_card', 'audio_track', 'tour_date'].includes(block.type) && <Toggle label="Featured action" checked={Boolean(block.isSpotlight)} onChange={isSpotlight => onChange({ isSpotlight })} />}
    </div>
    {!customLayout && showsCardSize(block, strip?.gate) && <Select label="Card size" value={block.metadata?.colSpan === 2 ? 'featured' : 'compact'} options={[{ value: 'compact', label: 'Compact' }, { value: 'featured', label: 'Wide' }]} onChange={value => onChange({ metadata: { ...block.metadata, colSpan: value === 'featured' ? 2 : 1 } })} />}
    <details className="studio-disclosure"><summary>Schedule visibility</summary><p className="studio-hint">Times are shown in {timezone}. Stored in UTC.</p>
      <div className="studio-field-grid"><Field label="Show from" type="datetime-local" value={toLocalInput(block.scheduleStart, timezone)} onChange={value => schedule('scheduleStart', value)} />
        <Field label="Hide after" type="datetime-local" value={toLocalInput(block.scheduleEnd, timezone)} onChange={value => schedule('scheduleEnd', value)} /></div>
      {(block.scheduleStart || block.scheduleEnd) && <button type="button" onClick={() => { setScheduleError(''); onChange({ scheduleStart: undefined, scheduleEnd: undefined }); }}>Clear schedule</button>}
      {scheduleError && <p role="alert" className="studio-error">{scheduleError}</p>}
    </details>
  </div>;
}
