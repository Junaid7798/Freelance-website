import { HttpError } from './http';
import { dataBackend } from './config';
import { rateLimitStorageKey } from './rateLimitKey';
import { allowSharedOrLocal, secondsUntilWindowEnds } from './rateLimitWindow';
import { SupabaseRateLimitStore } from './rateLimitSupabase';

export interface RateLimitStore {
  consume(key: string, limit: number, windowMs: number): boolean;
}

class MemoryRateLimitStore implements RateLimitStore {
  private readonly buckets = new Map<string, { count: number; reset: number }>();

  consume(key: string, limit: number, windowMs: number): boolean {
    const now = Date.now();
    const current = this.buckets.get(key);
    if (!current || current.reset <= now) {
      this.buckets.set(key, { count: 1, reset: now + windowMs });
      return true;
    }
    if (current.count >= limit) return false;
    current.count += 1;
    return true;
  }
}

const memoryStore = new MemoryRateLimitStore();
let sharedStore: SupabaseRateLimitStore | undefined;
let store: RateLimitStore = memoryStore;

export function setRateLimitStore(next: RateLimitStore): void {
  store = next;
}

export function useInMemoryRateLimitStore(): void {
  sharedStore = undefined;
  store = memoryStore;
}

function sharedRateLimitStore(): SupabaseRateLimitStore {
  if (!sharedStore) sharedStore = new SupabaseRateLimitStore();
  return sharedStore;
}

let reportedSharedFailure = false;

function noteSharedFailure(): void {
  if (reportedSharedFailure) return;
  reportedSharedFailure = true;
  console.error(JSON.stringify({ scope: 'rate-limit', shared: 'unavailable' }));
}

export async function assertRateLimit(key: string, limit: number, windowMs: number, message = 'Too many requests. Please wait and try again.'): Promise<void> {
  const storageKey = rateLimitStorageKey(key);
  let shared: { allowed: boolean; error: boolean } | null = null;
  if (dataBackend() === 'supabase' && store === memoryStore) {
    try {
      shared = await sharedRateLimitStore().consumeAsync(storageKey, limit, windowMs);
      if (shared.error) noteSharedFailure();
    } catch (error) {
      if (error instanceof HttpError) throw error;
      shared = { allowed: false, error: true };
      noteSharedFailure();
    }
  }
  const localAllowed = shared && !shared.error ? true : store.consume(storageKey, limit, windowMs);
  if (!allowSharedOrLocal(shared, localAllowed)) throw new HttpError(429, message);
}

export async function assertAuthRateLimit(key: string, limit: number, windowMs: number, message = 'Too many attempts. Please wait and try again.'): Promise<void> {
  const storageKey = rateLimitStorageKey(key);
  if (dataBackend() !== 'supabase' || store !== memoryStore) {
    if (!store.consume(storageKey, limit, windowMs)) throw new HttpError(429, message, Math.ceil(windowMs / 1000));
    return;
  }
  let result: { allowed: boolean; error: boolean };
  try {
    result = await sharedRateLimitStore().consumeAsync(storageKey, limit, windowMs);
  } catch {
    result = { allowed: false, error: true };
  }
  if (result.error) {
    noteSharedFailure();
    throw new HttpError(503, 'Authentication is temporarily unavailable. Please retry shortly.');
  }
  if (!result.allowed) throw new HttpError(429, message, secondsUntilWindowEnds(windowMs));
}
