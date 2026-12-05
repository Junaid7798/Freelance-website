import type { Metadata } from 'next';
import type { ReactElement, ReactNode } from 'react';
import { Geist, Geist_Mono, Instrument_Serif } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import { SITE_CONFIG } from '@/content/site';
import { buildProfessionalServiceJsonLd } from '@/lib/seo';
import { getSiteUrl } from '@/lib/siteUrl';
import { AssistantDock } from '@/components/AssistantDock';
import { CustomCursor } from '@/components/CustomCursor';
import { Footer } from '@/components/Footer';
import { MotionProvider } from '@/components/MotionPrimitives';
import { Navbar } from '@/components/Navbar';
import { PageTransitionProvider } from '@/components/PageTransition';
import { SmoothScroll } from '@/components/SmoothScroll';
import './globals.css';

const instrument = Instrument_Serif({
  weight: '400',
  style: ['normal', 'italic'],
  subsets: ['latin'],
  variable: '--font-instrument',
  display: 'swap',
  adjustFontFallback: true,
});

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
  adjustFontFallback: true,
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
  preload: false,
});

const siteDescription =
  'Junaid Khan builds websites, AI automations, and MVPs for small businesses in the US, UK, EU, and Australia.';

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  icons: {
    icon: [
      { url: '/flought-mark.svg?v=7', type: 'image/svg+xml', sizes: 'any' },
      { url: '/favicon.ico?v=7', type: 'image/x-icon', sizes: '16x16 32x32 48x48' },
    ],
    apple: [{ url: '/assets/brand/flought-touch.png?v=7', type: 'image/png', sizes: '180x180' }],
  },
  title: {
    default: 'Flought | I Turn Chaos Into Systems That Run Themselves',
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

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>): ReactElement {
  const jsonLd = buildProfessionalServiceJsonLd();

  return (
    <html
      lang="en"
      className={`${instrument.variable} ${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="flex min-h-full flex-col bg-[var(--bg)] font-sans text-[var(--ink)]">
        <div aria-hidden="true" className="film-grain pointer-events-none fixed inset-0 z-[60] opacity-[0.04]" />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[90] focus:rounded-full focus:bg-[var(--accent)] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[var(--on-accent)]"
        >
          Skip to main content
        </a>
        <MotionProvider>
          <PageTransitionProvider>
            <SmoothScroll>
              <CustomCursor />
              <Navbar />
              <main id="main-content" tabIndex={-1} className="flex-1">
                {children}
              </main>
              <Footer />
              <AssistantDock />
            </SmoothScroll>
          </PageTransitionProvider>
        </MotionProvider>
        {process.env.VERCEL === '1' && <Analytics />}
      </body>
    </html>
  );
}
