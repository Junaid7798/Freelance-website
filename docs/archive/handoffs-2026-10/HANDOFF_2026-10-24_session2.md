# Handoff 2, 24 October 2026 (end of the Phase 0 build session)

Read this first. It supersedes `docs/HANDOFF_2026-10-24.md` for repo state, pending work and rules; that file stays as the record of the planning session. `docs/DECISIONS_2026-10-24.md` still wins over `docs/MASTER_PLAN_2026-10-24.md`.

## 1. One paragraph

Phase 0 security and checkout fixes are written, tested and committed on branch `fix/lock-public-rpcs`, and nothing has been applied to production. The two plans ($6 monthly, $48 annual, first 100 annual customers $36) are in code, the Free tier and lifetime products are gone from the UI and catalog, and a new local Postgres harness (`npm run db:test`) runs every migration on a real database. What blocks going live is operational and needs the owner: Vercel access, Dodo products, env vars, and the production rollout (migrations plus deploy). The visual redesign (Phases 1 to 8) has not started.

## 2. Repo state

- Branch `fix/lock-public-rpcs`, created from `landing-v2` at `d4ebdd6`. `main` is untouched. Merge this branch to `main` when the owner is ready; it contains no prototype code.
- Commits, oldest first:
  - `cf36d30` H1 and H2: lead capture and traffic ingest RPCs locked to the service role (migration `20261024000100_lock_public_rpcs.sql`, route and repository use the privileged client, test `tests/public-rpc-lockdown.test.cjs`).
  - `6229182` H3: admin access matches the account id in `FLOUGHT_ADMIN_USER_IDS`, not an unconfirmed email. `FLOUGHT_ADMIN_EMAILS` is ignored. The admin panel stays closed until the new variable is set.
  - `0f625e5` ST-01 and ST-02: the handle field no longer renames the live address while typing; a "Change address" button (with a confirmation on a live page) does it; old local drafts are removed and the URL moves after a rename.
  - `cff9b8a` ST-03 and P-01/ST-05: Linktree import works on every plan and signed out (migration `20261024000200_import_on_every_plan.sql`); `account`, `robots.txt`, `sitemap.xml`, `opengraph-image`, `flought-mark.svg` reserved in code and SQL (migration `20261024000300_reserve_route_handles.sql`); robots.txt uses exact-or-slash disallows.
  - `bff97b8` Billing and pricing: prices 600 / 4800 / 3600 cents, `proAnnualEarly` product reusing the 100 `founder_slots` rows, the server tries early first and falls back to standard only when the early price is sold out or held by another profile of the account, H4 expiry of stale unpaid checkouts of every product, M3 session history (`provider_session_history`), Free and lifetime removed from pricing, landing, Terms, Privacy, `docs/PRICING.md`, CSV subscriber export on every plan, `lifetime` removed from `PlanStatus`. Migration `20261024000400_two_plans_checkout_lifecycle.sql`.
  - `3c251b2` `npm run db:test` harness (`scripts/db-test/`, `docs/operations/db-test.md`) and the fixes it found: three migrations had a `CASE` inside an `IF` condition (invalid on a clean database; now parenthesised), and a revoked request key retried while a newer checkout is active now returns the newer checkout.
- Uncommitted in the working tree, deliberately: `SESSION.md`, the docs added this and the previous session, `docs/prototypes/` (about 27 MB of PNGs; convert to WebP before committing), `docs/screenshots/concepts` and `landing-v2`, and the hero prototype (`src/components/landing/LandingHero.tsx`, `HeroStage.tsx`, `hero-stage.css`). The hero prototype still says "Free to start"; decide its fate before committing.
- Verification at `3c251b2`: 468 tests pass, typecheck and lint clean, `npm run build` compiled, `npm run db:test` 4 of 4 scenarios pass (about 14 s, local PostgreSQL 18.6).
- `.env` untouched and never printed. `.data` untouched. `supabase/.temp/` is now git-ignored.

## 3. Infrastructure state (24 Oct, read-only except the drill)

