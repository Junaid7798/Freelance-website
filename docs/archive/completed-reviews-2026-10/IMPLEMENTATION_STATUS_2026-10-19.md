# Implementation status — 19 October 2026

The 30 findings in the original review have been addressed. The editor and shared publication work are implemented locally; no cloud deployment was performed. This record supersedes the original reports' implementation and verification status, while retaining those reports as the historical evidence.

## Original findings

| # | Fix | Verification |
|---|---|---|
| 1 | Shared SQLite publication; public HTML and social metadata read the same published record. Browser storage is recovery only. | Independent-client API/persistence tests and a published browser page. |
| 2 | Visitor signups persist on the server; subscriber reads and exports require the profile owner. | API isolation tests and signup appearing in the creator's audience list. |
| 3 | Draft/publish operations await an explicit server result; failures remain retryable. Reopening unpublished edits displays Draft saved. | Persistence/revision/save-failure tests; browser publication. |
| 4 | Failed scraping returns an error. Sample generation is an explicit separate action with independent profile identities. | Mocked upstream failure and sample-isolation tests. |
| 5 | Trimmed handles, scheme-less Linktree URLs and complete URLs share strict normalization. | Import URL-form tests. |
| 6 | All four layouts retain a scraped avatar; defaults only fill missing data. | Cross-layout import tests. |
| 7 | Import/audit HTTP and application failures produce visible retryable errors; stale audit results are cleared. | Import persistence failure and stale-audit tests. |
| 8 | The import deadline includes body reads, with a bounded response size. | Stalled-body and oversized-response tests. |
| 9 | Ordinary anchors receive the final tagged href, with one enabled-by-default UTM policy. | Web href/default/explicit-campaign tests; browser href inspection. |
| 10 | Supported native routes preserve content identifiers; unsupported routes stay on the web. | Post/channel/query routing tests. |
| 11 | Modified/non-primary clicks, downloads and alternate targets keep ordinary anchor behavior. | Modified-click and fallback tests. |
| 12 | Pixel initialization is deduplicated by normalized ID; page views follow visit/route identity. | Mocked pixel lifecycle tests. |
| 13 | Validated inbound attribution is separate from the current page URL; sample telemetry avoids sensitive payload logging. | Attribution and log-negative-control tests. |
| 14 | Shared handle validation rejects inherited object names; demo resolution uses actual profile values. | Prototype-name/reserved-handle tests. |
| 15 | Routing validates Next's decoded handle without decoding it again. | Handle validation and public resolver checks. |
| 16 | Schedule inputs convert from the selected timezone to UTC instants; invalid/DST-gap inputs are rejected. | Fractional-offset, date-boundary, invalid-zone and DST tests. |
| 17 | Business status uses the configured business timezone, including Bloom's New York setting. | Timezone/opening-hours tests. |
| 18 | Overnight hours check the opening day and previous day correctly, including week boundaries. | Overnight/week-boundary tests. |
| 19 | A shared newsletter renderer works in every layout and survives layout changes. | Four-layout rendering tests and browser signup. |
| 20 | Every supported repeated contact, map and hours block is rendered. | Cross-layout repeated-block tests. |
| 21 | Audio uses an actual media element and its loading/playback/error events. Missing sources have an unavailable state. | Render/preview tests; live native audio delivery was not device-tested. |
| 22 | Newsletter success requires confirmed persistence; failures preserve the email and allow retry. | Failed-then-successful signup test; real local browser signup. |
| 23 | Shared presentation consumes button, header, badge, typography, social and other enabled theme settings. | Cross-layout theme/rendering tests. |
| 24 | Theme/background changes clear incompatible photo/brand bindings. | Preset transition test. |
| 25 | Studio restores the active profile unless an explicit handle or new-page request takes precedence. | Loader inspection and browser return/reload flow. |
| 26 | Studio, import, storage, API and routing share reserved-name and dot-segment validation. | Validator and API negative tests. |
| 27 | Real subscriber lists start empty; sample charts do not seed subscribers. | First-time subscriber/API tests. |
| 28 | Subscriber count and CSV export use the selected/current handle, with owner checks. | API/CSV tests and browser audience inspection. |
| 29 | Image attributes use protocol/source validation that allows ordinary punctuation. CSS contexts retain separate escaping rules. | Image URL tests. |
| 30 | Clipboard operations are awaited; denied/unavailable access exposes a selectable URL or live-link fallback. | Rejected-clipboard test. |

