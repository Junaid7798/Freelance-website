import type { ReactElement } from 'react';
import { AudiencePage } from '@/components/audience/AudiencePage';
import { AUDIENCE_PAGES, audienceMetadata } from '@/lib/audienceMetadata';

export const metadata = audienceMetadata('visual-makers');

export default function Page(): ReactElement {
  return <AudiencePage content={AUDIENCE_PAGES['visual-makers']} />;
}
