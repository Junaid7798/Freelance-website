import { InputHTMLAttributes, ReactElement, ReactNode } from 'react';

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  label: string;
  fieldId?: string;
  onChange: (value: string) => void;
  hint?: string;
  hintLive?: boolean;
  error?: string;
  ariaBusy?: boolean;
}

export function Field({ label, fieldId, onChange, hint, hintLive, error, ariaBusy, id, ...props }: FieldProps): ReactElement {
  const inputId = fieldId || id || `studio-field-${label.replace(/\s+/g, '-').toLowerCase()}`;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(' ') || undefined;
  return <label className="studio-field" htmlFor={inputId}><span>{label}</span>
    <input {...props} id={inputId} onChange={event => onChange(event.target.value)} aria-invalid={error ? true : undefined}
      aria-describedby={describedBy} aria-busy={ariaBusy || undefined} />
    {hint && <small id={hintId} aria-live={hintLive ? 'polite' : undefined}>{hint}</small>}
    {error && <small id={errorId} className="studio-error" role="alert">{error}</small>}
  </label>;
}

export function TextArea({ label, value, onChange, maxLength }: { label: string; value: string; onChange: (value: string) => void; maxLength?: number }): ReactElement {
  return <label className="studio-field"><span>{label}</span><textarea rows={3} value={value} maxLength={maxLength} onChange={event => onChange(event.target.value)} /></label>;
}

export function Select<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly { value: T; label: string }[]; onChange: (value: T) => void }): ReactElement {
  return <label className="studio-field"><span>{label}</span><select value={value} onChange={event => onChange(event.target.value as T)}>{options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>;
}

export function Toggle({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (value: boolean) => void; disabled?: boolean }): ReactElement {
  return <label className="studio-toggle"><input type="checkbox" checked={checked} disabled={disabled} onChange={event => onChange(event.target.checked)} /><span>{label}</span></label>;
}

export function Section({ title, description, children, action }: { title: string; description?: string; children: ReactNode; action?: ReactNode }): ReactElement {
  return <section className="studio-section"><div className="studio-section-heading"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{action}</div>{children}</section>;
}
