# Purposeful templates and a simpler Studio — delivery

22 October 2026. Implements the approved plan in `PURPOSEFUL_TEMPLATES_PLAN_2026-10-22.md`.

## Delivered experience

The collection now contains eighteen authored templates. Canvas, Persona, Journal, Frame, Sound, Motion, Corner and Practice are joined by Market, Relay, Gather, Learn, Index, Press, Table, Club, Resume and Launch. Each has typed purpose/profession/style metadata, a normalized theme, authored content structure, declared setup fields, recommended palettes/font pairings and a real-render thumbnail. All use existing supported blocks and fit Free limits.

The homepage starts with eight curated choices. Browse all, profession/style filters and search reveal the full collection; empty results have a reset action. A selected-template URL reveals nonfeatured choices. The gallery remains at `#templates`, preserves `#examples`, and loads one complete inert illustrative preview on demand. No creator-handle route was reserved.

Creation uses Your details → Essentials for this template. Selected templates survive validated auth return parameters. Finish later saves a private draft. Only declared user values configure starter blocks; incomplete operational blocks and orphan headings remain inactive. Media URLs derive supported embed metadata locally; unsupported providers remain ordinary destinations. Example identities, prices, dates, addresses, destinations and media IDs stay in demonstration fixtures.

Studio retains Content / Appearance / Settings. Appearance presents Templates, Quick style and More options. Colors, Fonts, Layout and Buttons offer focused visual choices, with one chooser open at a time. Three palettes and three existing-font pairings are recommended per template. Color patches preserve fonts, images and composition; font patches preserve colors and images. Contrast feedback remains visible. Detailed controls stay in collapsed sections. Product/menu prices and labels remain editable after setup.

One main responsive preview supports edit targets for identity, imagery, socials and blocks. A target opens the right disclosure before focusing its field. Mobile targets return to Edit while preserving Preview's position. Select to edit suppresses visitor navigation, forms, tracking and playback; Test links is separate. Missing targets return to Content with a notice.

Template trials render the latest creator content, support current-design comparison and persist across editor tabs. Content edits continue during a trial. Apply/Cancel resolve the trial before other appearance controls, Save or Publish. Apply adds one atomic appearance step; Cancel preserves content edits. Five meaningful in-session undo steps restore layout and theme together; continuous edits count as one change. Profile/account/recovery/reload/new-page boundaries clear trial/history state.

Optional Stack, Grid, Editorial, Directory and Agenda compositions preserve content order and give headings, forms, players and other unsuitable grid content full width. Absent composition keeps legacy rendering. The separate optional cover preserves the distinction between a missing value (legacy fallback) and an empty value (explicitly cleared). Restyling preserves creator content, uploads, block IDs/order and settings. Saved appearance changes remain private until Publish.

## Corrections from review

- Matched public and preview hero typography and kept composition selectors low enough for saved text-size/density choices to work.
- Corrected static media-preview wording, legacy avatar cover removal and implicit editorial header handling.
- Added Price/Label editors so Market/Table setup values can be changed or cleared later without losing other metadata.
- Fixed the 320/375px toolbar so Save and Publish share a row with 44px targets.
- Made appearance undo replace stale template-application feedback with an accurate restoration notice.
- Independent final source review found no remaining blockers in setup isolation/readiness, media parsing, preservation, trial scoping, focus routing, gesture history or cover persistence.

## Automated verification

| Check | Final result |
|---|---|
| `npm test` | 382/382 passed; zero failures, skipped or cancelled |
| `npm run typecheck` | Passed |
| `npm run lint` | Passed; no diagnostics |
| `npm run build` | Passed; all 47 routes generated |
| Homepage declared scripts | 11 files; 653,528 raw / 203,999 gzip bytes |
| Script budget | Passed: 203,999 < 209,647 gzip bytes; 5,648 bytes headroom |
| Homepage declared styles | 5 files; 58,667 raw / 13,904 gzip bytes |
| Declared font preloads | None |

The prior 340-test baseline remains covered, with 42 additional regressions for catalog/setup, filtering, media URLs, theme isolation, compositions, safe preview targets, trial/focus/history and editor controls. Existing auth/publication/save-failure coverage also passes. Local HTTP subprocess tests require localhost access outside the restricted sandbox. The build used the existing configured Google Fonts sources. No dependency was added or upgraded.

Resource sizes come from `scripts/measure-home.mjs --budget` against the production output, saved in `PURPOSEFUL_PERFORMANCE_2026-10-22.json`. Gzip is computed locally; these are not observed network transfers or field performance measurements.

## Browser verification

Checked the homepage and Studio at 320, 375, 430, 768, 1024 and 1440px in the in-app Chromium browser. No document-level horizontal overflow occurred; Studio has one profile preview and a stable split from 1024px. The final toolbar was rechecked at 320/375px. At 320px the Save icon and Publish are both 44px high; at 375px both labeled actions share the same row.

Observed directly:

- Eight initial cards; a shared Market URL reveals all eighteen. Profession filtering and unmatched search/reset behave correctly. Images loaded without broken-image indicators.
- Relay's podcast artwork and Gather's poster/agenda composition render through the actual profile renderer. Only one full gallery preview mounts. Escape closes it and returns focus to its opener; Tab reaches the labeled scrollable preview.
- Frame trial comparison, editing a bio during the trial, returning through Appearance, cancellation, Gather application and undo preserve the product, price and latest bio. Save/Publish and other appearance controls stay disabled during a trial.
- Mobile preview name selection opens Content and focuses Display name. A long display name and 318-character bio fit at 375px without profile or document overflow.
- A new synthetic Market draft showed “This page isn't published yet” on its public route. Explicit local publication exposed it; subsequently saving a Frame restyle left the live Market appearance unchanged. Undo restored the draft without reverting content.
- The captured final browser warning/error log was empty.

The scripted first-run check entered a name, handle, product name and destination, then saved a useful private Market draft in approximately 38 seconds from form readiness. Initial development compilation was excluded. This is an automation timing, not evidence from a first-time human usability study or a guaranteed completion time.

Screenshots and the responsive measurement matrix are under `screenshots/purposeful/`, including `homepage-mobile.png`, `relay-preview-desktop.png`, `gather-preview-mobile.png`, `studio-mobile-320.png`, `studio-mobile-375.png`, `studio-long-content-mobile.png` and `studio-quick-style-desktop.png`.

## Assets, data and remaining boundaries

Eighteen 390×650 WebP thumbnails were captured from actual template renders, totaling 429,510 bytes. The source captures, crop metadata and contact sheet are under `screenshots/purposeful/`. Relay, Gather and Launch use original locally authored vector artwork from `design-assets/`, rasterized to WebP under `public/showcase/`. Existing local showcase photography is reused; its provenance remains in `LIGHT_BRAND_ASSETS_2026-10-19.md`. Illustrative content never serves as customer claims or starter values.

Browser data is isolated under `.data/premium-verification`; preserve it and all persistent `.data`. Synthetic `purpose-market-20261022` was explicitly published only to the local test store. The developer server is left running on port 3098 with SQLite and Supabase/payment settings disabled for verification. No external service configuration, database migration, additional font family, checkout activation or deployment occurred.

Human first-run usability, physical iOS/Android devices, screen-reader behavior and OS-level reduced-motion emulation were unavailable. Reduced-motion behavior is implemented/tested but was not checked by changing the operating-system preference. Forced browser save/network failure and live Supabase authentication were covered by automated regressions rather than re-exercised against external services in this pass. Live media/vendor delivery, field Web Vitals and the previously documented payment/domain/backup/legal launch gates remain separate.
