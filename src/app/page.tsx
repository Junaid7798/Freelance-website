import { Suspense, type ReactElement } from 'react';
import { pageMetadata } from '@/lib/seo/metadata';
import { headers } from 'next/headers';
import { getPublishedProfile } from '@/lib/server/profiles';
import { resolvePublicHost } from '@/lib/server/domains';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { FunnelBeacon } from '@/components/FunnelBeacon';
import { FloughtLoading } from '@/components/FloughtLoading';
import { BrandedStatusPage } from '@/components/BrandedStatusPage';
import { LandingHero } from '@/components/landing/LandingHero';
import { OriginalTemplateGallery } from '@/components/landing/OriginalTemplateGallery';
import { StyleGallery } from '@/components/landing/StyleGallery';
import { PublishingStory } from '@/components/landing/PublishingStory';
import { StartSection } from '@/components/landing/StartSection';
import { LandingMotion } from '@/components/landing/LandingMotion';
import { PlansAndQuestions } from '@/components/landing/PlansAndQuestions';
import { readHeroTemplate } from '@/lib/templates/heroSelection';
import '@/components/landing/landing.css';

export const metadata = pageMetadata({
  title: 'Your world, well linked',
  description: 'Bring your links, work, music, videos and contact details together. Choose a template for what you do, make your personal page yours, and publish when you are ready.',
  shareTitle: 'Flought — Your world, well linked',
  shareDescription: 'Your links, your work, your little corner of the internet.',
});

const disconnectedCopy = {
  title: 'This address is not connected to a Flought page.',
  description: 'Check the address you entered, or start a page in Studio.',
};

type HomeQuery = Promise<{ template?: string | string[] }>;

async function HomeContent({ searchParams }: { searchParams: HomeQuery }): Promise<ReactElement> {
  const headerStore = await headers();
  const resolved = await resolvePublicHost(headerStore.get('host') || '', headerStore.get('x-forwarded-host'), Boolean(headerStore.get('cf-ray') || headerStore.get('cf-connecting-ip')));
  if (resolved.kind === 'unavailable') return <BrandedStatusPage {...disconnectedCopy} />;
  if (resolved.kind === 'profile') {
    const profile = await getPublishedProfile(resolved.username);
    if (!profile) return <BrandedStatusPage {...disconnectedCopy} />;
    const { ProfileClientView } = await import('./[username]/ProfileClientView');
    return <ProfileClientView username={resolved.username} flagship={profile} />;
  }
  const requestedTemplate = (await searchParams).template;
  return <div className="landing-page">
    <FunnelBeacon step="landing_view" />
    <LandingMotion />
    <Navbar />
    <main id="main-content" tabIndex={-1} className="flought-main-content">
      <LandingHero initialTemplate={readHeroTemplate(requestedTemplate)} />
      <OriginalTemplateGallery selected={Array.isArray(requestedTemplate) ? requestedTemplate[0] : requestedTemplate} />
      <StyleGallery />
      <PublishingStory />
      <PlansAndQuestions />
      <StartSection />
    </main>
    <Footer />
  </div>;
}

export default function HomePage({ searchParams }: { searchParams: HomeQuery }): ReactElement {
  return <Suspense fallback={<FloughtLoading label="Loading…" compact />}><HomeContent searchParams={searchParams} /></Suspense>;
}
