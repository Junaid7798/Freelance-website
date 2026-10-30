import type { ReactElement, ReactNode } from 'react';

/** Decides whether a control is on screen. Absent means every control shows, as it did before the Styles panel. */
export type StyleVisible = (id: string) => boolean;

export function styleShown(visible: StyleVisible | undefined, id: string): boolean {
  return !visible || visible(id);
}

/** Wraps one control so search can find it by data-style-id, and leaves it out when the panel hides it. */
export function slot(visible: StyleVisible | undefined, id: string, children: ReactNode): ReactElement | null {
  if (!styleShown(visible, id)) return null;
  return <div className="studio-style-slot" data-style-id={id}>{children}</div>;
}
