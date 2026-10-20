'use client';

import type { CSSProperties, ReactElement } from 'react';
import Link from 'next/link';
import { ArrowLeft } from '@phosphor-icons/react/dist/csr/ArrowLeft';
import { CreatorProfile } from '@/lib/types';
import { isLightTheme } from '@/lib/themePresets';
import { ArchetypeView } from '@/components/ArchetypeView';
import { PixelTracker } from '@/components/PixelTracker';
import { PageView } from '@/lib/analytics/PageView';
import '@/components/navigation/navigation.css';

interface ProfileClientViewProps {
  username: string;
  flagship: CreatorProfile;
  preview?: boolean;
}

function publicShellStyle(profile: CreatorProfile): CSSProperties {
  const theme = profile.themeConfig;
  const light = isLightTheme(theme);
  return {
    '--profile-accent': theme.accentColor || '#c4a574',
    '--profile-ink': theme.titleColor || (light ? '#18181b' : '#f4f4f2'),
    '--profile-surface': light ? '#ffffff' : '#18181b',
  } as CSSProperties;
}

export function ProfileClientView({ username, flagship: profile, preview = false }: ProfileClientViewProps): ReactElement {
  const isFreeze = profile.planStatus === 'free' || Boolean(profile.themeConfig.badgeEnabled);
  const shellClass = preview ? 'min-h-screen w-full' : 'profile-public-shell min-h-screen w-full';
  const body = (
    <>
      {!preview && <PageView handle={username} />}
      {!preview && profile.pixelConfig && <PixelTracker pixelConfig={profile.pixelConfig} />}
      {!preview && <Link href="/" aria-label="Back to Flought" className="flought-profile-back">
        <ArrowLeft size={20} />
      </Link>}
      <ArchetypeView profile={profile} isFreezeMode={isFreeze} preview={preview} />
    </>
  );
  if (preview) return <div className={shellClass}>{body}</div>;
  return (
    <main id="main-content" tabIndex={-1} className={`${shellClass} flought-main-content`} style={publicShellStyle(profile)}>
      {body}
    </main>
  );
}
