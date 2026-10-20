import 'server-only';

export class BillingCheckoutConflictError extends Error {
  readonly code = 'PT409';

  constructor(message: string) {
    super(message);
    this.name = 'BillingCheckoutConflictError';
  }
}

export function throwBillingCheckoutConflict(message: string): never {
  throw new BillingCheckoutConflictError(message);
}
