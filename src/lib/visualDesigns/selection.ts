import { isTemplateId, type TemplateId } from '../templates/identifiers';
import type { ContentLayout } from '../themeTypes';
import { getVisualDesignMetadata, type VisualDesignRevision } from './registry';

export type VisualDesignSelection =
  | { kind: 'blank' }
  | { kind: 'design'; revision: VisualDesignRevision; purposeId: TemplateId; layout: ContentLayout }
  | { kind: 'invalid'; notice: string }
  | { kind: 'none' };

function params(query: string | URLSearchParams): URLSearchParams {
  if (query instanceof URLSearchParams) return query;
  return new URLSearchParams(query.startsWith('?') ? query.slice(1) : query);
}

export function getVisualDesignSelection(query: string | URLSearchParams): VisualDesignSelection {
  const search = params(query);
  if (search.get('new') !== '1') return { kind: 'none' };
  if (search.get('blank') === '1') return { kind: 'blank' };
  if (search.get('handle')?.trim()) return { kind: 'none' };
  const revision = search.get('design');
  if (revision !== null && !getVisualDesignMetadata(revision)) return { kind: 'invalid', notice: 'This visual design is unavailable. Choose a ready design to continue.' };
  if (revision === null) return { kind: 'none' };
  const design = getVisualDesignMetadata(revision);
  if (!design) return { kind: 'invalid', notice: 'This visual design is unavailable. Choose a ready design to continue.' };
  const purposeId = search.get('purpose');
  if (!isTemplateId(purposeId)) return { kind: 'invalid', notice: 'Choose a profile purpose for this design.' };
  const requestedLayout = search.get('layout');
  const layout = design.layouts.find(item => item === requestedLayout) ?? design.defaultLayout;
  return { kind: 'design', revision: design.id, purposeId, layout };
}

export function visualDesignStudioHref(revision: VisualDesignRevision, purposeId: TemplateId, layout?: ContentLayout): string {
  const design = getVisualDesignMetadata(revision);
  if (!design || !isTemplateId(purposeId)) throw new Error('Choose a ready visual design and profile purpose.');
  const selectedLayout = layout && design.layouts.includes(layout) ? layout : design.defaultLayout;
  return `/studio?design=${encodeURIComponent(revision)}&purpose=${encodeURIComponent(purposeId)}&layout=${selectedLayout}&new=1`;
}
