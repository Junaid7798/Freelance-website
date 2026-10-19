import type { Metadata } from "next";
import type { ReactElement, ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { atelierFontVariables } from "@/lib/fonts";
import "./globals.css";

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
  icons: { icon: [{ url: '/flought-mark.svg', type: 'image/svg+xml' }] },
  title: "Flought — Your world, well linked",
  description: "Make a personal page that feels like you. Explore four layouts, customize every detail, and bring your links together.",
  keywords: ["link in bio", "creator identity", "linktree alternative", "bento grid", "deep linking", "spotify deep link"],
  openGraph: {
    title: "Flought — Your world, well linked",
    description: "Make a personal page that feels like you. Explore four layouts, customize every detail, and bring your links together.",
    type: "website",
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>): ReactElement {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${atelierFontVariables} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
