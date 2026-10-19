export type PixelCommand = (...args: unknown[]) => void;

export interface MetaPixel extends PixelCommand {
  callMethod?: PixelCommand;
  queue: unknown[][];
  loaded: boolean;
  version: string;
  push?: PixelCommand;
}

export const TIKTOK_METHODS = [
  'page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once',
  'ready', 'alias', 'group', 'enableCookie', 'disableCookie',
] as const;
type TikTokMethod = typeof TIKTOK_METHODS[number];

export type TikTokQueue = unknown[][] & Record<TikTokMethod, PixelCommand> & {
  methods: readonly string[];
  _i: Record<string, TikTokInstance>;
  _t: Record<string, number>;
  _o: Record<string, Record<string, unknown>>;
  instance: (id: string) => TikTokInstance;
  load: (id: string) => void;
};
export type TikTokInstance = unknown[][] & Record<TikTokMethod, PixelCommand> & { _u: string };

export type PixelWindow = Window & {
  fbq?: MetaPixel;
  _fbq?: MetaPixel;
  ttq?: TikTokQueue;
  TiktokAnalyticsObject?: string;
  gtag?: PixelCommand;
  dataLayer?: unknown[][];
};

export interface NormalizedPixelIds {
  meta: string;
  tiktok: string;
  ga4: string;
}
