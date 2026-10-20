import { Suspense } from 'react';
import type { Metadata } from 'next';
import { connection } from 'next/server';
import { notFound } from 'next/navigation';
import { normalizeHandle } from '@/lib/handles';
import { getPublishedProfile } from '@/lib/server/profiles';
import { absolutePublicImageUrl, publicSiteOrigin } from '@/lib/urlSafety';
import { FloughtLoading } from '@/components/FloughtLoading';
import { ProfileClientView } from './ProfileClientView';

type Props = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection();
  const username = normalizeHandle((await params).username);
  const profile = username ? await getPublishedProfile(username) : null;
  if (!profile) return { title: { absolute: 'Profile not found · Flought' }, robots: { index: false, follow: false } };
  const origin = publicSiteOrigin();
  const title = profile.seoConfig?.metaTitle || profile.displayName;
  const description = profile.seoConfig?.metaDescription || profile.bio;
  const image = absolutePublicImageUrl(profile.seoConfig?.ogImageUrl || profile.avatarUrl, origin);
  return {
    metadataBase: new URL(origin),
    title,
    description,
    alternates: { canonical: `/${username}` },
    openGraph: {
      title,
      description,
      url: `/${username}`,
      siteName: 'Flought',
      type: 'profile',
      images: image ? [{ url: image, alt: profile.displayName }] : [],
    },
    twitter: { card: image ? 'summary_large_image' : 'summary', title, description, images: image ? [image] : [] },
  };
}

async function ProfileResolver({ params }: Props): Promise<React.ReactNode> {
  await connection();
  const username = normalizeHandle((await params).username);
  if (!username) notFound();
  const profile = await getPublishedProfile(username);
  if (!profile) notFound();
  return <ProfileClientView username={username} flagship={profile} />;
}

export default function PublicProfilePage(props: Props): React.ReactNode {
  return <Suspense fallback={<FloughtLoading label="Loading profile…" />}><ProfileResolver {...props} /></Suspense>;
}
