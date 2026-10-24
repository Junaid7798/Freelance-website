import type { Json } from '../supabase/databaseTypes';
type Rpc<Args> = { Args: Args; Returns: Json };
export type BillingQueueHealth = {
  deadEvents: number;
  overdueEvents: number;
  uncertainCheckouts: number;
  unresolvedEvents: number;
  founderUnassigned: number;
};
export type BillingFunctions = {
  billing_prepare_checkout: Rpc<{ p_account_id: string; p_profile_id: string; p_product: string; p_request_key: string; p_provider_product: string; p_amount: number; p_environment: string }>;
  billing_attach_checkout: Rpc<{ p_id: string; p_session: string; p_url: string }>;
  billing_account_state: Rpc<{ p_account_id: string; p_profile_id: string }>;
  billing_account_profile: Rpc<{ p_account_id: string; p_handle: string }>;
  billing_find_checkout: Rpc<{ p_id?: string; p_session?: string; p_subscription?: string }>;
  billing_receive_event: Rpc<{ p_id: string; p_hash: string; p_type: string; p_hint: Json }>;
  billing_claim_event: Rpc<{ p_token: string; p_id?: string }>;
  billing_finish_event: Rpc<{ p_id: string; p_token: string; p_error?: string }>;
  billing_lock_checkout: Rpc<{ p_id: string; p_token: string }>;
  billing_reconcile_candidates: Rpc<{ p_environment: string }>;
  billing_queue_health: Rpc<Record<string, never>>;
  billing_apply_snapshot: Rpc<{ p_id: string; p_token: string; p_snapshot: Json; p_event_id?: string }>;
  billing_record_subscription_terms: Rpc<{ p_id: string; p_token: string; p_cancel_at_period_end: boolean; p_next_billing_at?: string | null }>;
  billing_mark_cancel_requested: Rpc<{ p_checkout: string; p_account_id: string }>;
  billing_account_subscriptions: Rpc<{ p_account_id: string }>;
  billing_release_founder_reservations: Rpc<Record<string, never>>;
  billing_early_places_left: Rpc<Record<string, never>>;
  rate_limit_windows_cleanup: Rpc<Record<string, never>>;
}
export interface BillingDatabase { public: {
  Tables: Record<never, never>; Views: Record<never, never>; Functions: BillingFunctions;
  Enums: Record<never, never>; CompositeTypes: Record<never, never>;
} }
