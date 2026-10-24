# Cursor runbook: get Flought production ready

Paste everything below the line into Cursor, in the Flought repository, with the Supabase, Vercel and Cloudflare tools enabled if Cursor has them (otherwise use each provider's dashboard or CLI). Claude Code could not do these because its session cannot approve production changes. Read this file in full first.

---

You are finishing the production setup for Flought (a link-in-bio product, Next.js, Supabase, Vercel, Cloudflare, Dodo Payments, Resend). Application code is already deployed on `main`. Your job is the account, database and DNS work. Do not edit application code, tests or migration files. If a migration fails, stop and report; do not edit it.

Read these first: `docs/DECISIONS_2026-10-24.md`, `docs/operations/production-rollout-2026-10-24.md`, `docs/operations/dns-proposals-2026-10-24.md`, `docs/operations/owner-checklist-2026-10-24.md`, `docs/operations/billing.md`, `docs/operations/rollback/production-function-snapshot-2026-10-24.sql`.

## Rules

1. Never print, log, commit or paste a secret (API keys, webhook secrets, database strings, `.env` contents). Set secrets in the provider dashboard, `vercel env add NAME production` (value typed at the prompt), or a user environment variable on this machine. Report variable names and whether they are set, never values.
2. Production Supabase project is `mvtrkjbrpouciqwrxost` (name `Flought`). Do not touch `uabguoxgcrprdshmxemp` (`flought-restore-drill`).
3. Before every step that changes production, tell the owner in two lines what you are about to change and wait for a yes. The owner has already approved steps A to E and G in principle, so one yes per step is enough. Steps F (DNS), H (Dodo live mode) and the final switches in step J need the exact change shown first.
4. Do one step at a time, in order. After each, run its check. If a check fails, stop and report; do not continue.
5. No Free tier, lifetime pass, founding payment or pre-sale exists. Two plans only: Pro monthly $6, Pro annual $48; the first 100 annual customers pay $36.
6. Anything that spends money (Vercel Pro) or verifies identity or business details (Dodo live mode) is done by the owner in the browser. Open the page, say exactly what to click, wait.

## Step A: Vercel login and project link

`vercel logout`, then `vercel login`. Confirm `vercel whoami`. Run `vercel link` and choose the Flought project (team id `team_nazct6yycPdmtU1Ef1UTW4k9`, project id `prj_wVbWXhC4XjcrMmNy7KnfJIB5lZTh`). Tell the owner which Vercel account the CLI uses. The Claude Code connector is logged in as `junaid557722@gmail.com`; say whether that is the same account.

## Step B: Take a rollback snapshot is already done

`docs/operations/rollback/production-function-snapshot-2026-10-24.sql` holds the live definitions of every function the migrations replace, and row counts. Do not redo it. If more than a day has passed, re-run a row count of `profiles`, `published_profiles`, `profile_leads`, `billing_checkouts`, `billing_payments`, `founder_slots`, `profile_entitlements` (expected: 2, 2, 0, 2, 0, 100, 1) and tell the owner if any differ.

## Step C: Apply the migrations, one at a time

Production is at `20261021220000_enable_analytics`. Apply these files from `supabase/migrations/`, in this order, each with the Supabase tool `apply_migration` (name = the file name without `.sql`, query = the file's exact content) or `supabase db push` after linking to project `mvtrkjbrpouciqwrxost`. Apply one, run its check, then the next. Read each file first and give the owner a short plain summary before applying.

| # | File | Check after applying (run with the SQL tool; all read-only) |
|---|---|---|
| 1 | `20261023000100_trial_entitlements.sql` | `select trials_enabled from private.runtime_config where id;` returns `false`. `select pg_get_constraintdef(oid) from pg_constraint where conname='profile_entitlements_source_check';` mentions `trial`. |
| 2 | `20261024000100_lock_public_rpcs.sql` | `select has_function_privilege('anon','public.capture_profile_lead(text,text)','execute'), has_function_privilege('authenticated','public.capture_profile_lead(text,text)','execute'), has_function_privilege('anon','public.ingest_traffic_event(text,text,text,text,text,text,text)','execute');` returns `false,false,false`. |
| 3 | `20261024000200_import_on_every_plan.sql` | `select pg_get_functiondef('private.check_paid_fields(jsonb,jsonb)'::regprocedure) not like '%Linktree import is included with Pro%';` returns `true`. |
| 4 | `20261024000300_reserve_route_handles.sql` | `select private.normalized_handle('account');` raises error PT400; `select private.normalized_handle('alexrivera');` returns `alexrivera`. |
| 5 | `20261024000400_two_plans_checkout_lifecycle.sql` | The 14 `billing_*` functions still exist: `select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'billing\_%';` is at least 14. `select count(*) from public.billing_checkouts;` still returns 2. |
| 6 | `20261024000500_post_trial_five_links.sql` | `select pg_get_functiondef('private.check_profile_quota(uuid,jsonb,jsonb,boolean,uuid)'::regprocedure) like '%then 5 else 15%';` returns `true`. |
| 7 | `20261024000600_early_places_and_cleanup.sql` | `select public.billing_early_places_left();` (run as the service role) returns a number between 0 and 100. `select to_regprocedure('public.billing_product_cents(text)');` returns null. |
| 8 | `20261024000700_waitlist.sql` | `select relrowsecurity from pg_class where oid='private.waitlist'::regclass;` is `true`; `has_function_privilege('anon','public.capture_waitlist(text,text,text,text)','execute')` is `false`. |
| 9 | `20261024000800_funnel_counters.sql` | `to_regprocedure('public.record_funnel_event(text,text)')` and `to_regprocedure('public.funnel_summary(integer)')` are not null, and `has_function_privilege('anon','public.record_funnel_event(text,text)','execute')` is `false`. |
| 10 | `20261024000900_waitlist_handle_hold.sql` | Only after pull request #2 is merged (see step D). `select tgname from pg_trigger where tgname='profiles_waitlist_handle_hold';` returns one row. |

If any check fails, stop. Do not apply more. Report the exact error and the migration number. Recovery for functions is in the rollback snapshot file.

After all applied: run Supabase advisors (security and performance). Expected: no findings for `capture_profile_lead`, `ingest_traffic_event`, `rls_auto_enable` or `billing_product_cents`. The signed-in-callable account functions remain on purpose; leaked-password protection stays until the Pro plan. Report any new finding.

Then smoke tests against `https://www.flought.com` (read-only except where noted): `/`, `/pricing`, `/studio`, `/api/health`, `/for/influencers`, `/for/musicians`, `/for/visual-makers`, `/junaid` all return 200. Open `/pricing` and confirm it shows the early-places number after about a minute (it is cached for a minute). Do NOT submit the waitlist or lead forms with real addresses except one test address the owner gives you; the waitlist forms on the `/for/*` pages report "unavailable" until migration 8 is applied, which is expected before this step. A public-key call to `capture_profile_lead` through the REST endpoint must be refused (error code 42501): use the project URL and publishable key from the Supabase dashboard, and do not print the key.

## Step D: Pull request #2

`https://github.com/Junaid7798/flought/pull/2` (funnel wiring, waitlist handle hold, engine golden test, backup script) is open and not merged. It has passing tests and a passing Vercel preview, but the SonarCloud quality gate fails with "Security Rating on New Code is B (required A)". Open the SonarCloud link on the pull request, read which issue it names, and tell the owner. If it is a real vulnerability in the new code, report the file and line and stop (Claude Code will fix it). If it is a false positive, the owner may mark it safe in SonarCloud. After the owner says to merge, merge it with a merge commit, then apply migration 10 from step C and re-run the smoke tests.

## Step E: Vercel environment

With the CLI or dashboard, list the Production environment variable NAMES only. Compare with `.env.example`. Report which are missing. Then, with the owner, set (values typed by the owner or copied from the provider dashboard, never echoed):

- `FLOUGHT_ADMIN_USER_IDS`: the owner's Supabase account id (Supabase dashboard, Authentication, Users). `FLOUGHT_ADMIN_EMAILS` is ignored.
- `DODO_PAYOUT_COUNTRY`: the business country.
- `SENTRY_DSN`: only if the owner wants error reports (the code is inert without it).

Do not set `DODO_CHECKOUT_ENABLED`, `FLOUGHT_PRO_READY`, `LIVE_CHECKOUT_ENABLED` or any trial flag yet (step J).

## Step F: Make flought.com the canonical address, and DMARC

Follow `docs/operations/dns-proposals-2026-10-24.md`, proposals A and B. The owner approved both; show each exact change and wait for a yes before making it. Order for A:

1. Cloudflare Workers: change the `flought-jobs` Worker's target from `https://www.flought.com/api/jobs/mail` to `https://flought.com/api/jobs/mail` (a redirect would drop its Authorization header). Check how it is configured (see `docs/operations/jobs-and-monitoring.md`); do not print its secret.
2. Vercel Production env: `NEXT_PUBLIC_SITE_URL=https://flought.com`.
3. Supabase Auth, URL configuration: add `https://flought.com/auth/callback` to the redirect allow-list and set the Site URL to `https://flought.com`; keep the `www` entry for now.
4. Vercel project domains: make `flought.com` primary (no redirect) and `www.flought.com` a permanent redirect to it. The DNS records themselves do not change.
5. Redeploy production (Vercel redeploy of the latest deployment so the new `NEXT_PUBLIC_SITE_URL` takes effect).
6. Check: `https://www.flought.com/` redirects to `https://flought.com/`; `https://flought.com/studio` loads; sign-in works with the owner's account; the mail job still runs (one test mail arrives).

DMARC (proposal B): add one TXT record in the Cloudflare zone, name `_dmarc`, content `v=DMARC1; p=none; adkim=r; aspf=r; rua=mailto:REPORT_ADDRESS`. Ask the owner for the report address, or enable Cloudflare's free DMARC Management and use the address it gives. `p=none` only observes. Verify with a TXT lookup of `_dmarc.flought.com`.

## Step G: Backups

Ask the owner to put the production database session-pooler connection string (Supabase dashboard, Project Settings, Database) into a user environment variable `FLOUGHT_DB_URL` on this machine; never write it into a file in the repo. Then run `node scripts/backup-db.mjs --check` (must say "setup is ready"), then `node scripts/backup-db.mjs` once and confirm a `.dump` file appears in `~/flought-backups` (or `FLOUGHT_BACKUP_DIR`). Then create a weekly Windows scheduled task that runs `node scripts/backup-db.mjs` from the repo folder (for example `schtasks /Create /SC WEEKLY /D SUN /ST 03:00 /TN "Flought weekly backup" /TR "cmd /c cd /d <repo path> && node scripts/backup-db.mjs"`); show the owner the command first. The dump does not include uploaded image files (Supabase Storage); tell the owner that.

## Step H: Dodo Payments (live mode)

Production's database has `private.runtime_config.billing_environment = 'live_mode'`, and billing refuses to run unless the Dodo environment matches it. So production uses live-mode Dodo only; do not set `DODO_ENVIRONMENT=test_mode` on Production and do not change `billing_environment` yourself. (A test-mode run would need a separate Supabase project; that is out of scope.)

The owner completes Dodo live-mode verification (business, payout country, product review) in the browser first. Then create three subscription products in live mode, all USD, no trial, no discount, no tax-inclusive or localized pricing: Pro monthly $6.00 every month; Pro annual $48.00 every year; Pro annual early customer $36.00 every year. The server compares each product's amount and recurrence with `src/lib/pricing/catalog.ts` (600, 4800, 3600 cents) and refuses a mismatch.

Set in Vercel Production: `DODO_PRODUCT_PRO_MONTHLY`, `DODO_PRODUCT_PRO_ANNUAL`, `DODO_PRODUCT_PRO_ANNUAL_EARLY`, `DODO_API_KEY` (live key), `DODO_WEBHOOK_SECRET`, `DODO_ENVIRONMENT=live_mode`. Create the Dodo webhook endpoint `https://flought.com/api/webhooks/dodo` only after step F has made the apex serve the app. Checkout stays off until step J, so setting these does not take payments.

## Step I: Vercel Pro

Open the Vercel billing page for the team. The owner upgrades the team from Hobby to Pro (about $20 a month) in the browser. Vercel Hobby is non-commercial only, so this happens before the first real payment. Confirm the plan afterwards.

## Step J: Go-live (stop here and ask the owner)

Do not do this without a fresh, explicit yes. In this order, with the live Dodo ids and keys in place: `DODO_CHECKOUT_ENABLED=true`, then `FLOUGHT_PRO_READY=true`, then `LIVE_CHECKOUT_ENABLED=true`, redeploying after each. Trials stay off until the owner decides (`private.runtime_config.trials_enabled`; it also changes the free link limit to 7 and the subscriber cap to 5 per `docs/operations/production-rollout-2026-10-24.md`). Then the owner makes one real payment and one refund with their own card and you check the checkout, webhook and entitlement end to end (`/api/health`, the admin panel at `/admin`, and `select * from public.billing_checkouts` row counts and statuses only, no personal data).

## Step K: Refund process and legal

Ask the owner who handles a 30-day refund request and how (for example, an email to support plus a refund in the Dodo dashboard). Write the answer in `docs/operations/refund-process.md` in two short paragraphs. Do not edit pricing or legal pages. Remind the owner that the fixed-fee legal review (Terms, Privacy, AI image commercial use, community-design rules) is still to be commissioned before launch.

## Report back

When you stop, reply with a table: step, done or not, anything that blocked it, and for environment variables the NAMES now set per environment. List anything you could not verify. Paste nothing secret.
