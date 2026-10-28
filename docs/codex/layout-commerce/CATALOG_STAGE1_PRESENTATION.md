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
| Homepage JS gzip | 209739 |
| Homepage CSS gzip | 17004 |

Homepage JS stays under the Stage 0 measurement (209746) and 92 bytes over the 209647 cap. That overage is the recorded authentication-landing exception. Catalog position has no public region yet.

## Local preview usernames

Seed with `node docs/codex/layout-commerce/seed-shop-preview.mjs` from the worktree (requires `FLOUGHT_DATA_DIR=.data/layout-commerce-verification` or the script’s default). View at `/shop-preview-market`, `/shop-preview-shelf`, `/shop-preview-ledger`, `/shop-preview-shelf-missing`, `/shop-preview-ledger-long`.
