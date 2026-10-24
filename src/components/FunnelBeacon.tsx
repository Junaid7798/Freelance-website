'use client';

import { useEffect } from 'react';
import { reportFunnel } from '@/lib/funnelClient';
import type { ClientFunnelStep, FunnelAudience } from '@/lib/funnel';

// Counts one page view for a funnel step. Renders nothing; reportFunnel sends it once per page load.
export function FunnelBeacon({ step, audience }: { step: ClientFunnelStep; audience?: FunnelAudience }): null {
  useEffect(() => { reportFunnel(step, audience); }, [step, audience]);
  return null;
}
