# Flought Production Launch Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish recoverable accounts, production services, commercial features and measured launch verification while preserving existing creator data and the light brand.

**Architecture:** Keep the installed Next.js application and its profile/API contracts. Migrate production persistence behind async server repositories to Supabase Auth/Postgres/Storage; use Cloudflare for DNS/TLS, Resend for transactional mail and one selected payment provider. A Node 24 origin is the proposed first deployment target; moving the application to Workers is a separate compatibility decision.

**Tech Stack:** Next.js 16.4.2, React 19.3, TypeScript, Node 24+, current Node test harness; proposed Supabase, Cloudflare, Resend and Stripe or Dodo. No new package is approved or installed by this plan.

---

## Status and boundaries

Saved 19 October 2026; **implementation authorized and Phase 0 started**. External-service decisions remain explicitly gated below. The earlier 30 findings and light-brand plan remain completed locally; do not repeat or replace them.

The last recorded baseline (20 October 2026, dev server stopped) is **308** passing tests, clean lint/typecheck/build. Homepage declared scripts: **12 files, 208,176 gzip bytes** (budget limit 209,647 = baseline 199,663 + 5%); styles **15,675 gzip**; fonts 0. Field Web Vitals POST to `/api/vitals` via `PerformanceObserver` in `src/components/metrics/fieldWebVitals.ts` (no `next/web-vitals` bundle). Retain `DESIGN.md` and existing creator themes.

Only documentation changed while creating this plan. The user subsequently authorized implementation, approved both Supabase packages, chose Dodo Payments and accepted the proposed quota policy. No production deployment, DNS cutover, live payment or customer email send has been performed.

## Chunk 1: Delivery sequence

| Phase | Focus and detailed plan | Depends on | Exit condition |
| --- | --- | --- | --- |
| 0 | [Pricing source of truth](2026-10-19-launch-pricing.md) | None | Correct prices and honest previews, no checkout |
| 1 | [Accounts, repositories and migration](2026-10-19-launch-accounts-data.md), plus entitlement foundation in [billing Chunk 1](2026-10-19-launch-billing.md) | Service/dependency decisions | Two-account isolation, tested claims/migration and shared access policy |
| 2 | [Hosting and controlled cutover](2026-10-19-launch-hosting.md) | Phase 1 | Private beta with restore drill and no data leakage |
| 3 | [Analytics and real audits](2026-10-19-launch-measurement.md) | Phases 1–2 | Real owner-scoped traffic; independently labelled lab audits |
| 4 | [Mail and custom domains](2026-10-19-launch-mail-domains.md) | Phases 1–2 | Reliable creator notices and verified tenant routing |
| 5 | [Billing and entitlements](2026-10-19-launch-billing.md) | Phases 0–4, Pro readiness | Sandbox lifecycle/concurrency tests; paid launch gate |
| 6 | [Performance, accessibility and release](2026-10-19-launch-verification.md) | Relevant completed phases | Recorded evidence and approved staged rollout |

Work in small reviewed increments. Phase 0 can be implemented independently. Phase 1 first introduces async contracts with the current SQLite implementation, then the remote adapter, account flow and shared entitlement foundation. Defer payment-provider code until Phase 5. Phase 2 is a private beta; a public paid launch waits for the commercial gates. Analytics and mail/domain work can proceed independently after accounts/staging. Audit measurement is independent of paid-plan launch and must not delay it if safely disabled.

### Decisions to settle before dependent work

| Gate | Proposed default | Needed before |
| --- | --- | --- |
| Service stack | Follow `docs/PRICING.md`: Supabase + Cloudflare + Resend + one payment provider | Remote integration |
| Application hosting | Keep Next.js on a Node 24 origin behind Cloudflare; confirm host, region and spend | Provisioning/deployment |
| Account method | Email+password sign-up with instant confirmation (`email_confirm: true`); password reset by emailed link (`flought_recovery_proof` cookie before confirm); server-verified sessions; no social providers initially | Auth integration (live SMTP + redirect URL still owner) |
| Legacy claims | Explicitly claim all eligible pages/assets from this browser using both ownership cookie and verified account | Account rollout |
| Existing excess data | Preserve existing publications and subscribers; gate new additions, no automatic deletion | Entitlement rollout |
| Payment provider | Dodo Payments selected by user; business-country, payout, tax responsibility and product acceptance still need verification | Live provider setup |
| Retention | Proposed 30 days raw traffic / 90 days daily aggregates; no raw IP/email/query retention | Live tracking |
| Commercial policy | Confirm grandfather rules, link-count definition, overdue-payment grace and refund/founder-slot policy | Enforcement/checkout |
| Billing ownership | Proposed one purchased entitlement per explicit profile; Free publication quota belongs to the account | Shared policy foundation |
| External access | Separate staging/production projects, sender domain, DNS zone, scoped credentials and approved dependencies | External setup |

