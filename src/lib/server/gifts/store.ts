import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { requireSupabaseConfig, supabaseSecret } from '../config';
import { HttpError } from '../http';
import { isRecord } from '../../handles';
import type { GiftOverview } from '../../gifts/view';
import type { Json } from '../supabase/databaseTypes';

type Rpc<Args> = { Args: Args; Returns: Json };
interface GiftDatabase { public: {
  Tables: Record<never, never>; Views: Record<never, never>; Enums: Record<never, never>; CompositeTypes: Record<never, never>;
  Functions: {
    redeem_gift_code: Rpc<{ p_code: string; p_user_id: string; p_handle: string }>;
    admin_create_gift_codes: Rpc<{ p_label: string; p_max_redemptions: number; p_codes: string[] }>;
    admin_revoke_gift_code: Rpc<{ p_id: string }>;
    admin_end_gifted_plan: Rpc<{ p_profile_id: string }>;
    admin_gift_overview: Rpc<Record<string, never>>;
  };
} }

function text(value: unknown, label: string): string {
  if (typeof value !== 'string' || !value) throw new HttpError(503, `The admin summary is missing ${label}.`);
  return value;
}

function count(value: unknown): number {
  const number = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(number)) throw new HttpError(503, 'The admin summary could not be read.');
  return number;
}

export function parseOverview(value: unknown): GiftOverview {
  if (!isRecord(value) || !isRecord(value.counts) || !Array.isArray(value.codes) || !Array.isArray(value.pages)) throw new HttpError(503, 'The admin summary could not be read.');
  const counts = value.counts;
  return {
    counts: { pages: count(counts.pages), published: count(counts.published), pro: count(counts.pro), openCodes: count(counts.openCodes) },
    codes: value.codes.map((item) => {
      if (!isRecord(item) || !Array.isArray(item.redeemedBy)) throw new HttpError(503, 'The admin summary could not be read.');
      return { id: text(item.id, 'a code'), code: text(item.code, 'a code'), label: text(item.label, 'a label'),
        redeemed: Number(item.redeemed), max: Number(item.max), revoked: item.revoked === true, createdAt: text(item.createdAt, 'a date'),
        redeemedBy: item.redeemedBy.map((redemption) => {
          if (!isRecord(redemption)) throw new HttpError(503, 'The admin summary could not be read.');
          return { handle: text(redemption.handle, 'a page'), at: text(redemption.at, 'a date') };
        }) };
    }),
    pages: value.pages.map((item) => {
      if (!isRecord(item) || (item.plan !== 'pro' && item.plan !== 'free')) throw new HttpError(503, 'The admin summary could not be read.');
      return { id: text(item.id, 'a page'), handle: text(item.handle, 'a page'), published: item.published === true, plan: item.plan,
        source: typeof item.source === 'string' ? item.source : null, endsAt: typeof item.endsAt === 'string' ? item.endsAt : null,
        owner: typeof item.owner === 'string' ? item.owner : null };
    }),
  };
}

export class GiftStore {
  private readonly client: SupabaseClient<GiftDatabase>;
  constructor(client?: SupabaseClient<GiftDatabase>) {
    const config = requireSupabaseConfig();
    this.client = client || createClient<GiftDatabase>(config.url, supabaseSecret(), { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  }
  private async call<K extends keyof GiftDatabase['public']['Functions']>(name: K, args: GiftDatabase['public']['Functions'][K]['Args']): Promise<Json> {
    const { data, error } = await this.client.rpc(name, args);
    if (error) {
      const match = /^PT(400|401|403|404|409)$/.exec(error.code || '');
      if (match) throw new HttpError(Number(match[1]), error.message);
      throw new HttpError(503, 'Gift codes are unavailable. Please retry shortly.');
    }
    return data;
  }
  overview(): Promise<GiftOverview> { return this.call('admin_gift_overview', {}).then(parseOverview); }
  create(label: string, max: number, codes: string[]): Promise<Json> { return this.call('admin_create_gift_codes', { p_label: label, p_max_redemptions: max, p_codes: codes }); }
  revoke(id: string): Promise<Json> { return this.call('admin_revoke_gift_code', { p_id: id }); }
  endGift(profileId: string): Promise<Json> { return this.call('admin_end_gifted_plan', { p_profile_id: profileId }); }
  redeem(code: string, userId: string, handle: string): Promise<Json> { return this.call('redeem_gift_code', { p_code: code, p_user_id: userId, p_handle: handle }); }
}