## Editor, customization and optimization

- Content / Appearance / Settings replaces the large combined editor. Desktop keeps a sticky narrow preview; mobile starts in Edit and offers Preview without a device frame.
- New pages start blank. Compact content rows support ordering, duplication, visibility, a featured action, scheduling and deletion undo. Social links can be edited and reordered.
- Type-specific fields cover existing newsletter, address/map, opening-hours, event, audio and other supported blocks. Layout switches retain content.
- Appearance includes curated/custom themes, reset/undo, classic/hero/banner headers, avatar shape/size, title/bio visibility, typography, colors, backgrounds/focal points, link materials/corners/colors, social placement, width and density.
- Raster upload uses durable storage and bounded format validation. Avatar crop uses actual canvas output; background positioning affects rendering. No arbitrary SVG/HTML upload is accepted.
- Profiles use container queries so the phone preview follows its own width. Default light-theme forms have readable colors; controls expose labels, selected states, visible focus and reduced-motion behavior. Custom color combinations receive contrast assistance.
- Test interactions enables links/media while preventing preview audience collection, sharing and telemetry.
- Removed the importer's artificial waits. Only default typography preloads globally. Images have intrinsic dimensions, lazy loading where appropriate and asynchronous decoding. Schedule work runs only for relevant transitions.
- Business logic, validation, persistence and UI sections are split into focused modules. No new package dependency was added.
- The Windows production-build failure was isolated to the custom Turbopack Tailwind worker path. Installed Tailwind tooling now generates the global stylesheet before Next builds and watches it during development.

## Validation

- `npm test`: all 43 tests passed, with no skipped tests or failures.
- `npm run typecheck`: passed.
- `npm run lint`: passed without warnings.
- `npm run build`: production compilation, typechecking and all 15 static routes completed successfully after the final corrections.
- Local production browser checks: create/name/edit a page, add a link and newsletter, publish, apply a theme and republish, inspect the public page and metadata title, submit an email and see it in the owner's audience list. Saved unpublished edits retain Draft saved after reload while public content remains unchanged. A separate HTTP client without cookies receives the public page/metadata and a 403 for private subscribers.
- Narrow-screen editing/preview was checked at 320/375/430px without horizontal page overflow. The 320px pass exposed and verified a toolbar sizing correction. Desktop appearance controls and phone preview were checked at 1366px. Temporary viewport overrides were reset after testing.
- Screenshots are saved in `docs/screenshots/`. Synthetic local verification data uses `browser-check-20261019` and `verification@example.test`; no real subscriber or external account was used. The temporary production server was stopped after verification.

## Deployment and remaining product work

The runtime needs Node 24+ and persistent storage for SQLite and raster assets (`FLOUGHT_DATA_DIR`, default `.data/`). Back up that directory; separate server instances must share an actual storage adapter instead of independent local files. Configure `NEXT_PUBLIC_SITE_URL` for production metadata and use HTTPS for production owner cookies.

Ownership is an HTTP-only browser capability cookie. Full customer login, cross-device account access and account recovery remain product work; clearing the owner cookie loses editor access. Existing browser data is validated before recovery, but there is no automatic conversion of ambiguous legacy offset-free schedule timestamps.

Live traffic aggregation, real speed-audit measurements, payment/plan enforcement and custom-domain provisioning are not connected. The UI/README identify sample analytics and audit output accordingly. Managed cloud hosting, account/billing vendors, arbitrary custom CSS, AI integrations and a theme marketplace were intentionally outside this implementation.

Real ad-vendor delivery, native-app handoff on physical devices, screen-reader certification and field Core Web Vitals have not been measured. The successful build and local checks do not imply a Lighthouse score, global latency or production load capacity. Further performance work should use a deployed measurement baseline before selecting image transformation/CDN or cache policies.