**Confirmed by the user on 19 October:** add `@supabase/ssr` and `@supabase/supabase-js`; target Dodo Payments; paid plans attach to one profile; preserve existing pages/subscribers and apply new Free limits of 15 links, one newsletter, 25 subscribers and one published page per account. Other dependencies still require approval.

These gates do not block saving or reviewing the plan. They block only the operations that depend on the unresolved choice. Do not infer merchant jurisdiction from the developer's locale or time zone. Do not invent provider prices, quotas or eligibility.

### Alternatives considered

1. **Proposed:** retain Next.js/Node, migrate shared data to Supabase and put Cloudflare in front. Lowest application-runtime change; requires a compute host as well as the listed services.
2. Cloudflare Workers application hosting after a compatibility spike. Changes the deployment runtime and may require an adapter/framework migration; do not combine that work with ownership/data cutover.
3. Persistent Node/SQLite private beta. Useful for validating existing behavior, but it leaves recoverable accounts and shared production storage unfinished.

The extra Node compute-host decision is an explicit clarification of the older “three services plus payments” note; Supabase supplies data/auth/storage, not the Next.js application runtime. Official references and current compatibility concerns are in [research](2026-10-19-launch-research.md).

## Chunk 2: Shared invariants and execution protocol

- [ ] Before each implementation task, read `AGENTS.md`, the referenced phase, and relevant installed guides under `node_modules/next/dist/docs/`. Use `rtk` for shell commands.
- [ ] Confirm the service and package gates for that task. Do not add dependencies without approval; request credentials through secure environment configuration, never chat or committed files.
- [ ] Inspect current changes. Preserve the substantial existing working tree; stage/commit only the current task if requested or agreed, never sweep unrelated files into a commit.
- [ ] Add a failing behavioral test for material logic, run it, implement the smallest complete behavior, and rerun the focused tests. Existing test infrastructure is sufficient for unit/API tests.
- [ ] Run `rtk proxy npm run typecheck` and `rtk proxy npm run lint` after meaningful source changes. Before each phase exit run `rtk proxy npm test` and `rtk proxy npm run build`; require no new warnings/errors.
- [ ] Recheck all original regressions; grow the suite rather than replacing coverage. Source, scripts, tests and plan documents stay below 200 lines per file.
- [ ] Independently review ownership, public/private projections, webhook effects and migrations. Review changed desktop/mobile UI together; preserve 320px toolbar and preview theme isolation.
- [ ] Update the phase checkboxes, README/operational notes and dated `SESSION.md` entry with exact evidence and remaining gates. External approval is the final step after a concrete reviewable staging result.

### Non-negotiable behavior

- Anonymous public pages and metadata read only published content. Drafts, subscribers, account identity and billing rows never appear in a public projection/cache.
- Account identity, billing status, domain ownership and analytics attribution are server-derived. Client `planStatus`, handle, domain or forwarded headers are never authorization.
- Keep optimistic revision conflicts, atomic publish, handle uniqueness, safe uploads, explicit failures and browser recovery. Unsaved local recovery remains browser-specific; only confirmed server saves sync across devices.
- A migration has one writer at a time, a consistent data/assets snapshot, validation and a post-cutover reconciliation path. Never delete `.data` as cleanup.
- Existing all-Free data can exceed future limits. Preserve it and communicate restrictions; do not silently delete subscribers, unpublish pages or discard theme settings.
- Preview/demo traffic never becomes production analytics. Paid offerings stay unavailable until every advertised Pro capability works and the live webhook/entitlement checks pass.
- Preserve native scrolling, static reduced-motion modes, keyboard focus and creator-selected themes. No landing redesign, new animation library or arbitrary custom CSS is included.

## Chunk 3: Completion and deferred scope

- [ ] Free launch: account recovery, two-device editing, private drafts, public publishing, safe collection, persistent storage, backups and restoration work in staging and production smoke checks.
- [ ] Pro launch: real traffic, full subscribers/CSV, creator notices, scheduling, pixels, SEO, import and one verified custom domain work under server entitlements before enabling purchases.
- [ ] Founder launch: first-100 allocation survives parallel checkout/payment expiry/replay tests. Do not show a fabricated remaining count.
- [ ] Release: run the [verification plan](2026-10-19-launch-verification.md), save evidence, verify rollback and complete final launch approval before external cutover.

Excluded: theme marketplace, arbitrary CSS, team organizations, additional social login providers, commerce checkout for creators, marketing campaigns, framework replacement and unmeasured performance guarantees. Legal text, retention approval and tax/merchant arrangements require the owner's business decisions; this technical plan does not settle them.

## Evidence and review

Inputs: [pricing decision](../../PRICING.md), [implementation status](../../IMPLEMENTATION_STATUS_2026-10-19.md), [light-brand delivery](../../LIGHT_BRAND_DELIVERY_2026-10-19.md), [design system](../../../DESIGN.md), source contracts and [dated official research](2026-10-19-launch-research.md).

Research used three GPT-6 Luna subagents for accounts/data, commercial services and measurement/QA. Plan-document review status will be recorded after the draft review; unchecked execution boxes deliberately remain pending.
