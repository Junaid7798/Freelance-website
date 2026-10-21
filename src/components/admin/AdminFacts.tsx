import type { ReactElement } from 'react';

export function AdminFacts({ items }: { items: Array<{ label: string; value: string }> }): ReactElement {
  return <dl className="admin-facts">{items.map((item) => <div key={item.label}><dt>{item.label}</dt><dd>{item.value}</dd></div>)}</dl>;
}
