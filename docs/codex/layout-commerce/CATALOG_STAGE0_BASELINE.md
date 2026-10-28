# Catalog Stage 0 baseline (auth × layout commerce merge)

## Commits

| Role | SHA |
|------|-----|
| Commerce base (`codex/layout-commerce-s11-review-handoff`) | `33edbe9d1725699c1c0202fdf40fa64585db11a9` |
| Auth merge source (`codex/authentication-upgrade`) | `d487ae07fd065ea9eb69d2c2c0d08a6f29157b85` |
| Merge on `feat/catalog-templates` | `869f5f1a13c6a906f464b78f70ccf739345fee94` |
| Baseline note | second commit on `feat/catalog-templates` (`docs/catalog): record merged auth and commerce baseline`) |

Worktree: `E:/17-10 something/.worktrees/catalog-templates`  
Parent checkout unchanged: `feat/studio-s0-schema` at `E:/17-10 something`.

## Verification (2026-10-28)

| Check | Result |
|-------|--------|
| `npm test` | **1040** passed, **0** failed |
| `npm run typecheck` | pass |
| `npm run lint` | pass (2 existing warnings: unused `_visualDesignLayout`, react-hooks exhaustive-deps in preview controller) |
| `npm run build` | pass with `NEXT_PUBLIC_SITE_URL=http://localhost:3100` (required; fails without it) |

Homepage shell measurement (`node scripts/measure-home.mjs` after build):

| Metric | Value |
|--------|-------|
| Homepage JS gzip | **209746** |
| Homepage CSS gzip | **16191** |
| Cap (JS gzip) | **209647** |
| Headroom | **−99 bytes** (over cap) |

**STOP STAGE 1** — do not trim landing to force the JS cap; record only.

Production `measure-production.mjs` on `:3102` was not run (avoids colliding with existing dev servers on 3100/3102).

## Post-merge reconciliation (included in merge commit)

- `LinkCard`: commerce product/shape paths + auth `children` for visual cards.
- `TemplatePicker`: auth “Finish later” + commerce starter flow.
- `StudioToolbar`: save actions before mobile view nav; `reloadRequired` gates preserved.
- `ProfilePage`, `useStudioPreviewController`, `StudioPreview`, tests/fixtures: hand-merge and harness fixes for commerce + auth visual design.

## Deviations

- Build requires explicit `NEXT_PUBLIC_SITE_URL` in production mode (auth urlSafety guard).
- Homepage JS exceeds the documented gzip cap by 99 bytes after merge; no landing cuts applied per Stage 0 rules.
