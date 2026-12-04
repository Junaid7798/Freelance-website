import type { Metadata } from 'next';
import type { ReactElement, ReactNode } from 'react';
import { Geist, Geist_Mono, Newsreader } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import { SITE_CONFIG } from '@/content/site';
import { buildProfessionalServiceJsonLd } from '@/lib/seo';
import { getSiteUrl } from '@/lib/siteUrl';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { MotionProvider } from '@/components/MotionPrimitives';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
  preload: false,
});

const newsreader = Newsreader({
  variable: '--font-newsreader',
  subsets: ['latin'],
  style: ['normal', 'italic'],
  display: 'swap',
});

const siteDescription =
  'One-person studio building fast websites, AI automations, and first-version web apps for small service businesses in the US, UK, EU, and Australia.';

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  icons: {
    icon: [
      { url: '/flought-mark.svg?v=6', type: 'image/svg+xml', sizes: 'any' },
      { url: '/favicon.ico?v=6', type: 'image/x-icon', sizes: '16x16 32x32 48x48' },
    ],
    apple: [{ url: '/assets/brand/flought-touch.png?v=6', type: 'image/png', sizes: '180x180' }],
  },
  title: {
    default: 'Flought | Websites & AI Automations by a Former Incident Manager',
    template: '%s | Flought',
  },
  description: siteDescription,
  openGraph: {
    title: 'Flought | Websites & AI Automations for Small Businesses',
    description: siteDescription,
    type: 'website',
    siteName: SITE_CONFIG.brandName,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Flought | Websites & AI Automations for Small Businesses',
    description: siteDescription,
  },
};

const THEME_INIT_SCRIPT = `
try {
  var t = localStorage.getItem('flought-theme');
  if (t === 'dark' || t === 'light') {
    document.documentElement.setAttribute('data-theme', t);
  }
} catch (e) {}
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>): ReactElement {
  const jsonLd = buildProfessionalServiceJsonLd();

  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${newsreader.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="flex min-h-full flex-col bg-[var(--bg)] font-sans text-[var(--text-primary)]">
        <div aria-hidden="true" className="paper-grain pointer-events-none fixed inset-0 z-50 opacity-[0.03]" />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-[var(--accent)] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[var(--on-accent)]"
        >
          Skip to main content
        </a>
        <MotionProvider>
          <Navbar />
          <main id="main-content" tabIndex={-1} className="flex-1">
            {children}
          </main>
          <Footer />
        </MotionProvider>
        <Analytics />
      </body>
    </html>
  );
}
