import type { Metadata } from 'next';
import { Suspense, type ReactElement } from 'react';
import { headers } from 'next/headers';
import { ProfileClientView } from './[username]/ProfileClientView';
import { getPublishedProfile } from '@/lib/server/profiles';
import { resolvePublicHost } from '@/lib/server/domains';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { LandingHero } from '@/components/landing/LandingHero';
import { StyleGallery } from '@/components/landing/StyleGallery';
import { PublishingStory } from '@/components/landing/PublishingStory';
import { StartSection } from '@/components/landing/StartSection';
import { LandingMotion } from '@/components/landing/LandingMotion';
import '@/components/landing/landing.css';
import '@/components/landing/artwork.css';
import '@/components/landing/motion.css';

export const metadata: Metadata = {
  title: 'Flought — Your world, well linked.',
  description: 'A thoughtful home for everything you do. Explore four personal page styles, make one yours, and share your world with Flought.',
  openGraph: { title: 'Flought — Your world, well linked.', description: 'Your links, your work, your little corner of the internet.', type: 'website' },
};

async function HomeContent(): Promise<ReactElement> {
  const headerStore = await headers();
  const resolved = await resolvePublicHost(headerStore.get('host') || '', headerStore.get('x-forwarded-host'), Boolean(headerStore.get('cf-ray') || headerStore.get('cf-connecting-ip')));
  if (resolved.kind === 'unavailable') return <main className="p-8 text-center">This address is not connected to a Flought page.</main>;
  if (resolved.kind === 'profile') {
    const profile = await getPublishedProfile(resolved.username);
    if (!profile) return <main className="p-8 text-center">This address is not connected to a Flought page.</main>;
    return <ProfileClientView username={resolved.username} flagship={profile} />;
  }
  return <div className="landing-page">
    <Navbar />
    <main id="main-content">
      <LandingHero />
      <StyleGallery />
      <PublishingStory />
      <StartSection />
    </main>
    <Footer />
    <LandingMotion />
  </div>;
}

export default function HomePage(): ReactElement {
  return <Suspense fallback={<main className="p-8 text-center">Loading…</main>}><HomeContent /></Suspense>;
}
