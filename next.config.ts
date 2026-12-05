import type { NextConfig } from 'next';

const BASE_SECURITY_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'X-Frame-Options', value: 'DENY' },
] as const;

export function contentSecurityPolicy(options: { nodeEnv?: string } = {}): string {
  const production = (options.nodeEnv ?? process.env.NODE_ENV) === 'production';
  const scriptSrc = ["'self'", "'unsafe-inline'", 'https://va.vercel-scripts.com'];
  if (!production) scriptSrc.push("'unsafe-eval'");

  return [
    "default-src 'self'",
    `script-src ${scriptSrc.join(' ')}`,
    "connect-src 'self' https://vitals.vercel-insights.com",
    "img-src 'self' data: blob:",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}

const nextConfig: NextConfig = {
  devIndicators: false,
  images: {
    formats: ['image/avif', 'image/webp'],
    localPatterns: [{ pathname: '**', search: '' }],
  },
  async redirects() {
    return [
      { source: '/process', destination: '/services', permanent: true },
      { source: '/services/:slug', destination: '/services', permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          ...BASE_SECURITY_HEADERS,
          { key: 'Content-Security-Policy', value: contentSecurityPolicy() },
        ],
      },
    ];
  },
};

export default nextConfig;
