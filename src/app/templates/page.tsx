import type { ReactElement } from 'react';
import { pageMetadata } from '@/lib/seo/metadata';
import { TEMPLATES } from '@/lib/templates/catalog';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { TemplateLibrary } from '@/components/templates/TemplateLibrary';
import '@/components/landing/landing.css';

export const metadata = pageMetadata({
  title: 'Templates',
  description: `Browse all ${TEMPLATES.length} Flought templates for portfolios, music, photography, shops, events and more. Every page is a real render. Pick one and make it yours.`,
  shareTitle: `Flought — ${TEMPLATES.length} templates for the way you work`,
  canonicalPath: '/templates',
});

/** Fully static: the library never reads the request. A shared `?template=` is marked in the browser by the preview host. */
export default function TemplatesPage(): ReactElement {
  return <div className="landing-page">
    <Navbar />
    <main id="main-content" tabIndex={-1} className="flought-main-content">
      <TemplateLibrary />
    </main>
    <Footer />
  </div>;
}
