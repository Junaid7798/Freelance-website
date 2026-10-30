'use client';

import { useEffect, useState } from 'react';
import { ACCOUNT_RESEND_COOLDOWN_SECONDS } from '@/lib/auth/copy';

/** Counts down from the moment an email went out, so a second click cannot send a second email straight away. */
export function useResendCooldown(sentAt: number, busy: boolean): { cooldown: number; label: (idle: string) => string } {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!sentAt) return;
    const timer = window.setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= sentAt + ACCOUNT_RESEND_COOLDOWN_SECONDS * 1000) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [sentAt]);
  const cooldown = sentAt ? Math.min(ACCOUNT_RESEND_COOLDOWN_SECONDS, Math.max(0, Math.ceil((sentAt + ACCOUNT_RESEND_COOLDOWN_SECONDS * 1000 - now) / 1000))) : 0;
  return { cooldown, label: idle => busy ? 'Sending…' : cooldown > 0 ? `${idle} (wait ${cooldown}s)` : idle };
}
