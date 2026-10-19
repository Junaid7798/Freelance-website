# Flought Billing and Entitlements Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sell the approved plans only when their promises work, with server-enforced capabilities and a concurrency-safe first-100 founder offer.

**Architecture:** A server entitlement projection, separate from profile JSON, consumes authoritative provider state. Use one chosen provider's checkout, portal and signed webhooks; persist an inbox and apply effects transactionally/idempotently. A founder reservation binds one slot to one checkout and becomes claimed only after verified payment.

**Tech Stack:** Supabase/Postgres transactions, existing pricing catalog, Stripe or Dodo after selection, current Next route handlers and Node tests. Provider SDK/dependency approval comes first.

---

## Chunk 1: Entitlement foundation and non-destructive policy

**Create:** `src/lib/server/entitlements/{types,read,policy,projection}.ts`, `supabase/migrations/20261019000400_entitlements.sql`, `tests/entitlements.test.cjs`, `docs/operations/entitlement-policy.md`.

**Modify:** `src/lib/server/{profiles,subscribers}.ts`, `src/app/api/{profiles,leads,import}/route.ts`, public profile projection, `src/components/studio/SettingsPanel.tsx`, `src/app/analytics/page.tsx`, `src/lib/validation/profile.ts` where needed.

This foundation must be introduced with Phase 1 before analytics/mail/domain reads need it. Checkout remains Phase 5. Staging may use expiring server-admin test grants; production rejects that grant configuration.

```ts
export type EffectivePlan = 'free' | 'pro' | 'lifetime';
export type Entitlement = {
  profileId: string;
  plan: EffectivePlan;
  validUntil: string | null;
  source: 'billing' | 'staging';
};
```

- [ ] Settle per-profile billing versus account billing, link counting, existing excess data, overdue grace, founder refunds and schedule downgrade behavior. Proposed: upgrade one explicit page; account quota controls Free publication, while each paid page has its own entitlement. Record the decision before enforcing it.
- [ ] Add boundary tests: 15/16 links, 1/2 newsletter blocks, 25th/26th unique address, Free/paid export/import/pixels/scheduling/SEO/domain/history/mail, and one-Free-publication quota. Run `rtk proxy node --test tests/entitlements.test.cjs`; expect failure before policy exists.
- [ ] Ignore client `planStatus`, `trialEndsAt`, verification and domain ownership. Derive effective plan from the trusted server projection and publish only the minimal effective presentation flags. Import must return a Free draft; retire the current client trial claim without mutating historical fixtures into real entitlements.
- [ ] Enforce at all entry points: save/publish, import API, subscriber capture/read/export, analytics reads, domain administration and mail worker. Disabled buttons are explanatory UI, not enforcement. Subscriber CSV must require the server's paid check, not an unrestricted list exported in the browser.
- [ ] Preserve grandfathered publications, draft JSON, excess subscriber rows and appearance values. Block net-new excess rather than forcing data deletion to save unrelated edits. Existing subscriber lists over 25 remain readable as required by the pricing decision; new Free lists stop collecting at 25.
- [ ] Make downgrade runtime effects explicit: footer returns; paid export/import/history/pixels/mail/domain routing stop; raw saved values remain. Never strip schedule fields so future content becomes visible. Proposed safe behavior is to freeze scheduled-block visibility at downgrade until the owner republishes an allowed design or upgrades; confirm this policy and test future/active/expired schedules before rollout.
- [ ] Test expiry at read/execution time, not only when a webhook arrives. Account/profile identity comes from verified ownership; concurrent quota checks run in the same transaction as the write.

**Acceptance:** forging a paid profile field cannot unlock a feature; expired rights take effect even if a webhook is delayed; migration/downgrade retains all creator data and cannot reveal future scheduled content.

## Chunk 2: Provider checkout and webhook state

**Create:** `src/lib/server/billing/{catalog,checkout,provider,inbox,reconcile}.ts`, `src/app/api/billing/{checkout,portal}/route.ts`, one selected `src/app/api/webhooks/{provider}/route.ts`, `supabase/migrations/20261019000800_billing.sql`, `tests/billing.test.cjs`, `docs/operations/billing.md`.

**Modify:** pricing UI, account billing status/settings and `.env.example`. Add provider-specific file names only after selecting Stripe or Dodo; do not implement and maintain both.

