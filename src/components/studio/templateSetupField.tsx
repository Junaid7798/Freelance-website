import type { ReactElement } from 'react';
import type { TemplateSetupField } from '@/lib/templates/types';
import { Field } from './Fields';
import { ImageUpload, type ImageBusyState } from './ImageUpload';

interface SetupFieldProps {
  value: string;
  error: string;
  operationKey: string;
  onChange: (value: string) => void;
  onBusyChange: (state: ImageBusyState) => void;
}

export function templateSetupField(field: TemplateSetupField, props: SetupFieldProps): ReactElement {
  if (field.type === 'image') return <div key={props.operationKey}>
    <ImageUpload label={field.label} value={props.value} onChange={props.onChange} crop cropAspect={field.aspect}
      operationKey={props.operationKey} onBusyChange={props.onBusyChange} />
    <p className="studio-hint">{field.hint || 'Optional. Add your own image, or finish without one.'}</p>
  </div>;
  const isUrl = !field.type || field.type === 'url' || field.type === 'media';
  return <Field key={props.operationKey} label={field.label} type={field.type === 'date' ? 'date' : isUrl ? 'url' : 'text'}
    value={props.value} maxLength={isUrl ? 2048 : field.property === 'title' ? 150 : 300} error={props.error}
    placeholder={isUrl ? 'https://' : undefined}
    hint={field.hint || (field.type === 'media' ? 'Paste your episode or video link. Supported players are recognized automatically; other sites open as a link.' : undefined)}
    onChange={props.onChange} />;
}
