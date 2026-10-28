# Flought: verified authentication and a modern account experience

> Status: local implementation and verification are complete on `codex/authentication-upgrade` as of 2026-10-27. Staging mail and OAuth checks, legacy-account upgrades, canonical Auth URL changes and production deployment remain release gates. This revision supersedes earlier authentication proposals in the conversation.
>
> For agentic workers: local implementation is recorded in `docs/authentication-upgrade-2026-10-27/HANDOFF.md`. Unchecked provider and staging items remain explicit acceptance gates. Do not deploy or enable Google to satisfy them.

**Goal:** Replace auto-confirmed signup and weak recovery/session handling with verified authentication, while preserving existing account access and delivering a modern account interface.

**Architecture:** Retain Supabase Auth and separate existing-account continuity from fresh mailbox proof. Enforce consistent rules in application authorization and current database gates; introduce durable recovery operations and keep authentication UI in account/auth route bundles.

**Tech stack:** Existing Next.js/React/TypeScript, Supabase Auth/PostgreSQL, existing transactional mail transport and Node test harness. No new dependency or font family is authorized by this plan.

## 1. Review outcome and decisions

Sonnet identified real security and implementation gaps. This revised plan addresses authentication before treating the login redesign as complete.

Two findings need correcting:

- The latest SQL handle normalizer already reserves `for`.
- `safeAuthReturn` already preserves validated template, design, purpose and layout selections. Extend its use across authentication flows rather than replacing it.

The 21 historical `email_confirmed_at` occurrences are not 21 active permission gates. Inventory the latest effective functions and distinguish authorization from reporting and email-recipient selection.

**Confirmed owner policies:**

- Preserve existing users' access to their owned pages, existing subscriptions, exports and cancellation.
- Require fresh mailbox proof and credential security checks before granting email-sensitive privileges.
- Keep Google disabled until the legacy-account upgrade requirement is satisfied. The owner explicitly chose delayed Google activation over accepting provider-level linking before proof.
- Develop the product-canvas login mockup alongside the security foundation; generate the revised mockup before UI implementation.

## 2. Stage 1 - Establish the security foundation

### Staging and email

- [ ] Establish a Supabase staging project and custom SMTP before testing real authentication delivery. Supabase's default sender is restricted and was documented as limited to two messages per hour at review time. [Supabase SMTP documentation](https://supabase.com/docs/guides/auth/auth-smtp)
- [ ] Version non-secret provider settings, email templates and exact redirect allowlists. Keep credentials in environment configuration, never in chat or the repository.
- [ ] Make authentication readiness explicit. Missing mail configuration must never restore automatic email confirmation.

### Separate continuity from mailbox verification

