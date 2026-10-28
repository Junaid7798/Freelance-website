# Catalog Stage 1 — product presentation

Stage 1 adds optional shop presentation fields on `ThemeConfig`, Studio controls (Appearance → Layout, commerce-gated), product card rendering variants, and local preview seed profiles. No catalog region, API, or homepage wiring.

## Added

- Theme fields: `productView`, `catalogImageMode`, `catalogDensity`, `catalogPosition` (stored/validated only for position).
- Protected layout/commerce projection includes present shop theme fields.
- Product rendering: showcase (default), compact rows, price list; image hide; description expansion; `src/styles/shop-presentation.css`.
- Studio: `ShopDisplayControls.tsx` in Layout group.
- Preview fixtures: `src/lib/shop/previewProfiles.ts`, `docs/codex/layout-commerce/seed-shop-preview.mjs`.

## Bundle sizes (after Stage 1)

| Metric | Value |
|--------|-------|
| Homepage JS gzip | 209618 |
| Homepage CSS gzip | 17256 |
| Homepage font responses in the shell measurement | 0 |
| CSS-referenced font files | 15 files, 193460 raw bytes |

The rebuilt shell and the served homepage HTML both measure 209,618 JavaScript gzip bytes, 29 bytes under the 209,647 cap. CSS is recorded separately and is not part of that cap. The shell measurement does not transfer a font file; that is not a zero font cost. The built CSS references 15 font files totaling 193,460 raw bytes, which is an asset inventory rather than a cold-load transfer. The marketing shell no longer includes the custom-domain profile client; that view still loads when a connected host resolves to a profile. Catalog position has no public region yet.

## Review follow-up

Compact rows span the product grid below 640px and wrap the title and price instead of squeezing them. Visual Try and section reset are wired again. Visual profiles include the page-level product disclosure inside the existing blocks branch, so a page with no products and no shop fields keeps its lead-form id. Shop density reaches visual pages. Shop choices have a selected, focus, and forced-colors treatment. Description clamping follows the rendered line box. A compact primary uses the first configured image or the thumbnail fallback. A failed compact image stays hidden only for that URL, so a replacement renders without a reload, and the rest of the gallery stays deferred.

## Local preview usernames

Seed with `node docs/codex/layout-commerce/seed-shop-preview.mjs` from the worktree (requires `FLOUGHT_DATA_DIR=.data/layout-commerce-verification` or the script’s default). View at `/shop-preview-market`, `/shop-preview-shelf`, `/shop-preview-ledger`, `/shop-preview-shelf-missing`, `/shop-preview-ledger-long`.
