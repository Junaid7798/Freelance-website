# Handoff 4, 24 October 2026 (end of session 4)

Read this first. It supersedes `HANDOFF_2026-10-24_session3.md` for state and pending work. `docs/DECISIONS_2026-10-24.md` wins over the master plan.

## 1. State

- `main` is at `68a1bc2` (PR #1 merged) and deployed on Vercel. The database is NOT migrated: production is still at `20261021220000_enable_analytics`. The deployed code works against that database (checked: home, pricing, studio, health, the three `/for/*` pages, both real profiles).
- Branch `feat/audience-funnel-wiring` (not merged, not pushed): funnel wiring, migration `…000900_waitlist_handle_hold`, the Template Engine v2 golden guard. 524 tests, typecheck, lint, build, `db:test` 10 of 10.
- Local only, uncommitted on purpose: the hero prototype (`LandingHero.tsx` still says "Free to start", `HeroStage.tsx`, `hero-stage.css`), older docs and prototypes, and four modifications that predate these sessions (`src/app/pricing/layout.tsx`, `HandleField.tsx`, `TemplatePicker.tsx`, three tests). Decide their fate before the next merge.

## 2. Blocker: the migrations

`apply_migration` was declined twice (non-interactive session, no prompt could be approved). Ten migrations are pending, in this order: `20261023000100`, `20261024000100` to `…000800` (on `main`), then `…000900` (on the feature branch). `docs/operations/production-rollout-2026-10-24.md` has what each does, the rollback and the smoke tests. The function snapshot for rollback is in `docs/operations/rollback/`.

Ways forward: (a) run the next session interactively and approve each `apply_migration` call; (b) let Cursor or the Supabase CLI apply the files one at a time in that order against project `mvtrkjbrpouciqwrxost`, then ask Claude Code to run the advisors and smoke tests; (c) allow the Supabase `apply_migration` tool in the Claude Code permission settings for the session.

Approved by the owner this session: rollout steps 1 to 5 and DNS proposals A and B. Steps 6 and 7 (trial switch, checkout switches) and every DNS change still need the exact change shown first. DNS A needs the `flought-jobs` Worker moved to the apex URL first; B needs a report address (or Cloudflare DMARC Management).

## 3. Owner items (all still open)

`docs/operations/cursor-owner-tasks-prompt.md` is the prompt for Cursor: Vercel login, Dodo products and keys, admin ids, Vercel Pro, backup connection string, refund process. The Vercel connector still returns 403 (team `team_nazct6yycPdmtU1Ef1UTW4k9`, connected login `junaid557722@gmail.com`); a fresh link from `authorize_team_access` lasts 10 minutes. Supabase, Cloudflare and Resend connectors work (Resend shows `flought.com` verified for sending).

## 4. Pending work that needs no owner input

- Merge the feature branch after the migrations are in (the funnel code no-ops until `…000800` exists; the handle hold is migration-only).
- `published` and `signup_done` funnel steps (the save RPC must return first-publish; the auth callback cannot tell sign-up from sign-in).
- Renewal reminder email and two-click cancel screen: both need Dodo subscription details (renewal date source, cancel API) that cannot be verified until the Dodo account exists.
- Template Engine v2 (Phase 1): step 1 (golden guard) is done. Next: step 2, deploy N, lenient validators (`choiceOrOmit`), `designVersion`, new keys parsed but never written, new block types `product`, `gallery`, `countdown` parsing with fallback, fonts Instrument Serif, Fraunces and Big Shoulders registered; golden hashes must not change. Then step 3, deploy N+1: `resolveDesign`, `engine/*.css` under `[data-engine="2"]`, `--btn-*` variables, the write path and the analytics/quota migration. Then the flagships (Release, Studio, Frame) with real photography and visual review.
- Decide the hero prototype; WebP-convert `docs/prototypes/`; audience page polish belongs with Phase 4.

## 5. Facts

- `waitlist_joined` counts submissions, including repeats; the waitlist table is the unique count.
- A held handle can be taken only by an account whose confirmed email equals the holder's address; a waitlist holder who signs up with another address cannot take it.
- Production rules unchanged: no secrets, no production change without showing it, no Free tier, lifetime or pre-sale, real renderer output only, never kill processes by image name.

## 6. Addendum (later in session 4)

- Pull request #2 (`feat/audience-funnel-wiring`) is open and NOT merged. The merge was refused by the auto-mode classifier because SonarCloud's gate fails ("Security Rating on New Code is B"). The issue is not visible without the SonarCloud login; PR #1's SonarCloud analysis also failed and was merged. Open the PR's SonarCloud link, name the issue, fix or mark safe, then merge.
- A mistaken `git commit -a` briefly added the hero prototype and the generated `src/app/globals.css` to the branch; it was reverted in the next commit. The hero prototype edit to `LandingHero.tsx` is recoverable from commit `e44f8dd` if wanted; `HeroStage.tsx` and `hero-stage.css` are still untracked on disk.
- The live waitlist forms on `/for/*` report "unavailable" until migration `…000700` is applied (the RPC does not exist yet).
- Production `private.runtime_config` is `billing_environment = live_mode`, `quota_enforcement = true`, `analytics_enabled = true`. Billing refuses a Dodo environment that does not match, so production uses live-mode Dodo only.
- New: `scripts/backup-db.mjs` and `docs/operations/backups.md`; `docs/operations/cursor-owner-tasks-prompt.md` is now the full runbook (migrations, advisors, smoke tests, DNS A and B, Vercel env, Dodo live, Vercel Pro, backups, refund process, go-live gate). The owner will run it with Cursor.
