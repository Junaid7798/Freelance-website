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

---

# Stage 3 verification - 25 October 2026

Persona, Market, Gather and Resume are implemented as four additional opt-in composition revisions (`persona:v2`, `market:v2`, `gather:v2`, `resume:v2`). Frame, Sound, Journal and Table output is frozen by `tests/engine-stage2-approved.test.cjs` and `tests/fixtures/engine-stage2-approved.json`; legacy golden hashes were not regenerated. No package, migration, block type, payment or deployment change.

## Scripted results

| Check | Result |
|---|---|
| Full Node test suite | 577 passed, 0 failed (Stage 2: 559) |
| Typecheck | Passed |
| ESLint (`npx eslint --ignore-pattern ".claude/**"`) | Passed. Plain `npm run lint` also scans the other agent's `.claude/worktrees` checkout and reports unrelated `require()` errors there; they are not part of this tree |
| Production build | Passed, 53 generated pages; the temporary route is absent |
| Preservation script | 51 protected files unchanged; golden SHA-256 `11e0f3e8...22eb24` unchanged |
| Homepage JS | 205,497 gzip bytes (cap 209,647; 4,150 below; baseline 205,387; Stage 2 205,498) |
| Homepage CSS | 15,117 gzip bytes (unchanged from Stage 2) |
| Homepage fonts | 11 existing WOFF2 files, 146,464 raw bytes; zero files for creator families (`stage3-fonts.json`) |
| Resource record | `stage3-resources.json` (the Stage 2 record `stage2-resources.json` is untouched) |

New demonstration images (WebP, 1,200px and 480px variants) are recorded with prompts, source/output hashes and sizes in `STAGE3_ASSETS.json`. They are generated fictional assets, used only in previews and never in starters.

## Actual-browser design review

`captures/stage3/manifest.json` records 44 headless Chrome captures (`capture-stage3.py`, dev harness on port 3099): each template finished, one-useful-item minimum and different-creator long content at 375/1440px; failed-image state at 375px; creator content at 320/430/768/1024px. Each capture records horizontal overflow, failed images, font readiness and controls under 44px. Final run: no overflow (document width equals viewport minus scrollbar), no failed image elements, fonts loaded, no controls under 44px. I looked at the finished, minimum and creator captures of all four templates at 375 and 1440px, the 320px captures of Persona and Gather, and the failed-image capture of Persona.

Judgement against the acceptance criteria: the four compositions are structurally distinct (Persona: text and portrait split with one featured story; Market: product grid with external captions and designed text tiles; Gather: condensed event poster with date rail; Resume: dossier with numbered entries). Minimum states keep each identity with one destination and no invented content. Failed images are removed rather than shown broken.

Defects found and corrected in one focused pass (Stage 3 files only):

- Gather header printed the raw ISO date while the event card showed a formatted one. The header now shows a readable date (`21 May 2027`); invalid or impossible dates are shown verbatim. The machine-readable `datetime` attribute is unchanged.
- Gather's supplied multi-line agenda collapsed into one run-on line. Gather section descriptions now keep supplied line breaks.
- Gather agenda rows misaligned titles with and without a location icon and reserved a wide ordinal column that squeezed long titles at 375px. Gather now hides the decorative icon in agenda rows and uses a narrower ordinal column.
- A seven-word creator name filled six lines at 1440px in Gather. Names over 24 characters get a smaller display size through a header attribute; ordinary names are unchanged.
- Market full-width product images drew a tinted mat strip beside the image at desktop widths; the mat is now transparent in that case.
- A Persona thumbnail that appeared blank in the first capture was a lazy-load artifact of the full-page screenshot, not a renderer fault; the capture script now scrolls before capturing.

New tests cover readable Gather dates, invalid-date fallback and the long-name marker.

Scripted and accepted: computed text contrast (WCAG ratio from computed colors and effective backgrounds, large-text threshold applied) found no failing text in the finished or creator states of any template. Keyboard focus: with the preview's disabled link attributes removed, Tab focus on a link in each template shows the 2px accent outline with 5px offset (`captures/stage3/*-focus-375.jpg`).

Accepted trade-offs, not defects: Market uses contained product images on a mat so creator photos are never cropped; Resume at 375px gives a long priced entry a narrow title column (five lines, nothing clipped); Market text-entry tiles keep a 200px minimum height.

## Not verified

- No physical device, real screen reader or human usability session. Screen-reader behavior was checked only through markup and tests.
- The dev harness renders in preview mode, so real link activation, tracking and form submission were not exercised there; they are covered by renderer tests and unchanged shared code.
- Forced reduced-motion emulation and manual file upload/crop were not performed. Studio trial/apply/undo/publish-privacy flows were not re-run for Stage 3 in a production Studio session.
- Gallery thumbnails, Studio template-picker imagery and the landing hero have not been regenerated for the new designs.
- Arbitrary creator-chosen colors remain subject to Studio contrast feedback.
- Owner visual acceptance of Stage 3 is outstanding.

## Reproduction

