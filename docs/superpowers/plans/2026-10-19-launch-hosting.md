# Flought Hosting and Cutover Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Run a private production-like beta and make a controlled public cutover with durable data, HTTPS and a tested recovery path.

**Architecture:** Proposed first target is the installed Next.js build on Node 24 behind Cloudflare, with Supabase shared production data. Select the compute host explicitly; Workers compatibility is a separate spike rather than an assumed drop-in deployment.

**Tech Stack:** Existing npm/Tailwind build, Node 24, Cloudflare DNS/TLS, Supabase; host/container tooling only after selection.

---

## Chunk 1: Staging runtime and configuration

**Files:** Create `docs/operations/deployment.md`, `docs/operations/backup-restore.md`, `src/lib/server/config.ts`, `src/app/api/health/route.ts`, `tests/server-config.test.cjs`. Modify `.env.example`, `README.md`; add deployment files only for the chosen host.

- [ ] Confirm host, region, budget, staging/production domains and data-residency requirements. Prefer existing Node infrastructure if available; do not provision paid resources from this saved plan.
- [ ] Read installed `node_modules/next/dist/docs/01-app/02-guides/self-hosting.md`, authentication/cache guides and host compatibility documentation. Retain Node 24 and the installed Next version.
- [ ] Write config tests: missing production secrets/site URL fail clearly; a Supabase outage cannot silently fall back to a new empty SQLite database; service secrets never use `NEXT_PUBLIC_` names.
- [ ] Run `rtk proxy node --test tests/server-config.test.cjs`; expect failure before the validator exists. Implement fail-fast server configuration without logging values.
- [ ] Document separate environments and required names only: site URL, data backend, Supabase project/publishable/server credentials, mail and payment variables, origin/proxy trust. `.env.example` contains no real key.
- [ ] Build via `rtk proxy npm run build`; use `rtk proxy npm start` or the host's equivalent with Node 24. Preserve the installed Tailwind prebuild; do not invoke Next directly after changing source CSS.
- [ ] Implement readiness/liveness checks without exposing rows, paths, versions or secrets. An unavailable data dependency makes readiness fail; public liveness reveals only a generic result.
- [ ] Deploy a staging instance after the external setup gate. Exercise account/session refresh, ownership claim, uploads, save/reload, revision conflict and public metadata before moving real records.

**Acceptance:** staging survives restart; data is in the selected shared backend, not ephemeral local disk; wrong backend configuration fails explicitly.

## Chunk 2: Proxy, HTTPS, caches and operational controls

**Files:** Add `docs/operations/cloudflare.md`, `tests/cache-boundaries.test.cjs`; modify private/public route headers only as needed.

- [ ] Configure HTTPS at both hops with a valid origin certificate and Full (strict). Keep a documented recovery route for origin access; restrict ordinary origin traffic to the chosen trusted proxy path.
- [ ] Normalize the canonical application host and trusted proxy headers. Reject arbitrary host forwarding; only the verified custom-domain resolver may introduce a tenant hostname.
- [ ] Explicitly bypass CDN/shared caching for auth, Studio, drafts, subscribers, billing, domain administration and all responses with session cookies. Test two accounts through the actual proxy for cache leakage.
- [ ] Start public dynamic profiles/metadata uncached. Cache immutable hashed assets; add public page caching only after publish/rename/unpublish/domain invalidation and tenant cache keys are tested.
- [ ] Add bounded request size/rate policies for auth, public collection, tracking, import and audits. Use shared server state for application quotas; process-local counters alone do not protect multiple instances.
- [ ] Record uptime/readiness checks, redacted structured errors, storage/database capacity alerts, worker/outbox lag and failed webhook alerts. Do not retain credentials, raw subscriber payloads or full inbound queries in logs.
- [ ] Run header tests plus a staging proxy check for `private, no-store`, secure cookies, unknown hosts, untrusted country forwarding and account isolation. Expect no private response in a shared cache.

## Chunk 3: Backup, write cutover and rollback

**Files:** Use the accounts phase's migration scripts; record evidence in `docs/operations/backup-restore.md` and `docs/operations/cutover-evidence.md`.

- [ ] Set an initial operational target: at most 24 hours recoverable data loss and four hours restore time. Confirm this target and available backup/PITR/storage retention features with the owner before launch; do not assume a provider plan includes them.
- [ ] Rehearse restoration of database, uploaded objects and ownership/entitlement/domain mappings into an isolated environment. Verify row counts, content hashes, draft/public separation and image delivery.
- [ ] Approve a write-maintenance window. Reject profile saves, publication, uploads and new subscriber writes during the final consistent SQLite/assets snapshot and migration delta. Keep public reads available when practical.
- [ ] Validate the migration manifest, then switch the selected backend/traffic once. Declare the new system the sole writer. Smoke-test one account, public profile, private draft, upload and subscriber; preserve audit evidence without personal payloads.
- [ ] If failure occurs before new writes are accepted, return to the untouched old service. After new writes exist, fence writes again and reconcile/export them before any reversal; prefer a forward repair when account/domain/billing state cannot be safely back-mapped.
- [ ] Keep `.data` and the legacy claim mapping read-only for the agreed rollback window. Never delete original assets/database to “clean the build.”
- [ ] Perform the final external launch approval only after the staging result, migration report and rollback instructions are concrete and reviewable.

**Verification:** full tests/typecheck/lint/build, restart/restore drill, real HTTPS proxy isolation, write-fence test and post-cutover smoke checks. Record the exact host/build, date and outcome, not a general “deployed successfully.”

**Deferred:** multi-region writes, arbitrary horizontal scaling, runtime/framework migration and public page CDN caching before invalidation tests. If Workers is chosen, first prove this installed Next build and all runtime dependencies work without production `node:sqlite`/filesystem storage; do not silently switch frameworks.
