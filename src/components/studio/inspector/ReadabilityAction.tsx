import type { ReactElement } from 'react';
import { useInspectorFocus, type InspectorFocusOptions } from './InspectorFocus';
import type { InspectorSectionId } from './sections';

/** Where a Readability line sends the reader: the section, and the colour role or setting inside it that changes the failing colour. */
export interface ReadabilityTarget { readonly label: string; readonly section: InspectorSectionId; readonly options: InspectorFocusOptions }

/** The button at the end of a Readability line. It lives in its own component so the card itself stays hook-free. */
export function ReadabilityAction({ target, disabled = false }: Readonly<{ target: ReadabilityTarget; disabled?: boolean }>): ReactElement {
  const { focusSection } = useInspectorFocus();
  return <button type="button" className="studio-contrast-action" disabled={disabled} onClick={() => focusSection(target.section, target.options)}>{target.label}</button>;
}