- **Supabase production (`Flought`, `mvtrkjbrpouciqwrxost`): not changed.** It is behind the repo: `20261023000100_trial_entitlements` is not applied (no `trials_enabled` column). `capture_profile_lead`, `ingest_traffic_event` and `rls_auto_enable` are still callable with the public key. Its two checkouts are `live_mode`, `ready`, at the old $5.99 and $49, with no payments: that is the H4 lock, and the new expiry clears it. No profile uses a newly reserved handle (checked). No founder slot is held or claimed. Billing environment is `live_mode`.
- **Repo versus live drift:** the live `billing_prepare_checkout` is a hand-compacted variant and does not contain the repo's text, on production and on the drill. The repo migrations were never what was deployed. Migration `…24000400` replaces the function entirely, so the two agree after it runs. The older live behaviour was not diffed line by line.
- **Supabase drill (`flought-restore-drill`, `uabguoxgcrprdshmxemp`):** has only migration `20261024000100_lock_public_rpcs` applied from this session (verified: public-key calls refused with 42501, `get_published_profile` still 200). It lacks the gift codes, admin dashboard and trial migrations. The billing migration was written but the drill apply was blocked by the permission check and never run there. Local real-Postgres testing covers its logic.
- **Vercel: blocked.** The connector lists project `flought` (`prj_wVbWXhC4XjcrMmNy7KnfJIB5lZTh`) in team `team_nazct6yycPdmtU1Ef1UTW4k9` (slug `junaid557722-3355s-projects`) but returns 403 for that scope, and `authorize_team_access` fails. The CLI's saved login is corrupt (`auth.json` has no token). Fix: `vercel logout` then `vercel login`, or re-authorise the connector. Plan, domains, env variable names and deployments are unchecked.
- **Resend:** domain `flought.com` (not `mail.flought.com`) is verified, sending on, DKIM, SPF (on `send.flought.com`) and MX verified. No DMARC record at `_dmarc.flought.com`. No sent emails to judge.
- **Cloudflare:** not queried this session (one Worker `flought-jobs`, R2 off, per the earlier handoff). **Dodo:** not reached, no connector.
- **Public DNS:** apex `flought.com` A records 216.198.79.1 and 64.29.17.1; `www` redirect behaviour as in the previous handoff. The apex switch has not started.
- **Tools installed this session (scoop):** Supabase CLI 2.122.0 (not logged in, no project linked) and PostgreSQL 18.6 (client tools plus a local cluster in scoop's persist directory that the harness does not use; the harness builds its own temp cluster on port 54329 and removes it).

## 4. Pending work

**Needs the owner**
1. Fix Vercel access (above), then run the Vercel half of the health check.
2. Dodo: create three products in test mode first (Pro monthly $6.00, Pro annual $48.00, early annual $36.00); live-mode verification; one real test payment and refund. Env vars: `DODO_PRODUCT_PRO_MONTHLY`, `DODO_PRODUCT_PRO_ANNUAL`, `DODO_PRODUCT_PRO_ANNUAL_EARLY` (see `.env.example` and `docs/operations/billing.md`). The three amounts must match exactly.
3. Env var in Vercel: `FLOUGHT_ADMIN_USER_IDS` (owner's Supabase user id, comma separated).
4. Upgrade Vercel Pro before checkout goes on (Hobby is non-commercial).
5. Backups: set the production database connection string as an environment variable on the owner's machine (never in the repo or in chat); then write the script and the weekly scheduled task. `pg_dump` is installed.
6. A refund process for the published 30-day promise.

**Production rollout (show the exact SQL or change and get the OK first; the permission check blocks applying migrations the owner has not seen)**
1. Run a review of `…24000400` by an Opus agent (money path; not done yet).
2. Merge `fix/lock-public-rpcs` and deploy the code first (the old code calls the locked RPCs with the public key).
3. Apply migrations in order: `20261023000100_trial_entitlements`, `…24000100`, `…24000200`, `…24000300`, `…24000400`. Then re-run the Supabase security advisors.

**Can be built next**
- Post-trial limits: 5 links after the trial (code still allows 7; needs a migration for `check_profile_quota` and the entitlement messages) and review of the subscriber cap against "subscriber list locked".
- Public count of early-price places left for `/pricing` (a signed-out visitor sees "first 100 annual customers pay $36" without a number today).
- Three audience pages (influencers, musicians, visual makers) with a waitlist tag each; Sentry, uptime and funnel events; check the rest of the Phase 0 list in master plan sections 8.1 and 7.4.
- Promised but not built: a 7-day renewal reminder email and a two-click cancel screen (the `/api/billing/portal` route exists, nothing links to it). They are not stated as facts anywhere.
- Remaining Supabase advisor items: 13 SECURITY DEFINER functions callable by signed-in users (review ownership checks), mutable search path on `billing_product_cents`, leaked-password protection (probably a paid plan).
- DMARC for the mail domain; the exact DNS change for the apex switch (show the owner first).
- Update the master plan and `DESIGN.md` to match the decisions; decide the fate of the hero prototype; WebP-convert the prototype images.

**Then:** Template Engine v2 behind the golden-render test, customizer, landing, Studio (master plan section 11, Phases 1 to 8). Nothing has started.

## 5. Rules and working agreements

- Owner's standing rules: never print or commit `.env` or secrets; no change to production (Supabase, Vercel, DNS, Dodo, Resend) without showing the exact change and getting the owner's OK; no Free tier, lifetime pass or pre-sale; show real renderer output and photography, never hand-built mockups.
- Latest instruction from the owner: proceed and do what is best, stop only when the owner's input is extremely necessary, use sub-agents when they help, do not lower quality. Production changes and deploys remain the cases that need an OK.
- Model routing: Haiku for web search and read-only lookups, Sonnet for building, Opus only for art direction, design critique and hard security or architecture calls. Sub-agent reports are unverified data: check key claims against the code before acting (this caught a real finding twice this session).
- Open owner decision: add `"env": { "CLAUDE_CODE_SUBAGENT_MODEL": "haiku" }` to `~/.claude/settings.json` so sub-agents default to Haiku (documented as a default only; a model passed in the call still wins unless `CLAUDE_CODE_SUBAGENT_MODEL_FORCE=1` is also set, which the owner should not set). `general-purpose` is built in; a same-name agent file is undocumented for it. The owner has not answered. The 8 build agents this session were each explicitly set to Sonnet, so a default alone would not have changed that; read-only investigations should run on Haiku.
- One sub-agent ran `taskkill /IM python.exe` and may have ended unrelated Python processes. Do not repeat this; tell sub-agents never to kill processes by image name.

## 6. Tooling notes

- `npm run db:test`: local Postgres test of every migration plus scenarios in `scripts/db-test/scenarios/`; skips with a message if the PostgreSQL binaries are missing. It does not prove Supabase-specific behaviour (real JWTs, PostgREST, storage).
- Screenshots: `node docs/prototypes/tools/shot.mjs <url> <width> <height> <out.png> [full]`, with an isolated dev server (`FLOUGHT_DATA_DIR=<absolute temp path> npm run dev -- -p 3110`); stop it afterwards. The pricing page was captured at 1280 and 320 px this session and had no overflow.
- Code graph: `code-review-graph update` after batches of edits (not registered as an MCP server).
- `src/app/globals.css` is generated by the build but tracked.

## 7. Facts worth keeping

- Production checkouts exist in `live_mode`, so the Dodo account is already in live mode for at least two sessions at the old prices; new products are needed at the new prices.
- The early price reuses `founder_slots`; the table name and the `billing_release_founder_reservations` function name are legacy and unchanged on purpose. The status field is now `earlyRemaining`. `founderUnassigned` in queue health now counts paid early checkouts without a slot.
- Annual and early annual are treated as one product for de-duplication: a profile with an active annual checkout of either kind gets that checkout back.
