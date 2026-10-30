# Creator-first builder — session 3 handoff (resume here)

Supersedes the "Next steps" of `CREATOR_BUILDER_HANDOFF_2026-10-30.md` (read it for the original goal). File name kept as SESSION2 so the pointers in memory and docs still resolve.

## Where the work lives
- Worktree: `C:\Users\Junaid\.codex\worktrees\simple-shop-templates\17-10 something`, branch `codex/simple-shop-templates`. The primary checkout `E:\17-10 something` (branch `feat/studio-s0-schema`) does NOT contain the builder code.
- Pushed: `2a3c503` (backup) and `579860e` (review fixes F1–F4, F6). No PR opened. Branch is "backup/review, not for merge as-is".
- Never stage: `src/app/globals.css` (generated), untracked `docs/prototypes|research|review|screenshots/*`, `.claude/`. Never `git add docs` wholesale. Never push main.

## Done in session 3
- Reviewed the interrupted fixer's diff and kept it: F1 (builder schema version RPC `20261031000200`, fail-closed cached capability, readiness + `check-readiness.mjs --require-builder-schema`, `.env.example` lists all three migrations), F2 (section name trim/clear), F3 (invalid stored layout degrades to flow on read; older-writer guard refuses when stored row unreadable), F4 (stored profile looked up by id; Supabase has no id lookup so it tries hinted handles then the latest page), F6 (conversion preview wording when regrouped). typecheck, lint, `npm test` 1364/1364, PostgreSQL rehearsal 18/18 scenarios (58 migrations, includes 83).
- Headless-Chrome QA (dev server, SQLite, scripts in session scratchpad `qa/`, not in repo). 7 restored templates (published via Studio with starter content) and Shelf/Ledger (preview dialog only) at 320/375/430/768/1024/1440: no horizontal overflow, no failed images, no computed-contrast failures, no running animations under reduced motion, no targets <24px on template pages. Freeform editing was exercised only by patching `/api/profiles` responses in the browser (flag is off on the server): conversion preview + apply + undo, mouse and touch drag/resize, one undo step per gesture, Escape cancels, keyboard move/resize buttons, placement validation, rotation, style-inspector contrast warning all worked.
- Fixed from QA (uncommitted until this handoff's commit): Studio toolbar logo column was fixed at 100px below 400px and clipped the wordmark (also on origin/main) — now `auto` (verified no overlap at 320/375/390); save-blocked notice during a drag now says "product or placement details".

## Open defects found by QA (not fixed)
1. **Public back button covers content** (pre-existing, also on origin/main): `a.flought-profile-back` (`navigation.css:33`, fixed top-left 44px) overlaps the handle text on learn/relay/practice/index and hides "Ari" in the launch `h1` at 320/375/430. Needs top spacing or a different placement; check all templates after.
2. Freeform handles are 16px on screen in the Wide preview (scaled ~0.51); 44px only under touch emulation.
3. Drag produces fractional values (yPx 58.38, minHeight 138.45); not checked whether the server validator accepts them.
4. `aria-invalid` never set on invalid placement inputs (the `role=alert` error is announced). At 320 placement text inputs are 23px and the Placement view select 21px tall.
5. Save/Publish are blocked during a drag but not shown disabled.
6. **F3 residual:** `layoutDegraded` is returned by the editor read but nothing consumes it. With the flag on, a current writer who opens a page whose layout failed validation and saves would overwrite the stored (invalid) layout. Add a Studio banner / save block before enabling the flag.
7. Dev server returned 404 for a `VisualProfilePage` chunk on every published page (likely stale Turbopack dev chunk); not confirmed in a production build.

## Unavailable / unverified
- Published Shelf/Ledger pages and the product editor (commerce flag off). Saving a v2 layout (server correctly refuses with flag off). Production-preview was not started (command review rejected it earlier; not bypassed). No real-device, screen-reader or human usability check; contrast over images/gradients not computable. Supabase path covered by mocks + local PostgreSQL rehearsal only. No remote SQL applied, no deploy.

## Next steps, in order
1. Fix QA defects 1, 4, 5 (and decide 2/3), re-check with the scratchpad `qa/audit.mjs` approach (dev server on a spare port, data dir in scratchpad).
2. Remaining scope: header styles + presets UI, conversion of the other 18 templates (or keep `unavailable`), rotation-aware resizing, overlap feedback.
3. Release only after gates: readers → SQL (all three builder migrations: 20261029000100, 20261031000100, 20261031000200) → `MIN_WRITER_VERSION=2` → verify with `check-readiness.mjs --require-builder-schema` → `BUILDER_LAYOUT_WRITES_ENABLED`. Item 6 above must be closed first. F5 (no self-service exit during rollback) is intentionally left; document in the rollout doc. Never apply remote SQL / merge main / deploy without showing the owner the exact change.
4. Dependabot (CI): #24 minor-and-patch, #25 @types/node 26 (runtime is Node 24, hold), #26 eslint 10, #28/#29 actions bumps all pass; #27 TypeScript 7 fails typecheck → close. Merging needs owner approval. PRs #11, #12 still open (#12 CI failing).
5. Decide with the owner how to land the 27-commit stacked branch (one integration PR vs staged); `feat/catalog-templates` is another head of the same stack.
