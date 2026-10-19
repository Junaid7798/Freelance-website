import { InputHTMLAttributes, ReactElement, ReactNode } from 'react';

interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  label: string;
  onChange: (value: string) => void;
  hint?: string;
}

export function Field({ label, onChange, hint, ...props }: FieldProps): ReactElement {
  return <label className="studio-field"><span>{label}</span><input {...props} onChange={event => onChange(event.target.value)} />{hint && <small>{hint}</small>}</label>;
}

export function TextArea({ label, value, onChange, maxLength }: { label: string; value: string; onChange: (value: string) => void; maxLength?: number }): ReactElement {
  return <label className="studio-field"><span>{label}</span><textarea rows={3} value={value} maxLength={maxLength} onChange={event => onChange(event.target.value)} /></label>;
}

export function Select<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly { value: T; label: string }[]; onChange: (value: T) => void }): ReactElement {
  return <label className="studio-field"><span>{label}</span><select value={value} onChange={event => onChange(event.target.value as T)}>{options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>;
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }): ReactElement {
  return <label className="studio-toggle"><input type="checkbox" checked={checked} onChange={event => onChange(event.target.checked)} /><span>{label}</span></label>;
}

export function Section({ title, description, children, action }: { title: string; description?: string; children: ReactNode; action?: ReactNode }): ReactElement {
  return <section className="studio-section"><div className="studio-section-heading"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{action}</div>{children}</section>;
}
