# Visual systems pilot — 25 October 2026

The 26 October refinement is now the current delivery record: [layout-polish handoff](../visual-polish-2026-10-26/HANDOFF.md). This file retains the original pilot's history and evidence.

## Scope and current status

Branch: `codex/visual-systems-pilot`, managed C: workspace. Foundation commit: `5dc305d`; implementation commit: `81c379a`; base delivery: `f645cf0`. The original E: checkout and Claude worktrees are outside this task.

Implement four independent visual systems — Signal, Relief, Mallow and Lens — with two layouts each and the eighteen existing purpose blueprints. **Stop for owner visual review before the remaining twenty systems.** The owner rejected the first surface-only pass; the current iteration changes composition, typography, material treatment and content rhythm. Do not infer aesthetic approval from tests.

## Completed implementation

- Versioned lightweight registry, strict optional revision/effects validation, safe starter/restyle contracts, frozen fallback rendering and dedicated recipes.
- Shared opt-in renderer, four authored treatments, semantic block reuse, owned-cover preservation, failed-image collapse, container-responsive sizing, accessible editing overlays and local download retry respecting saved visibility.
- Public collection, lazy one-page preview/configurator, validated shared selections and authentication/setup handoff.
- Studio pending/live trials, compare/edit/Apply/Cancel, atomic undo, safe section/full resets, four Quick Style choices and complete palette recipes.
- Review corrections: CSS variable ownership, primary-copy contrast, width/density/avatar/shape/alignment controls, visible focus, protected text over photo backgrounds, reduced materials, stale imports, changed-purpose/blank setup and async-reset content preservation.

## Final verification

- Full suite: 667 passed, zero failures/skips. Typecheck, ESLint and production build pass. Frozen fixtures, legacy CSS guards and manifests remain unchanged.
- Final 88-capture matrix passes; four comparison sheets and actual-render WebP thumbnails regenerated. Browser purpose/effects/control checks pass; details and honest visual-review limits are in `VERIFICATION.md`.
- Production Studio and gallery checks pass at 320/375/430/768/1024/1440px. Drafts stay private; Publish was never invoked. The direct selected-style-to-private-draft automation took 3.019 seconds, excluding human decisions and live auth.
- Deliberate renderer script failures retain the editor, retry with current content and allow cancellation. Forced colors/reduced motion were checked for all four; no browser page errors occurred. Hidden fallback fields and Strict Mode modal replay have regressions.
- Homepage prerendered/served JS: **207,610 gzip bytes**, below **209,647** by 2,037. CSS: 15,586 gzip bytes. Font inventory and observed transfer are reported separately in `VERIFICATION.md`.
- Independent specification/quality reviews requested corrections. The root closed the final retry/privacy/avatar/dialog issues with unit and actual-browser checks after subagents hit their usage limit. Owner aesthetic acceptance is still outstanding.

## Reproduction

Use Node 24+, installed Python Playwright/Chromium and the `rtk` command prefix. No packages were installed.

- Production preview: **http://localhost:3100/**, isolated `.data/visual-systems-pilot`, Supabase/checkout disabled for that process. Dev port 3101 is stopped.
- Temporary QA source is archived as `qa-source/page.tsx.txt` and `fixtures.ts.txt`, absent from the build. Restore to `/studio/visual-system-check` only for local development captures, and remove before building.
- `rtk proxy python docs/visual-systems-2026-10-25/capture-pilot.py`
- `rtk proxy python docs/visual-systems-2026-10-25/check-renderer.py`
- `rtk proxy python docs/visual-systems-2026-10-25/check-studio.py --base-url http://localhost:3100`
- `rtk proxy python docs/visual-systems-2026-10-25/check-gallery.py --base-url http://localhost:3100`
- `rtk proxy python docs/visual-systems-2026-10-25/check-load-recovery.py`
- `rtk proxy node docs/visual-systems-2026-10-25/prepare-previews.mjs`
- `rtk npm test`, `rtk npm run typecheck`, `rtk npm run lint`, `rtk npm run build`.
- `rtk proxy node scripts/measure-home.mjs docs/visual-systems-2026-10-25/resources-final.json`
- `rtk proxy node docs/visual-systems-2026-10-25/measure-production.mjs`

The hard homepage cap is **209,647 gzip JS bytes**, for both prerendered and served HTML. Baseline is 206,600; CSS/fonts/images are separate inventory. Never delete persistent `.data`, regenerate golden hashes, or include browser owner cookies in artifacts.

## Remaining delivery work

The four-design checkpoint is ready for owner visual review. Continue the remaining twenty only after that gate. No application implementation remains pending in this checkpoint; no push, merge or deployment was performed.

The externally inaccessible SonarCloud report remains unresolved (last known Security C and 4.4% duplication). Do not claim a passing remote gate. Human/device/screen-reader checks remain separate; scripted timing is not a human usability study.
