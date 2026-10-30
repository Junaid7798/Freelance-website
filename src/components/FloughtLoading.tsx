import type { ReactElement } from 'react';
import { BrandIdentity } from './brand/BrandIdentity';
import './FloughtLoading.css';

interface FloughtLoadingProps {
  label?: string;
  compact?: boolean;
}

export function FloughtLoading({ label = 'Loading…', compact = false }: FloughtLoadingProps): ReactElement {
  return (
    <div className={`flought-loading${compact ? ' flought-loading-compact' : ''}`} role="status" aria-live="polite" aria-busy="true">
      <BrandIdentity size="loading" decorative />
      <div className="flought-loading-bars" aria-hidden="true">
        <span /><span /><span />
      </div>
      <p className="flought-loading-label">{label}</p>
    </div>
  );
}
