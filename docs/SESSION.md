# Session history (docs)

Dated work log with verification evidence. Older entries remain in [SESSION.md](../SESSION.md) at the repo root.

## 2026-10-20 — Review closure documentation and verification

### Closed in this pass (documentation)

- Aligned README, `docs/PRICING.md`, launch plans, `docs/REVIEW_2026-10-20.md`, and `docs/superpowers/plans/2026-10-20-review-and-polish.md` with shipped auth, pricing, jobs, domains code, migrate/RLS scripts, Web Vitals reporter, and test counts.
- Recorded plan checkboxes for code-complete items with **Owner:** notes where live configuration is still required (SMTP, redirect URL, cron, Cloudflare env).

### Verification (dev server stopped)

| Check | Result |
| --- | --- |
| `npm test` | **308** pass, 0 fail |
| `npm run typecheck` | pass |
| `npm run lint` | pass |
| `npm run build` | pass |
| `node scripts/measure-home.mjs --budget` | pass — scripts **12 files**, **208,176** gzip bytes (limit **209,647** = baseline 199,663 + 5%); styles **15,675** gzip; fonts **0** |

Homepage JS budget: an earlier build that imported `next/web-vitals` measured **211,118** gzip and failed; the field reporter now uses `PerformanceObserver` in `src/components/metrics/fieldWebVitals.ts` without that package.

## 2026-10-21 — Mail clock and custom-domain decision

- `mail.flought.com` is a verified Resend sender. DNS for that name was added without changing apex `A` records, `www`, or the older `send.flought.com` records.
- Owner confirmed Supabase Auth custom SMTP and `https://www.flought.com/auth/callback` on the redirect allow-list. Auth settings are not readable from the connected database tools.
- Cloudflare Worker `flought-jobs` POSTs `https://www.flought.com/api/jobs/mail` every 5 minutes. A direct call returned `200` with `sent: 0, failed: 0`. `MAIL_JOB_SECRET`, `RESEND_API_KEY`, and `RESEND_FROM` are set on Vercel production only. Production was redeployed from commit `0e2286d` so those variables loaded. Billing reconcile is not scheduled; checkout and Dodo stay off.
- Custom domains stay off until Pro is sold. Free needs no extra Cloudflare product. The first 100 hostnames are included on the free zone; each one after that is $0.10 per month. Recorded in `docs/operations/domains.md`.

### Owner / live setup still outstanding

