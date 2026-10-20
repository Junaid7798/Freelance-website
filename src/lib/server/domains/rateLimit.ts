import { assertRateLimit } from '../limits';

export async function assertDomainConnectLimit(owner: string, hostname: string): Promise<void> {
  await assertRateLimit(`domains:connect:${owner}:${hostname}`, 5, 60_000, 'Wait before connecting another domain.');
}

export async function assertDomainPollLimit(owner: string, hostname: string): Promise<void> {
  await assertRateLimit(`domains:poll:${owner}:${hostname}`, 1, 30_000, 'Wait 30 seconds before checking domain status again.');
}
