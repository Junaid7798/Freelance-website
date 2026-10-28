import type { ReactElement } from 'react';
import type { ProductImage } from '@/lib/productTypes';
import { Field } from '../Fields';
import { ImageUpload, type ImageBusyState } from '../ImageUpload';
import { MAX_PRODUCT_IMAGES } from './productEditor';

interface Props {
  images: ProductImage[]; scope: string; busy: boolean;
  onChange: (change: ProductImage[] | ((images: ProductImage[]) => ProductImage[])) => void;
  onBusyChange: (index: number, state: ImageBusyState) => void;
}

export function ProductGalleryFields({ images, scope, busy, onChange, onBusyChange }: Props): ReactElement {
  const update = (index: number, patch: Partial<ProductImage>): void => onChange(previous => previous.map((image, at) => at === index ? { ...image, ...patch } : image));
  return <div className="studio-product-gallery">
    <div><h3>Product images</h3><p className="studio-hint">Up to four images, separate from your thumbnail. Describe each image for people using screen readers.</p></div>
    {images.map((image, index) => <div className="studio-product-image" key={`${scope}:image:${index}`}>
      <ImageUpload label={`Product image ${index + 1}`} value={image.url} operationKey={`${scope}:image:${index}`}
        onChange={url => update(index, { url })} onBusyChange={state => onBusyChange(index, state)} />
      <Field label={`Image ${index + 1} description`} value={image.alt} maxLength={150} placeholder="Describe what this image shows" required onChange={alt => update(index, { alt })} />
      <button type="button" disabled={busy} onClick={() => onChange(previous => previous.filter((_, at) => at !== index))}>Remove image {index + 1}</button>
    </div>)}
    <button type="button" disabled={busy || images.length >= MAX_PRODUCT_IMAGES} onClick={() => onChange(previous => previous.length >= MAX_PRODUCT_IMAGES ? previous : [...previous, { url: '', alt: '' }])}>Add product image</button>
  </div>;
}
