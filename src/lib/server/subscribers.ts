import { selectRepositories } from './repositories/select';
import type { Subscriber } from './repositories/types';

export type { Subscriber } from './repositories/types';

export async function captureSubscriber(handle: string, address: string): Promise<void> {
  return selectRepositories().subscribers.captureSubscriber(handle, address);
}

export async function readSubscribers(handle: string, owner: string): Promise<Subscriber[]> {
  return selectRepositories().subscribers.readSubscribers(handle, owner);
}
