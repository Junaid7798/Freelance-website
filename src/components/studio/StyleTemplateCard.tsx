import Image from 'next/image';
import type { ReactElement } from 'react';
import type { ThemeConfig } from '@/lib/types';
import { getTemplateMetadata } from '@/lib/templates/catalog';
import { currentTemplate } from '@/lib/studio/quickStyle';

interface StyleTemplateCardProps {
  theme: ThemeConfig;
  onChangeTemplate: () => void;
  /** Present only when the page differs from its template's own look. */
  onResetLook?: () => void;
}

/** What the page is built on, with the two ways to go back to a template: pick another, or undo your tweaks. */
export function StyleTemplateCard({ theme, onChangeTemplate, onResetLook }: StyleTemplateCardProps): ReactElement {
  const current = currentTemplate(theme);
  const metadata = getTemplateMetadata(current.id);
  const state = metadata ? `${metadata.name}${current.previousDesign ? ' · Original design' : current.customized ? ' · Customised' : ''}` : 'Custom appearance';
  return <div className="studio-style-template">
    {metadata ? <Image className="studio-style-template-thumb" src={metadata.thumbnail} alt="" width={44} height={72} unoptimized />
      : <span className="studio-style-template-thumb studio-style-template-blank" aria-hidden="true" style={{ background: theme.bgColor || '#101114' }}><i style={{ background: theme.accentColor || '#e9b86b' }} /></span>}
    <div className="studio-style-template-copy"><strong>{state}</strong>
      {onResetLook
        ? <button type="button" className="studio-style-template-reset" data-style-id="reset-template-look" onClick={onResetLook}>{"Reset to this template's look"}</button>
        : <span>{metadata ? 'Your template' : 'Not based on a template'}</span>}</div>
    <div className="studio-style-template-actions">
      <button type="button" onClick={onChangeTemplate}>{metadata ? 'Change template' : 'Browse templates'}</button>
    </div>
  </div>;
}
