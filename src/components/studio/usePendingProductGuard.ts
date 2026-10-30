import { useCallback, useState } from 'react';
import type { ProductPendingChange } from './product/ProductFields';

interface PendingProductGuard {
  hasPending: boolean;
  onPendingChange: ProductPendingChange;
  runIfClear: (action: () => void) => boolean;
}

export function usePendingProductGuard(profileId: string, onChange?: ProductPendingChange): PendingProductGuard {
  const [scopes, setScopes] = useState<ReadonlySet<string>>(() => new Set());
  const onPendingChange = useCallback<ProductPendingChange>((scope, pending) => {
    setScopes(previous => {
      if (pending === previous.has(scope)) return previous;
      const next = new Set(previous);
      if (pending) next.add(scope);
      else next.delete(scope);
      return next;
    });
    onChange?.(scope, pending);
  }, [onChange]);

  const hasPending = [...scopes].some(scope => scope.startsWith(`${profileId}:`));
  const runIfClear = useCallback((action: () => void): boolean => {
    if (hasPending) return false;
    action();
    return true;
  }, [hasPending]);
  return { hasPending, onPendingChange, runIfClear };
}
