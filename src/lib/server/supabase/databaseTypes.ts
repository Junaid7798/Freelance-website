export type Json = string | number | boolean | null | Json[] | { [key: string]: Json | undefined };
type Rpc<Args> = { Args: Args; Returns: Json };
type SaveArgs = { p_profile: Json; p_publish: boolean; p_revision: number };
type AssetArgs = { p_id: string; p_mime: string; p_byte_size: number };

export interface Database {
  public: {
    Tables: Record<never, never>;
    Views: Record<never, never>;
    Functions: {
      auth_email_state: Rpc<{ p_email: string }>;
      auth_google_ready: Rpc<Record<string, never>>;
      builder_layout_schema_version: Rpc<Record<string, never>>;
      auth_session_is_active: Rpc<{ p_user_id: string; p_session_id: string }>;
      finalize_auth_cutover: Rpc<Record<string, never>>;
      auth_cutover_status: Rpc<Record<string, never>>;
      begin_account_recovery: Rpc<{
        p_nonce_hash: string; p_user_id: string; p_session_id: string; p_purpose: string; p_email: string;
      }>;
      consume_account_recovery: Rpc<{
        p_nonce_hash: string; p_user_id: string; p_session_id: string; p_purpose: string; p_email: string;
      }>;
      advance_account_recovery: Rpc<{ p_operation_id: string; p_stage: string }>;
      get_published_profile: Rpc<{ p_handle: string }>;
      account_get_editor_profile: Rpc<{ p_handle?: string }>;
      legacy_get_editor_profile: Rpc<{ p_owner_hash: string; p_handle?: string }>;
      account_save_editor_profile: Rpc<SaveArgs & { p_user_id: string }>;
      legacy_save_editor_profile: Rpc<SaveArgs & { p_owner_hash: string }>;
      capture_profile_lead: Rpc<{ p_handle: string; p_email: string }>;
      capture_waitlist: Rpc<{ p_email: string; p_audience: string; p_handle: string | null; p_source: string | null }>;
      account_read_subscribers: Rpc<{ p_handle: string }>;
      legacy_read_subscribers: Rpc<{ p_owner_hash: string; p_handle: string }>;
      account_register_asset: Rpc<AssetArgs & { p_user_id: string }>;
      legacy_register_asset: Rpc<AssetArgs & { p_owner_hash: string }>;
      account_get_asset: Rpc<{ p_id: string }>;
      legacy_get_asset: Rpc<{ p_owner_hash: string; p_id: string }>;
      get_public_asset: Rpc<{ p_id: string }>;
      claim_legacy_profiles: Rpc<{ p_user_id: string; p_legacy_hash: string }>;
      preview_legacy_claim: Rpc<{ p_user_id: string; p_legacy_hash: string }>;
      discard_failed_asset: Rpc<{ p_id: string; p_object_path: string }>;
      resolve_public_hostname: Rpc<{ p_host: string }>;
      account_connect_hostname: Rpc<{ p_handle: string; p_host: string }>;
      account_get_hostname: Rpc<{ p_handle: string }>;
      service_upsert_custom_hostname: Rpc<{ p_row: Json }>;
      service_count_custom_hostnames: Rpc<Record<string, never>>;
      service_hostname_exists: Rpc<{ p_hostname: string }>;
      service_sync_custom_hostname: Rpc<{
        p_hostname: string;
        p_provider_id: string | null;
        p_hostname_status: string;
        p_ssl_status: string;
        p_verification: Json;
      }>;
      claim_mail_notices: Rpc<Record<string, never>>;
      queue_renewal_reminders: Rpc<{ p_lead_days?: number }>;
      claim_renewal_reminders: Rpc<Record<string, never>>;
      complete_mail_notice: Rpc<{ p_id: string; p_provider_id: string | null; p_error: string | null }>;
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
}

export function toJson(value: unknown): Json {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (Array.isArray(value)) return value.map(toJson);
  if (typeof value !== 'object' || value === null) throw new Error('This value cannot be stored as JSON.');
  const result: { [key: string]: Json } = {};
  for (const [key, item] of Object.entries(value)) if (item !== undefined) result[key] = toJson(item);
  return result;
}
