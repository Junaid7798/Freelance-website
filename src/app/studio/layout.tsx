import type { ReactNode } from 'react';
import { creatorFontVariables } from '@/lib/fonts';
import { newCreatorFontVariables } from '@/lib/newCreatorFonts';
import { ALL_EXTENDED_FONT_CLASSES } from '@/lib/extendedFonts';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata = pageMetadata({
  title: 'Studio',
  description: 'Edit layouts, themes, links, and media for your Flought profile before publishing.',
  index: false,
});

export default function StudioLayout({ children }: { children: ReactNode }): ReactNode {
  return <div className={`creator-font-scope ${creatorFontVariables} ${newCreatorFontVariables} ${ALL_EXTENDED_FONT_CLASSES}`}>{children}</div>;
}
