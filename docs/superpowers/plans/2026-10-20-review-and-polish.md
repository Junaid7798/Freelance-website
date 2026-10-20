# Review Closure, Polish and Optimization Plan — 20 October 2026

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax. Finding IDs (B/S/M/U) refer to [the 20 October review](../../REVIEW_2026-10-20.md).

**Goal:** Close every finding from the 20 October review, polish the existing Studio, profile and marketing experience, and measure and improve performance without adding new product scope.

**Architecture:** Keep Next.js 16.4 / React 19.3, the repository seam (SQLite locally, Supabase in production), the light brand in `DESIGN.md`, and the four profile archetypes. Fix shared helpers instead of patching each surface separately.

**Baseline (20 Oct 2026, dev server stopped):** **308** tests pass; typecheck, lint and build clean. Homepage declared resources (`node scripts/measure-home.mjs --budget`): scripts **12 files / 208,176 gzip** (limit 209,647 = baseline 199,663 + 5%); styles **15,675 gzip**; fonts 0. Saved as [`docs/perf-baseline-2026-10-20.json`](../../perf-baseline-2026-10-20.json). Field vitals use `PerformanceObserver` in `fieldWebVitals.ts` (no `next/web-vitals` import; prior build at 211,118 gzip failed budget).

---

## Execution protocol (every task)

- [ ] Read `AGENTS.md` and relevant `node_modules/next/dist/docs/` guides before touching framework code. Edit `src/styles/globals.css`, never `src/app/globals.css`.
- [ ] Write a failing test in `tests/*.test.cjs` for logic changes, then the smallest fix, then focused tests.
- [ ] After each batch: `npm test`, `npm run typecheck`, `npm run lint`. At each phase exit also `npm run build`.
- [ ] UI changes: check 320, 375, 430, 768 and 1366px; Studio toolbar at 320 and 375px; preview stays theme-isolated; generic Studio button selectors stay inside `:where(...)`.
- [ ] Never overwrite saved creator themes; Flought Light only for blank pages and explicit reset. Public pages read published records only.
- [ ] Small conventional commits referencing the finding IDs (e.g. `fix(assets): serve draft uploads privately (B1)`). Keep files under 200 lines.

## Phase 0 — Baseline and hygiene (½ day)

- [x] Record build output, route list and `measure-home` numbers in this file.
- [ ] Reproduce U1 (hydration) and U5 (Escape) in a clean browser without automation attributes; close as invalid or move into Phase 3.
- [ ] Commit `docs/operations/accounts-and-launch.md` and the pending `deployment.md` change after review.
- [x] Add `src/app/globals.css` to ESLint ignores (M14).

**Exit:** reproducible baseline numbers; unverified findings resolved.

## Phase 1 — Safety and correctness hotfixes (P1, mostly small)

| Task | Findings | Touch points |
|---|---|---|
| [ ] Private draft assets on SQLite; public cache only for published references | B1 | `sqliteAssets.ts`, `assets/[id]/route.ts`, `tests/assets.test.cjs` |
| [ ] Production SQLite guard + launch-check rule | B2 | `database.ts`, `scripts/launch-check.mjs`, `tests/health.test.cjs` |
| [ ] New migration: restore ingest caps, per-profile lock, scheduled purge | B3, B15 | `supabase/migrations/20261021…_ingest_caps.sql`, `tests/supabase-schema.test.cjs` |
| [ ] Rate-limit sign-up/sign-in, import, audit; bound import body; same-origin on import | B7, B10, B11 | `api/auth/*`, `api/import/route.ts`, `api/audit/route.ts`, `limits.ts` |
| [ ] Trusted-proxy IP and stricter same-origin checks | B9, B12 | `server/http.ts` |
| [ ] `isPaidPlan()` covering lifetime everywhere | B19 | `entitlements.ts`, `api/leads/route.ts`, billing projection |
| [ ] Shared public projection for both adapters | B13 | new `server/publicProjection.ts`, `sqliteProfiles.ts` |
| [ ] Import saves into the active recovery scope | S1 | `useLinktreeImport.ts`, `tests/import-links.test.cjs` |
| [ ] Identity error keeps the editor content read-only instead of blanking | S2 | `useStudioProfile.ts`, `tests/account-studio.test.cjs` |
| [ ] Audit lab vs sample labelling; honest pricing quota copy | M1, M2 | `AuditResults.tsx`, `useAudit.ts`, `pricing/page.tsx` |

