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

## Current slice

Slice 0: optional types and lenient validators, inactive compatibility gate, and additive cleaner migration.

`STUDIO_WRITER_VERSION` is 1. `MIN_WRITER_VERSION` defaults to 0 and has not been enabled in any environment. Missing old headers count as 0. Invalid configured minimums fail closed. Before the first new writer ships, minimum 1 must reject stale tabs for draft saves and publication.

Updated clients show a blocking Reload Studio action after HTTP 426, retain account-scoped recovery and cancel queued writes. Existing version-0 JavaScript cannot display the new component; its old error UI receives explicit instructions to reload, while the server rejects mutation.

## Release floor

After feature data exists, retain validators, product/custom readers, sponsored-link handling, disclosure and the writer gate. Disable new writers to roll back. Never restore the old cleaner whitelist or deploy readers that strip commerce metadata.

New product/layout controls remain unavailable until readers, the writer gate and the required SQL are ready. Production rollout and legal approval are separate from local implementation.

## Verification

- Baseline: 740/740 tests on the Studio checkout.
- Slice-0 database: 50 migrations applied unchanged to disposable local PostgreSQL 18.6; 14/14 scenarios pass, including `80-layout-commerce.sql`. This does not test Supabase Auth/PostgREST/storage.
- Every slice: tests, typecheck and lint. Rendering slices also require production build, served and prerendered homepage JavaScript below 209,647 gzip bytes, and separate CSS/font accounting.
- Visual coverage: 320, 375, 430, 768, 1024 and 1440px; light/dark, finished/minimal/long content, keyboard and reduced motion.
- Writer error UI requires 320/375px browser verification before handoff.

Read [EXECUTION.md](EXECUTION.md) for the latest checkpoint and remaining work.
