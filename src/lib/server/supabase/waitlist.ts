import { privilegedDataClient } from '@/lib/auth/server';
import type { WaitlistInput } from '../../waitlist';
import type { WaitlistRepository } from '../repositories/types';
import { databaseError } from './results';

export const supabaseWaitlist: WaitlistRepository = {
  async captureWaitlist(input: WaitlistInput): Promise<void> {
    const { error } = await privilegedDataClient().rpc('capture_waitlist', {
      p_email: input.email, p_audience: input.audience, p_handle: input.handle, p_source: input.source,
    });
    databaseError(error);
  },
};
