import { useEffect, useRef, useState, type RefObject, type Dispatch, type SetStateAction } from 'react';
import type { CreatorProfile } from '@/lib/types';
import type { PreviewEditRequest, PreviewEditTarget } from '@/lib/studio/previewEditing';
import { revealUnderStickyBars } from './editorReveal';

interface Result {
  identityOpen: boolean; setIdentityOpen: Dispatch<SetStateAction<boolean>>;
  headingRef: RefObject<HTMLHeadingElement | null>; nameRef: RefObject<HTMLDivElement | null>;
  bioRef: RefObject<HTMLDivElement | null>; avatarRef: RefObject<HTMLDivElement | null>;
  socialsRef: RefObject<HTMLDivElement | null>; blockRef: RefObject<HTMLDivElement | null>;
}

const IDENTITY_KINDS = ['name', 'bio', 'avatar'];

/** A block is focused only once it is the selected one, and an identity field only once the identity card is open. */
function readyToFocus(target: PreviewEditTarget | undefined, selected: string | null, identityOpen: boolean): boolean {
  if (target?.kind === 'block' && selected !== target.blockId) return false;
  return identityOpen || !target || !IDENTITY_KINDS.includes(target.kind);
}

function focusableSelector(kind: string | undefined): string {
  if (kind === 'avatar') return 'button:not([disabled])';
  return kind === 'socials' ? 'input[type="url"]' : 'input,textarea';
}

export function useContentEditRequest(profile: CreatorProfile, selected: string | null, request: PreviewEditRequest | null | undefined, onMissing: (notice: string) => void): Result {
  const [identityOpen, setIdentityOpen] = useState(!profile.displayName);
  const [handled, setHandled] = useState<number | null>(null);
  const focused = useRef<number | null>(null);
  const missingReported = useRef<number | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const name = useRef<HTMLDivElement>(null);
  const bio = useRef<HTMLDivElement>(null);
  const avatar = useRef<HTMLDivElement>(null);
  const socials = useRef<HTMLDivElement>(null);
  const block = useRef<HTMLDivElement>(null);
  const valid = request?.profileId === profile.id ? request : null;
  const target = valid?.target;
  const missing = target?.kind === 'block' && !profile.blocks.some(item => item.id === target.blockId);
  if (valid && handled !== valid.requestId) {
    setHandled(valid.requestId);
    if (target && ['name', 'bio', 'avatar'].includes(target.kind)) setIdentityOpen(true);
  }

  useEffect(() => {
    if (!valid || target?.kind === 'cover' || target?.kind === 'section') return;
    if (missing) {
      if (missingReported.current === valid.requestId) return;
      missingReported.current = valid.requestId;
      heading.current?.focus();
      onMissing('That content is no longer on this page. You can choose another item below.');
      return;
    }
    if (focused.current === valid.requestId) return;
    if (!readyToFocus(target, selected, identityOpen)) return;
    const containers = { name, bio, avatar, socials, block };
    const container = target ? containers[target.kind]?.current : null;
    const input = container?.querySelector<HTMLElement>(focusableSelector(target?.kind));
    if (!input) return;
    focused.current = valid.requestId;
    // The introduction and social links are small cards: show the whole card under the sticky bars, then focus inside it. A block keeps the browser's own scroll.
    if (target?.kind === 'block') { input.focus(); return; }
    input.focus({ preventScroll: true });
    revealUnderStickyBars(input.closest<HTMLElement>('.studio-section') ?? container);
  }, [valid, target, missing, selected, identityOpen, onMissing]);

  return { identityOpen, setIdentityOpen, headingRef: heading, nameRef: name, bioRef: bio, avatarRef: avatar, socialsRef: socials, blockRef: block };
}
