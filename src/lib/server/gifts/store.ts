import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { requireSupabaseConfig, supabaseSecret } from '../config';
import { HttpError } from '../http';
import { isRecord } from '../../handles';
import type { AdminAccountRow, AdminCheckoutRow, AdminDomainRow, AdminLeadRow, AdminMailRow, AdminOperations, AdminPageRow, GiftCodeRow, GiftOverview, PlanGrantLabel } from '../../gifts/view';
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

function optionalText(value: unknown): string | null {
  return typeof value === 'string' && value ? value : null;
}

function count(value: unknown): number {
  const number = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(number) ? number : 0;
}

function rows<T>(value: unknown, map: (item: Record<string, unknown>) => T): T[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => {
    if (!isRecord(item)) throw new HttpError(503, 'The admin summary could not be read.');
    return map(item);
  });
}

function grantOf(value: unknown): PlanGrantLabel {
  return value === 'paid' || value === 'trial' || value === 'gift' ? value : 'free';
}

export function parseOverview(value: unknown): GiftOverview {
  if (!isRecord(value) || !isRecord(value.counts) || !Array.isArray(value.codes) || !Array.isArray(value.pages)) throw new HttpError(503, 'The admin summary could not be read.');
  const counts = value.counts;
  const operations = isRecord(value.operations) ? value.operations : {};
  return {
    counts: {
      pages: count(counts.pages), published: count(counts.published), pro: count(counts.pro), openCodes: count(counts.openCodes),
      accounts: count(counts.accounts), leads: count(counts.leads), assets: count(counts.assets), views7: count(counts.views7), clicks7: count(counts.clicks7),
      mailWaiting: count(counts.mailWaiting), checkouts: count(counts.checkouts), founderClaimed: count(counts.founderClaimed), domains: count(counts.domains),
    },
    operations: { billingEnvironment: optionalText(operations.billingEnvironment) || 'unset', quotaEnforcement: operations.quotaEnforcement === true, analyticsEnabled: operations.analyticsEnabled === true, trialsEnabled: operations.trialsEnabled === true } satisfies AdminOperations,
    accounts: rows(value.accounts, (item): AdminAccountRow => ({ email: text(item.email, 'an account'), confirmed: item.confirmed === true, createdAt: text(item.createdAt, 'a date'), lastSignInAt: optionalText(item.lastSignInAt), pages: count(item.pages) })),
    codes: rows(value.codes, (item): GiftCodeRow => {
      if (!Array.isArray(item.redeemedBy)) throw new HttpError(503, 'The admin summary could not be read.');
      return { id: text(item.id, 'a code'), code: text(item.code, 'a code'), label: text(item.label, 'a label'), redeemed: count(item.redeemed), max: count(item.max), revoked: item.revoked === true, createdAt: text(item.createdAt, 'a date'),
        redeemedBy: item.redeemedBy.map((redemption) => {
          if (!isRecord(redemption)) throw new HttpError(503, 'The admin summary could not be read.');
          return { handle: text(redemption.handle, 'a page'), at: text(redemption.at, 'a date') };
        }) };
    }),
    pages: rows(value.pages, (item): AdminPageRow => {
      if (item.plan !== 'pro' && item.plan !== 'free') throw new HttpError(503, 'The admin summary could not be read.');
      return { id: text(item.id, 'a page'), handle: text(item.handle, 'a page'), displayName: optionalText(item.displayName) || text(item.handle, 'a page'), published: item.published === true, publishedAt: optionalText(item.publishedAt),
        plan: item.plan, grant: grantOf(item.grant), source: optionalText(item.source), endsAt: optionalText(item.endsAt), owner: optionalText(item.owner), revision: count(item.revision),
        createdAt: optionalText(item.createdAt), updatedAt: optionalText(item.updatedAt), blocks: count(item.blocks), leads: count(item.leads), assets: count(item.assets), views7: count(item.views7), clicks7: count(item.clicks7) };
    }),
    leads: rows(value.leads, (item): AdminLeadRow => ({ email: text(item.email, 'a subscriber'), handle: text(item.handle, 'a page'), at: text(item.at, 'a date') })),
    mail: rows(value.mail, (item): AdminMailRow => ({ handle: optionalText(item.handle), status: text(item.status, 'mail'), attempts: count(item.attempts), error: optionalText(item.error), at: text(item.at, 'a date') })),
    checkouts: rows(value.checkouts, (item): AdminCheckoutRow => ({ handle: optionalText(item.handle), product: text(item.product, 'a checkout'), amountCents: count(item.amountCents), status: text(item.status, 'a checkout'), environment: optionalText(item.environment) || 'unset', at: text(item.at, 'a date') })),
    domains: rows(value.domains, (item): AdminDomainRow => ({ hostname: text(item.hostname, 'a domain'), handle: optionalText(item.handle), hostnameStatus: optionalText(item.hostnameStatus) || 'unknown', sslStatus: optionalText(item.sslStatus) || 'unknown', updatedAt: text(item.updatedAt, 'a date') })),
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
