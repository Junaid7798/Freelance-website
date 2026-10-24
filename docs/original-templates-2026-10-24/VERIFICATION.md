# Stage 2 review checkpoint — 24 October 2026

Frame, Sound, Journal and Table are implemented. The remaining fourteen designs, original landing hero and regenerated collection thumbnails await the owner's visual review. This is the explicit Stage 2 gate, not completion of the full redesign.

## Implementation and preservation

- Stage 0: `1089fd5` froze all eighteen legacy profiles and normalized themes before definition changes, archived the stale hero prototype and measured the production baseline.
- Stage 1: `16c0a91` added four opt-in composition revisions, shared rendering primitives, version-aware defaults, three creator fonts and guarded starter imagery setup.
- Existing saved pages do not upgrade automatically. Explicit application and new starters select the new composition. Full Flought Light reset/legacy presets leave it; section resets retain it.
- The golden JSON SHA-256 remains `11e0f3e80261c80663537665f755cd1f8e562012c160a1b042a22d23ec22eb24`; hashes were not regenerated. All six legacy CSS sources pass their golden guard.
- All 51 unrelated files recorded in `protected-worktree.json` remain byte-identical and outside the task commits. The parent feature branch/PR were not changed. No package, migration, block type, checkout activation or deployment was added.
- Persistent data and previous public assets remain intact. Synthetic shared verification data lives under `.data/original-v2-verification`; it has not been deleted.

## Automated verification

| Check | Result |
|---|---|
| Full Node test suite | 559 passed, 0 failed, 0 skipped; baseline 527 |
| Typecheck | Passed |
| Full ESLint | Passed, no new warnings |
| Production build | Passed, 53 generated pages; temporary QA route absent |
| Legacy/versioning/renderer review gates | Passed; independent review found no remaining P1/P2 |
| Preservation script | 51 protected files unchanged; original golden hash unchanged |

Regressions cover explicit version validation, legacy defaults and resets, content/image preservation, font validation, safe local asset paths, starter image allowlists, images without operational destinations, Finish later retention, upload/crop lifecycle guards, failed image hydration, layout widths, button choices, sparse typography and priced Table thumbnails. Existing trial/history/publication tests remain passing.

The baseline and final builds both emit the existing admin-funnel prerender bailout diagnostic. It predates this work. Big Shoulders now uses its correct next/font family; its unavailable automatic fallback metrics are disabled with an explicit Arial fallback. Instrument Serif requests only weight 400.

## Fresh production resources

| Resource | Baseline | Stage 2 | Change |
|---|---:|---:|---:|
| Homepage JS, local gzip bytes | 205,387 | 205,498 | +111 |
| Homepage CSS, local gzip bytes | 14,999 | 15,117 | +118 |
| Hard homepage JS cap | 209,647 | 4,149 bytes remaining | Passed |

The homepage-declared CSS references 11 existing WOFF2 files totaling 146,464 raw bytes. It references **zero** files for the three new creator families. The complete build emits 10 new creator-family WOFF2 files totaling 204,600 raw bytes, across weights/styles/subsets; these are not initial homepage downloads. `stage2-fonts.json` records the declarations and deduplicated files. The future Instrument Serif landing accent is deferred with the hero and has no claimed cost in this batch.

The new fictional Sound artwork is a 1,200 × 1,200 WebP, 138,318 bytes. Its original generation prompt, source and output hashes are in `sound-artwork-provenance.json`. Other flagship cover/avatar/work images reuse the existing fictional generated assets recorded in `docs/PREMIUM_GENERATED_ASSETS_2026-10-22.json`; their URLs and bytes were preserved. No competitor asset was copied.

## Actual-browser checks

`captures/manifest.json` records 44 design captures: each flagship with finished, image-free minimum and different-creator long content at 375/1440px; cached failed-image states at 375px; and long content at 320/430/768/1024px. Final captures have no horizontal overflow or remaining failed image elements. Representative body text measures 16px for Frame/Sound and 19px for Journal/Table. Checked visible creator controls meet the 44px target height.

Independent visual review inspected all four finished/minimal mobile and different-creator desktop states. The correction pass fixed ineffective button/layout/width choices, Frame's image-free numbered list, Sound's real-title typographic sleeve, pre-hydration cached image errors and Table's hidden priced dish images. Desktop Frame now uses its actual 1,080px wide content area; Journal uses 620px and the other defaults use 780px. Review sheets show the top portions of actual renders; full images remain alongside them.

On the production server, the synthetic `original-frame-check-20261024` draft confirmed:

- Table trial displays the current three destinations; Save/Publish and unrelated appearance changes are locked.
- Show current design displays Frame, then returns to the trial. Editing the bio opens its disclosure, moves mobile to Edit and focuses the textarea.
- Cancel preserves the bio edit and restores Frame. Apply Table followed by one Undo restores Frame while retaining the edited bio and all three destinations.
- A failed saved-profile load and ensuing revision conflict kept the local content and showed recovery guidance. Reload latest retained the previous draft in browser recovery. Reapplying the test bio and saving the current revision succeeded.
- Keyboard Enter on Edit bio focuses the textarea with a visible outline. Test links exposes the actual destinations; Select to edit suppresses visitor interactions.
- Studio has no horizontal overflow at 320/375/1024/1440px. The persistent Edit/Preview controls remain available on mobile.
- The saved draft's public route says **This page isn't published yet**. Publish was never invoked.
- The lazy gallery preview renders the new engine. Escape closes it and restores focus to the originating Frame preview button.

The first-run script took **48.598 seconds**, measured from first details entry through Finish later to a useful saved private Frame draft with three user-entered destinations. It used no optional imagery or advanced customization. This is scripted timing, not a human usability study.

## Limits and reproducibility

No physical-device, real screen-reader or human usability session was run. Reduced-motion rules were inspected in source; OS/browser reduced-motion emulation was not performed. Crop/upload behavior has automated lifecycle coverage; a manual file upload was not exercised in this pass. Palette contrast coverage passed; arbitrary creator-chosen colors remain subject to Studio's existing contrast feedback.

The temporary dev harness was archived as `visual-check-page.tsx.txt`, then removed before production build. Only its generated `.next/dev/types` directory was cleared after stopping dev. During active edits, Webpack refresh briefly reported incomplete modules; stable production checks above had no such renderer error. One old QA tab became a connection-error document during the restart; production checks used a fresh localhost tab.

Reproduce the preserved checks with `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, then `node scripts/measure-home.mjs --budget docs/original-templates-2026-10-24/stage2-resources.json`, `node docs/original-templates-2026-10-24/measure-fonts.mjs` and `node docs/original-templates-2026-10-24/verify-preservation.mjs`. The production preview runs on port 3098 with an absolute isolated data directory and `FLOUGHT_PERSISTENT_VOLUME=true`; Supabase and checkout are disabled for this local process.

Stop here for the owner's visual review. Do not execute Stage 3 or rebuild the hero until that review is received.
