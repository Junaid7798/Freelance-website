# Simple shop templates — local implementation

Updated 2026-10-29. Worktree: `C:\Users\Junaid\.codex\worktrees\simple-shop-templates\17-10 something`, branch `codex/simple-shop-templates`, based on `8c39ac7`. The unfinished catalog branch and its changes are separate and were not modified.

Market uses the existing image-led presentation. Shelf uses compact product rows with optional images; Ledger uses a text-first price list. Both new templates use the existing product blocks and structured product editor; their starters contain no blocks, fabricated products, prices, relationships, destinations or images. This also leaves the Free link allowance available. Product addition requires an explicit relationship choice and starts inactive. Template trials/apply for these three designs keep an existing custom layout and product content. Existing theme choices and product presentation controls remain available.

The existing `LAYOUT_COMMERCE_WRITES_ENABLED` and minimum writer version capability remains authoritative. When unavailable, the picker explains that Shelf and Ledger cannot be created and the restyle picker disables them; no flag was changed. The old ineffective catalog-position control is hidden, while its saved theme value is preserved.

## Verification

- The latest complete integrated run passed 1,075 tests, typecheck and lint. A production build passed with local `NEXT_PUBLIC_SITE_URL`; the dynamic admin funnel route emitted prerender bailout messages. The initial homepage build shell is 207,074 gzip JS bytes and 17,728 gzip CSS bytes, against the 209,647-byte JS cap. Served HTML was not measured on the final build because automatic command review rejected starting the isolated production preview as “blocked by policy”.
- Frozen legacy engine profiles, hashes and render checks passed without regeneration. Focused tests cover starter isolation, rendered new previews, product relationship choice, missing images, product presentation, disclosure, long descriptions, switching, undo and capability gating.
- Shelf and Ledger gallery dialogs passed automated overflow checks at 320, 375, 430, 768, 1024 and 1440px; at 320px Escape closed each dialog and restored focus. Captures and provenance are in `SHELF_LEDGER_CAPTURE.md`. Market checks passed through 768px; the 1024/1440 dialog could not be opened in the scripted run and needs investigation. No screen-reader, physical-device or human usability study was performed. A full browser create/edit/publish/undo journey on the final build is still needed.
- The original SVG marks and abstract product illustrations in `public/showcase/premium/` were authored locally for the illustrative previews and rasterized as WebP; they do not enter saved starter profiles. No dependency was added.

## Follow-up and release boundaries

Review the full diff and original-render screenshots, verify Market on wider screens and exercise the real end-to-end product creation journey with enabled capability, disabled capability, failed saves, publication and undo. Re-run the full suite after any edits, remeasure both served and shell JS, and separately assess rollout capability flags and existing local/remote migration requirements. The 60-block profile ceiling applies to all plans; Free destination limits vary with offer configuration. This is not a large-catalog release. No push, remote SQL, checkout activation or deployment was performed.

The dev capture helper created a temporary fixture index; it was removed from this new worktree once confirmed unnecessary. The isolated QA data directory was preserved. The generated `src/app/globals.css` was restored to the clean checkout version; `npm run dev` and `npm run build` regenerate it from `src/styles/`.

## 2026-10-29 integration and cleanup

- Price-list view now shows a compact thumbnail only when Images is explicitly Auto; explicit Hide and legacy absent image settings stay text-only. The control reports the effective legacy setting. New Ledger starters explicitly select Hide. Missing images do not create image markup or requests. Frozen legacy hashes remain unchanged.
- Removed the disconnected `HeroStage`, its stage CSS and old landing motion engine/effects and `animejs`; replaced obsolete prototype tests with an active reduced-motion reveal check. Other historical assets were retained because their consumers have not all been removed. Preserved `catalogPosition` and the separate catalog worktree.
- Verification: 1,075/1,075 tests, typecheck, lint and production build passed; disposable PostgreSQL 18.6 applied 55 migrations with 15/15 scenarios passing. The homepage build shell measured 207,071 gzip JS bytes and 17,739 gzip CSS bytes. CSS references 15 font files totaling 193,460 raw bytes; this is an inventory rather than observed transfer. The build logged the existing dynamic admin funnel prerender bailout.
- Still unverified: served-page JS, a full final-browser create/edit/publish/undo and failed-save journey, Market at 1024/1440, the new price-list image behavior at all target viewports, human usability, screen-reader, physical-device and live Supabase checks. The previously blocked production preview was not bypassed. No remote SQL, push or deployment was performed. Local commits are deferred until the requested verification is complete.
