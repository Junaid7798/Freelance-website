# Flought folded-page mark

The owner identified the earlier blue square with a white lowercase f as too similar to Facebook. This local refinement replaces that silhouette with a folded page/aperture and a destination dot. Ink `#171B24`, porcelain `#FCFCF9` and cobalt `#3155E7` retain the existing application palette. The live text wordmark remains unchanged.

## Assets and provenance

The new symbol is original, locally authored SVG geometry. It uses no font, downloaded mark or generated raster artwork. `public/flought-mark.svg` is the source; `generate-assets.mjs` renders review PNGs and the touch image through the already installed Sharp package. `prepare-review.py` encodes matching ICO sizes using the installed Pillow runtime. No dependency was added.

- SVG: 64-unit view box, 395 bytes; metadata uses `/flought-mark.svg?v=2` to refresh cached references.
- Fallback ICO: 16/24/32/48/64px, 7,224 bytes; replaces the unrelated Next starter icon at the existing URL.
- Touch PNG: 180x180 opaque RGB, 2,359 bytes; under the already reserved `/assets/` prefix, avoiding a new creator-handle collision.
- `review.png` shows the previous mark, the replacement and actual-size samples on light/dark backgrounds. `previous-favicon.png` records the old Next fallback separately.

## Verification and status

Independent lower-model review confirmed recognizable page/portal geometry at 16px, clearer detail at 24/32px and coherent contrast on dark tab chrome. The small cobalt dot is a supporting accent; the ink silhouette carries recognition at the smallest size. This is visual review, not legal or trademark clearance.

All **669 tests**, typecheck, full lint and the configured production build pass. `verify-icons.py` inspected served metadata and successfully fetched all three icon links with image content types; ICO dimensions and touch opacity pass, with no browser page errors. Evidence is in `browser-verification.json`.

Homepage JS remains **207,604 gzip bytes** for shell and served HTML, below **209,647**; CSS remains **15,586 gzip bytes**. No font change. Resource inventory is recorded separately in `resources-final.json` and `production-measurement.json`.

Production preview is running at **http://localhost:3100/** using the existing isolated local preview helper and persistent data directory. No push, merge, deployment, live-service change or creator-theme/content change occurred. There is no remaining implementation in this icon correction; broader owner brand preference remains reviewable from the samples.
