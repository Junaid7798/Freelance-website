'use client';

import { ReactElement, useEffect, useMemo, useRef, useState } from 'react';
import { checkHandleAvailability } from '@/lib/profileApi';
import { describeHandleInput, normalizeHandle } from '@/lib/handles';
import { Field } from './Fields';

const DEBOUNCE_MS = 400;
const HANDLE_FIELD_ID = 'studio-handle';

export type HandleAvailability = 'idle' | 'checking' | 'available' | 'taken' | 'invalid' | 'error';

export function HandleField({ username, profileId, savedUsername, disabled, onChange, onBlurSave, onAvailabilityChange }: {
  username: string; profileId: string; savedUsername: string; disabled: boolean;
  onChange: (username: string) => void; onBlurSave: () => Promise<boolean>;
  onAvailabilityChange?: (state: { availability: HandleAvailability; validationError: string | null }) => void;
}): ReactElement {
  const [remote, setRemote] = useState<{ handle: string; status: 'available' | 'taken' | 'error' } | null>(null);
  const timer = useRef<number | null>(null);
  const autoTimer = useRef<number | null>(null);
  const mounted = useRef(true);
  const saveRef = useRef(onBlurSave);
  const autoSaved = useRef<string | null>(null);

  useEffect(() => { saveRef.current = onBlurSave; }, [onBlurSave]);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const validation = describeHandleInput(username);
  const handle = validation.handle;
  const saved = normalizeHandle(savedUsername);
  const availability = useMemo((): HandleAvailability => {
    if (validation.error) return 'invalid';
    if (!handle) return 'idle';
    if (saved && handle === saved) return 'available';
    if (remote?.handle === handle) {
      if (remote.status === 'error') return 'error';
      return remote.status;
    }
    return 'checking';
  }, [validation.error, handle, saved, remote]);

  useEffect(() => {
    if (!handle || validation.error || (saved && handle === saved)) return;
    if (timer.current) window.clearTimeout(timer.current);
    const controller = new AbortController();
    timer.current = window.setTimeout(() => {
      void checkHandleAvailability(handle, profileId, controller.signal).then(status => {
        if (!mounted.current || controller.signal.aborted) return;
        setRemote({ handle, status });
      });
    }, DEBOUNCE_MS);
    return () => { controller.abort(); if (timer.current) window.clearTimeout(timer.current); };
  }, [handle, profileId, saved, validation.error]);

  useEffect(() => {
    onAvailabilityChange?.({ availability, validationError: validation.error });
  }, [availability, validation.error, onAvailabilityChange]);

  useEffect(() => {
    if (autoTimer.current) window.clearTimeout(autoTimer.current);
    if (disabled || !handle || availability !== 'available') return;
    if (saved && handle === saved) return;
    if (autoSaved.current === handle) return;
    autoTimer.current = window.setTimeout(() => {
      void saveRef.current().then(ok => { if (ok) autoSaved.current = handle; });
    }, DEBOUNCE_MS);
    return () => { if (autoTimer.current) window.clearTimeout(autoTimer.current); };
  }, [availability, disabled, handle, saved]);

  useEffect(() => {
    if (saved && handle === saved) autoSaved.current = handle;
  }, [saved, handle]);

  const hint = (availability === 'checking' ? 'Checking availability…' : '')
    || (availability === 'taken' ? 'That handle is already in use.' : '')
    || (availability === 'error' ? 'Could not check availability. Try again in a moment.' : '')
    || (handle ? `Your address: /${handle}` : 'Use letters, numbers, dots, underscores or hyphens. Reserved names are unavailable.');

  const blur = (): void => {
    if (disabled || !handle || availability !== 'available') return;
    if (saved && handle === saved) return;
    if (autoSaved.current === handle) return;
    void saveRef.current().then(ok => { if (ok) autoSaved.current = handle; });
  };

  const checking = availability === 'checking';
  const fieldError = validation.error || (availability === 'taken' ? 'That handle is already in use.' : '') || (availability === 'error' ? 'Could not verify handle availability.' : '');

  return <Field label="Handle" fieldId={HANDLE_FIELD_ID} value={username} autoComplete="username" maxLength={60} placeholder="yourname"
    disabled={disabled} onChange={onChange} onBlur={blur} hint={hint} hintLive
    error={fieldError} ariaBusy={checking} />;
}

export function publishHandleReason(username: string, savedUsername: string, availability: HandleAvailability): string | null {
  const validation = describeHandleInput(username);
  if (validation.error) return validation.error;
  const handle = validation.handle || normalizeHandle(username);
  const saved = normalizeHandle(savedUsername);
  if (!handle) return 'Add and save a valid handle in Settings before publishing.';
  if (availability === 'checking') return 'Waiting for handle availability…';
  if (availability === 'error') return 'Could not verify handle availability. Try again in Settings.';
  if (availability === 'taken') return 'Choose an available handle in Settings.';
  const committed = Boolean(saved && handle === saved);
  if (!committed) return 'Save your handle in Settings before publishing.';
  if (availability === 'available' || availability === 'idle') return null;
  return 'Confirm your handle in Settings before publishing.';
}
