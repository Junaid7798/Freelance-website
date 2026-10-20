'use client';

import type { ReactElement } from 'react';
import { PhoneFrame } from '@/components/PhoneFrame';
import type { StarterKind } from '@/lib/studio/starters';
import { buildStarterPreview } from '@/lib/studio/starters';

export function TemplatePickerPreview({ kind, label }: { kind: StarterKind; label: string }): ReactElement {
  const profile = buildStarterPreview(kind, label);
  return <div className="studio-starter-preview"><PhoneFrame className="studio-starter-phone-frame" profile={profile} preview interactivePreview={false} /></div>;
}
