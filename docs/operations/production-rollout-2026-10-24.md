# Production rollout plan (for the owner's approval)

> **Superseded on 2026-10-30:** this plan was carried out through later releases and is no longer a proposal. production serves the app on the apex `https://flought.com` and `www.flought.com` redirects (308) to it; Supabase production has every migration through `20261031000200`, including the renewal migrations `20261025000100` and `20261025000200`; the production Vercel environment has `FLOUGHT_PRO_READY`, `DODO_CHECKOUT_ENABLED` and `LIVE_CHECKOUT_ENABLED` all `true` (paid checkout is on) and `DODO_PAYOUT_COUNTRY` set; the authentication cutover was seeded and finalized for 4 test accounts; there are no real users yet. The checkout-switch step (7) has been taken: paid checkout is on. The statement that production is at `20261021220000_enable_analytics` is out of date. Current state: `docs/HANDOFF_2026-10-30_session4.md`.

> Historical proposal for the October 24 branch only. Do not execute this order or its migration list for the current integrated release: current authentication code requires later database RPCs, and its cutover requires foundation migrations, a reviewed legacy-account cohort, and gate migrations before the matching application. Use `authentication-upgrade.md` and the current production-readiness record; rehearse the coordinated transition on staging first.

Status: proposal. Nothing in this plan has been run against production. Each step that changes production needs the owner's explicit OK, and each migration's SQL is shown first (the files are in `supabase/migrations/`; the owner can read them there).

Production Supabase project `Flought` (`mvtrkjbrpouciqwrxost`) has migrations up to `20261021220000_enable_analytics` applied (checked 24 October 2026). The branch `fix/lock-public-rpcs` adds ten more.

## Before anything

1. Owner: Vercel access works (`docs/operations/owner-checklist-2026-10-24.md`, item 1), so the Vercel half of the checks can run (plan, domains, environment variable names, last deployments).
2. Backup of what the migrations touch. The free Supabase plan has no automatic backups. Until the backup connection string exists, take a function-definition snapshot and row counts through the read-only SQL tool and save them to `docs/operations/rollback/` (definitions only, no row data):
   - `pg_get_functiondef` of every function a migration replaces: `billing_*` (14 functions), `check_profile_quota`, `save_profile`, `profile_document`, `capture_profile_lead`, `normalized_handle`, and the ones in `…000200`.
   - Row counts of `profiles`, `published_profiles`, `profile_leads`, `billing_checkouts`, `billing_payments`, `founder_slots`, `profile_entitlements`.
3. Confirm the two production checkouts (`live_mode`, old prices, no payments) are still the only billing rows. The new expiry revokes them on first use; that is intended.
4. Run `npm test`, `npm run typecheck`, `npm run lint`, `npm run db:test` and `npm run build` on the exact commit to be merged.

## Order

1. **Merge `fix/lock-public-rpcs` into `main`** by pull request. Hero prototype files, docs/prototypes images and SESSION.md are not part of the branch's commits.
2. **Deploy the code first.** The old code calls the lead and traffic functions with the public key; migration `…000100` removes that permission, so the old code would break if the migration ran first. The new code works against the old database: the pricing count and the funnel counters return nothing or no-op when their functions do not exist yet, checkout stays off, and the admin panel stays closed until `FLOUGHT_ADMIN_USER_IDS` is set. Check the deployment after it is ready: `/`, `/pricing`, `/studio`, one real profile, `/api/health`.
3. **Apply the migrations one at a time, in this order**, re-reading the result after each:

| # | Migration | What it does | Reversible |
| --- | --- | --- | --- |
| 1 | `20261023000100_trial_entitlements` | `trials_enabled` flag (default off), trial entitlement source, quota function | New column and constraint; functions restorable from the snapshot |
| 2 | `…24000100_lock_public_rpcs` | Lead capture and traffic ingest callable only by the server; `rls_auto_enable` closed | Re-grant |
| 3 | `…24000200_import_on_every_plan` | Linktree import allowed on every plan | Function snapshot |
| 4 | `…24000300_reserve_route_handles` | Reserves `account`, `robots.txt`, `sitemap.xml`, `opengraph-image`, `flought-mark.svg`. Checked: no profile uses them | Function snapshot |
| 5 | `…24000400_two_plans_checkout_lifecycle` | Two plans and early price, stale-checkout expiry, session history, resubscribe and reprice fixes. Replaces all `billing_*` functions | Function snapshot (the live `billing_prepare_checkout` is a hand-edited variant, so the snapshot is the only way back) |
| 6 | `…24000500_post_trial_five_links` | Five links after the trial | Function snapshot |
| 7 | `…24000600_early_places_and_cleanup` | Public early-places count; drops `billing_product_cents` | Re-create the dropped function from the snapshot |
| 8 | `…24000700_waitlist` | Waitlist table and server-only capture function | Drop the new objects |
| 9 | `…24000800_funnel_counters` | Funnel counters | Drop the new objects |
| 10 | `…24000900_waitlist_handle_hold` | A profile cannot take a handle held on the waitlist unless its confirmed account email is the holder's (trigger on `public.profiles`) | Drop the trigger and function |

   Production's `billing_prepare_checkout` has the same argument names and types as the repo (checked), so `create or replace` will not fail on a signature difference and no old overload stays behind.
4. **Re-run the Supabase advisors.** Expected: no `capture_profile_lead`, `ingest_traffic_event`, `rls_auto_enable` or `billing_product_cents` findings. The signed-in-callable account functions remain on purpose. Leaked-password protection remains until the Pro plan.
5. **Smoke tests against production** (read-only except one test profile of the owner): a public-key call to `capture_profile_lead` is refused (42501); `get_published_profile` still returns a page; a lead from the public page form works through the site; `/pricing` shows the early-places number after the cache minute; a draft save and a publish of the owner's test page work.
6. **Trial switch** (separate OK): set `private.runtime_config.trials_enabled = true` only when the owner wants new publishes to start the 14-day trial. It also changes the free link limit to 5 and the subscriber cap to 5, so decide it together with the copy on the pricing page.
7. **Checkout switches** (separate OK, last): the three Dodo products, the webhook and the environment variables, then `DODO_CHECKOUT_ENABLED`, `FLOUGHT_PRO_READY`, `LIVE_CHECKOUT_ENABLED`, in that order. Vercel stays on Hobby until the first customers have paid. Make one real payment and refund it.

## Rollback

- Code: Vercel instant rollback to the previous deployment. Safe after migration 2 only if the previous code is not the pre-lockdown build; the first deploy after this plan is the only build that works with migration 2.
- Database: restore the replaced functions from the snapshot; drop the new tables and functions. Data created by the new code (waitlist rows, funnel counters, expired checkouts) can stay.
- Money: if a checkout misbehaves, set `LIVE_CHECKOUT_ENABLED` back to `false`; the pricing page then shows no purchase button.

## Not verified

- No migration has run on a Supabase project through its real auth, PostgREST and storage layers. The local Postgres test harness covers logic only. The drill project lacks the gift, admin and trial migrations, so it is not a full copy of production either.
- Dodo behaviour (session lifetime, product verification, webhooks) has not been exercised.
- The Vercel project's current environment and domains are unread.
