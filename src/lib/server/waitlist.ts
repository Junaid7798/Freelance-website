import { selectRepositories } from './repositories/select';
import type { WaitlistInput } from '../waitlist';

export async function captureWaitlist(input: WaitlistInput): Promise<void> {
  return selectRepositories().waitlist.captureWaitlist(input);
}