- [ ] Introduce `private.account_access_allowed(uuid)`: permits verified accounts and the explicitly recorded legacy cohort to retain existing account access.
- [ ] Introduce `private.account_verified(uuid)`: requires fresh, server-recorded proof for the account's current normalized email.
- [ ] Use versioned, server-managed `app_metadata`; do not add columns to managed `auth.users`. Read current database metadata for authorization. User-editable metadata and stale JWT metadata cannot establish verification. [Supabase authorization guidance](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [ ] Record the finite legacy cohort before cutover. Missing, malformed or outdated proof fails closed for verified privileges. A missing negative flag must not imply fresh verification.
- [ ] Add forward migrations updating the latest effective RLS helpers and RPCs covering profile access, private media, analytics, legacy transfers, reserved handles and billing. Preserve function signatures, grants and public-media behavior; do not rewrite historical migrations. Audit notification recipients separately.
- [ ] Require strict verification for reserved-handle claims, account linking, ownership transfers and billing-contact changes. Preserve existing subscription viewing and cancellation.

### Recovery, rate limits and request identity

- [ ] Replace the replayable HMAC-only recovery grant with a shared challenge record and atomic consume RPC. Bind its hashed nonce to the user, session, purpose and 15-minute application window.
- [ ] Make signup, resend and recovery limits use shared storage without memory fallback: quota exhaustion returns `429`; shared-store failure returns `503`. Do not silently change unrelated generic limiter behavior.
- [ ] Trust forwarded client addresses only through explicitly configured ingress rules.
- [ ] Unify secure-cookie calculation across authentication, ownership and recovery cookies.
- [ ] Verify account identity once per request and pass an explicit principal to downstream services. An unconfirmed account or authentication failure must never silently become a browser-cookie owner. Keep intentional legacy browser-owner flows explicit.

## 3. Stage 2 - Verified signup, legacy upgrades and account UI

### Signup and email responses

- [ ] Remove public signup's `auth.admin.createUser({ email_confirm: true })` behavior.
- [ ] For valid signup requests, return the same public **"Check your email for the next step"** response: new account -> confirmation; existing unconfirmed account -> confirmation resend; existing confirmed account -> safe sign-in reminder.
- [ ] Resolve those cases server-side without exposing account existence, provider identities or different public response bodies. Add auth-specific templates using the existing mail transport; do not reuse newsletter/billing queue semantics. Never queue plaintext passwords.
- [ ] Test provider behavior empirically instead of relying on empty-identity heuristics. Make delivery failures observable and retriable without exposing account existence.

### Confirmation and return context

- [ ] Support both PKCE exchange and purpose-validated `token_hash` redemption through `verifyOtp`.
- [ ] Support confirmation across devices and normalize expired links, OAuth cancellation and provider errors.
- [ ] Use an explicit confirmation action before redeeming email links to reduce scanner consumption. [Supabase email-template guidance](https://supabase.com/docs/guides/auth/auth-email-templates)
- [ ] Preserve validated creation selections through signup, resend, confirmation and sign-in. Keep the existing redirect allowlist.
- [ ] Never log passwords, callback codes or token hashes. Never mint recovery authorization from an ordinary signup or OAuth callback.

### Secure legacy-account upgrade

Use password recovery for already-confirmed legacy accounts; signup resend is insufficient.

- [ ] Require fresh recovery-email proof.
- [ ] Require password replacement.
- [ ] Check revocation of other sessions, including the provider's returned error.
- [ ] Only then write server-managed verification metadata bound to the current email.
- [ ] Track the stages durably. If password replacement succeeds but revocation fails, report the partial result and retry the unfinished security steps. Never repeat password replacement blindly or clear the legacy restriction early. Ambiguous outcomes require reauthentication.
- [ ] Preserve account UUIDs and ownership. Do not transfer existing private data solely because an email address matches. Ambiguous ownership requires explicit manual resolution.

### Modern account experience

- [ ] Generate and review the revised desktop/mobile mockup before UI implementation: porcelain, ink and cobalt styling with a real creator-page product canvas; form-first mobile layout.
- [ ] Provide clear sign-in, signup, check-email, resend, recovery and legacy-upgrade states.
- [ ] Support password managers, password visibility, accessible errors, keyboard focus and honest loading/success feedback.
- [ ] Keep this UI in account/auth route bundles, outside the homepage bundle.

## 4. Stage 3 - Sessions and Google

- [ ] Add explicit **Sign out this device** and **Sign out all devices** actions. Check provider errors and require appropriate reauthentication for normal password changes.
- [ ] Document the project's actual access-token expiry. Revocation does not invalidate an already-issued JWT immediately; sensitive authorization must check live session validity. Do not promise paid session-timeout features without verifying availability. [Supabase session behavior](https://supabase.com/docs/guides/auth/sessions)

**Google activation has a hard gate.** Supabase can automatically attach matching-email identities before the application callback; an application metadata flag cannot prevent that attachment. [Supabase identity linking](https://supabase.com/docs/guides/auth/auth-identity-linking)

- [ ] Keep Google disabled in both provider configuration and UI until the unresolved legacy cohort has completed secure upgrade or explicit manual resolution.
- [ ] Prove collision, credential-rotation and revocation behavior in staging before enabling it. Do not claim an application callback can prevent native automatic linking.
- [ ] Use official button assets, **"Continue with Google"**, and only `openid`, `email` and `profile` scopes. Verify consent-screen and publishing readiness separately. [Google branding requirements](https://developers.google.com/identity/branding-guidelines)

## 5. Verification and delivery

Treat **677 tests as the starting baseline**, not a newly measured result for this documentation save: rewrite assertions that intentionally encode auto-confirmed signup and add regressions. Preserve unrelated renderer fixtures and hashes.

- [ ] Test new, existing, unconfirmed and legacy signup/sign-in cases.
- [ ] Test missing or malformed metadata, email changes and attempts to forge verification.
- [ ] Exercise every effective SQL gate using real PostgreSQL staging tests; a SQLite model or mocked RPC is not evidence for production migration behavior.
- [ ] Test cross-device confirmation, expired/replayed links, scanner handling and callback-purpose confusion.
- [ ] Test concurrent recovery consumption, password-update ambiguity and revocation failures.
- [ ] Test shared limiter outages, forged forwarding headers and cookie security.
- [ ] Test explicit browser-owner flows without authentication downgrade.
- [ ] Test template-selection handoff, account switching and private draft preservation.
- [ ] Test Google collisions and sign-out behavior, including residual JWT validity.
- [ ] Review account screens at 320, 375, 430, 768, 1024 and 1440px, including keyboard navigation, autofill, reduced motion and failure states.
- [ ] Run `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` and both homepage bundle measurements. Prefix shell commands with RTK per AGENTS.md. The hard homepage limit remains **209,647 gzip bytes** for both the prerendered shell and served HTML.
- [ ] Implement focused stages with lower-model subagents for independent tasks, followed by parent review and corrections. Commit verified stages and maintain the session handoff during execution.

### Execution boundaries and open prerequisites

- Implementation was resumed on 2026-10-27. No new dependencies, font families, deployment or checkout activation are included. Forward SQL migrations are part of this authentication work; production application remains controlled separately.
- Start by checking current branches/worktrees and other agents' changes. Preserve existing unrelated local edits, persistent `.data`, creator content/uploads/themes, billing identity, existing asset URLs and frozen renderer hashes.
- If staging or SMTP is unavailable, record those checks as blocked and leave affected authentication features disabled. Provider recovery expiry/single-use behavior, password reauthentication requirements, enumeration behavior and actual project settings remain staging test cases, not assumptions.
- Rollback must disable affected new features rather than restore auto-confirmed signup.
- Previously identified authentication vulnerabilities remain unfixed by this plan save. Unrelated landing-preview retry work and broader product/live-service launch checks remain separate.

### Configuration checkpoint - 2026-10-27

- Read-only browser inspection confirmed Google is now enabled on the Flought production Supabase project, contrary to the deferred rollout gate above. The current repository still has no `signInWithOAuth` entry point and still auto-confirms signup. Recommend disabling the production Google provider until the legacy upgrade gate is satisfied; no setting was changed during this check.
- The Google Cloud Web client ID matches Supabase; its authorized redirect URI matches the provider callback `https://mvtrkjbrpouciqwrxost.supabase.co/auth/v1/callback`. A client secret is configured, but its correctness was not tested. No credentials are recorded here. Skip nonce checks and allow users without email are both off; Confirm email is on, but the current admin-created signup bypasses that setting.
- Supabase Site URL is `https://www.flought.com`, with only `https://www.flought.com/auth/callback` allowed. Public HTTP checks showed `https://www.flought.com/account` returns 308 to `https://flought.com/account`, which returns 200. Align Site URL to `https://flought.com` and add the exact apex callback during the authorized configuration update; verify the deployed `NEXT_PUBLIC_SITE_URL` independently. Keep Google's separate Supabase callback unchanged. Local callback URLs are not currently allowlisted.
- Google Cloud branding has no application homepage, privacy-policy URL, terms URL or authorized domain; the client has no JavaScript origins. Data access lists no configured scopes. Complete branding and declare only `openid`, email and profile before rollout; add a JavaScript origin if the chosen browser SDK flow requires it. Never request Gmail mailbox scopes for basic sign-in.
- Google audience is External / Testing, with no test users and Publish app disabled pending branding configuration. Testing is not a reliable production safety gate: Google documents an exception for basic OpenID/email/profile-only authentication. See [Google audience rules](https://support.google.com/cloud/answer/15549945?hl=en).
- Custom SMTP is already enabled through `smtp.resend.com` on port 465 with sender name Flought; the stored SMTP password is hidden. This is Google sign-in configuration, not Gmail SMTP. No email delivery, OAuth exchange, identity linking, account creation or provider-setting mutation was performed. The application upgrade remains deferred.

### Implementation checkpoint - 2026-10-27

- The production Google provider was subsequently disabled as required by the approved rollout gate; reopening the dashboard verified the saved disabled state. Existing credentials were preserved. Evidence: `docs/authentication-upgrade-2026-10-27/production-google-disabled.png`. No production migration, account change, mail delivery or deployment was performed.
- Five forward migrations, a finite-cohort Admin API cutover tool and versioned configuration/email templates are implemented. Root reran all 54 migrations and 14 scenarios on isolated local PostgreSQL 18.6; all passed. Eight cutover snapshot/failure/resume/path-safety tests passed. Staging remains unavailable to this workspace.
- API and UI authors completed their scope and review corrections. The full test suite reached 715 passing tests before the consolidated visual correction; final checks will be recorded in the delivery handoff. Old PKCE recovery links deliberately drain to a fresh-link request rather than authorize recovery from an ambiguous callback purpose; the token-hash flow uses explicit POST confirmation.
- The account product canvas uses an existing actual-render Persona capture instead of importing the creator renderer into authentication. This avoids pulling unrelated creator fonts/styles into the landing page.
- Local delivery, 2026-10-27: 715 tests, typecheck and lint pass. The production build generates 61 pages. Isolated PostgreSQL 18.6 applies 54 migrations and passes 14/14 scenarios, including `80-auth-foundation.sql`. Mocked account checks at 320, 375, 430, 768, 1024 and 1440px report no overflow or sub-44px targets; confirmation stays inert until POST; sign-out scopes, recovery and the legacy upgrade request match the API. Homepage JavaScript is 208,811 gzip bytes for both the prerendered shell and served HTML, 836 bytes under the 209,647 cap. CSS is 16,893 gzip bytes. Google stays off unless `FLOUGHT_GOOGLE_AUTH_ENABLED=true` and `auth_google_ready()` is true. Signup no longer auto-confirms. Evidence is in `docs/authentication-upgrade-2026-10-27/HANDOFF.md`. No staging mail, OAuth exchange, production migration or deployment was run.
