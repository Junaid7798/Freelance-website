import type { ReactElement, ReactNode } from 'react';
import { inspectorSectionDomId, type InspectorSectionId } from './sections';

interface InspectorSectionFrameProps {
  id: InspectorSectionId;
  title: string;
  /** What the current value looks like, shown at the head of the section. */
  visual?: ReactNode;
  children?: ReactNode;
}

/** One always-open section of the Design tab: a heading, a picture of the current value, then its controls. */
export function InspectorSection({ id, title, visual, children }: InspectorSectionFrameProps): ReactElement {
  const domId = inspectorSectionDomId(id);
  return <section id={domId} className="studio-inspector-section" data-inspector-section={id} aria-labelledby={`${domId}-title`} tabIndex={-1}>
    <header className="studio-inspector-head">
      <h3 id={`${domId}-title`}>{title}</h3>
      {visual && <div className="studio-inspector-visual">{visual}</div>}
    </header>
    <div className="studio-inspector-body">{children}</div>
  </section>;
}
