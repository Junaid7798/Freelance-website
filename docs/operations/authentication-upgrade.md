# Authentication upgrade cutover

This runbook seeds the finite pre-cutover account cohort without direct writes to `auth.users`. The CLI uses the Supabase Admin API and service-only cutover RPCs. It prints counts and user IDs only; manifests contain project URL, cutoff time, creation time, and user IDs, never email addresses or credentials.

## Required settings

The non-secret desired dashboard values are versioned in `auth-settings.example.json`. This file is a review checklist, not a Management API request body. Configure staging's own exact URLs separately; do not add a wildcard or local-development callbacks to production.

- Use a dedicated Supabase staging project with custom SMTP configured and verified before testing email delivery.
- Keep email confirmation enabled and automatic email confirmation disabled. Signup must not bypass provider confirmation.
- Keep Google disabled in the Supabase provider settings and in the application until `auth_google_ready()` is true and collision, credential-rotation, and revocation checks pass in staging. If enabled later, request only `openid`, `email`, and `profile`.
- Confirm `www.flought.com` redirects to the apex, then set the Supabase Site URL to `https://flought.com`. Allow the exact apex callback `https://flought.com/auth/callback` and the required staging callback. Keep the Google provider callback at Supabase's `/auth/v1/callback` URL.
- Keep confirmation and recovery templates generic. Signup resend links must carry `token_hash` and the fixed `type=signup` to `/account/confirm`; when using the SDK's `RedirectTo`, append `&token_hash={{ .TokenHash }}&type=signup`. Never use a template URL that redeems the token on GET. Do not include passwords, user metadata, or account-existence details in messages.
- Before rollout, stop sending legacy PKCE recovery links to `/auth/callback?next=/account/reset`. Those links intentionally expire to the reset-expired message; they never create recovery proof. Keep that callback mapping in place through the provider's maximum recovery-link lifetime, and direct anyone opening an old message to request a fresh recovery email. New links must use the inert confirmation screen and explicit POST redemption.
- Set `SUPABASE_URL` (or `NEXT_PUBLIC_SUPABASE_URL`) and `SUPABASE_SECRET_KEY` in the process environment. Never put the key in source, the manifest, or a shared shell transcript.

### Provider email templates

Use `supabase/templates/confirmation.html` for Supabase Confirm sign up and `supabase/templates/recovery.html` for Reset password. The templates deliberately use `TokenHash`, never `ConfirmationURL`, and open the inert application page before a person explicitly confirms. Disable email click tracking/link rewriting. The app supplies `RedirectTo` with a validated `next` query parameter for confirmation/resend; the template appends token hash and a static purpose. Test the rendered link in staging, including a selected template and opening on another device.

The app sends new-signup and recovery links through the existing Resend API transport; unconfirmed-account resend uses Supabase's configured SMTP/template. Both paths must be tested. A configured SMTP password alone does not configure the application's `RESEND_API_KEY`. Never expose the Google client secret to the frontend. Google's provider callback remains the Supabase URL, while application return URLs use the canonical Flought origin.

## Staging sequence

1. Take the usual database backup and confirm the service key targets the intended staging project.
2. Apply `20261027000100_auth_proof_foundation.sql` and `20261027000200_auth_recovery_operations.sql` only. These add metadata helpers, recovery storage, and the cutoff/finalization status; they do not replace the existing permission gates.
3. Create a new manifest at an absolute path outside `FLOUGHT_DATA_DIR` (and outside `.data` when unset). Dry-run is the default and makes no Auth or cutover writes:

   ```powershell
   node scripts/auth-cutover.mjs --manifest 'C:\secure-ops\auth-cutover-staging.json'
   ```

   Review the project and count in the terminal. Keep the manifest private because it contains account UUIDs. If the snapshot changes before apply, create a new manifest.
4. Seed the manifest's exact user IDs with the explicit apply flag:

   ```powershell
   node scripts/auth-cutover.mjs --manifest 'C:\secure-ops\auth-cutover-staging.json' --apply
   ```

   The script rechecks the project, cutoff, and complete pre-cutover user set. It rereads each user before updating `app_metadata`, preserves unrelated metadata, preserves already-valid strict proof, and never uses `user_metadata` as proof. Confirmed accounts without valid proof receive `legacy_access: true` and `needs_reverification: true`; unconfirmed accounts receive `legacy_access: false`. New users after the cutoff are excluded.
5. After reviewing the seeded cohort, validate it and finalize explicitly:

   ```powershell
   node scripts/auth-cutover.mjs --manifest 'C:\secure-ops\auth-cutover-staging.json' --apply --finalize
   ```

   Finalization is rejected if the manifest changed or a pre-cutover confirmed user has neither valid strict proof nor a valid v1 legacy marker. After finalization, `auth_google_ready()` remains false until every provider-confirmed account has strict proof for its current email and secured credentials.
6. Apply `20261027000300_auth_live_session_and_ownership_gates.sql` and the remaining forward auth gate migrations, then deploy the matching application code. Recheck owned-page continuity, private media with a revoked session, fresh-email gates, legacy upgrade retries, checkout, subscription viewing/cancel, and notification suppression.
7. Keep Google disabled until all legacy users finish secure upgrade or receive an explicit manual resolution. Test the provider's email-collision, password-change, and session-revocation behavior on staging before enabling it.

The CLI can safely resume a partial metadata seed with the same manifest and `--apply`. A failed per-user update stops the run; rerun only after reviewing the error. `--finalize` requires `--apply`, so the same cohort validation runs immediately before the finalize RPC.

## Rollback and production

Production migration application and provider-setting changes remain a separately controlled operation. Apply the foundation migrations, seed and finalize the reviewed manifest, and only then apply the gate migrations. Do not run all migrations through an unattended one-shot deployment that skips this pause.

If staging verification fails, keep Google disabled and do not deploy the gate migrations. If a gate migration is already deployed, disable affected sign-in features and roll forward with a reviewed fix; never restore auto-confirmed signup or remove strict proof requirements as a rollback shortcut. Preserve the manifest, seed counts, migration versions, and verification results in the operations record, without copying service credentials or emails into it.
