import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { requireSupabaseConfig, supabaseSecret } from './config';

type RateLimitDatabase = { public: { Functions: {
  rate_limit_consume: { Args: { p_key: string; p_limit: number; p_window_ms: number }; Returns: boolean };
} } };

export class SupabaseRateLimitStore {
  private readonly client;
  constructor() {
    const config = requireSupabaseConfig();
    this.client = createClient<RateLimitDatabase>(config.url, supabaseSecret(), { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  }
  async consumeAsync(key: string, limit: number, windowMs: number): Promise<{ allowed: boolean; error: boolean }> {
    try {
      const { data, error } = await this.client.rpc('rate_limit_consume', { p_key: key, p_limit: limit, p_window_ms: windowMs } as never);
      if (error) return { allowed: false, error: true };
      return { allowed: data === true, error: false };
    } catch {
      return { allowed: false, error: true };
    }
  }
}
