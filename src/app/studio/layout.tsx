import type { ReactNode } from 'react';
import type { Viewport } from 'next';
import { creatorFontVariables } from '@/lib/fonts';
import { newCreatorFontVariables } from '@/lib/newCreatorFonts';
import { ALL_EXTENDED_FONT_CLASSES } from '@/lib/extendedFonts';
import { pageMetadata } from '@/lib/seo/metadata';

export const metadata = pageMetadata({
  title: 'Studio',
  description: 'Edit layouts, themes, links, and media for your Flought profile before publishing.',
  index: false,
});

/** Only Studio extends under the notch, so its toolbar and bottom dock can pad with the safe-area insets. Other routes keep Next's default viewport. */
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function StudioLayout({ children }: { children: ReactNode }): ReactNode {
  return <div className={`creator-font-scope ${creatorFontVariables} ${newCreatorFontVariables} ${ALL_EXTENDED_FONT_CLASSES}`}>{children}</div>;
}
