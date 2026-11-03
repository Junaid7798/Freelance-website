'use client';

import { ReactElement, useEffect, useRef, useState } from 'react';
import { Trash } from '@phosphor-icons/react/dist/csr/Trash';
import { UploadSimple } from '@phosphor-icons/react/dist/csr/UploadSimple';
import { uploadImage } from '@/lib/profileApi';
import { cropImage } from '@/lib/studio/cropImage';
import { checkDecodable, MAX_IMAGE_EDGE, prepareImage, sizeError, MAX_SOURCE_BYTES } from '@/lib/studio/prepareImage';
import { imageUrl } from '@/lib/validation/values';
import { Field } from './Fields';
import { StudioDialog } from './StudioDialog';
import { useGuestMode } from './guestMode';

export type ImageBusyState = 'idle' | 'cropping' | 'uploading';
interface ImageUploadProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  crop?: boolean;
  cropAspect?: number;
  operationKey?: string;
  onBusyChange?: (state: ImageBusyState) => void;
}
interface UploadState { scope?: string; source: string; uploading: boolean; error: string; }

function imageError(value: string): string {
  try { imageUrl(value); return ''; }
  catch (failure) { return failure instanceof Error ? failure.message : 'Fix or clear this image URL.'; }
}

export function ImageUpload({ label, value, onChange, crop = false, cropAspect = 1, operationKey, onBusyChange }: ImageUploadProps): ReactElement {
  const [state, setState] = useState<UploadState>({ scope: operationKey, source: '', uploading: false, error: '' });
  if (state.scope !== operationKey) setState({ scope: operationKey, source: '', uploading: false, error: '' });
  const [zoom, setZoom] = useState(1);
  const [horizontal, setHorizontal] = useState(50);
  const [vertical, setVertical] = useState(50);
  const { source, uploading, error } = state.scope === operationKey ? state : { source: '', uploading: false, error: '' };
  const fileInput = useRef<HTMLInputElement>(null);
  const uploadButton = useRef<HTMLButtonElement>(null);
  const latestChange = useRef(onChange);
  const latestBusy = useRef(onBusyChange);
  const mounted = useRef(true);
  const operation = useRef(0);
  const validationError = imageError(value);
  const guest = useGuestMode();

  useEffect(() => { latestChange.current = onChange; latestBusy.current = onBusyChange; }, [onChange, onBusyChange]);
  useEffect(() => {
    const reportBusy = latestBusy.current;
    mounted.current = true;
    operation.current += 1;
    reportBusy?.('idle');
    return () => { mounted.current = false; operation.current += 1; reportBusy?.('idle'); };
  }, [operationKey]);
  useEffect(() => () => { if (source) URL.revokeObjectURL(source); }, [source]);

  const update = (patch: Partial<UploadState>): void => setState(previous => ({
    ...(previous.scope === operationKey ? previous : { source: '', uploading: false, error: '' }), ...patch, scope: operationKey,
  }));
  const isCurrent = (token: number): boolean => mounted.current && operation.current === token;
  const cancelCrop = (): void => { operation.current += 1; update({ source: '', error: '', uploading: false }); latestBusy.current?.('idle'); };
  const changeUrl = (url: string): void => { if (uploading) return; cancelCrop(); latestChange.current(url); };

  const upload = async (file: File | (() => Promise<File>)): Promise<void> => {
    const token = ++operation.current;
    update({ uploading: true, error: '' });
    latestBusy.current?.('uploading');
    try {
      const image = typeof file === 'function' ? await file() : file;
      if (!isCurrent(token)) return;
      const url = await uploadImage(image);
      if (!isCurrent(token)) return;
      latestChange.current(url);
      update({ source: '' });
      latestBusy.current?.('idle');
    } catch (failure) {
      if (!isCurrent(token)) return;
      update({ error: failure instanceof Error ? failure.message : 'Could not prepare or upload this image. Try again.' });
      latestBusy.current?.(source ? 'cropping' : 'idle');
    } finally { if (isCurrent(token)) update({ uploading: false }); }
  };

  // A file that is not a real image is refused here, before the crop dialog opens.
  const openCrop = (file: File): void => {
    const token = ++operation.current;
    update({ error: '' });
    checkDecodable(file).then(() => {
      if (!isCurrent(token)) return;
      setZoom(1); setHorizontal(50); setVertical(50);
      update({ source: URL.createObjectURL(file), error: '' });
      latestBusy.current?.('cropping');
    }, (failure: unknown) => {
      if (isCurrent(token)) update({ error: failure instanceof Error ? failure.message : 'The source image cannot be decoded.' });
    });
  };

  const select = (file: File | undefined): void => {
    if (!file || uploading) return;
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
      update({ error: 'Choose a JPG, PNG, WebP or GIF image.' }); return;
    }
    const oversize = sizeError(file.size, MAX_SOURCE_BYTES);
    if (oversize) { update({ error: oversize }); return; }
    if (crop) { openCrop(file); return; }
    upload(() => prepareImage(file, MAX_IMAGE_EDGE)).catch(() => undefined);
  };

  // The page behind an open crop dialog is inert, so progress and errors are shown inside the dialog while it is open.
  const feedback = <>
    {uploading && <div role="status"><progress aria-label={`Uploading ${label.toLowerCase()}`} /><small>Uploading image…</small></div>}
    {error && <p role="alert" className="studio-error">{error}</p>}
  </>;
  return <div className="studio-upload" aria-busy={uploading || Boolean(source)}>
    <span className="studio-label">{label}</span>
    <div className="studio-upload-row">
      {value && !validationError && <div className="studio-image-thumb">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={value} alt={`${label} preview`} />
      </div>}
      {guest ? <p className="studio-hint">Create your account to upload photos</p>
        : <button ref={uploadButton} type="button" disabled={uploading} onClick={() => fileInput.current?.click()}><UploadSimple size={17} />{value ? 'Replace image' : 'Upload image'}</button>}
      {value && <button type="button" disabled={uploading} className="studio-icon-button" aria-label={`Remove ${label.toLowerCase()}`} onClick={() => changeUrl('')}><Trash size={17} /></button>}
      <input ref={fileInput} hidden disabled={uploading} type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={event => { select(event.target.files?.[0]); event.target.value = ''; }} />
    </div>
    {source && <StudioDialog title="Crop your image" className="studio-crop" onClose={cancelCrop} fallbackFocus={uploadButton}>
      <div className="studio-crop-preview" style={{ aspectRatio: cropAspect, borderRadius: cropAspect === 1 ? undefined : 8 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={source} alt={`${label} crop preview`} style={{ objectPosition: `${horizontal}% ${vertical}%`, transform: `scale(${zoom})`, transformOrigin: `${horizontal}% ${vertical}%` }} />
      </div>
      <fieldset disabled={uploading}>
        <Field label="Zoom" type="range" min="1" max="3" step="0.05" value={zoom} onChange={next => setZoom(Number(next))} />
        <Field label="Horizontal position" type="range" min="0" max="100" value={horizontal} onChange={next => setHorizontal(Number(next))} />
        <Field label="Vertical position" type="range" min="0" max="100" value={vertical} onChange={next => setVertical(Number(next))} />
      </fieldset>
      <div className="studio-inline"><button type="button" disabled={uploading} onClick={() => { if (!uploading) upload(() => cropImage(source, zoom, horizontal, vertical, cropAspect)).catch(() => undefined); }}>Use this crop</button><button type="button" onClick={cancelCrop}>Cancel</button></div>
      {feedback}
    </StudioDialog>}
    {!source && feedback}
    <details open={validationError ? true : undefined}><summary>Use an image URL</summary><Field label={`${label} URL`} type="url" value={value} placeholder="https://" disabled={uploading} error={validationError} onChange={changeUrl} /></details>
  </div>;
}