**Exit:** each fix has a regression test; no public route exposes draft data or bytes; abuse paths have limits.

## Phase 2 — Studio workflow reliability

- [x] Handle flow: debounced availability check, validate and save on blur, Publish disabled with a reason until the handle is valid; correct copy about when the URL changes (S6).
- [x] Revision conflict: "Reload latest" writes the unsaved copy to browser recovery and says so (S3). It does not show a field-by-field diff. Revision held in a ref (S13).
- [x] Focus/visibility refresh only when session or scope changed; never drop to the loading state while dirty (S4).
- [x] New page clears `?handle=` and hides the empty `@` line (S11). Switcher lists only the creator's scoped drafts (S5).
- [x] "Test interactions" enables newsletter and share without storing data or analytics (S7).
- [x] Theme correctness: renderer default `fill` (S8); colour pickers normalize hex and use Flought Light fallbacks (S10); contrast warning for photo/gradient backgrounds (S9).
- [x] Undo: Studio-level delete-undo notice survives tab switches; 5-step Appearance history (S14). Stable keys in the social editor (S15).

**Exit:** two-tab conflict, handle rename, import-while-signed-in and focus-return flows covered by tests and one manual browser pass.

## Phase 3 — UI and layout polish

**Studio chrome**
- [x] One status chip (Draft saved · Unpublished changes · Live · Error with action) replacing the three parallel indicators (U6). Labels distinguish a failed draft save, a failed publish, and a newer server version.
- [x] Toolbar below 400px: two rows or icon save with label tooltip; switcher keeps full name on focus (U3). Toolbar height as a CSS variable for sticky tabs (S16).
- [x] Mobile Edit/Preview bar: content padding = bar height + `env(safe-area-inset-bottom)` (U2). 44px touch targets (S12).
- [x] Preview: taller desktop cap, "Expand preview", slim preview at 768–1059px (S17). Link-style sample chip in Appearance → Links.
- [x] Branded skeletons for Studio, account and analytics loading (U7).

**Public profile**
- [x] Center the column on wide screens with a theme-derived ambient background (U4); theme-aware back pill (S18).
- [x] Branded `not-found.tsx` (with "Claim this handle" CTA for free handles), `error.tsx`, on-brand Suspense fallback (M4).

**Marketing and account**
- [x] Navigation: desktop "Plans", `aria-current`, "Account" when signed in, skip link, focus containment in the mobile menu (M7, U5). Escape-to-close was verified in automation; a clean browser without automation attributes is still open (Phase 0).
- [x] Account: sign-in and sign-up on `/account`, one copy source with Studio, errors next to the form, full-width inputs (M5, U8).
- [x] Analytics: explicit no-profile, loading and Free states; "Export (Pro)" explanation (M6).
- [x] Pricing: show the $99 founder and $199 lifetime states, rename "Free beta" → "Free" with a beta note, full Free limits list; landing CSV line marked Pro (M8).

**Exit:** screenshots at all five widths saved to `docs/screenshots/2026-10-20/`; keyboard pass on `/`, `/account`, `/studio`; no horizontal overflow.

## Phase 4 — Performance (measure, change, re-measure)

