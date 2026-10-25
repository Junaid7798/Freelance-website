import type { Metadata } from "next";
import { Suspense, type ReactElement, type ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { publicSiteOrigin } from "@/lib/urlSafety";
import { WebVitalsReporter } from "@/components/metrics/WebVitalsReporter";
import "./globals.css";

const siteDescription = "Turn your links, work, media, and contact options into a personal page. Choose a purposeful template and make it yours with Flought.";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  preload: false,
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(publicSiteOrigin()),
  icons: { icon: [{ url: '/flought-mark.svg?v=3', type: 'image/svg+xml' }], apple: [{ url: '/assets/brand/flought-touch.png', sizes: '180x180', type: 'image/png' }] },
  title: { default: 'Your world, well linked', template: '%s · Flought' },
  description: siteDescription,
  keywords: ['link in bio', 'creator identity', 'linktree alternative', 'bento grid', 'deep linking', 'spotify deep link'],
  openGraph: {
    title: 'Flought — Your world, well linked',
    description: siteDescription,
    type: 'website',
    siteName: 'Flought',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Flought — Your world, well linked',
    description: siteDescription,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>): ReactElement {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        <Suspense fallback={null}>
          <WebVitalsReporter />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
