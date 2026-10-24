# Original templates handoff — 24 October 2026

Branch `codex/original-template-flagships` starts at `e45afbf` from `feat/audience-funnel-wiring`. The parent PR is not being changed or attached to this task. Unrelated dirty work is recorded with SHA-256 hashes in `protected-worktree.json` and must remain uncommitted by this task.

Stage 0: stale prototype archived intact; original eighteen previews/themes frozen; legacy golden hashes unchanged; fresh production baseline build passes. Homepage scripts: 205,387 gzip bytes, hard cap 209,647; CSS: 14,999 gzip bytes. Existing admin-funnel prerender logging predates this work.

Stage 1 implementation is complete: exactly four explicit composition revisions, isolated shared renderers/CSS, version-aware defaults/recommendations/resets, creator-only font declarations, safe starter cover/thumbnail inputs, per-template value retention and guarded cropping/uploads. All 559 tests, typecheck and lint pass. The independent spec and quality reviews found and corrected ineffective button/layout/width settings, sparse Frame/Sound treatments, cached-image hydration failures and hidden priced Table thumbnails. The golden file and all six legacy CSS sources are unchanged.

Stage 1 is committed as `16c0a91`. Stage 2 verification is complete: production build passes, homepage JS is 205,498 gzip bytes (4,149 below the hard cap), homepage CSS is 15,117 gzip bytes and no new creator-font files enter its initial CSS. Forty-four actual-browser design captures cover the required widths/content states, with additional production Studio/gallery/privacy evidence. The script-created private draft took 48.598 seconds; this is not a human usability study. Production trial/compare/edit/Cancel/Apply/Undo/save-conflict recovery, keyboard focus, gallery Escape restoration and draft/public separation were verified. See `VERIFICATION.md` for exact evidence and unavailable human/device/upload/motion checks.

The temporary dev harness is archived as `visual-check-page.tsx.txt` and removed from source/build. The local production preview is running at `http://localhost:3098/`, using `.data/original-v2-verification` on the persistent local disk with Supabase/checkout disabled for that process. A Sound full preview is left open; open full previews or Studio to see the new designs. Static gallery thumbnails and the current landing hero remain from the previous collection until visual approval. No task code remains unfinished within the four-flagship scope; owner visual acceptance is outstanding.

Mandatory stopping point: after Stage 2, stop and wait for the owner's visual review. Remaining fourteen templates and the original hero are deferred until approval. Do not interpret earlier master-plan block types/migrations as part of this work.

Detailed implementation contracts and verification requirements are in `PLAN.md`. Persistent data and all old public asset URLs must be preserved.
