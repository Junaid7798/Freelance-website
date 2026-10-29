# Flought Accounts and Data Migration Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add recoverable accounts and shared production persistence without losing legacy ownership, private drafts, subscribers, revisions or images.

**Architecture:** Introduce async repositories around the current SQLite behavior, then add Supabase adapters with separately exposed published data. A claim transaction requires both the existing browser capability and a confirmed-email account. Migration is rehearsed and idempotent before the write-fenced cutover.

**Tech Stack:** Existing Node/TypeScript tests; proposed `@supabase/ssr` and `@supabase/supabase-js`, Supabase Auth/Postgres/Storage and versioned SQL migrations. Approve package/CLI additions first.

---

## Chunk 1: Repository seam and schema

**Modify:** `src/lib/server/{profiles,subscribers,assets,http}.ts`, `src/app/api/{profiles,leads}/route.ts`, `src/app/[username]/page.tsx`, `tests/{persistence,api,assets}.test.cjs`.

**Create:** `src/lib/server/repositories/{types,sqlite,select}.ts`, focused `src/lib/server/supabase/{profiles,subscribers,assets}.ts`, `tests/repository-contract.test.cjs`, `supabase/migrations/20261019000100_profiles.sql`, `supabase/migrations/20261019000200_access.sql`.

- [ ] Record the existing response contract: `profile`, `revision`, `published`, `isPublishedVersion`, `canEdit`; preserve status/error semantics, handle uniqueness and atomic save/publish/rename.
- [ ] Add contract tests for two owners, stale revisions, private edits versus public metadata, lead deduplication and rename. Run `rtk proxy node --test tests/repository-contract.test.cjs`; expect failure before the seam exists.
- [ ] Define typed Promise-returning operations for published/editor reads, save/publish, capture/list/export and image operations. Make existing callers explicitly await them, including both metadata and page resolution. Update synchronous test assertions to await/reject appropriately.
- [ ] First run the unchanged SQLite behavior through the async contract. Confirm the full regression suite still passes before adding the remote adapter (308 tests as of 20 October 2026). Backend selection is explicit; production never silently falls back on outage.
- [ ] Create stable server-generated profile IDs and a unique normalized handle. Store draft/private ownership separately from a published-only table. Leads reference stable profile ID, not mutable handle. Preserve legacy payload IDs via a migration mapping rather than assuming they are globally unique UUIDs.
- [ ] Add `owner_user_id`, private `legacy_owner_hash`, revision/timestamps, claim history and asset mappings. During transition require exactly one effective owner mode; compare-and-swap revisions and ownership changes run transactionally in Postgres functions.
- [ ] Enable RLS and explicit grants on every exposed table/function. Anonymous access may read only the published projection. Owner draft/subscriber/asset writes use verified identity; billing/claim/provider/outbox tables have no direct browser write grants. Harden privileged function search paths and caller checks.
- [ ] Add real local/staging database allow/deny tests for anonymous, owner A, owner B and trusted worker roles. A JavaScript mock passing does not prove RLS. Use approved Supabase CLI/database tooling separately from the Node unit suite.

**Acceptance:** no row containing draft JSON is anonymously readable; JSON `owner`, `isVerified` or `planStatus` cannot grant privilege; publish and rename retain revision/conflict behavior.

## Chunk 2: Sign-in, recovery and explicit legacy claim

**Create:** `src/lib/auth/{browser,server,redirects}.ts`, `src/app/auth/sign-in/page.tsx`, `src/app/auth/callback/route.ts`, `src/app/api/account/claim/route.ts`, `src/lib/server/legacyClaims.ts`, `src/components/account/LegacyClaim.tsx`, `tests/{auth,legacy-claim}.test.cjs`.

**Modify:** `src/lib/server/http.ts`, `src/components/studio/useStudioProfile.ts`, `src/lib/studio/recovery.ts`, `src/app/analytics/page.tsx`, relevant navigation and installed-version `src/proxy.ts` if required for session refresh.