- [x] Fonts: creator families load only inside the Studio/profile/gallery subtree; root keeps Geist (M9).
- [x] Pricing page becomes a server component with a small toggle island (M8).
- [x] Per-icon Phosphor imports outside Studio: landing, navigation, pricing, audit, import, public profile view, `SocialIcon` (M12).
- [x] Per-icon Phosphor imports in Studio + profile (M12). The barrel import is gone from those files.
- [x] Remove `canvas-confetti` and `@types/canvas-confetti` (D5).
- [x] Remove dead modules and exports (S19). 20 Oct: deleted `BrandKit`, `ViralFooterBadge`, `src/lib/utils.ts`. Kept `lib/server/audit/store.ts` (Supabase adapter for the tested but unwired durable audit quota; wire or delete). `clsx` and `tailwind-merge` are now unused and stay installed until the owner decides.
- [x] Fixtures out of `storage.ts`; samples load on demand (S5).
- [x] Images: responsive sources and `sizes` for hero, gallery and `SafeImage`; one `priority` image per route (M11).
- [ ] Studio typing: one schedule clock for editor + preview; memoized preview fed by `useDeferredValue` — only if a React profile shows benefit.
- [x] Evaluate `use cache` for marketing segments against the installed Next docs (M15).
- [x] Tailwind entry split only if measured CSS gain > 20% (M10). Measured 20 Oct after Phases 2–5: homepage styles are 4 files, 14,698 bytes gzip (baseline 13,836). A split cannot reach a 20% gain worth the extra request; not done.
- Homepage scripts after Phases 2–5: **208,176** bytes gzip vs baseline 199,663 (+4.3%, within the 5% budget). Growth includes the branded root error boundary and navigation focus trap/session/aria-current; vitals reporter uses `PerformanceObserver` instead of `next/web-vitals`.
- [x] SQL: single grouped analytics breakdown (B21).
- [x] Add a budget check to `scripts/measure-home.mjs` (fail if homepage gzip JS grows > 5% over the recorded baseline).

**Exit:** before/after table in this file; no regression in tests or the 320px toolbar.

### M15 evaluation (20 Oct)

With `cacheComponents: true`, marketing routes already prerender as static shells where they avoid request-time data. `/pricing` and legal pages are fully static. `/` must stay dynamic at the root: `HomeContent` reads `headers()` for custom domains and published profiles, so a top-level `'use cache'` on the landing segment would cache the wrong host outcome or fight Partial Prefetching. Nested `'use cache'` on purely presentational landing sections (hero, gallery chrome) is possible but needs paired `cacheLife('days')` and revalidation when showcase assets or copy change; benefit is small because those sections are already in the server bundle and the heavy client cost is `StyleGallery`. **Recommendation:** defer `'use cache'` boundaries until after Phase 4 re-measurement; if homepage gzip is still high, cache an extracted static `MarketingLanding` server subtree with `cacheLife('days')` and keep the host-resolution branch in Suspense outside it.

## Phase 5 — SEO and platform hardening

- [x] `robots.ts`, `sitemap.ts` (marketing + published handles), `metadataBase`, default OG image, per-route metadata, consistent titles (M3).
- [x] Security headers and CSP in `next.config.ts`, with pixel vendors allow-listed (B14). Allow-list is unit-tested; a live check on a profile using Meta/GA/TikTok is still owed with real pixel IDs.
- [x] HTTPS-only published links/images (keep `http:` warnings in Studio); sanitized OG image (B20). Production requires an `https:` `NEXT_PUBLIC_SITE_URL`.
- [x] Terms and Privacy pages and footer links (M13, decision D4). Drafts, marked for legal review.

## Phase 6 — Launch-track gaps (gated by decisions and external access)

- [x] Password reset in app (`POST /api/auth/reset`, `/account/reset`, forgot-password on `/account`). After a recovery callback, a short-lived HMAC-signed `flought_recovery_proof` cookie (15 min, key derived from `SUPABASE_SECRET_KEY` with purpose `flought:recovery-proof:v1`) must match the session before `POST /api/auth/reset/confirm` runs; confirm revokes other sessions. **Owner:** configure Supabase Auth custom SMTP to the verified Resend sender; add `${NEXT_PUBLIC_SITE_URL}/auth/callback` to Supabase redirect URLs so recovery links land correctly.
- [x] Email confirmation settled for instant sign-up (B18): sign-up sets `email_confirm: true`; RPCs gate on `email_confirmed_at` — consistent with D2.
**Phase 6 progress (20 Oct, code):** Consolidated batch migrations `20261021140100`–`20261021140400` (founder lifecycle, apply snapshot, unresolved events, rate limits) plus kept `20261021000100`/`20261021130000`. Shared rate limits hash keys; auth fail-closed on RPC errors. Staging apply + production cron/secrets still outstanding.

