import type { StyleGroupId } from '@/lib/studio/styleRegistry';

export type InspectorSectionId = 'style' | 'colour' | 'type' | 'background' | 'layout' | 'buttons';

export interface InspectorSectionDef {
  readonly id: InspectorSectionId;
  readonly label: string;
  /** The registry groups whose controls live in this section, in the order they appear. */
  readonly groups: readonly StyleGroupId[];
}

/**
 * The Design tab as a list of always-open sections. Every registry group has exactly one home here, so no control is lost:
 * Style also carries the template card and Quick style, and Layout covers the header as well as the arrangement.
 */
export const INSPECTOR_SECTIONS: readonly InspectorSectionDef[] = [
  { id: 'style', label: 'Style', groups: ['effects', 'start-over'] },
  { id: 'colour', label: 'Colour', groups: ['colors'] },
  { id: 'type', label: 'Type', groups: ['fonts'] },
  { id: 'background', label: 'Background', groups: ['background'] },
  { id: 'layout', label: 'Layout', groups: ['header', 'layout'] },
  { id: 'buttons', label: 'Links & icons', groups: ['buttons'] },
];

export function isInspectorSectionId(value: unknown): value is InspectorSectionId {
  return INSPECTOR_SECTIONS.some(section => section.id === value);
}

export function sectionOfGroup(group: StyleGroupId): InspectorSectionId {
  return INSPECTOR_SECTIONS.find(section => section.groups.includes(group))?.id ?? 'style';
}

export function inspectorSectionDomId(id: InspectorSectionId): string {
  return `studio-inspector-${id}`;
}

export interface SectionOffset { readonly id: InspectorSectionId; readonly top: number }

/**
 * The section the reader is in: the last one whose top has passed the line under the sticky nav.
 * At the very end of a scrolled pane the last section wins even if it is too short to reach the line.
 */
export function pickActiveSection(offsets: readonly SectionOffset[], line: number, atEnd: boolean): InspectorSectionId {
  if (!offsets.length) return 'style';
  if (atEnd) return offsets.at(-1)?.id ?? 'style';
  let active = offsets[0].id;
  for (const offset of offsets) if (offset.top <= line) active = offset.id;
  return active;
}