- [x] Email+password sign-up with instant confirmation: `POST /api/auth/sign-up` sets `email_confirm: true`; RPCs gate on `email_confirmed_at`. Sign-in and sign-up on `/account` and Studio share one copy source.
- [x] Password reset by emailed link: `POST /api/auth/reset`, recovery via `/auth/callback`, `/account/reset`, and `POST /api/auth/reset/confirm`. Confirm requires the HttpOnly HMAC cookie `flought_recovery_proof` (15 min, derived from the Supabase secret) and revokes other sessions.
- [ ] **Owner:** Configure Supabase Auth custom SMTP to a verified Flought sender on Resend; add `${NEXT_PUBLIC_SITE_URL}/auth/callback` to Supabase redirect URLs. Read installed Next authentication/proxy/cache guides and current Supabase SSR guidance before changing refresh APIs.
- [ ] Test sign-in expiry, invalid callback, unapproved external `next` URL, session refresh, sign-out and returning on a second device. Implement cookie-based PKCE and generic errors without account enumeration. Verify claims/user on the server; do not authorize from `getSession()` alone.
- [ ] Keep service/secret keys server-only. Normal account operations use the verified user context and RLS; narrowly privileged migration/claim code rechecks both proofs before touching any ownership row.
- [ ] Display an explicit claim summary for every eligible profile attached to the current capability, including attached leads/assets. Require the current capability hash and confirmed-email account in one transactional claim; never match by handle, email, local recovery or public data alone.
- [ ] Test missing/forged proof, concurrent claim to different accounts, repeat same-account claim, wrong owner and atomic multi-page/asset transfer. Claimed records deny the old cookie alone; unclaimed records retain legacy access and public publication during the transition.
- [ ] Keep inaccessible unclaimed records intact. Explain that losing the legacy cookie before claiming cannot be solved by entering the public handle; record any manual recovery process as separate identity proof, not an automatic bypass.
- [ ] Namespace browser recovery by account plus stable profile ID. Prevent another signed-in account on the same browser from seeing/recovering the previous account's draft. Require explicit confirmation before attaching a legacy local-only draft; never auto-save it to the newly signed-in account.
- [ ] Preserve unsaved recovery during session expiry and make sign-in retryable. Only confirmed server saves sync across devices. Local-only gallery drafts remain private to their browser until explicitly saved under the active account.

**Acceptance:** a second device loads the saved draft after sign-in; it cannot access another account's drafts/subscribers. Signing out removes private UI access without erasing recoverable work or exposing it to a subsequent account.

## Chunk 3: Media and validated migration

**Create:** `scripts/migrate/{export-sqlite,import-records,copy-assets,verify}.mjs`, `tests/migration.test.cjs`, `docs/operations/data-migration.md`, `supabase/migrations/20261019000300_assets.sql`.

**Modify:** `src/lib/server/assets.ts`, `src/app/api/assets/{route.ts,[id]/route.ts}`, `src/lib/profileApi.ts` and repository adapters as required.

- [ ] Preserve 5 MB limits and JPEG/PNG/WebP/GIF validation. Add bucket restrictions and owner write/delete policies. Keep new draft uploads private; serve them through authorized editor access, and expose only media referenced by an actual published snapshot through a stable media resolver.
- [ ] Preserve `/api/assets/{id}` URLs with a compatibility map, avoiding broken saved profile JSON and expiry-prone signed URLs in publications. Existing uploaded URLs were publicly readable; do not claim migration can retract copies already obtained.
- [ ] Test anonymous draft-media denial, published image access, cross-owner upload/delete denial, failed upload cleanup and missing object recovery. External creator image URLs remain subject to the existing URL validation; their host controls privacy.
- [ ] Export a consistent SQLite backup including WAL state and the asset directory without modifying the source. Manifest profiles, separate draft/public JSON, revisions, timestamps, leads, legacy owner hashes and asset MIME/content hashes. Store exports outside served/committed paths.
- [ ] Import with durable ID maps and uniqueness constraints. Re-running the same manifest must not duplicate rows, change revisions or resend mail. Stage objects first; activate references only after object/hash checks pass.
- [ ] Verify record counts, legacy-to-stable IDs, handle uniqueness, lead normalization, claim relationships, referenced object presence, content hashes and public/private samples. Abort on missing/corrupt records; do not silently skip invalid input.
- [ ] Rehearse a final-delta import with a write fence using [hosting/cutover](2026-10-19-launch-hosting.md). New legacy claims also count as writes. After switching, Supabase is the sole writer; leave source data read-only.
- [ ] Record rollback mapping for claimed and new account-owned rows. Never revert to a stale SQLite snapshot after accepting remote writes without fencing and reconciling them. Prefer forward repair if a safe reverse mapping is unavailable.

**Verification:** focused Node tests, real database RLS/policy tests, all existing regressions, full typecheck/lint/build, and an isolated restore/migration rehearsal. Keep scripts/modules below 200 lines and never place a database export or real credential in Git.

**Decision gates:** service region/project, packages/CLI, sender domain, claim-all UX, local-recovery identity scope, existing quota grandfathering and rollback window. Saving this plan does not grant access to any service or move any data.
