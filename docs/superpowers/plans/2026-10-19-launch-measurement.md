# Flought Analytics and Audit Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace sample traffic with owner-scoped accepted event counts and offer honestly labelled real lab audits when their integration is ready.

**Architecture:** First-party endpoints validate events against published profiles, persist bounded records in Supabase and return paid owner aggregates. Lab audit jobs call a configured PageSpeed adapter; field Web Vitals are a separate data source, never inferred from Lighthouse.

**Tech Stack:** Existing Next route handlers/TypeScript/Node tests, Supabase, optional Google PSI/CrUX APIs; no analytics vendor. Field Web Vitals: `PerformanceObserver` in `src/components/metrics/fieldWebVitals.ts` posting to `POST /api/vitals` (does not import `next/web-vitals`).

---

## Chunk 1: Traffic ingestion and owner dashboard

**Modify:** `src/app/api/track/route.ts`, `src/lib/deepLinks.ts`, `src/app/[username]/ProfileClientView.tsx`, `src/app/analytics/page.tsx`, `src/lib/analyticsTypes.ts`, `tests/import-links.test.cjs`.

**Create:** `src/lib/analytics/{event,client}.ts`, `src/lib/server/analytics/{ingest,aggregate,read}.ts`, `src/app/api/analytics/route.ts`, `supabase/migrations/20261019000500_analytics.sql`, `tests/analytics.test.cjs`.

Current `/api/track` returns `persisted: false`. Existing client clicks send a full destination/referrer/page URL; replace that payload with a bounded contract and server-derived context.

```ts
export type TrafficInput = {
  kind: 'page_view' | 'link_click';
  handle: string;
  blockId?: string;
  deliveryKey: string;
};
```

- [ ] Confirm retention and public privacy/consent decisions before live collection. Proposed initial retention is 30 days raw events and 90 days daily aggregates; no cross-site identifier, raw IP/email/query or fingerprinting.
- [ ] Add tests for published handles, active/visible clickable block IDs, unknown/unpublished/hidden/stale IDs, malformed bodies, oversized keys and duplicate delivery. Run `rtk proxy node --test tests/analytics.test.cjs`; expect failure before ingestion exists.
- [ ] Resolve profile and block from the server's published record; ignore client destinations, timestamps, country, plan and owner claims. Enforce scheduling/visibility using the effective public projection. Use server event IDs/timestamps and a unique scoped delivery key for retry deduplication.
- [ ] Keep page-view instrumentation outside preview/Studio/gallery/demo routes. Test no events there. This is application suppression, not proof a public endpoint cannot be forged; add shared rate limits and best-effort abuse filtering without claiming human-only or unique visitors.
- [ ] Derive only coarse approved device/browser/referrer labels. Country comes only from a trusted Cloudflare ingress that strips spoofed headers; otherwise record unknown. Drop unbounded headers and queries before persistence/logging.
- [ ] Insert accepted events durably; update daily aggregates idempotently in a job/transaction with a checkpoint. Retention purges raw and aggregate data independently. Test retries around aggregation checkpoints and day/timezone boundaries.
- [ ] Add authenticated owner-only range-limited reads with paid entitlement checks. No profile's history is available by guessing its handle. Free shows an empty/upgrade state, never fixture figures beside real subscriber records.
- [ ] Replace `MOCK_ANALYTICS` in the real dashboard with loading/empty/error and measured count states. Keep any separate illustration explicitly isolated. Define CTR denominator and handle zero views without division errors.
- [ ] Before billing, test paid flows only with explicit expiring server-admin beta grants in isolated staging. Those grants are forbidden in production configuration; no client field grants access. Phase 5 replaces them with provider-backed entitlements.

**Acceptance:** an owner sees accepted public page/click counts, bounded filters and data freshness; another user and Free access are denied server-side. Dedupe removes repeated delivery, not repeated people; labels never promise unique visitor accuracy or exact bot detection.

## Chunk 2: Actual speed audit adapter

**Modify:** `src/app/api/audit/route.ts`, `src/app/audit/page.tsx`, `src/components/audit/AuditResults.tsx`, relevant audit types in `src/lib/analyticsTypes.ts`/type reexports.

**Create:** `src/lib/server/audit/{policy,pagespeed,jobs}.ts`, `src/app/api/audit/[id]/route.ts`, `tests/audit-measurement.test.cjs`, `docs/operations/audits.md`.

- [ ] Confirm Google project/key/quota, allowed public targets and account/rate policy. Default to the current supported hosts (`flought.com`, `linktr.ee`, `beacons.ai`) and configured owned staging host, HTTP(S) only, no credentials, local/private targets or arbitrary URL expansion.
- [ ] Write tests for host/scheme/credential/port validation, missing configuration, quota exhaustion, provider failure/timeout, queued/running/done/failed state and stale-result clearing. Expect failure before the adapter exists.
- [ ] Use a bounded request body, per-account/shared quota, small concurrency pool, timeout and repeat-result TTL. A real audit requires authentication; public marketing can retain a clearly separate illustrative example.
- [ ] Prefer provider-run PSI rather than fetching targets on the Flought origin. If origin fetching is later required, implement public-IP DNS checking/pinning plus redirect-hop validation; scheme or hostname regex alone is not SSRF protection. Test IPv4/IPv6 loopback, private/link-local/metadata targets, redirects and DNS rebinding cases.
- [ ] Return provider-reported lab measurements with strategy, URL, timestamp, version and failure details. Use nullable fields when absent. Remove invented conversion, in-app drop-off, visual score and fake composite claims from real results.
- [ ] Use CrUX separately for field results when configured; show unavailable when insufficient data. Never copy lab scores into field percentiles. If key/quota is absent, keep the adapter disabled with an honest unavailable/sample state.
- [ ] Save repeatable mobile/desktop runs on the deployed home and four representative profiles, including variation across repeated runs. A transient provider failure must not turn an older result into a new successful measurement.

**Acceptance:** measured results are traceable to a provider run; sample values cannot appear under a measured label. Audit credentials/quota may remain gated without blocking a Free or Pro launch when real audits are disabled honestly.

## Chunk 3: First-party Web Vitals

**Create:** `src/components/metrics/WebVitals.tsx`, `src/app/api/vitals/route.ts`, `src/lib/server/analytics/vitals.ts`, `tests/vitals.test.cjs`; mount only on approved public surfaces.

- [ ] Read the installed `use-report-web-vitals.md` guide. Add a small client boundary and stable `useReportWebVitals` callback; do not turn the entire root layout into a client component.
- [ ] Validate metric name/value and a bounded navigation/metric delivery key. Retain only metric, device class, route class and timestamp; never raw performance entries, URL queries or visitor identity.
- [ ] Keep operational product performance data separate from a creator's Pro traffic history and billing quota. Test duplicate metrics, invalid/negative/non-finite values, missing configuration and preview exclusions.
- [ ] Report p75 LCP/INP/CLS by mobile/desktop only with an explicit sample count/window. Targets are LCP ≤2.5s, INP ≤200ms, CLS ≤0.1; insufficient field samples show unavailable, not a pass.

**Verification:** focused tests plus full tests/typecheck/lint/build; integration tests against isolated Supabase policies; physical/network-lab evidence is owned by [verification](2026-10-19-launch-verification.md). No result here guarantees a Lighthouse score or field experience.
