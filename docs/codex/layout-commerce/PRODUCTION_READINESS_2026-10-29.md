# Production readiness — 2026-10-29

## Updated prelaunch direction

The owner says the production project has no real customers, has authorized testing on that project and confirmed its existing accounts and profiles are disposable test data. Preserve them until the explicit cleanup at launch. A separate staging project is no longer required by the owner, but the real authentication, email, migration and Google tests below still need to pass before release. The owner accepts the free-plan backup limitation for prelaunch; do not describe an untested backup as available.

The production database currently contains three Auth accounts (two provider-confirmed), two profiles and one published profile; leads, waitlist entries and payments each number zero. Its deployed `private.confirmed_user()` still trusts `email_confirmed_at` alone. The legacy-account cutover and Google readiness must account for those existing accounts; never mark them strictly verified without proof or bypass the readiness gate.

During the controlled cutover, pause signup before the foundation migration establishes its cohort cutoff. The currently deployed application can auto-confirm signups, so a signup between that cutoff and the upgraded application could miss the cohort and block safe Google enablement. Reconcile migrations, prepare the exact staged runbook and rollback, then apply foundation, seed/finalize the reviewed cohort, apply gates and deploy matching code before reopening signup. Do not run all migrations unattended.

The Studio start screen now links to account sign-in and recovery while preserving a sanitized return path; Google remains centrally gated. Latest integrated checks: 1,091 tests, typecheck, lint and production build passed; shell JavaScript is 207,071 gzip bytes. Browser/served-HTML checks, real email and Google checks, cutover, and deployment remain incomplete. No production mutations have been performed in this continuation.

Scope: `codex/simple-shop-templates`, including its uncommitted shop and landing cleanup changes. This is a readiness record, not a declaration that production is ready.

## Application pages

The route inventory includes the homepage, three audience pages, pricing, account and its confirmation and reset pages, Studio, analytics, admin, audit, terms, privacy and public profile states. No repository-wide registry identifies any of these as draft application pages. A text search for unfinished markers found the paid offering's conditional “coming soon” copy; this reflects the existing checkout gate and is not evidence that checkout is ready. This inventory is not a full functional or visual audit of every route.

Creator drafts are private data and must not be published as part of application release work.

## Local evidence

The latest integrated run passed 1,090 tests, typecheck, lint and a production build. A prior run passed 15 disposable PostgreSQL scenarios; it was not repeated after the latest changes. The generated homepage shell measured 207,071 gzip JavaScript bytes against the 209,647-byte limit; CSS measured 17,739 gzip bytes. The CSS references 15 font files totaling 193,460 raw bytes, an inventory rather than measured transfer. See [the simple shop handoff](SIMPLE_SHOP_HANDOFF.md) for earlier viewport evidence and outstanding checks. The production HTML served over HTTP has not been measured on the final build.

Independent source reviews covered account, analytics, pricing, admin, public profiles, route metadata and the shop integration. They found and corrected analytics profile selection reading the legacy browser key for signed-in accounts. Analytics now uses the server's owner scope, falls back from a stale automatic selection and keeps manual selection available; tests cover account changes and anonymous/legacy owners. The reviews were not a full browser or production-service audit.

Additional independent review found and corrected the Studio signup pending state and template return parameter, the confirmation screen's unsupported `email` token purpose, and false-positive paid-readiness checks. The October 24 rollout and October 20 account notes are marked historical because their old deployment order and auto-confirm behavior do not apply to this release. A latent paid-checkout issue remains: authentication strips the chosen `checkout` query parameter; checkout is closed and its future launch must address this separately.

The authentication commits are ancestors of this branch and were reconciled with commerce, but local integration is not proof of a safe production cutover. The separate unfinished catalog implementation is excluded.

## Gates before a production release

1. Complete final browser checks on the current build: all application routes, Market desktop, Price list with and without images, and the Studio create/edit/save/preview/publish/trial/undo and failed-save journeys. Include the agreed viewport, keyboard, contrast and reduced-motion checks. Record human, physical-device and screen-reader checks independently.
2. Measure served homepage JavaScript as well as the build shell, and review the full diff including untracked assets and tests. Only commit after the agreed verification is complete.
3. Obtain a dedicated staging Supabase project and verified SMTP. Run the real confirmation, recovery, session revocation, Google identity-collision and migration/ownership checks described in [authentication operations](../../operations/authentication-upgrade.md). Google must stay disabled until its readiness gates pass; the user requires Google readiness before this release. No staging project was available when last checked with the owner.
4. Review and rehearse the legacy-account cohort and staged migration sequence. Do not apply all migrations unattended: authentication foundation, cohort seeding/finalization and gates require their documented ordering. Verify the commerce migration and reader/writer rollout on staging, including old tabs, rollback and recovery; preserve the current default writer gate until ready.
5. Obtain owner/legal review of [the draft commerce guidance](../../legal/DRAFT_commerce_2026-10.md) before publishing policy changes. Confirm commercial offer, payment-provider and production configuration separately; keep checkout closed until its own gates pass.
6. Reconcile the latest remote main and perform the intended deployment only after the preceding gates are satisfied. No remote database changes, push or deployment are implied by this record.

For the chosen release commit, compare the actual deployed migration history against every local migration and prepare a reviewed exact ordered inventory. Database test and RLS scripts can report success when skipped, so record executed, non-skipped results. Local PostgreSQL stubs are not evidence of real Supabase Auth, PostgREST or storage behavior.

The previous isolated production-preview start was rejected by automatic command review as “blocked by policy”; it must not be bypassed. An available authorized preview is needed to complete the affected browser and served-bundle checks.

## Connected service checks — 2026-10-29

- Supabase MCP confirms production `mvtrkjbrpouciqwrxost` and the distinct `flought-restore-drill` project. Production has no development branches. Its migration history lists 42 entries ending with the renewal/cancellation migration and does not list the 20261027 auth or 20261028 commerce migrations. Historical server-assigned versions differ from embedded migration names; reconcile names and actual definitions before determining an exact production sequence.
- User approved creation of `flought-staging` in Junaid's Org at the quoted $0/month, but Supabase rejected creation because the account already has two active free projects. No existing project was paused, deleted or modified. An eligible staging project or account change is still required.
- Resend MCP lists `flought.com` as verified for sending; it lists no separate `mail.flought.com` domain. The application's default sender uses that subdomain, so verify sender authorization and actual staging delivery before release; do not assume root-domain verification is sufficient. No email was sent.
- Production Supabase advisors report public and authenticated SECURITY DEFINER RPC exposure warnings, disabled leaked-password protection, three unindexed foreign keys and unused indexes. Review the intended public entrypoints, permissions and query workloads before changes; RLS without policies may be intentional default-deny. Do not remove indexes or add policies solely to silence advisory findings.
- Vercel production environment lists paid-readiness/checkout flags enabled, conflicting with the release's closed-checkout assumption. Production and Preview list the same Supabase URL. Do not use Preview for write tests until it points to a dedicated staging backend; reconcile effective deployed configuration before release.
