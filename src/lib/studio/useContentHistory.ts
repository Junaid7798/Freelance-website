'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CreatorProfile, ProfileBlock } from '@/lib/types';
import type { SocialLink } from '@/lib/socialTypes';
import {
  appliedContent, contentHistoryOnProfileChange, EMPTY_CONTENT_HISTORY, recordContent, redoContent, redoLabel, resetContentHistory, undoContent, undoLabel,
  type ContentAction, type ContentEntry, type ContentHistoryState,
} from './contentHistory';

export interface ContentHistoryApi {
  canUndo: boolean; canRedo: boolean; undoLabel: string; redoLabel: string; stamp: number; socialsEpoch: number;
  commit: (action: ContentAction, title: string, next: { blocks: ProfileBlock[]; socials?: SocialLink[] }) => number;
  undo: () => ContentEntry | null; redo: () => ContentEntry | null; reset: () => void;
}

export function useContentHistory(profile: CreatorProfile | null, onChange: (profile: CreatorProfile) => void, scope?: string | null): ContentHistoryApi {
  const [state, setState] = useState<ContentHistoryState>(EMPTY_CONTENT_HISTORY);
  const stateRef = useRef<ContentHistoryState>(EMPTY_CONTENT_HISTORY);
  const tracked = useRef<string | null>(null);
  const identity = profile?.id ? `${profile.id}/${scope ?? ''}` : null;
  const write = useCallback((next: ContentHistoryState): void => { stateRef.current = next; setState(next); }, []);

  useEffect(() => {
    write(contentHistoryOnProfileChange(tracked.current, identity, stateRef.current));
    tracked.current = identity;
  }, [identity, write]);

  const reset = useCallback((): void => write(resetContentHistory(stateRef.current)), [write]);

  const commit = useCallback<ContentHistoryApi['commit']>((action, title, next) => {
    if (!profile) return stateRef.current.stamp;
    const socialsChanged = next.socials !== undefined && JSON.stringify(next.socials) !== JSON.stringify(profile.socials);
    const recorded = recordContent(stateRef.current, profile, action, title, socialsChanged);
    write(recorded);
    onChange({ ...profile, blocks: next.blocks, ...(socialsChanged ? { socials: next.socials } : {}) });
    return recorded.stamp;
  }, [profile, onChange, write]);

  const apply = useCallback((run: typeof undoContent): ContentEntry | null => {
    if (!profile) return null;
    const result = run(stateRef.current, profile);
    if (!result.entry) return null;
    write(result.state);
    const next = appliedContent(profile, result);
    onChange({ ...profile, blocks: next.blocks, socials: next.socials });
    return result.entry;
  }, [profile, onChange, write]);

  const undo = useCallback((): ContentEntry | null => apply(undoContent), [apply]);
  const redo = useCallback((): ContentEntry | null => apply(redoContent), [apply]);

  return {
    canUndo: state.history.length > 0, canRedo: state.future.length > 0, undoLabel: undoLabel(state), redoLabel: redoLabel(state),
    stamp: state.stamp, socialsEpoch: state.socialsEpoch, commit, undo, redo, reset,
  };
}
