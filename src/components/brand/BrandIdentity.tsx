import type { ReactElement } from 'react';
import styles from './BrandIdentity.module.css';

type BrandIdentitySize = 'nav' | 'footer' | 'studio' | 'loading' | 'status' | 'compact';

interface BrandIdentityProps {
  size: BrandIdentitySize;
  tone?: 'default' | 'inverse';
  label?: string;
  decorative?: boolean;
  className?: string;
}

export function BrandIdentity({
  size,
  tone = 'default',
  label = 'Flought',
  decorative = false,
  className,
}: BrandIdentityProps): ReactElement {
  const classNames = [styles.identity, styles[size], tone === 'inverse' ? styles.inverse : '', className || '']
    .filter(Boolean)
    .join(' ');

  return (
    <span
      className={classNames}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative || undefined}
    >
      Flought
    </span>
  );
}
