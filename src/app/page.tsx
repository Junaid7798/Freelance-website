import type { ReactElement } from 'react';
import { pageMetadata } from '@/lib/seo/metadata';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { FunnelBeacon } from '@/components/FunnelBeacon';
import { LandingHero } from '@/components/landing/LandingHero';
import { StyleGallery } from '@/components/landing/StyleGallery';
import { PublishingStory } from '@/components/landing/PublishingStory';
import { StartSection } from '@/components/landing/StartSection';
import { CustomizationShowcase } from '@/components/landing/CustomizationShowcase';
import { PlansAndQuestions } from '@/components/landing/PlansAndQuestions';
import { LandingMotion } from '@/components/landing/LandingMotion';
import '@/components/landing/landing.css';
import '@/components/landing/artwork.css';
import '@/components/landing/motion.css';

export const metadata = pageMetadata({
  title: 'Your world, well linked',
  description: 'Bring your links, work, music, videos and contact details together. Choose a template for what you do, make your personal page yours, and publish when you are ready.',
  shareTitle: 'Flought — Your world, well linked',
  shareDescription: 'Your links, your work, your little corner of the internet.',
});

// Reads no request data, so it prerenders. Custom domains never reach this page: src/proxy.ts rewrites their
// root to the connected profile, or to the not-connected page.
export default function HomePage(): ReactElement {
  return <div className="landing-page">
    <FunnelBeacon step="landing_view" />
    <Navbar />
    <main id="main-content" tabIndex={-1} className="flought-main-content">
      <LandingHero />
      <StyleGallery />
      <PublishingStory />
      <CustomizationShowcase />
      <PlansAndQuestions />
      <StartSection />
    </main>
    <Footer />
    <LandingMotion />
  </div>;
}
