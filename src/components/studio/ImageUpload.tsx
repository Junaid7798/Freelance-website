'use client';

import { ReactElement, useEffect, useRef, useState } from 'react';
import { Trash } from '@phosphor-icons/react/dist/csr/Trash';
import { UploadSimple } from '@phosphor-icons/react/dist/csr/UploadSimple';
import { uploadImage } from '@/lib/profileApi';
import { cropImage } from '@/lib/studio/cropImage';
import { Field } from './Fields';

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
interface ImageUploadProps { label: string; value: string; onChange: (url: string) => void; crop?: boolean; }

export function ImageUpload({ label, value, onChange, crop = false }: ImageUploadProps): ReactElement {
  const [source, setSource] = useState('');
  const [zoom, setZoom] = useState(1);
  const [horizontal, setHorizontal] = useState(50);
  const [vertical, setVertical] = useState(50);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const latestChange = useRef(onChange);
  const mounted = useRef(true);

  useEffect(() => { latestChange.current = onChange; }, [onChange]);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => () => { if (source) URL.revokeObjectURL(source); }, [source]);

  const upload = async (file: File): Promise<void> => {
    setUploading(true);
    setError('');
    try { const url = await uploadImage(file); if (mounted.current) { latestChange.current(url); setSource(''); } }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Upload failed. Try again.'); }
    finally { setUploading(false); }
  };

  const select = (file: File | undefined): void => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      setError('Choose a JPG, PNG, WebP or GIF image.'); return;
    }
    if (file.size > MAX_IMAGE_BYTES) { setError('This image is over 5 MB. Choose a smaller image.'); return; }
    setError('');
    if (!crop) { void upload(file); return; }
    setZoom(1); setHorizontal(50); setVertical(50);
    setSource(URL.createObjectURL(file));
  };

  const uploadCrop = async (): Promise<void> => {
    if (uploading) return;
    setUploading(true);
    try { await upload(await cropImage(source, zoom, horizontal, vertical)); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Could not crop this image. Try another image.'); }
    finally { setUploading(false); }
  };

  return <div className="studio-upload">
    <span className="studio-label">{label}</span>
    <div className="studio-upload-row">
      {value && <div className="studio-image-thumb">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={value} alt={`${label} preview`} />
      </div>}
      <button type="button" disabled={uploading} onClick={() => fileInput.current?.click()}><UploadSimple size={17} />{value ? 'Replace image' : 'Upload image'}</button>
      {value && <button type="button" disabled={uploading} className="studio-icon-button" aria-label={`Remove ${label.toLowerCase()}`} onClick={() => onChange('')}><Trash size={17} /></button>}
      <input ref={fileInput} hidden type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={event => { select(event.target.files?.[0]); event.target.value = ''; }} />
    </div>
    {source && <div className="studio-crop">
      <p>Crop your photo</p><div className="studio-crop-preview">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={source} alt="Avatar crop preview" style={{ objectPosition: `${horizontal}% ${vertical}%`, transform: `scale(${zoom})`, transformOrigin: `${horizontal}% ${vertical}%` }} />
      </div>
      <Field label="Zoom" type="range" min="1" max="3" step="0.05" value={zoom} onChange={value => setZoom(Number(value))} />
      <Field label="Horizontal position" type="range" min="0" max="100" value={horizontal} onChange={value => setHorizontal(Number(value))} />
      <Field label="Vertical position" type="range" min="0" max="100" value={vertical} onChange={value => setVertical(Number(value))} />
      <div className="studio-inline"><button type="button" disabled={uploading} onClick={() => void uploadCrop()}>Use this crop</button><button type="button" disabled={uploading} onClick={() => setSource('')}>Cancel</button></div>
    </div>}
    {uploading && <div role="status"><progress aria-label={`Uploading ${label.toLowerCase()}`} /><small>Uploading image…</small></div>}
    {error && <p role="alert" className="studio-error">{error}</p>}
    <details><summary>Use an image URL</summary><Field label={`${label} URL`} type="url" value={value} placeholder="https://" onChange={onChange} /></details>
  </div>;
}
