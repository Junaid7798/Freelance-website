import { Suspense, type ReactElement } from 'react';
import { pageMetadata } from '@/lib/seo/metadata';
import { homeStructuredData } from '@/lib/seo/homeStructuredData';
import { headers } from 'next/headers';
import { getPublishedProfile } from '@/lib/server/profiles';
import { resolvePublicHost } from '@/lib/server/domains';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { FunnelBeacon } from '@/components/FunnelBeacon';
import { FloughtLoading } from '@/components/FloughtLoading';
import { BrandedStatusPage } from '@/components/BrandedStatusPage';
import { LandingHero } from '@/components/landing/LandingHero';
import { Playground } from '@/components/landing/Playground';
import { StartSection } from '@/components/landing/StartSection';
import { LandingMotion } from '@/components/landing/LandingMotion';
import { PlansAndQuestions } from '@/components/landing/PlansAndQuestions';
import '@/components/landing/landing.css';

export const metadata = pageMetadata({
  title: 'A link in bio that looks like your work',
  description: 'A Linktree alternative with designed templates. Import your Linktree, pick a look for your music, photos or projects, and share one link that opens in the app.',
  shareTitle: 'Flought — Your world, well linked',
  shareDescription: 'Your links, your work, your little corner of the internet.',
  // No canonicalPath here: this route also serves a creator's page on a connected domain, and a fixed "/" canonical
  // would tell search engines that page is a copy of flought.com.
});

const disconnectedCopy = {
  title: 'This address is not connected to a Flought page.',
  description: 'Check the address you entered, or start a page in Studio.',
};

async function HomeContent(): Promise<ReactElement> {
  const headerStore = await headers();
  const resolved = await resolvePublicHost(headerStore.get('host') || '', headerStore.get('x-forwarded-host'), Boolean(headerStore.get('cf-ray') || headerStore.get('cf-connecting-ip')));
  if (resolved.kind === 'unavailable') return <BrandedStatusPage {...disconnectedCopy} />;
  if (resolved.kind === 'profile') {
    const profile = await getPublishedProfile(resolved.username);
    if (!profile) return <BrandedStatusPage {...disconnectedCopy} />;
    const { ProfileClientView } = await import('./[username]/ProfileClientView');
    return <ProfileClientView username={resolved.username} flagship={profile} />;
  }
  return <div className="landing-page">
    <FunnelBeacon step="landing_view" />
    <LandingMotion />
    <Navbar />
    <main id="main-content" tabIndex={-1} className="flought-main-content">
      <LandingHero />
      <Playground />
      <PlansAndQuestions />
      <StartSection />
    </main>
    <Footer />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: homeStructuredData() }} />
  </div>;
}

export default function HomePage(): ReactElement {
  return <Suspense fallback={<FloughtLoading label="Loading…" compact />}><HomeContent /></Suspense>;
}
