# Four-system checkpoint — 25 October 2026

## Result

Signal, Relief, Mallow and Lens are implemented as independent, opt-in visual revisions. Each supports two curated layouts and all eighteen existing purpose starters. The public gallery, actual preview, selection-to-draft flow and Studio switching are integrated. The next twenty visual systems remain behind the approved owner review gate.

## Fresh verification

| Check | Result |
|---|---|
| Full Node test suite | 667 passed, zero failures/skips |
| Typecheck / ESLint | Pass; no new warnings |
| Production build | Pass; temporary QA route absent |
| Frozen fixtures and legacy styles | Unchanged; existing immutable guards pass |
| Homepage JS, prerendered and served HTML | 207,610 gzip bytes each |
| Hard limit / headroom | 209,647 / 2,037 gzip bytes |
| Homepage CSS | 15,586 gzip bytes |
| Font asset inventory | 15 CSS-referenced WOFF2 files, 193,460 bytes; zero HTML font preloads |
| Observed font transfer | Two files, 44,972 body bytes / 45,572 bytes including headers in one fresh Chromium homepage visit |

Baseline homepage JS was 206,600 gzip bytes. The increase is 1,010 bytes. These are local gzip/resource measurements, not field Web Vitals. Font inventory differs from observed transfer; no font family was added. Existing Instrument Serif remains separate from the JS measurement.

Evidence: `tests-final.txt`, `typecheck-final.txt`, `lint-final.txt`, `build-final.txt`, `resources-final.json`, `production-measurement.json`, `font-transfer.json`.

## Browser and visual evidence

- **88 final renderer captures:** eight design/layout combinations × finished/minimum/different-creator content × 375/1440px, plus default designs at 320/430/768/1024px and no-image/broken-image/reduced-effects states. Overflow, revision, layout, image completion and page-error assertions pass. Screenshots wait for image decoding; failed-image fixtures use a valid missing asset identifier.
- **72 purpose cases:** four systems × eighteen purpose fixtures at 320px, preserving unique block IDs and supported semantic rendering. Four systems' computed controls pass: narrow/wide widths, avatar sizes/shapes, compact spacing, alignment, square buttons and outline treatment.
- **Effects and focus:** visitor reduction and OS reduced-transparency emulation pass. The production check covers forced colors and reduced motion for all four systems; native high-contrast colors replace decorative shadows. Keyboard focus is visible and click-to-edit opens/focuses the correct disclosure.
- **Production Studio:** creation, compare, editing during a trial, cancellation, apply, atomic undo, isolated quick choices, simulated failed-save/retry, private saving, mobile Edit/Preview and six viewport widths pass. Save/Publish stay blocked during trials. Public routes for saved drafts return 404 without draft content. Publish was never invoked.
- **Production gallery:** shared style/purpose/layout restoration, one lazy full preview, setup link, immediate share URL, Escape/opener focus, eight/all-eighteen Original choices, empty filters, legacy deep links, exclusive selection parameters and unique anchors pass. Resizing waits for two rendering frames before measuring layout. Dialog close targets retain 44px width.
- **Production renderer-download failure:** two deliberately aborted script requests produce a local fallback, retain Studio and its controls, retry with the latest edited content, and allow cancellation to the current design. No browser page error or premature publication occurred. Hidden identity fields remain hidden in the fallback regression.

Machine evidence: `renderer-browser-checks.json`, `renderer-controls-checks.json`, `studio-browser-checks.json`, `gallery-browser-checks.json`, `load-recovery-browser-checks.json`. Captures and contact sheets are in `captures/` and `sheets/`; thumbnail provenance is `preview-assets.json`.

Root visual review covered the finished, minimum, creator and grayscale comparison sheets, selected desktop/failed-image views, Studio and mobile dialog captures. Independent specification/quality reviews requested corrections; the root verified the final loading, avatar-border and Strict Mode fixes after subagents reached their usage limit. This does not imply that every capture received an independent human review or that the owner has approved the aesthetics.

## Corrections made during review

- Distinct header/card anatomy and rhythm, stronger Mallow material volume, controlled Lens highlight contrast, and consistent Signal rails.
- Removed inline defaults that overrode authored material tokens; preserved explicit user overrides.
- Fixed stretched Lens avatars, misplaced arrows, cover wrappers, cached/failed images, sparse preview height and text over photos.
- Made exposed width, spacing, alignment, avatar, border, button and palette controls effective.
- Preserved owned cover visibility and explicit clearing; restored exact old rendering for absent/unknown revisions.
- Fixed pending-import/content-edit races, changed-purpose/blank setup, stale section resets and complete color recipes.
- Added local renderer retry respecting hidden fields; fixed native dialog effect replay and non-shrinking close targets.

## Usability scope and limits

The final scripted run took **3.019 seconds**, from a preselected-style Studio URL through entering a fictional name, handle and useful destination to a saved private draft, without advanced controls. It excludes human decision time, gallery exploration and live authentication. It is a deterministic automation check, not a human usability study or a guarantee of three-minute human completion.

Only installed desktop Chromium was exercised. Physical devices, Safari/Firefox and screen readers were not tested. Live Supabase/authentication, payment, email and production-provider media behavior remain outside this local redesign. Remote SonarCloud access is still unavailable; its previously reported Security C and 4.4% duplication are unresolved, not superseded by these local checks.

No dependency, font family, database migration, checkout activation, push, merge or deployment was added. Persistent data and old public asset URLs were preserved. The local production preview uses isolated `.data/visual-systems-pilot` with Supabase and checkout disabled for that process.
