# Four-system polish verification - 26 October 2026

## Result

Signal, Relief, Mallow and Lens are refined in both curated layouts. The eighteen existing purpose starters and legacy rendering remain intact. No additional system is introduced. Owner visual acceptance remains the gate before the other twenty systems.

| Check | Result |
|---|---|
| Node test suite | 669 passed, zero failures/skips; baseline 667 retained |
| Typecheck / lint | Pass; repeated after final source change |
| Production build | Pass; QA route absent; explicit local site URL configured |
| Renderer matrix | 120 hydrated captures, all eight layouts, six widths; no page errors/overflow |
| Layout contracts | 48 stress cases; full-width semantic blocks, paired cards, solitary cards, Directory fallbacks, no internal text clipping |
| Purpose combinations | 72 (four systems x eighteen purposes); no duplicate block IDs/overflow |
| Appearance | Width, avatar size/shape, button shape/outline, alignment, family-relative density, visitor effects and transparency fallback pass |
| Font/motion | Native Instrument/DM Serif weights; public feedback only; reduced motion/effects and preview remain still |
| Production Studio | Creation, comparison, trial content edits, Cancel/Apply/Undo, colors/fonts/buttons, failed save/retry, private 404 pass |
| Mobile controls | 320/375/430/768 Edit/Preview, 44px targets, independent scroll restoration and click-to-edit focus pass; desktop split checked at 1024/1440 |
| Production gallery | Four styles/two layouts, original eight/all18, filters, shared URLs, Escape/opener focus, six widths pass |
| Download/accessibility | Deliberately blocked renderer scripts recover with latest content; editor/private draft retained; forced-colors/reduced-motion emulation passes |
| Protected inputs | No fixture/hash, legacy CSS, purpose definitions, package/lockfile or persistent-data changes |

Evidence: `captures/results-all.json`, `layout-browser-checks.json`, `renderer-browser-checks.json`, `studio-browser-checks.json`, `gallery-browser-checks.json`, `load-recovery-browser-checks.json`. Five contact sheets are in `sheets/`; archived QA inputs are in `qa-source/`.

## Performance and image provenance

- Homepage scripts: **207,604 gzip bytes**, both prerendered and served HTML; hard cap **209,647**, headroom **2,043**. Previous pilot: 207,610.
- Homepage CSS: **15,586 gzip bytes**. CSS references fifteen font assets totaling **193,460 bytes**. A fresh Chromium homepage visit transferred two font bodies totaling **44,972 bytes**, or **45,572 bytes** including reported headers. No family was added. These are local measurements, not field Web Vitals.
- Four gallery WebP assets now total **114,590 bytes**, down from **278,792** (58.9% smaller). They are actual shared-renderer captures cropped to the visible card area, 480x746, lazy-loaded. Existing URLs are preserved. `preview-assets.json` records sources/dimensions/bytes; `prepare-previews.mjs` reproduces them.
- Existing illustrative photography was reused for QA; no new generated imagery, stock downloads or publishable starter content was added.

Machine resource evidence: `resources-final.json`, `production-measurement.json`, `font-transfer.json`.

## Review and usability limits

Lower-model implementation workers and independent source/visual reviewers were used. Root inspected finished, minimum, no-image, long-creator, stress and failed-image renders and corrected layout/cascade issues. Short grid companions intentionally share the adjacent card's height, with centered copy, retaining a consistent grid silhouette and source reading order. This is an intentional composition choice, not masonry.

The production preselected-style-to-private-draft script took **2.804 seconds** with deterministic inputs, warm local assets and no advanced customization. It never invoked Publish. This confirms the scripted flow; it is not a three-minute human usability study.

No physical-device, Safari, Firefox, assistive-technology or human usability study was performed. Contrast was reviewed visually and through the existing feedback/forced-colors paths, not a complete WCAG audit. SonarCloud report access remains unavailable; no passing remote gate or new duplication/security rating is claimed. No push, merge, Vercel redeploy, live-service change or checkout activation occurred.

## Reproduction

- `rtk npm test`, `rtk npm run typecheck`, `rtk npm run lint`.
- `rtk proxy powershell -NoProfile -File docs/visual-polish-2026-10-26/local-preview.ps1 -TaskAction build`.
- `rtk proxy powershell -NoProfile -File docs/visual-polish-2026-10-26/local-preview.ps1`.
- `rtk proxy node scripts/measure-home.mjs docs/visual-polish-2026-10-26/resources-final.json --budget`.
- `rtk proxy node docs/visual-polish-2026-10-26/measure-production.mjs`.
- `rtk proxy python docs/visual-polish-2026-10-26/check-studio.py --base-url http://localhost:3100` (gallery accepts the same argument).

Build configuration is intentionally explicit. An initial build without `NEXT_PUBLIC_SITE_URL` was rejected by the existing safety check; the configured build passed. Only generated `.next/dev/types` was cleared after removing QA sources. Persistent `.data` was preserved.
