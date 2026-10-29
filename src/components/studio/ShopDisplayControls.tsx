import type { ReactElement } from 'react';
import type { ThemeConfig } from '@/lib/types';

interface Props { theme: ThemeConfig; applyTheme: (next: ThemeConfig) => void }

function row<T extends string>(styleId: string, legend: string, value: T | undefined, options: ReadonlyArray<{ value: T; label: string }>, onChange: (next: T) => void): ReactElement {
  return <fieldset className="studio-inline-options studio-shop-row" data-style-id={styleId}><legend>{legend}</legend>
    {options.map(option => <button key={option.value} type="button" aria-pressed={value === option.value || (!value && option.value === options[0].value)}
      onClick={() => onChange(option.value)}>{option.label}</button>)}</fieldset>;
}

export function ShopDisplayControls({ theme, applyTheme }: Props): ReactElement {
  const patch = (next: Partial<ThemeConfig>): void => applyTheme({ ...theme, ...next });
  return <div className="studio-shop-display">
    <p className="studio-style-subhead">Shop display</p>
    {row('layout-shop-view', 'Product view', theme.productView ?? 'showcase', [
      { value: 'showcase', label: 'Showcase' }, { value: 'compact', label: 'Compact rows' }, { value: 'price-list', label: 'Price list' },
    ], productView => patch({ productView }))}
    {row('layout-shop-images', 'Images', theme.catalogImageMode ?? (theme.productView === 'price-list' ? 'hide' : 'auto'), [{ value: 'auto', label: 'Auto' }, { value: 'hide', label: 'Hide' }],
      catalogImageMode => patch({ catalogImageMode }))}
    {row('layout-shop-density', 'Density', theme.catalogDensity ?? 'comfortable', [{ value: 'comfortable', label: 'Comfortable' }, { value: 'compact', label: 'Compact' }],
      catalogDensity => patch({ catalogDensity }))}
  </div>;
}
