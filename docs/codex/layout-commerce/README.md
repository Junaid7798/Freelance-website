# Layout and product showcase execution

Source: the owner's revised `CUSTOM_LAYOUT_AND_PRODUCTS_PLAN.md`, copied to [PLAN.md](PLAN.md) on 27 October 2026.

## Working agreement

- Build on Studio prerequisite `ec441430577c6397cdf7a69c3ab4f9a1deeca744`, not on a clean main that lacks it.
- The separate authentication delivery is `codex/authentication-upgrade` at `d487ae0`. Reconcile it before release; this feature does not replace it.
- Use focused branches/commits per slice. Preserve other checkouts, generated assets and persistent `.data`.
- No dependencies, external product fetches, checkout, commission, deployment or live-service changes.
- Forward migration files may be authored and tested on disposable local PostgreSQL. Applying them to Supabase requires the owner to review the exact SQL first.
- Never regenerate legacy/approved renderer hashes or change frozen fixtures to accept different output.
- The owner authorized independent Codex reviews for all local stages; their Opus review follows delivery. This replaces the plan's intermediate Opus stop gates.
- Record local evidence separately from staging/provider/human/device verification. Passing tests does not establish visual acceptance.

## Current delivery

Slices 0–11 are implemented locally: compatible schemas/readers, product details and galleries, exact compensated destinations and disclosure, custom sections, Studio controls, chronological undo, template layout choices, smart paste and Pro product click reporting. See the execution record and handoff for final command results, screenshot evidence and external release gates.

`STUDIO_WRITER_VERSION` is 1. `MIN_WRITER_VERSION` defaults to 0 and `LAYOUT_COMMERCE_WRITES_ENABLED` to false. Production has not been changed. The isolated local preview explicitly sets minimum 1 and enables writers in its own process. Missing old headers count as 0; invalid configured minimums fail closed. Before the first new writer ships, minimum 1 must reject stale tabs for draft saves and publication.

Updated clients show a blocking Reload Studio action after HTTP 426, retain account-scoped recovery and cancel queued writes. Existing version-0 JavaScript cannot display the new component; its old error UI receives explicit instructions to reload, while the server rejects mutation.

## Release floor

After feature data exists, retain validators, product/custom readers, sponsored-link handling, disclosure and the writer gate. Disable new writers to roll back. Never restore the old cleaner whitelist or deploy readers that strip commerce metadata.

New product/layout controls remain unavailable until readers, the writer gate and the required SQL are ready. Production rollout and legal approval are separate from local implementation.

## Freeform (builder, layout version 2) rollout order

All steps are separate owner-approved production changes; none was applied by local work. Supabase SQL must be reviewed by the owner first.

1. Deploy the readers with `BUILDER_LAYOUT_WRITES_ENABLED` unset or false (the default). Behaviour is unchanged while it is off and `MIN_WRITER_VERSION=0`.
2. Apply, in order, `supabase/migrations/20261029000100_builder_layout_reader.sql` (canvas validation), `20261031000100_builder_appearance.sql` (`appearance` key) and `20261031000200_builder_schema_version.sql` (`public.builder_layout_schema_version()`, execute granted to `service_role` only). Applying only the first makes the database reject `appearance`, so every styled save would answer 400; the third reports 2 only when both validators exist (1 with the layout reader alone, 0 otherwise).
3. Verify: `node scripts/check-readiness.mjs --base-url <origin> --require-builder-schema` must exit 0 with `builderSchemaVersion` 2. `/api/health/ready` reports `builderSchemaVersion` and `builderLayout` (false, status 503, when the flag is on but the schema is not verified).
4. Raise `MIN_WRITER_VERSION` to 2 (older tabs must reload), keep `LAYOUT_COMMERCE_WRITES_ENABLED=true`, then set `BUILDER_LAYOUT_WRITES_ENABLED=true`.

On Supabase the application also checks the schema version itself (cached 60 seconds, failures 10 seconds). If the check fails or the database is unreachable, `builderLayout` is reported false to the Studio and version 2 saves answer 409 until it succeeds; each failed refresh logs a `[builder-schema]` line. SQLite skips the check.

Rollback: set `BUILDER_LAYOUT_WRITES_ENABLED=false` only. Never lower the minimum or restore readers that drop version 2 data. There is deliberately no self-service exit for creators during a rollback: saved freeform pages stay readable (and a page whose stored layout fails validation is served in a simpler flow layout with a `[profile-read]` warning), but saves from older or disabled writers are refused with a reload message rather than replacing the stored layout.

## Verification

- Baseline: 740/740 tests on the Studio checkout.
- Slice-0 database: 50 migrations applied unchanged to disposable local PostgreSQL 18.6; 14/14 scenarios pass, including `80-layout-commerce.sql`. This does not test Supabase Auth/PostgREST/storage.
- Every slice: tests, typecheck and lint. Rendering slices also require production build, served and prerendered homepage JavaScript below 209,647 gzip bytes, and separate CSS/font accounting.
- Visual coverage: 320, 375, 430, 768, 1024 and 1440px; light/dark, finished/minimal/long content, keyboard and reduced motion.
- Writer error UI was exercised at all six widths during slice 0. The integrated browser flow additionally verifies a real stale-writer rejection, private publication boundaries and failed-save recovery on isolated SQLite.

## Reproducing the local review

Run `local-preview.ps1 -TaskAction dev -EnableCommerce` for port 3103, or build then start for port 3102. The script clears Supabase configuration in the child process and uses an absolute isolated persistent data directory. It never edits `.env.local` or deletes data.

`node docs/codex/layout-commerce/seed-visual.mjs` seeds only the eighteen named local fictional fixtures. The Python Playwright scripts capture actual public pages and Studio; analytics presentation uses explicitly mocked APIs. `pack-evidence.py` produces compressed WebP review copies. Raw PNGs remain local and ignored. These scripts require the available Python Playwright/Pillow runtime; no application dependency was added.

Read [EXECUTION.md](EXECUTION.md) for the latest checkpoint and remaining work.
