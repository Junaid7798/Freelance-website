import type { ReactElement } from 'react';

type IconKind = 'arrow' | 'down' | 'right' | 'check' | 'close' | 'plus';
const ICON_PATHS: Record<IconKind, string> = {
  arrow: 'M5 19 19 5M5 5h14v14',
  down: 'M12 4v16m-7-7 7 7 7-7',
  right: 'M4 12h16m-7-7 7 7-7 7',
  check: 'm5 12 4 4L19 6',
  close: 'm6 6 12 12M6 18 18 6',
  plus: 'M12 5v14M5 12h14',
};

export function LandingIcon({ kind = 'arrow' }: { kind?: IconKind }): ReactElement {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={ICON_PATHS[kind]} /></svg>;
}
