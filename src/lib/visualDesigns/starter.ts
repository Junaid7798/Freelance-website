import type { CreatorProfile } from '../types';
import { applyTemplateStarter, getTemplateDefinition, type TemplateStarterInput } from '../templates/model';
import type { ContentLayout } from '../themeTypes';
import type { TemplateId } from '../templates/catalog';
import { getVisualDesignDefinition } from './definitions';
import type { VisualDesignRevision } from './registry';
import { restyleWithVisualDesign } from './restyle';

function omitBlankOptionalCopy(purposeId: TemplateId, input: TemplateStarterInput): TemplateStarterInput {
  if (!input.blockValues) return input;
  const blockValues = structuredClone(input.blockValues);
  for (const field of getTemplateDefinition(purposeId).quickStartFields) {
    const property = field.property;
    if (!field.optional || (property !== 'title' && property !== 'subtitle')) continue;
    const key = field.blockKey || field.key;
    if (blockValues[key]?.[property]?.trim()) continue;
    if (blockValues[key]) delete blockValues[key][property];
  }
  return { ...input, blockValues };
}

export function applyVisualDesignStarter(
  revision: VisualDesignRevision,
  purposeId: TemplateId,
  profile: CreatorProfile,
  input: TemplateStarterInput = {},
  layout?: ContentLayout,
): CreatorProfile {
  const design = getVisualDesignDefinition(revision);
  if (!design) throw new Error('Choose one of the available visual designs.');
  const selectedLayout = design.layouts.find(item => item === layout) ?? design.defaultLayout;
  const safeInput = omitBlankOptionalCopy(purposeId, input);
  const starter = applyTemplateStarter(purposeId, profile, safeInput);
  const restyled = restyleWithVisualDesign(revision, starter, selectedLayout);
  if (safeInput.coverImageUrl && starter.themeConfig.headerLayout === 'classic') restyled.themeConfig.headerLayout = 'hero';
  return restyled;
}
