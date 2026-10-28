import type { ReactElement } from 'react';
import { CURRENCIES } from '@/lib/productTypes';
import { Field, Select, Toggle } from '../Fields';
import type { ImageBusyState } from '../ImageUpload';
import { ProductGalleryFields } from './ProductGalleryFields';
import type { ProductDetailsDraft, ProductDetailsChange } from './productEditor';

interface Props {
  draft: ProductDetailsDraft; scope: string; busy: boolean; showPriceDefault: boolean;
  onChange: (change: ProductDetailsChange) => void;
  onBusyChange: (index: number, state: ImageBusyState) => void;
}

export function ProductDetailFields({ draft, scope, busy, showPriceDefault, onChange, onBusyChange }: Props): ReactElement {
  const update = (patch: Partial<ProductDetailsDraft>): void => onChange(previous => ({ ...previous, ...patch }));
  return <div className="studio-product-detail-fields">
    <div className="studio-product-price-grid">
      <Field label="Price amount" value={draft.amount} inputMode="decimal" placeholder="0.00" onChange={amount => update({ amount })} />
      <Select label="Currency" value={draft.currency} options={CURRENCIES.map(value => ({ value, label: value }))} onChange={currency => update({ currency })} />
    </div>
    <Field label="Was price" value={draft.compareAmount} inputMode="decimal" hint="Optional. Must be higher than the price, in the same currency." onChange={compareAmount => update({ compareAmount })} />
    <Toggle label="Show price on your page" checked={draft.showPrice ?? showPriceDefault} onChange={showPrice => update({ showPrice })} />
    <Select label="Availability" value={draft.availability} options={[
      { value: '', label: 'Not specified' }, { value: 'in_stock', label: 'In stock' }, { value: 'low', label: 'Low stock' },
      { value: 'pre_order', label: 'Pre-order' }, { value: 'sold_out', label: 'Sold out' },
    ]} onChange={availability => update({ availability })} />
    <Field label="Label" value={draft.badgeText} maxLength={300} onChange={badgeText => update({ badgeText })} />
    <Field label="Merchant" value={draft.merchant} maxLength={60} onChange={merchant => update({ merchant })} />
    <Field label="Button text" value={draft.cta} maxLength={24} hint="Optional. For example, Shop now." onChange={cta => update({ cta })} />
    <ProductGalleryFields images={draft.images} scope={scope} busy={busy} onChange={images => onChange(previous => ({ ...previous, images: typeof images === 'function' ? images(previous.images) : images }))} onBusyChange={onBusyChange} />
  </div>;
}