- [ ] Confirm merchant country/payout eligibility, product acceptance, provider account approval, currency/tax/refund policy and sandbox credentials. Do not infer eligibility from the user's locale. Recheck official current terms/capabilities before provisioning.
- [ ] Map server product keys to allowlisted provider price IDs for $5.99/month, $49/year, $99 founder and $199 lifetime. Bind checkout to verified user and owned profile; ignore client amounts/customer/price IDs. Persist an idempotent checkout request before creating its provider session.
- [ ] Test wrong owner, arbitrary price/return URL, duplicate checkout request, invalid signature and replay. Expected: denied before entitlement mutation; success-page navigation grants nothing.
- [ ] Verify signed webhooks against the raw body with bounded size. Insert a unique provider event into a durable inbox, acknowledge only after durable receipt, then process with bounded retries; alert on dead letters. No network request is held inside a long database transaction.
- [ ] Retrieve authoritative provider object state for unordered events. In one DB transaction, dedupe the object transition, apply billing/entitlement updates and mark the inbox item processed. Distinct event IDs about the same object must not double-grant or regress a newer state.
- [ ] Grant subscriptions only for the confirmed paid period and applicable active state; test initial incomplete payment, paid activation, renewal failure, grace/expiry, cancel-at-period-end, cancellation and delayed/out-of-order delivery. Prevent renewal failure from deleting existing designs/subscribers.
- [ ] Grant lifetime only after confirmed settled/paid purchase, including any asynchronous payment outcome. Process refund/dispute/reinstatement under the recorded policy. A provider reconciliation job repairs missed webhooks without relying on browser return visits.
- [ ] Offer authenticated billing management/status with explicit pending/error states. Never display secret IDs or let a client choose another customer/profile's portal session.
- [ ] Test the complete lifecycle in the provider sandbox and isolated staging, including duplicate events and temporary DB/provider outages. Record event IDs safely without logging card/personal payloads.

## Chunk 3: First-100 founder allocation

**Create:** `src/lib/server/billing/{founderSlots,founderReconcile}.ts`, `supabase/migrations/20261019000900_founder.sql`, `tests/founder-cap.test.cjs`.

- [ ] Allocate exactly 100 uniquely numbered database slots. An atomic reservation owns one slot before a $99 checkout is created; use a stable server request key and persisted reservation/user/profile/session relation.
- [ ] Enforce at most one active reservation or completed founder allocation per verified account, and at most one active paid checkout per profile/product. Distinct request keys from the same creator must reuse/return the existing allocation rather than consume another slot. The offer is for the first 100 distinct creators; another profile under that account uses the ordinary lifetime price.
- [ ] Count both active reservations and paid allocations when offering availability. Repeated attempts for the same active checkout reuse it rather than exhausting more slots. If none is available, offer $199; do not silently change an existing checkout's amount.
- [ ] Convert reserved to claimed only after verified payment. Handle session creation timeout/crash with provider idempotency and reconciliation; never let an orphan create a second session for the same slot.
- [ ] Release only after the provider confirms an unpaid session is expired/canceled and cannot subsequently accept payment. Disable unsupported asynchronous methods for the capped offer, or keep their reservation until the final payment outcome. A local timer alone cannot release a still-payable reservation.
- [ ] Define refunded/disputed claimed-slot behavior. Proposed default: a completed founder allocation consumes its slot permanently; preserve evidence and revoke entitlement per policy. Do not promise a slot is reusable until that policy is agreed.
- [ ] Run 120 parallel reservation attempts against a real test database: exactly 100 distinct slots may reserve; the remainder receive sold-out/$199. Test repeated requests, expiry/payment races, late/duplicate webhook delivery and reconciliation after worker crashes.
- [ ] Also race distinct request keys for the same account and profile, then across that account's other profiles: only one founder slot may reserve/claim. Test an already allocated creator cannot buy another $99 pass, and forged account/profile IDs are denied.

## Chunk 4: Paid release gate

- [ ] Verify all advertised Pro features in staging: actual traffic, full list/CSV, notifications, schedules, pixels, SEO, import and one verified domain. Real audits are separate and not a Pro prerequisite unless marketed as included.
- [ ] Update pricing from preview to purchasable only after service readiness, sandbox evidence, current founder counts and refund/support policy are reviewable. Complete final approval before enabling live purchases or making live charges.
- [ ] Run focused tests, full tests/typecheck/lint/build and the [release matrix](2026-10-19-launch-verification.md). Keep payments disabled when any Pro promise or webhook/entitlement gate fails.

**Deferred:** team billing, usage-based pricing, multiple payment providers, tax-law interpretation and creator commerce fees. Saving this plan does not create products, accept provider terms or authorize a charge.
