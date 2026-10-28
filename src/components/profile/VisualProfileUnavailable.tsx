'use client';

import { useEffect, useRef, useState } from 'react';
import type { ComponentType, ReactElement } from 'react';
import type { ArchetypeId } from '@/lib/types';
import type { ProfileProps } from './types';

type VisualRenderer = ComponentType<ProfileProps & { layout: ArchetypeId }>;

export function VisualProfileUnavailable(props: ProfileProps & { layout: ArchetypeId }): ReactElement {
  const [renderer, setRenderer] = useState<VisualRenderer | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const mounted = useRef(false);
  const request = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      request.current += 1;
    };
  }, []);

  async function retry(): Promise<void> {
    if (loading) return;
    const currentRequest = request.current + 1;
    request.current = currentRequest;
    setLoading(true);
    setFailed(false);
    try {
      const visualModule = await import('./visual/VisualProfilePage');
      if (!mounted.current || request.current !== currentRequest) return;
      setRenderer(() => visualModule.VisualProfilePage);
    } catch {
      if (!mounted.current || request.current !== currentRequest) return;
      setFailed(true);
    } finally {
      if (mounted.current && request.current === currentRequest) setLoading(false);
    }
  }

  if (renderer) {
    const Renderer = renderer;
    return <Renderer {...props} />;
  }

  const { profile } = props;
  const showTitle = profile.themeConfig.showTitle !== false;
  const showBio = profile.themeConfig.showBio !== false && Boolean(profile.bio);
  const titleId = showTitle ? 'visual-profile-unavailable-title' : undefined;
  return <section className="visual-profile-unavailable" aria-labelledby={titleId} aria-live="polite"
    style={{ padding: 24, background: '#FCFCF9', color: '#172231', fontSize: 16, lineHeight: 1.5, overflowWrap: 'anywhere' }}>
    {showTitle && (props.preview ? <p id={titleId}>{profile.displayName}</p> : <h1 id={titleId}>{profile.displayName}</h1>)}
    {showBio && <p>{profile.bio}</p>}
    <p role="status">{loading ? 'Loading this profile style…' : failed ? 'This profile style could not load. Try again.' : 'This profile style is temporarily unavailable.'}</p>
    <button type="button" onClick={retry} disabled={loading}
      style={{ minHeight: 44, padding: '10px 16px', border: '1px solid currentColor', borderRadius: 8, background: 'transparent', color: 'inherit', font: 'inherit', cursor: 'pointer' }}>
      {loading ? 'Retrying…' : 'Retry profile style'}</button>
  </section>;
}
