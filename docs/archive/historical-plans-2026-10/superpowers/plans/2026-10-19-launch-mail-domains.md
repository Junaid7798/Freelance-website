# Flought Mail and Custom Domains Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver reliable creator notifications and one verified custom domain per paid profile before selling those capabilities.

**Architecture:** Subscriber persistence atomically creates a durable mail outbox item; a separately scheduled worker delivers it. Domains use server-owned Cloudflare hostname records with distinct ownership/certificate/DNS states and exact allowlisted routing. Both capabilities consume the common server entitlement contract.

**Tech Stack:** Supabase transactions/jobs, Resend, Cloudflare for SaaS, existing Next routes and Node tests. SDK versus server HTTP calls is an implementation decision; approve any new package first.

---

## Chunk 1: Creator notification outbox

**Modify:** `src/lib/server/subscribers.ts`, `src/app/api/leads/route.ts`, `src/app/analytics/page.tsx`, account notification settings.

**Create:** `src/lib/server/mail/{outbox,send,template}.ts`, `src/lib/server/jobs/authorize.ts`, `src/app/api/jobs/mail/route.ts`, `supabase/migrations/20261019000600_mail.sql`, `tests/mail-outbox.test.cjs`, `docs/operations/mail.md`.

- [ ] Confirm verified sender domain, separate auth/notification identities, recipient preference and rate limits. Supabase Auth SMTP setup is already a Phase 1 prerequisite; this chunk adds subscriber notifications, not initial sign-in delivery.
- [ ] Add tests for unique/new subscriber transaction, duplicate address, Free cap, paid entitlement, provider outage and two competing workers. Run `rtk proxy node --test tests/mail-outbox.test.cjs`; expect failure before outbox implementation.
- [ ] Make capture return `{ created: boolean }` and atomically insert a uniquely keyed outbox job only for a newly persisted eligible subscriber. On Free, duplicate signup succeeds without extra mail; the 26th unique signup clearly fails without claiming collection.
- [ ] Resolve recipient from the verified owning account, never a form/client-supplied address. Use a minimal “new subscriber” message and an audience link on the canonical app domain; omit visitor email from the message unless explicitly required. Do not mix these messages with a creator's external newsletter service.
- [ ] Persist job state, unique source ID, attempt count, next-attempt time, stable provider idempotency key and provider response ID. Claim jobs with a transactional lease; release the DB lock before the external request. Recheck paid entitlement and notification preference before sending.
- [ ] Authenticate the scheduler with a scoped server credential, bound each batch and retry with backoff. Resend failure must not roll back a confirmed signup or show visitor failure after it persisted. Alert on retry exhaustion.
- [ ] Respect the provider's 24-hour idempotency window. If a send outcome stays ambiguous beyond it, stop blind retries and reconcile or require operator action; a database flag alone cannot guarantee exactly-once delivery across an external timeout.
- [ ] Add the notification preference/error states to the light account UI. Test unsubscribe preference, revoked entitlement, ambiguous timeout, successful retry within the key window and no duplicate job from repeated signup.
- [ ] Verify staging delivery to an authorized test recipient, with redacted operational evidence. No real customer messages are sent during unit tests or while merely saving this plan.

**Acceptance:** signup commits independently of email availability; duplicate subscription creates no extra notification; stalled jobs are visible/retryable, and only the verified owner receives notices.

## Chunk 2: Verified custom hostnames

**Create:** `src/lib/server/domains/{normalize,provider,records,resolve}.ts`, `src/app/api/domains/route.ts`, `src/components/account/DomainSettings.tsx`, `supabase/migrations/20261019000700_domains.sql`, `tests/domains.test.cjs`, `docs/operations/custom-domains.md`.

**Modify:** `src/app/[username]/page.tsx`, public root resolution in `src/app/page.tsx` or a focused host-aware resolver, metadata generation, `src/proxy.ts` only if required, and account/settings navigation. Read installed Next routing/proxy guides first.

Current `CreatorProfile.customDomain` is not authoritative and is dropped by validation; there is no current hostname routing. Keep domain configuration in a dedicated server record, not user-editable profile JSON.

- [ ] Confirm Cloudflare for SaaS availability/cost/quota, zone ownership, fallback origin and owned staging domain. Start with subdomain CNAME onboarding. Apex support requires an explicit supported provider configuration; do not promise it automatically.
- [ ] Add normalization/ownership tests: exact lower-case IDNA hostname, no scheme/path/port/wildcard/IP/local host, uniqueness and one active/pending hostname per eligible paid profile. Run the test; expect failure before the service exists.
- [ ] Persist profile/account/provider IDs and separate `hostnameStatus`, `sslStatus`, verification records, DNS target and last-check time. Model pending/error/removing/suspended states; request retries must reuse the same record instead of creating duplicates.
- [ ] Require verified account ownership and server entitlement on create/change/remove. Show the exact DNS proof/target and a retryable verification status. Never activate routing solely because the owner typed a hostname or uploaded a screenshot.
- [ ] Activate only when Cloudflare ownership status and SSL status are active and DNS targets the configured SaaS destination. Periodically reconcile lost ownership, certificate failures and deleted provider records.
- [ ] Resolve an exact normalized request host against active records, then load the corresponding published profile. Unknown/pending/suspended hosts return a generic unavailable response. Host selects a public tenant; it never authorizes owner/API access.
- [ ] Keep Studio, auth callbacks, account APIs and cookies on the canonical app domain. A custom hostname exposes public profile/media/collection/telemetry only. Public POSTs validate the active host/profile mapping rather than accepting arbitrary cross-origin account actions.
- [ ] Generate canonical/social metadata from the verified domain mapping and isolate host cache keys. Do not use arbitrary forwarded-host values; ingress must strip/rewrite them and the origin must trust only that proxy path.
- [ ] On downgrade, suspend domain routing while preserving the stored configuration and primary Flought URL. On removal, revoke routing/provider binding before allowing a different account to claim the hostname; re-onboarding requires fresh ownership proof.
- [ ] Test pending cert, wrong DNS, duplicate host, wrong owner, forged headers, unknown host, domain removal/reclaim and cross-tenant cache separation. Verify one owned staging hostname end to end, including public signup and metadata.

**Acceptance:** only the exact verified active domain renders its published page; drafts/account cookies never appear there. A domain can fail or be removed without deleting a profile or subscriber list.

**Verification:** focused tests plus full tests/typecheck/lint/build; staging mail/domain integration evidence; permission-scoped credentials remain server-only. Paid-flow testing before checkout uses the expiring staging-only grants defined in the accounts/billing foundation.