1. **Restore drill:** `flought-restore-drill` (`uabguoxgcrprdshmxemp`, Tokyo) has all 29 schema migrations and a copy of the live rows: 2 accounts, 2 identities, 1 profile, 1 published page. Production `mvtrkjbrpouciqwrxost` was only read. Sessions and one-time tokens were not copied. There were no leads, assets, billing rows, or stored images to copy.
2. **Billing cron:** `POST /api/billing/reconcile` stays unscheduled until Dodo is configured. `HEALTH_READINESS_SECRET` is set on Vercel production. Production was redeployed from commit `0e2286d` (`dpl_BY8dL2UkjNXxmu4S2SKEdT17yX2H`) so the secret loaded. An authorized readiness call returned `200` / `ready` (database probe). A call without the secret was rejected. Checkout stays off.
3. **Backups.** The logical copy onto `flought-restore-drill` is done. Supabase Free includes neither daily backups nor point-in-time recovery. Pro starts at $25/month and includes 7-day daily backups. Point-in-time recovery is a separate add-on at about $100/month for 7 days and is not covered by the spend cap ([pricing](https://supabase.com/pricing), [PITR usage](https://supabase.com/docs/guides/platform/manage-your-usage/point-in-time-recovery)). Leave both off until the owner accepts a quoted price. RPO and RTO in `docs/operations/backup-restore.md` stay unset.
4. **Leaked password protection** stays off. Supabase documents it as Pro Plan and above only ([password security](https://supabase.com/docs/guides/auth/password-security)). Do not upgrade the Free project just to turn the switch on.
5. **Legal review and the launch checklist** stay with the owner until launch. The draft Terms and Privacy pages keep their draft banner. The contact on those drafts is +91 77700 67030. A lawyer, a phone, and a screen reader are not being run in this pass.

Live permission check (21 Oct, drill project only, then the extra accounts were removed): anonymous visitors can read the published page `ui-review-20261020` and cannot read drafts or private account functions. A signed-in user cannot edit the other user's page, cannot see that page's private draft, and cannot see the other user's plan row. The owner of that page can open their own draft. Production was not written. Signup was rate-limited, so the two signed-in accounts were inserted on the drill project for the check and deleted afterward. The drill is back to the copied 2 accounts and 1 published page.

Checkout remains disabled; do not treat pricing previews as purchasable.

## 2026-10-22 — Premium creator experience

- Completed: applied the porcelain/ink/cobalt identity to app chrome and new/reset Flought Light profiles; existing saved themes remain independent. Rebuilt landing, template collection, Studio setup/restyling, account and pricing surfaces under the approved plan.
- Added eight typed authored templates with real-render static thumbnails; safe first-run private drafts; selectable template through auth; content-preserving preview/apply; atomic five-step appearance history; accessible on-demand template preview; reduced-motion/static transitions and responsive Studio controls.
- Review repairs: fixed gallery CSS parse failure; authored-template section reset defaults; ignored stale destinations from previous templates during quick setup.
- Verification: 340 tests pass, typecheck/lint/build pass. Homepage scripts 203,280 gzip bytes against 209,647 budget, down from 208,274 baseline. Landing and Studio six-size checks (320/375/430/768/1024/1440) show no horizontal overflow. The local guided draft took about 45 seconds under scripted browser use, not user-study evidence. Draft stayed private and Publish explicit.
- Limits: no deploy, schema, dependencies or commercial activation. Physical devices and screen reader unavailable. OS-level reduced-motion setting was not exercised. Synthetic local profile `premium-check-20261022` is in the isolated `.data/premium-verification` store. Preserve persistent `.data`.

### Intentionally left in place

- **`clsx`** and **`tailwind-merge`** remain installed though currently unused — owner decides remove vs. adopt.
- **`src/lib/server/audit/store.ts`** kept for the tested Supabase audit quota adapter (unwired durable path); wire or delete in a later pass.

## 2026-10-22 — Ponytail cleanup completed

- Removed unused `clsx`/`tailwind-merge`, the unreferenced theme wrapper, five starter SVGs, old theme/color data and helpers, obsolete metadata/font/recovery wrappers, and the unwired audit store/job layer. Removed its nonexistent audit RPC types and unused report validator; retained the real audit provider validation and cache behavior.
- Moved five SQLite billing reference models, the fake hostname provider, the test entitlement grant and fixed-window reference arithmetic into `tests/fixtures/`. Their tests remain intact. The active billing backend still requires Supabase. The prior “intentionally left in place” package and audit-adapter cleanup items above are now closed.
- Simplified starter code, replaced a detached schedule-helper test with live hook coverage, and enabled TypeScript unused-local/parameter checks. Added the stylesheet dependency and fixture distinctions to `AGENTS.md`; updated the billing guide to match the implemented 60-minute reservation policy without changing billing behavior.
- Fresh verification: 326 tests passed, full typecheck/lint passed and production build passed. Homepage resources are unchanged at 208,274 gzip script bytes and 15,675 gzip CSS bytes; the existing script budget passes. No runtime speed gain is claimed. The tests need localhost access and the build needs access to the existing Google Fonts sources.
- Saved scope, evidence and limits in `docs/CLEANUP_2026-10-22.md`, with before/after resource measurements. No dependencies were added or upgraded, no deployment/service configuration changed, and persistent `.data` was preserved. Payment activation, backup policy, legal approval and final live/device/accessibility checks remain as recorded above.

## 2026-10-22 — Purposeful templates and a simpler Studio

- Completed all stages of `PURPOSEFUL_TEMPLATES_PLAN_2026-10-22.md`: eighteen authored templates, purpose/profession/style search, eight featured choices, shared selections, actual-render thumbnails, two-step user-only setup, media URL parsing, optional content compositions and independent covers.
- Completed focused Appearance choices, one responsive preview, click-to-edit field/disclosure focus, mobile position retention, content-preserving template trial/compare/Apply/Cancel and five meaningful appearance undo steps. Trial guards keep other appearance changes and Save/Publish blocked until resolved; content editing stays available.
- Final correction pass addressed inherited cover clearing, product/menu Price/Label controls, hero preview/public typography, composition specificity, static media copy, 320/375px toolbar wrapping and stale Undo notice. Independent source review has no remaining findings.
- Final checks: 382/382 tests; clean typecheck/lint; successful production build with 47 routes; homepage scripts 203,999 gzip bytes below 209,647. Six-width browser fit, template filtering/modal Escape focus return, content-preserving trial/undo, mobile click-to-edit, long content and draft/public separation passed. Scripted Market draft setup was ~38 seconds from form readiness, not a human study.
- Remaining/limits: human usability, physical devices, screen readers, OS-level reduced-motion emulation and field performance were not run. Auth/save-error edge cases remain covered by automated regressions. Payment/domain/backup/legal launch gates remain separate; no deployment, external service change, migration or dependency was introduced. No known new application debt.
- Continue from `PURPOSEFUL_TEMPLATES_DELIVERY_2026-10-22.md`, `PURPOSEFUL_PERFORMANCE_2026-10-22.json` and `screenshots/purposeful/`. Root SESSION.md also has the full handoff. Preserve `.data/premium-verification`; local synthetic published profile is `purpose-market-20261022`. The isolated dev server stays on port3098 with SQLite/auth/payment verification settings.

## 2026-10-22 — Liinks visual comparison

- User does not accept the current templates' visual quality. Reviewed Liinks' live homepage and customer gallery, official30-theme/design documentation, the supplied screenshot, Flought's contact sheet and renderer/fixture code. Lower-model independent review confirmed repeated composition and seven reused artwork paths across18 previews as major limitations; existing background/surface tools are underused rather than absent.
- Saved `LIINKS_VISUAL_REVIEW_2026-10-22.md`: evidence, comparative findings, three approaches and a proposed four-flagship direction (Persona, Frame, Sound, Table). Prove distinct identity assets, page structure and finished/minimal/creator-owned content states before later rollout to the other14 and the landing. New renderer presentations must be opt-in so saved themes stay intact.
- Research/documentation only; no application implementation, dependency, migration, service change, deployment or test/build rerun. Last functional result remains382 passing tests with clean typecheck/lint/build. Concrete visual designs and the next implementation plan remain to be reviewed. No exact total customer-gallery count was established; the gallery should not be described as hundreds of selectable templates. Persistent data and the local dev server were left intact.

## 2026-10-23 — Premium visual redesign delivered

- Resumed the paused redesign and completed all eighteen templates, actual-render thumbnails, three real Studio demonstration captures and the light landing presentation. All 54 finished/minimal/different-creator states have saved captures and independent review. Fixed grid gaps, image-free cards, hospitality spacing/price wrapping, gallery accessibility and final hero crowding.
- Browser checks cover six landing/Studio widths, all-template narrow/desktop states, flagship intermediate widths, keyboard gallery focus, trial/edit/compare/Apply/Cancel/Undo and mobile field focus. Scripted private draft setup completed in 47.063 seconds; no human usability claim. New Alexis remains private; the earlier synthetic published Market retains legacy appearance.
- Final delivered tree: 413/413 tests, zero skipped; clean full typecheck/lint; successful 47-page production build. Homepage JavaScript is 203,993 gzip bytes, 5,654 below the 209,647-byte cap. CSS is 14,519 gzip bytes. Evidence is in `PREMIUM_VISUAL_DELIVERY_2026-10-23.md`, final resource/test/build files and `screenshots/premium-visual/`.
- Temporary QA route removed; exact source preserved in documentation. Cleared only stale generated `.next/dev/types` imports after route removal, then rebuilt successfully. Capture-service scrollbar artifacts were corrected in the QA harness, with no corresponding application overflow. Generated asset/capture provenance and product/design/session documentation are current.
- The completed local production preview remains at http://localhost:3098/ using the absolute isolated data directory `E:/17-10 something/.data/premium-verification`. Preserve all `.data` and existing URLs. No new dependency, font, migration, checkout activation, external service change or deployment.
- No implementation step in this approved redesign remains pending. Human usability, physical devices, screen readers, browser zoom, OS-level reduced motion and field performance remain unverified; commercial launch gates are separate. Automatic approval review preserved an older conflicted Robin draft and earlier tabs by blocking reload/cleanup that could lose unsaved state. No known new application debt.
