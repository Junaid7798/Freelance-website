import type { Json } from '../supabase/databaseTypes';
type Rpc<Args> = { Args: Args; Returns: Json };
export type AnalyticsFunctions = {
  get_published_profile: Rpc<{ p_handle: string }>;
  ingest_traffic_event: Rpc<{ p_handle: string; p_kind: string; p_block_id: string | null; p_delivery_key: string; p_country: string | null; p_device: string | null; p_browser: string | null }>;
  account_read_traffic: Rpc<{ p_handle: string; p_days: number }>;
  account_reserve_audit: Rpc<{ p_target: string; p_strategy: string }>;
  account_read_audit: Rpc<{ p_id: string }>;
  finish_audit_run: Rpc<{ p_id: string; p_user_id: string; p_report: Json | null }>;
};
export interface AnalyticsDatabase { public: {
  Tables: Record<never, never>; Views: Record<never, never>; Functions: AnalyticsFunctions;
  Enums: Record<never, never>; CompositeTypes: Record<never, never>;
} }