`npm test`, `npm run typecheck`, `npx eslint --ignore-pattern ".claude/**"`, `npm run build`, `node scripts/measure-home.mjs --budget --baseline=docs/original-templates-2026-10-24/baseline-resources.json docs/original-templates-2026-10-24/stage3-resources.json`, `node docs/original-templates-2026-10-24/measure-fonts.mjs` and `node docs/original-templates-2026-10-24/verify-preservation.mjs`. Do not pass `stage2-resources.json` as the output path: the script overwrites it. The temporary harness source is archived as `visual-check-page-stage3.tsx.txt`; restore it to `src/app/studio/visual-check/page.tsx` to repeat the captures under `npm run dev`, then remove it and clear only `.next/dev/types` before building.

---

# Stage 4 verification - 25 October 2026

Canvas, Learn, Index, Press, Motion (batch 1, `74bf4ba`) and Relay, Corner, Launch, Club, Practice (batch 2) are implemented as ten more opt-in composition revisions (`<id>:v2`), completing all eighteen templates. Each has its own header and card anatomy (`EngineStage4Header.tsx`, `EngineStage4Card.tsx`, `stage4Layout.ts`), a scoped stylesheet, coordinated defaults (`thirdBatchDefinitions.ts`), tailored palette/font recommendations (`COMPOSITION_*_RECIPES`; the template default plus two curated choices, as in Stage 3), declared optional owner imagery and a thumbnail encoded from an actual engine render. Absent `composition` still renders the legacy design. No package, migration, block type, payment or deployment change.

| Template | Dialect | Own anatomy |
|---|---|---|
| Canvas | Gallery plates: staggered 7/5 pairs, side-by-side solo plates, numbered tags | `engine-plate`, `engine-canvas-row` |
| Learn | Course syllabus: spine of numbered lesson nodes, enrol panel | `engine-lesson`, `engine-enroll` |
| Index | Monospace directory table with entry ledger and grouped counts | `engine-index-row`, ledger |
| Press | Ink masthead plate, standfirst, drop-cap biography, press-kit slab, clippings | `engine-press-kit`, `engine-clipping` |
| Motion | Widescreen title card, letterboxed features, centred credit lines | `engine-feature`, `engine-credit` |
| Relay | Ultramarine broadcast: episode art panel, episode rows, action tiles | `engine-episode`, `engine-episode-row`, `engine-relay-tile` |
| Corner | Shopfront: awning band, arched window photograph, postcard and chips | `engine-postcard`, `engine-chip` |
| Launch | Product announcement: nav bar, hero statement, one pill action, signup panel | `engine-launch-cta`, `engine-launch-feature` |
| Club | Sticker poster: thick outlines and hard shadows, tickets and cards | `engine-club-join`, `engine-ticket`, `engine-club-card` |
| Practice | Consultancy letterhead: statement bio, portrait, plum action, definition rows | `engine-practice-cta`, `engine-service` |

## Scripted results

| Check | Result |
|---|---|
| Full Node test suite | 605 tests, 604 pass. The one failure (`gift codes are one-year Pro grants...`) is environmental: this Windows checkout has `core.autocrlf=true`, so migration SQL has CRLF endings and a `;$` regex fails. It touches no file in this change |
| New tests | `engine-stage3-approved` (frozen Stage 3 output), `engine-stage4-configuration` (7), `engine-stage4-renderer` (13): registration, no silent upgrade, tailored contrast-checked recommendations, declared-image-only starters, restyle preservation, distinct anatomy, sparse states, cover roles, layouts/order/schedules, Canvas plate planning, Index grouping, Learn numbering, long names, owned appearance choices, preview form/edit behaviour, strictly scoped CSS |
| Frozen output | Stage 2 and Stage 3 approved markup (published/preview/interactive/editing) unchanged; legacy golden SHA-256 `11e0f3e8...22eb24` unchanged (blob hash; the CRLF working copy hashes differently, as with every checkout on this machine) |
| Typecheck, ESLint (`npx eslint --ignore-pattern ".claude/**"`) | Passed |
| Production build | Passed, 54 generated pages (`NEXT_PUBLIC_SITE_URL=http://localhost:3098`, temporary `FLOUGHT_DATA_DIR`; the temporary harness route is absent) |
| Homepage JS | 205,514 gzip bytes (cap 209,647; 4,133 below; baseline 205,387; Stage 3 205,497) |
| Homepage CSS | 15,117 gzip bytes (unchanged: the engine stylesheets load with the profile engine, not the homepage) |
| Homepage fonts | 11 existing WOFF2 files, 146,464 raw bytes; zero creator-family files (`stage4-fonts.json`); the full build emits the same 10 creator-family files |
| Images | Thumbnails 780x1300 WebP, 30-114 KB each; no new demonstration images (see `STAGE4_ASSETS.json`) |
| Resource record | `stage4-resources.json` |

Lazy-loading the new compositions was not needed.

## Actual-browser design review

