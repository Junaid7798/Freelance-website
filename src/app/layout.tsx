import type { Metadata } from 'next';
import type { ReactElement, ReactNode } from 'react';
import { Geist, Geist_Mono, Space_Grotesk } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import { SITE_CONFIG } from '@/content/site';
import { buildProfessionalServiceJsonLd, serializeJsonLd } from '@/lib/seo';
import { getSiteUrl } from '@/lib/siteUrl';
import { CustomCursor } from '@/components/CustomCursor';
import { Footer } from '@/components/Footer';
import { MotionProvider } from '@/components/MotionPrimitives';
import { Navbar } from '@/components/Navbar';
import { PageTransitionProvider } from '@/components/PageTransition';
import { SmoothScroll } from '@/components/SmoothScroll';
import './globals.css';

const spaceGrotesk = Space_Grotesk({
  variable: '--font-space-grotesk',
  subsets: ['latin'],
  display: 'swap',
});

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
  preload: false,
});

const siteDescription =
  'Independent software and AI automation studio led by Junaid. Fast websites, quiet AI workflows, and first-version web apps for small businesses and founders worldwide.';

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
    default: 'Flought | Websites, AI Workflows & First-Version Software',
    template: '%s | Flought',
  },
  description: siteDescription,
  openGraph: {
    title: 'Flought | Websites, AI Workflows & First-Version Software',
    description: siteDescription,
    type: 'website',
    siteName: SITE_CONFIG.brandName,
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Flought | Websites, AI Workflows & First-Version Software',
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
      className={`${spaceGrotesk.variable} ${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-[var(--bg)] font-sans text-[var(--ink)]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
        />
        <div aria-hidden="true" className="film-grain pointer-events-none fixed inset-0 z-[60] opacity-[0.035]" />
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
            </SmoothScroll>
          </PageTransitionProvider>
        </MotionProvider>
        {process.env.VERCEL === '1' && <Analytics />}
      </body>
    </html>
  );
}
