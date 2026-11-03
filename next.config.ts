import type { NextConfig } from 'next';

const BASE_SECURITY_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'X-Frame-Options', value: 'DENY' },
] as const;

const PIXEL_SCRIPT_HOSTS = [
  'https://*.googletagmanager.com',
  'https://connect.facebook.net',
  'https://analytics.tiktok.com',
];

const PIXEL_CONNECT_HOSTS = [
  'https://*.google-analytics.com',
  'https://*.analytics.google.com',
  'https://*.googletagmanager.com',
  'https://connect.facebook.net',
  'https://www.facebook.com',
  'https://analytics.tiktok.com',
  'https://*.tiktok.com',
];

const PIXEL_IMG_HOSTS = [
  'https://*.google-analytics.com',
  'https://*.analytics.google.com',
  'https://*.googletagmanager.com',
  'https://connect.facebook.net',
  'https://www.facebook.com',
];

const EMBED_FRAME_HOSTS = [
  'https://www.youtube-nocookie.com',
  'https://open.spotify.com',
  'https://embed.music.apple.com',
  'https://w.soundcloud.com',
];

export function contentSecurityPolicy(options: { nodeEnv?: string; supabaseUrl?: string } = {}): string {
  const production = (options.nodeEnv ?? process.env.NODE_ENV) === 'production';
  const scriptSrc = ["'self'", "'unsafe-inline'", ...PIXEL_SCRIPT_HOSTS];
  if (!production) scriptSrc.push("'unsafe-eval'");
  const connectSrc = ["'self'", ...PIXEL_CONNECT_HOSTS];
  const supabase = options.supabaseUrl ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (supabase) {
    try { connectSrc.push(new URL(supabase).origin); } catch { /* Ignore invalid env values in tests. */ }
  }
  return [
    "default-src 'self'",
    `script-src ${scriptSrc.join(' ')}`,
    `connect-src ${connectSrc.join(' ')}`,
    `img-src 'self' data: blob: https: ${PIXEL_IMG_HOSTS.join(' ')}`,
    "media-src 'self' https:",
    `frame-src 'self' ${EMBED_FRAME_HOSTS.join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}

export function appSecurityHeaders(options: { nodeEnv?: string; supabaseUrl?: string } = {}) {
  return [
    ...BASE_SECURITY_HEADERS,
    { key: 'Content-Security-Policy', value: contentSecurityPolicy(options) },
  ];
}

// Common sign-in addresses. They are reserved handles, so they must never render a profile page. Query strings
// (such as ?next=) are carried through by Next and validated by the account page itself.
export const AUTH_ALIAS_REDIRECTS = [
  ...['/login', '/signin', '/sign-in', '/log-in'].map(source => ({ source, destination: '/account', permanent: false })),
  ...['/signup', '/sign-up'].map(source => ({ source, destination: '/account?mode=sign-up&next=/studio', permanent: false })),
];

const nextConfig: NextConfig = {
  devIndicators: false,
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    localPatterns: [
      { pathname: '**', search: '' },
      { pathname: '/showcase/premium/studio-choose.webp', search: '?v=2' },
      { pathname: '/showcase/premium/studio-personalize.webp', search: '?v=2' },
      { pathname: '/showcase/premium/studio-preview.webp', search: '?v=2' },
    ],
  },
  async redirects() {
    return AUTH_ALIAS_REDIRECTS;
  },
  async headers() {
    const shared = [...BASE_SECURITY_HEADERS];
    return [
      { source: '/api/assets/:path*', headers: shared },
      { source: '/((?!api/assets).*)', headers: appSecurityHeaders() },
    ];
  },
};

export default nextConfig;
