import type { CreatorProfile } from '../types';
import type { TemplateId } from '../templates/catalog';
import { restyleWithTemplate } from '../templates/model';

export type TemplateLayoutChoice = 'template' | 'keep';

export function stageTemplate(profile: CreatorProfile, id: TemplateId, choice: TemplateLayoutChoice): CreatorProfile {
  const staged = restyleWithTemplate(id, profile);
  if (choice === 'keep' || !profile.pageLayout?.enabled) return staged;
  return { ...staged, pageLayout: { ...profile.pageLayout, enabled: false } };
}
