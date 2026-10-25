# Four visual systems: layout polish

## Scope

Continue from `870a901` on local branch `codex/visual-layout-polish`. The owner requested further refinement of Signal, Relief, Mallow and Lens. This pass covers both layouts of each design. The remaining twenty systems still require the owner's visual acceptance of this checkpoint. No push, merge, Vercel deployment or live-service changes are authorized by this pass.

## Changes

- Signal places avatar/cover above a full-width identity. Long names no longer share a narrow column with the cover.
- Grid cards fill their assigned tracks in public and editor rendering. Forms and other semantic full-width blocks fill the row; solitary cards remain full-width. All grids collapse below a 521px container width.
- Mixed image/text pairs retain a common silhouette, with short copy centered vertically. This deliberately preserves grid alignment and reading order rather than introducing masonry or visually reordering content.
- Relief Directory uses compact horizontal resource rows with small thumbnails, including a genuinely full-width text fallback. Stack remains spacious.
- Relief/Mallow ordinary surfaces have calmer depth; the stronger treatment remains on identity/primary actions. Lens has fewer header dividers and a wider name measure.
- Font weights use available faces: Instrument/DM Serif 400, JetBrains 600, other headings use their supported 600/700 faces. No new font family.
- Family spacing tokens survive the comfortable setting; Compact scales each family's rhythm. Explicit width, shapes, imagery, colors and font choices remain usable.
- Public hover/pressed feedback is scoped to active links. Older global hover rules are neutralized inside the new renderer so preview, reduced motion and reduced effects remain still.
- Mobile Edit/Preview now occupies a measured sticky-toolbar row, outside creator content. Existing view state, independent scroll positions, click-to-edit focus and draft state remain in place.

## Verification in progress

Browser checks already pass all 72 purpose/design combinations, appearance controls, visitor effects, focus and transparency fallbacks. Studio creation, compare/edit/Cancel/Apply/Undo, failed save/retry, private 404 and six-width controls pass. Final hydrated capture/layout checks and production measurement are being completed; see `VERIFICATION.md` for the final result.

## Reproduction and boundaries

`qa-source/` will contain the development-only renderer harness, archived before the production build. Restore it to `src/app/studio/visual-system-check/` for capture scripts, start the isolated development server at 3101, then remove it before building. Never remove `.data` to fix generated types. Capture scripts wait for hydration and failed-image fallback; pointer placement avoids measuring hover transforms as layout widths.

No profile data/schema, dependencies, original eighteen templates, frozen legacy fixtures/hashes or legacy CSS are changed. Existing demonstration photography is reused only in illustrative QA/previews. No new generated imagery was requested. Human usability, physical devices, Safari/Firefox and screen readers remain separate from automated Chromium evidence. SonarCloud report access remains unavailable; no remote quality-gate claim is made.
