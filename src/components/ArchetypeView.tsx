'use client';

import dynamic from 'next/dynamic';
import type { ReactElement } from 'react';
import { ArchetypeId, CreatorProfile } from '@/lib/types';
import type { PreviewEditing } from '@/lib/studio/previewEditing';

const BentoArchetype = dynamic(() =>
  import('./archetypes/BentoArchetype').then((mod) => mod.BentoArchetype)
);
const EditorialArchetype = dynamic(() =>
  import('./archetypes/EditorialArchetype').then((mod) => mod.EditorialArchetype)
);
const SonicArchetype = dynamic(() =>
  import('./archetypes/SonicArchetype').then((mod) => mod.SonicArchetype)
);
const LocalArchetype = dynamic(() =>
  import('./archetypes/LocalArchetype').then((mod) => mod.LocalArchetype)
);

const VIEWS = {
  bento: BentoArchetype,
  editorial: EditorialArchetype,
  sonic: SonicArchetype,
  local: LocalArchetype,
} as const;

interface ArchetypeViewProps {
  editing?: PreviewEditing;
  profile: CreatorProfile;
  archetypeId?: ArchetypeId;
  isFreezeMode?: boolean;
  preview?: boolean;
  interactivePreview?: boolean;
}

export function ArchetypeView({ profile, archetypeId, isFreezeMode = false, preview = false, interactivePreview = false, editing }: ArchetypeViewProps): ReactElement {
  const id = archetypeId || profile.archetypeId || 'bento';
  const View = VIEWS[id] ?? VIEWS.bento;
  return <View profile={profile} isFreezeMode={isFreezeMode} preview={preview} interactivePreview={interactivePreview} editing={preview && !interactivePreview ? editing : undefined} />;
}
