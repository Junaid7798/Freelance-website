# Handoff, 26 October 2026 (session 2)

Read this first. It supersedes `HANDOFF_2026-10-26.md` where they differ. Pair it with `docs/STATUS_2026-10-25.md` (its renewal/cancel lines are stale, see below).

## State of production (flought.com serves `main` at `eff7441`)

- PR #14 (merged): vitals accept `/for/*`, audience contrast and names, `prefetch={false}` for Studio and account, about 650 lines of dead code removed, and **pricing and terms copy softened** (see next section).
- PR #15 (merged, smoke-tested): `/` is now prerendered. `src/proxy.ts` matches `/` as well as `/:handle`. App hosts pass through with no lookup; a connected custom domain is rewritten to `/{handle}`; an unconnected host is rewritten to `src/app/[username]/not-connected` (a prerendered real 404 with its own noindex page); a lookup failure returns 503 with `Retry-After`. Home JS is 200,325 gzip bytes (cap 209,647). Production has 0 custom hostnames, so no live domain was affected; a real custom domain through Cloudflare has not been tested.
- Checks at the end: 617 tests, typecheck, eslint, build all pass. SonarCloud and Vercel passed on both PRs.

## Billing facts (checked read-only on the production Supabase project `mvtrkjbrpouciqwrxost`)

- Migrations `20261025000100_places_left_respects_holds` and `20261025000200_renewal_reminders_and_cancel` ARE applied. The renewal functions exist; `private.mail_outbox` has 0 rows; `billing_payments` has 0 rows.
- Verified later in the session: the Cloudflare Worker `flought-jobs` posts to `https://flought.com/api/jobs/mail` (and `/api/billing/reconcile`) with bearer secrets, so the mail job IS scheduled (unauthenticated calls return 401). Still unverified and needing a real payment: one cancel against a live Dodo subscription (production is `live_mode` and no payment exists), so the cancel and reminder promises stay out of the copy until the first real payment is made, cancelled and refunded.
- Until both are done the copy on `/pricing` and `/terms` says only "To cancel, contact us and we will cancel it" (no reminder email, no two-click cancel). `tests/legal-pricing-copy.test.cjs` enforces this wording. When the owner confirms both steps, restore the promise: "We email you about 7 days before an annual plan renews. While your subscription is active, you can cancel from your account page in two clicks" and flip that test back (the old version is in git history, commit `924cff5`). The account page `BillingPanel` cancel button still exists in the product.

## Later in session 2 (owner delegated all decisions to the assistant's judgement)

- PR #17: the three landing Studio screenshots regenerated at 2x from the real Studio (Persona, fictional creator).
- PR #18: **Canvas, Motion and Press are now v2 compositions** (`canvas:v2`, `motion:v2`, `press:v2`), live on flought.com. Files: `EngineStage4Header.tsx`, `EngineStage4Card.tsx`, `canvas.css`, `motion.css`, `press.css`, entries in `composition.ts`, `secondBatchDefinitions.ts`, `theme.ts`, `arrangements.ts`, thumbnails in `public/templates/`. Tests: `engine-stage4-renderer.test.cjs`, shared `engine-render-harness.cjs`. 621 tests; home JS 200,322 gzip bytes. Independent Opus review fixed: numbers hidden at 320, unbalanced Press rows, video poster without letterbox, small Motion text. Existing pages keep legacy rendering. Corner and Club were NOT merged into Table and Gather (would change what existing pages show); they stay as legacy templates.
- Sonar duplication gate (3%) is sensitive to copied test setups: share helpers (`tests/engine-render-harness.cjs`) instead of copying test preambles.

## Decisions waiting on the owner

- Visual sign-off on the eleven v2 templates and the new logo: the owner said they cannot judge design and relies on the assistant, so sign-off is delegated; an independent Opus critique stands in for it. Remaining legacy templates: Practice, Relay, Learn, Index, Corner, Club, Launch.
- Landing hero: untouched on purpose; the owner will supply a visual reference first.
- Schedule the mail job and run the Dodo test cancel (above).

## Next steps, in order

1. `git fetch`; compare with `origin/main`.
2. Template Stage 5: Practice, Relay, Learn, Index, Launch (and a decision on Corner/Club). Recipe: see the Stage 4 files above and commit `1c3a36e`. Use the visual harness (docs/original-templates-2026-10-24/visual-check-page-stage3.tsx.txt), run a real-renderer screenshot pass at 320/375/768/1440 in finished/minimum/creator/broken states, ask an Opus agent for an independent critique, then regenerate thumbnails (viewport 405 wide, clip 390x650).
3. Design backlog from `HANDOFF_2026-10-26.md` item 5 and performance backlog item 6 (render-blocking CSS, unoptimized thumbnails, client-only landing sections), Sonar smells (item 7).
4. Not done anywhere: real devices, screen readers, manual photo upload, reduced-motion emulation, human usability.

## Working notes learned this session

- `src/lib/studio/colorInput.ts` shows as modified but has no content change (line endings, `core.autocrlf=true`); it blocks branch switches. `git checkout -- src/lib/studio/colorInput.ts` is safe.
- Local production server needs `FLOUGHT_PERSISTENT_VOLUME=true` plus an absolute `FLOUGHT_DATA_DIR`. To test custom hosts locally: seed a published profile, an entitlement row with `source='dodo'`, and an active `custom_hostnames` row in the SQLite file, then `curl -H "Host: links.alex.test" http://localhost:PORT/`. Stop servers by PID from the port.
- A rewrite's `{ status }` option does not change the status of a prerendered page; a static page that calls `notFound()` (with a nearer `not-found.tsx`) does give a real 404.
