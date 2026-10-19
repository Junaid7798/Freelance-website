import { TIKTOK_METHODS } from './types';
import type { MetaPixel, PixelCommand, PixelWindow, TikTokInstance, TikTokQueue } from './types';

function addScript(id: string, src: string): void {
  if (document.getElementById(id)) return;
  const script = document.createElement('script');
  script.id = id;
  script.async = true;
  script.src = src;
  document.head.appendChild(script);
}

export function initializeMeta(target: PixelWindow, id: string): void {
  if (!target.fbq) {
    const queue: unknown[][] = [];
    const pixel: MetaPixel = Object.assign((...args: unknown[]): void => {
      if (pixel.callMethod) pixel.callMethod(...args);
      else pixel.queue.push(args);
    }, { queue, loaded: true, version: '2.0' });
    pixel.push = pixel;
    target.fbq = pixel;
    target._fbq = pixel;
    addScript('flought-meta-pixel', 'https://connect.facebook.net/en_US/fbevents.js');
  }
  target.fbq('init', id);
}

function createTikTokInstance(): TikTokInstance {
  const queue: unknown[][] = [];
  const command = (method: string): PixelCommand => (...args: unknown[]): void => { queue.push([method, ...args]); };
  return Object.assign(queue, {
    page: command('page'), track: command('track'), identify: command('identify'),
    instances: command('instances'), debug: command('debug'), on: command('on'),
    off: command('off'), once: command('once'), ready: command('ready'), alias: command('alias'),
    group: command('group'), enableCookie: command('enableCookie'), disableCookie: command('disableCookie'),
    _u: 'https://analytics.tiktok.com/i18n/pixel/events.js',
  });
}

export function initializeTikTok(target: PixelWindow, id: string): void {
  if (!target.ttq) {
    const queue = createTikTokInstance();
    const instances: Record<string, TikTokInstance> = {};
    const timestamps: Record<string, number> = {};
    const options: Record<string, Record<string, unknown>> = {};
    const ttq: TikTokQueue = Object.assign(queue, {
      methods: TIKTOK_METHODS, _i: instances, _t: timestamps, _o: options,
      instance: (key: string): TikTokInstance => {
        instances[key] ??= createTikTokInstance();
        return instances[key];
      },
      load: (key: string): void => {
        ttq.instance(key);
        timestamps[key] = Date.now();
        options[key] = {};
        addScript(`flought-tiktok-${key}`, `${queue._u}?sdkid=${encodeURIComponent(key)}&lib=ttq`);
      },
    });
    target.ttq = ttq;
    target.TiktokAnalyticsObject = 'ttq';
  }
  target.ttq.load(id);
}

export function initializeGa4(target: PixelWindow, id: string): void {
  if (!target.gtag) {
    target.dataLayer ??= [];
    const command: PixelCommand = (...args: unknown[]): void => { target.dataLayer?.push(args); };
    target.gtag = command;
    addScript('flought-ga4', `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`);
    command('js', new Date());
  }
  target.gtag('config', id, { send_page_view: false });
}
