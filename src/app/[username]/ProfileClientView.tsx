'use client';

import type { ReactElement } from 'react';
import Link from 'next/link';
import { ArrowLeft } from '@phosphor-icons/react';
import { CreatorProfile } from '@/lib/types';
import { ArchetypeView } from '@/components/ArchetypeView';
import { PixelTracker } from '@/components/PixelTracker';
import { PageView } from '@/lib/analytics/PageView';
import '@/components/navigation/navigation.css';

interface ProfileClientViewProps {
  username: string;
  flagship: CreatorProfile | null;
  preview?: boolean;
}

export function ProfileClientView({ username, flagship: profile, preview = false }: ProfileClientViewProps): ReactElement {
  if (!profile) return (
    <div className="flought-profile-missing">
      <h1>Profile @{username} not found</h1>
      <p>This handle hasn&apos;t been claimed yet.</p>
      <Link href={`/?ref=not_found&handle=${encodeURIComponent(username)}`}>Claim @{username}</Link>
    </div>
  );
  const isFreeze = profile.planStatus === 'free' || Boolean(profile.themeConfig.badgeEnabled);
  return (
    <div className="min-h-screen w-full" style={{ minHeight: '100svh' }}>
      {!preview && <PageView handle={username} />}
      {!preview && profile.pixelConfig && <PixelTracker pixelConfig={profile.pixelConfig} />}
      {!preview && <Link href="/" aria-label="Back to Flought" className="flought-profile-back">
        <ArrowLeft size={20} />
      </Link>}
      <ArchetypeView profile={profile} isFreezeMode={isFreeze} preview={preview} />
    </div>
  );
}