- [x] Billing: retry unresolved webhook checkouts (B4); founder-slot TTL release (B5, D1); idempotent checkout retry (B16).
- [x] Domains: Cloudflare provider, status polling and `/api/domains` (B6). **Owner (21 Oct):** leave Cloudflare for SaaS off until Pro is sold. Free pages stay at `flought.com/{handle}`. See `docs/operations/domains.md`.
- [x] Shared rate-limit store for multi-instance production (B8); SQLite ingest caps (B17).
- [x] Cron for `/api/jobs/mail` and `/api/billing/reconcile`; readiness monitor with `HEALTH_READINESS_SECRET` (`npm run jobs:run`, `npm run readiness:check`; see `docs/operations/jobs-and-monitoring.md`). **Owner:** schedule these on the compute host.
- [x] `scripts/migrate/*`, `npm run rls:check`, and `docs/operations/backup-restore.md` exist in the tree.
- [x] Staging Supabase project: apply all unapplied `20261021*` migrations in filename order; backup/restore drill; live RLS allow/deny tests against real Postgres policies. **21 Oct:** `flought-restore-drill` (`uabguoxgcrprdshmxemp`) has all 29 migrations and a copy of the live rows. Anonymous and signed-in checks passed on that copy, then the extra test accounts were removed. Production was only read. Point-in-time recovery is still off until a quoted price is accepted.
- [x] Web Vitals reporting route (`POST /api/vitals`, client reporter in `src/components/metrics/fieldWebVitals.ts`).
- [ ] Phase 6 verification matrix from the [launch verification plan](2026-10-19-launch-verification.md) (browser/device/accessibility rows not run — leave unchecked there).

## Phase 7 — Tests, docs and closure

- [x] Route tests for `api/auth/*` (`tests/auth-routes.test.cjs`).
- [x] Adapter parity tests: same scenarios against SQLite and the Supabase adapter backed by an in-memory fake client that mirrors SQLite rules (`tests/parity-*.test.cjs`); they do **not** execute `supabase/migrations`.
- [x] Hook tests for `useStudioProfile`, `useStudioProfileSave`, and `useLinktreeImport` (`tests/studio-profile-hooks.test.cjs`, `tests/linktree-import-hooks.test.cjs`).
- [x] Update README, `PRICING.md`, launch plans (record email+password, tick finished boxes), stale test counts and old prices (review §5).
- [x] Add a status column to `REVIEW_2026-10-20.md` and a dated `docs/SESSION.md` entry with evidence.

## Polish ideas grounded in existing code (after Phases 1–3)

QR code and native share sheet from the Studio copy-link flow; section headers via the existing `header_text` block in the add menu; per-link click counts in Audience from existing traffic rows; a "Customized" theme chip; default thumbnails for WhatsApp and map links; opt-in "Made with Flought" badge policy (D3).

## Decisions needed from the owner

| ID | Decision (owner answer, 20 Oct) | Blocks |
|---|---|---|
| D1 | Release an unpaid founder slot 60 minutes after checkout creation | B5 |
| D2 | Keep instant sign-up; add password reset by emailed link | B18 |
| D3 | Badge always shown on Free; Pro can hide it | Polish |
| D4 | Draft Terms/Privacy pages describing actual data handling, marked for legal review | M13 |
| D5 | Remove `canvas-confetti` | S19 |

Execution policy (owner, 20 Oct): no commits — leave changes in the working tree. Phase 6 goes as far as possible, including live services once the owner configures credentials in `.env`/hosting (never pasted in chat).

## Order and sizing

Phase 0 → 1 first (≈2–3 days). Phases 2 and 3 can run in parallel by separate agents (Studio logic vs CSS/markup) once Phase 1 lands (≈4–5 days). Phase 4 follows 3 (≈2 days). Phase 5 can start any time after 1. Phase 6 runs on its own track as decisions and credentials arrive. Phase 7 closes each phase's documentation as it finishes.
