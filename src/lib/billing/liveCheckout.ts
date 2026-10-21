type Environment = Readonly<Record<string, string | undefined>>;

export function liveCheckoutOpen(env: Environment = process.env): boolean {
  return env.DODO_ENVIRONMENT === 'live_mode'
    && env.LIVE_CHECKOUT_ENABLED === 'true'
    && env.DODO_CHECKOUT_ENABLED === 'true'
    && env.FLOUGHT_PRO_READY === 'true';
}
