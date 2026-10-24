import Image from 'next/image';
import type { ReactElement } from 'react';
import type { CreatorProfile } from '@/lib/types';
import { TEMPLATES, getTemplateMetadata, type TemplateId } from '@/lib/templates/catalog';
import { currentTemplate } from '@/lib/studio/quickStyle';

interface TemplateRestylePanelProps {
  profile: CreatorProfile; tryingTemplateId: TemplateId | null;
  onTryTemplate: (id: TemplateId, trigger?: HTMLButtonElement) => void; disabled?: boolean;
}

export function TemplateRestylePanel({ profile, tryingTemplateId, onTryTemplate, disabled = false }: TemplateRestylePanelProps): ReactElement {
  const current = currentTemplate(profile.themeConfig);
  const name = getTemplateMetadata(current.id)?.name;
  return <div className="studio-template-restyle"><div className="studio-current-appearance"><strong>{name ? `${name}${current.previousDesign ? ' · Previous design' : current.customized ? ' · Customized' : ''}` : 'Custom appearance'}</strong><p>{current.previousDesign ? 'Your saved design is preserved. Try its updated presentation with your own content.' : 'Your current look. Your content stays with you when you try another template.'}</p></div>
    <div className="studio-template-restyle-grid">{TEMPLATES.map(template => <button type="button" key={template.id} data-template-id={template.id} aria-pressed={tryingTemplateId === template.id} disabled={disabled} onClick={event => onTryTemplate(template.id, event.currentTarget)}>
      <Image src={template.thumbnail} alt={`${template.name} design`} width={240} height={400} unoptimized loading="lazy" /><strong>{template.name}</strong><span>{tryingTemplateId === template.id ? 'Trying in preview' : current.id === template.id ? current.previousDesign ? 'Try updated design' : 'Try original template' : 'Try this template'}</span>
    </button>)}</div>
  </div>;
}
