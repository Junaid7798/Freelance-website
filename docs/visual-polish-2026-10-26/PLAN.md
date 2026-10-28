# Four-system layout polish — 26 October 2026

The owner requested further polish of the four delivered pilot systems and all their layouts. Keep the approved Signal, Relief, Mallow and Lens directions. This is a refinement of that approved scope; the remaining twenty systems are still gated. Work locally on `codex/visual-layout-polish`, from `870a901`. No push or deployment.

## Findings

Two lower-model audits inspected actual finished/minimum/no-image/long-creator captures and source. Signal's cover narrows the entire identity, splitting ordinary words at mobile widths; image/text grid pairs leave blank pockets; Relief Directory resembles Stack; Mallow applies strong layered depth everywhere; Lens repeats header rules and constrains long names. Public hover/pressed feedback is absent. The mobile preview switch floats over featured content.

## Implementation

1. **Identity and typography:** give Signal an avatar/cover row followed by full-width name/bio. Balance long headings without shrinking readable body text or reserving absent-image space. Broaden Lens's editorial name measure. Honor existing font weights, including Instrument/DM Serif at 400; add no family.
2. **All eight compositions:** align paired grid cards and reserve a coherent art/copy ratio. Preserve order, full-width semantic blocks and solitary cards. Improve long price/title wrapping. Make Relief Directory compact horizontal resource rows with small imagery; keep Stack more spacious.
3. **Material and interaction:** reduce repeated Relief/Mallow depth; retain strong identity/primary emphasis and distinct silhouettes. Remove Lens's redundant header rule. Add restrained family-appropriate hover/pressed feedback only to active public targets, respecting editing, reduced effects/motion and forced colors. Keep appearance controls functional and token ownership explicit.
4. **Studio navigation:** keep mobile Edit/Preview persistent and outside creator content, preserving native scrolling, focus, editing position and unsaved changes. Do not introduce a new scroll container.
5. **Review and delivery:** restore the archived development QA harness, capture finished/minimum/long/image-failure states for both layouts, and stress prices, headings and font pairs. Review public and embedded views at 320/375/430/768/1024/1440px. Regenerate actual-render thumbnails, remove the harness before build, run tests/typecheck/lint/build and the hard JS check, update SESSION/handoff, commit and leave the local preview running.

## Invariants and exclusions

- Existing eighteen original templates, frozen fixtures/hashes and legacy CSS remain unchanged. Blank Flought Light stays unchanged.
- No new visual systems, content blocks, profile fields, font families, dependencies, migrations, paid feature changes or live-service actions.
- Preserve content, block IDs/order, uploads, destinations, cover clearing, entitlements, privacy, trial/undo and failed-load/save behavior.
- Use container-responsive rules and scoped presentation tokens. Avoid ineffective controls, CSS override piles, fabricated labels, decorative motion loops and unnecessary image work.
- Baseline: 667 tests; homepage JS 207,610 gzip bytes. Hard cap: 209,647 for both prerendered and served HTML. Fonts/CSS/images are separate costs.
- Record scripted and unavailable human/device checks accurately. Visual approval remains with the owner.

## Progress

- [x] Existing implementation and actual captures audited with two lower-model agents.
- [x] Layout/typography and material refinements implemented and independently reviewed.
- [x] Mobile controls and editor/public parity verified.
- [x] Final visual, functional and performance verification; local handoff.