`captures/stage4/manifest.json` records 110 headless Chrome captures (`capture-stage4.py`, dev harness on port 3099): each of the ten templates finished, one-useful-item minimum and different-creator long content at 375/1440px, a failed-image state at 375px, and creator content at 320/430/768/1024px. Each capture records horizontal overflow, failed images, font readiness, controls under 44px and computed text contrast (WCAG ratio from computed colours and effective backgrounds, large-text threshold applied). Final run: no overflow, no failed images, fonts loaded, no controls under 44px, no failing text. I looked at the finished state of every template at 375 and 1440px, the minimum and creator states of every template, and the 320px creator states of Launch, Club and Practice; failed-image captures were checked by the script (no failed `img` remains) rather than by eye.

Defects found and corrected in review passes (Stage 4 files only):

- Canvas: a lone image plate rendered as a stacked full-width tile, losing the gallery rhythm. Isolated plates now sit beside their caption and alternate sides; the plate mat was a cold lavender and is now a neutral warm tint; very long names scale down.
- Press: the editorial layout's offsets and double rules leaked into the clippings; a drop cap and two columns were applied to one-line section text; long names took six lines; a hairline gap separated the masthead and cover. Each is fixed (drop cap/columns only for long copy; long name/bio markers).
- Index: section counts fell onto their own line; the avatar did not align to the right edge; headings after the first lacked a rule.
- Motion: duplicate rules above the first block and an off-centre "Open media" link; outline buttons failed palette contrast so the default button is now filled amber.
- Relay: the legacy directory layout (inherited as default) turned tiles and episodes into plain rows, so the default is now stack; episode rows crushed long titles at 375px (price and arrow now wrap under the copy).
- Corner: the awning stopped at the content column; it now bleeds to the page width.
- Launch: centred alignment centred the nav name; the signup icon was stranded when the title wrapped; long bios made the nav column unreadable at 320px (bio moved to a full-width tagline); feature cards squeezed long titles at 375px.
- Club: panels looked muddy (green tint over peach), the two grid cards had unequal heights with a hollow card (the guide card now anchors its action to the bottom), join/card corner radii disagreed and the handle chip wrapped at 320px.
- Practice: an action arrow dropped below the image on mobile; the statement bio was too tightly tracked.
- Learn: a pre-existing preview title carried its own "01 /" ordinal, duplicating the design's numbering; preview titles no longer include it.

Accepted trade-offs, not defects: Index and Motion keep generous empty space at 1440px; Corner's awning is decorative; Learn relies on typography and the lesson spine rather than imagery; the Learn video poster and Club meetup photographs are existing fictional images reassigned to keep one-image-per-role (a test enforces it).

## Honest quality assessment

Strongest: Press (masthead plate and press-kit slab), Corner (arched window, awning, postcards), Club (sticker poster), Motion (title card and credits), Launch, Relay. Good but quieter: Canvas, Practice, Index. Weakest: Learn - structurally distinct (spine, enrol panel) but at 1440px it is a fairly conventional single column; Index at 1440px is correct but spare. These are my judgments from the captures, not owner acceptance.

## Not verified

- No physical device, real screen reader or human usability session. Screen-reader behaviour was checked only through markup and tests.
- The harness renders in preview mode, so real link activation, tracking, lead capture and media playback were not exercised (covered by renderer tests and unchanged shared code). Relay's episode artwork is rendered by the engine beside the shared media embed; the live embed itself was not exercised.
- Forced reduced-motion emulation and manual file upload/crop were not performed. Studio trial/apply/undo/publish-privacy flows were not re-run for Stage 4 in a production Studio session, and the gallery/picker were not exercised in a browser (thumbnails were checked as images).
- All eighteen thumbnails (the ten new and the eight earlier) were re-encoded from the same pipeline; the landing hero is unchanged and still pending Stage 5.
- `verify-preservation.mjs` compares 51 protected files from the original machine and is not meaningful in this clean worktree; only the golden blob hash was compared.
- Arbitrary creator-chosen colours remain subject to Studio contrast feedback. Owner visual acceptance of Stage 4 is outstanding.

## Reproduction

Restore `visual-check-page-stage3.tsx.txt` (unchanged for this stage) to `src/app/studio/visual-check/page.tsx`, run `npm run dev -- --port 3099`, then `python docs/original-templates-2026-10-24/captures/stage4/capture-stage4.py canvas,learn,index,press,motion,relay,corner,launch,club,practice`. Thumbnails: `python docs/original-templates-2026-10-24/capture-thumbnails-stage4.py <pngDir> <ids>` then `node docs/original-templates-2026-10-24/produce-stage4-thumbnails.mjs <pngDir> <ids>`. Remove the route, clear only `.next/dev/types`, then `npm run build` (with `NEXT_PUBLIC_SITE_URL` and an absolute `FLOUGHT_DATA_DIR` set), `node scripts/measure-home.mjs --budget --baseline=docs/original-templates-2026-10-24/baseline-resources.json docs/original-templates-2026-10-24/stage4-resources.json` and `node docs/original-templates-2026-10-24/measure-fonts.mjs stage4-resources.json stage4-fonts.json`.
