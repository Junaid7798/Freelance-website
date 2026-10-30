# Stage 3 — a more polished second batch

The owner approved the first four on 24 October 2026: “This is good it can work but the next batch needs to be much more polished and should look premium.” The Stage 2 review gate is satisfied. Continue on `codex/original-template-flagships`, preserving the unrelated-file snapshot and immutable legacy hashes.

## Scope and design

Implement Persona, Market, Gather and Resume using four new opt-in compositions in the shared engine. Keep all eighteen template IDs. The approved Frame/Sound/Journal/Table markup and visuals should remain stable. The landing hero, remaining ten designs, new block types, dependencies, migrations, payments and deployment are outside this batch.

| Template | Direction | Finished and minimal behavior |
|---|---|---|
| Persona | Editorial portrait; warm chalk, espresso and restrained rust; expressive serif identity with readable sans body | Distinct portrait/cover and featured story, then compact destinations. Without imagery, a composed typographic introduction and useful primary destination. No fabricated bylines or slogans. |
| Market | Small-edition design shop; warm paper, ink and vermilion; confident display typography and precise product information | Image-led product tiles with external captions/prices and a clear shop destination. Image-free products become designed text entries; a single product spans the grid. No cart or simulated commerce. |
| Gather | Contemporary cultural poster; mineral/ink with one expressive accent; oversized condensed event identity and structured event details | The real RSVP/date/venue lead in content order, followed by supplied agenda and directions. Decorative artwork is optional; no invented event facts or urgency. |
| Resume | Personal dossier; pale stone, forest ink, muted brass; considered serif name and clear sans body | Compact portrait/name, positioning, real experience and selected work. Sparse content remains credible without fake credentials, dates or availability badges. |

Premium quality means purposeful composition, optical spacing, strong type hierarchy, useful imagery and considered small-screen states. It does not mean more decorative cards, fabricated facts, motion or new customization controls.

## Focused steps

1. Verify preservation and retain the current production resource baseline (205,498 gzip JS; cap 209,647). Freeze approved Stage 2 render output as a separate regression checkpoint without changing legacy hashes.
2. Author new versioned demonstration assets through built-in image generation; keep prompts/provenance and responsive local WebP outputs. Reuse suitable existing fictional assets with recorded provenance where appropriate. Use native HTML/SVG for text/marks, never website screenshots.
3. Extend shared engine headers/cards through small family components and template-scoped CSS. Preserve original four behavior and all block semantics, IDs/order, click-to-edit, tracking, forms, schedules and missing-image recovery.
4. Register the four new compositions, coordinated defaults, three palette/font recommendations and declared optional setup imagery. Keep demonstrations out of starters/restyles and retain version-aware resets/history.
5. Review finished, one-useful-item and different-creator content at 375/1440px; check 320/430/768/1024, long text, missing/cached failed images, keyboard focus, contrast and controls. Correct problems as one focused pass, then repeat affected checks.
6. Run focused/full tests, typecheck, lint, production build and fresh hard-cap resource/font measurements. Complete independent spec review before quality review. Commit by stage, update SESSION and handoff, remove temporary routes and leave a reviewable local preview running.

## Acceptance

- The four designs have visibly different structures and retain their identity with minimal content.
- No silent upgrade of old profiles, altered approved four output, content loss, sample-data leakage or premature publication.
- Every new visible option works, including button styles, widths, cover clearing, layouts and image replacement.
- Existing 559-test baseline plus meaningful new coverage; immutable legacy golden file and all 51 protected unrelated files unchanged.
- Homepage JS remains at or below 209,647 gzip bytes; CSS/fonts/images reported separately.
- Record scripted checks separately from unavailable human/device/screen-reader/reduced-motion-emulation checks.

Status: design accepted through the existing eight-family plan and the owner's approval to proceed; implementation beginning.
