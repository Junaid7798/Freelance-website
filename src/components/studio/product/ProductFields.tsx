import { useEffect, useRef, useState, type ReactElement } from 'react';
import type { ProfileBlock } from '@/lib/blockTypes';
import type { ProductRelationship } from '@/lib/productTypes';
import { productRelationshipLabel } from '@/lib/commerce/disclosure';
import { isAmazonProductUrl } from '@/lib/commerce/affiliateHosts';
import { Select } from '../Fields';
import type { ImageBusyState } from '../ImageUpload';
import { ProductDetailFields } from './ProductDetailFields';
import { applyProductDetails, productDetailsDraft, productMetadata, type ProductDetailsChange } from './productEditor';
import './product-editor.css';

export type ProductPendingChange = (scope: string, pending: boolean) => void;
interface Props {
  block: ProfileBlock; profileId: string; onChange: (patch: Partial<ProfileBlock>) => void;
  onPendingChange?: ProductPendingChange;
}

export function ProductFields({ block, profileId, onChange, onPendingChange }: Props): ReactElement {
  const current = productDetailsDraft(block);
  const scope = `${profileId}:${block.id}`;
  const [editor, setEditor] = useState(() => ({ scope, draft: current, baseline: JSON.stringify(current), error: '' }));
  const [busySlots, setBusySlots] = useState<{ scope: string; slots: Record<number, boolean> }>({ scope, slots: {} });
  const active = editor.scope === scope ? editor : { scope, draft: current, baseline: JSON.stringify(current), error: '' };
  const callback = useRef(onPendingChange);
  const dirty = JSON.stringify(active.draft) !== active.baseline;
  const busy = busySlots.scope === scope && Object.values(busySlots.slots).some(Boolean);
  const pending = dirty || busy;
  if (editor.scope !== scope || !dirty && editor.baseline !== JSON.stringify(current)) setEditor({ scope, draft: current, baseline: JSON.stringify(current), error: '' });
  if (busySlots.scope !== scope) setBusySlots({ scope, slots: {} });
  useEffect(() => { callback.current = onPendingChange; }, [onPendingChange]);
  useEffect(() => { callback.current?.(scope, pending); }, [scope, pending]);
  useEffect(() => () => { callback.current?.(scope, false); }, [scope]);

  const changeDetails = (change: ProductDetailsChange): void => {
    setEditor(previous => previous.scope !== scope ? previous : { ...previous, draft: typeof change === 'function' ? change(previous.draft) : change, error: '' });
  };
  const reportBusy = (index: number, state: ImageBusyState): void => setBusySlots(previous => {
    const value = state !== 'idle';
    return previous.scope !== scope || Boolean(previous.slots[index]) === value ? previous : { scope, slots: { ...previous.slots, [index]: value } };
  });
  const discard = (): void => setEditor({ scope, draft: current, baseline: JSON.stringify(current), error: '' });
  const apply = (): void => {
    const result = applyProductDetails(block, active.draft);
    if (result.error) { setEditor(previous => ({ ...previous, error: result.error })); return; }
    const draft = productDetailsDraft({ ...block, metadata: result.metadata });
    setEditor({ scope, draft, baseline: JSON.stringify(draft), error: '' });
    onChange({ metadata: result.metadata });
  };
  const relationship = block.metadata?.product?.relationship ?? 'own';
  const label = productRelationshipLabel(relationship);
  const changeRelationship = (next: ProductRelationship): void => {
    onChange({ metadata: productMetadata(block, { ...block.metadata?.product, v: 1, relationship: next }) });
  };
  return <div className="studio-product-fields">
    <Select label="How do you earn from this link?" value={relationship} options={[
      { value: 'own', label: 'None' }, { value: 'affiliate', label: 'Affiliate commission' }, { value: 'sponsored', label: 'Paid or gifted (sponsored)' },
    ]} onChange={changeRelationship} />
    <p className="studio-product-label-preview">Label on your page: <strong>{label ?? 'No relationship label'}</strong></p>
    <p className="studio-hint">Choose the relationship accurately. You are responsible for clear disclosures under applicable rules, including FTC (US) and ASA/CAP (UK) guidance.</p>
    <details className="studio-disclosure studio-product-details"><summary>Optional product details</summary>
      <p className="studio-hint">Apply these details before saving or publishing. Closing this editor discards unapplied changes.</p>
      <ProductDetailFields draft={active.draft} scope={scope} busy={busy} showPriceDefault={!isAmazonProductUrl(block.destinationUrl ?? '')} onChange={changeDetails} onBusyChange={reportBusy} />
      {active.error && <p className="studio-error" role="alert">{active.error}</p>}
      <p className="studio-product-pending" role="status">{busy ? 'Finish the image upload before applying details.' : dirty ? 'Unapplied details — apply or discard before saving.' : 'Details are applied to your draft.'}</p>
      <div className="studio-product-actions"><button type="button" className="studio-primary" disabled={!dirty || busy} onClick={apply}>Apply details</button>
        <button type="button" disabled={!dirty || busy} onClick={discard}>Discard changes</button></div>
    </details>
  </div>;
}
