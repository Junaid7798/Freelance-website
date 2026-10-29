# Original Flought templates: execution plan

Approved 24 October 2026. Branch: `codex/original-template-flagships`, based on `feat/audience-funnel-wiring` at `e45afbf`. Preserve the unrelated work listed in `protected-worktree.json`; stage only this task's files.

## Goal and design

Deliver eighteen original designs in eight families, preserving all template IDs and existing content behavior. Inspiration comes from exhibitions, publications, record sleeves, menus, posters and portfolios. Keep Flought chrome porcelain #FCFCF9, ink #171B24 and cobalt #3155E7. Add Instrument Serif (400 only), Fraunces and Big Shoulders through next/font; no new package dependencies. Creator fonts load only when used. The future landing accent is scoped through its layout and its CSS/font bytes reported separately.

### Stages 0–2 completed; Stage 3 authorized after review

The owner approved the four directions on 24 October 2026 and requested a more polished, premium next batch. The Stage 2 gate below is satisfied. Persona, Market, Gather and Resume proceed under `STAGE3_PLAN.md`; the hero remains a later stage.

- [x] Create a task branch without committing unrelated work.
- [x] Move the stale HeroStage/hero-stage.css prototype aside intact; do not use it as the new hero.
- [x] Freeze all eighteen original preview profiles and normalized themes before any definition edits. Point the golden corpus at frozen profiles, retaining the existing recorded hashes.
- [x] Fresh baseline production build and resource measurement.
- [x] Implement an opt-in composition registry and rendering branch, plus version-aware defaults and user-image setup.
- [x] Complete Frame, Sound, Journal and Table with authored finished/minimal/creator-content states.
- [x] Verify source contracts, legacy hashes, tests, typecheck, lint, production build and measured resources.
- [x] Capture the four flagships at mobile/desktop, make a correction pass and commit the stage.
- [x] STOP for the owner's visual review. Do not start the remaining fourteen or replace the hero until that review is received.

## Stage 0 evidence

The baseline build succeeds with 53 generated pages. Baseline scripts are 205,387 local gzip bytes; CSS is 14,999 gzip bytes. The hard script cap is 209,647 bytes, leaving 4,260 bytes. The older 203,993 measurement is not the baseline for this batch. Existing admin-funnel prerender bailout logging is present before this work.

The original golden file SHA-256 is `11e0f3e80261c80663537665f755cd1f8e562012c160a1b042a22d23ec22eb24`. Never regenerate it to accommodate this implementation. Frozen themes support version-aware resets/recommendations; frozen profiles support validation and published/preview/interactive/editing markup checks. Keep the six legacy profile CSS files byte-identical.

## Contracts

- `ThemeConfig.composition?: TemplateCompositionId`, where an allowed ID combines template and revision, e.g. `frame:v2`. Absent/unknown values retain legacy rendering. Register only completed flagship compositions in this batch.
- New starters and explicit Apply opt in. Never infer an upgrade from preset/template/presentation identity. New structural CSS is scoped to `data-engine="2"` and does not restyle legacy pages.
- Preserve block IDs/order/types/values, schedules, identity, account settings and uploaded images. Reuse link tracking, media, forms, hours, public/draft separation and click-to-edit targets.
- Version template detection, palette/font recommendations and section resets. Section reset retains composition; full Flought Light reset and legacy full presets clear it. Existing snapshots retain five meaningful undo steps.
- Add declared optional starter cover and per-block thumbnail inputs. Reuse existing image validation, privacy, upload API and 5 MB limit. Thumbnail alone cannot activate a destination. Preserve omitted versus explicitly cleared covers.
- Keep two-step setup. Retain validated partial values/images on Finish later; incomplete operational blocks stay inactive. Crop/upload busy state blocks saving/navigation. Bind asynchronous work to its originating profile/template/field and ignore stale completions.
- Classic hides a cover without deleting its URL; hero/banner use the family's cover treatment. Alignment, avatar controls, title/bio visibility, social positioning, content layout, density and width remain meaningful.

## Four flagship art directions

| Template | Composition | Fonts and color | Minimal state |
|---|---|---|---|
| Frame | Dark photographic folio, large images and external captions; compact identity | DM Serif / Inter; #121514, warm white, silver | Numbered title/caption work list; absent cover collapses |
| Sound | Artist typography, square release sleeve, compact listening and show rows | Big Shoulders / Inter; #111313, warm white, #D7F34B | Real title/artist form a typographic sleeve; no fictitious media controls |
| Journal | Masthead, rules, leading essay, numbered reading list | Instrument Serif / Crimson; #F8F5EC, near-black, wine | Entirely typographic and complete with one link |
| Table | Evening menu, prominent reservation, aligned real prices, hours/address | Fraunces / Crimson; #431D27, warm white, ochre | Authored text menu, no food-image placeholders |

Use existing safe block semantics. Preserve reading order during restyling. Prices/dates/durations appear only when supplied. Use distinct avatar/cover/content roles and local images; never insert demonstration data into starters. New assets get versioned URLs and provenance. Existing public asset URLs remain valid.

## Deferred stages after visual approval

3. Complete Persona, Market, Gather and Resume, proving all eight families. (Done, Stage 3.)
4. Complete Canvas, Learn, Index, Press, Motion, Relay, Corner, Launch, Club and Practice with their own dialects, three palettes/font pairs and actual-render thumbnails. (Implemented, Stage 4; awaiting owner review.)
5. Replace the old hero with an editorial masthead above one upright actual-render page. Four manual styles (Persona/Frame/Journal/Sound) share identical fictional content. No tilted fan, floating capsule navigation, ambient glow or automatic cycling. Neutral creation CTA carries only the selected template ID. At 375x667 use a compact identity strip if needed to keep both example identity and primary action visible. Preserve gallery filters, shared selection, anchors and one deferred HTML preview.
6. Complete the full capture matrix and product/design/session handoff; leave the local preview running.

No product/gallery block types, migrations, catalog expansion, payment activation, audience-page work or deployment are included. Older master-plan additions are deferred, not silently inherited.

## Verification and preservation

Current test baseline is 527 passing tests. After each meaningful source step run focused tests, typecheck and lint. Before the Stage 2 checkpoint run full tests, build and fresh resource measurements, enforcing the numeric 209,647-byte script cap independently of percentage-growth tooling. Report CSS/fonts/images separately.

Review each flagship in finished, image-free minimal and different-creator long-content states at 375 and 1440px, with 320/430/768/1024 checks for layout, controls and edge cases. Require 15-16px body text, 44px targets, readable contrast, visible focus and reduced motion. Preserve trial/compare/edit/Apply/Cancel/Undo and draft/public separation. Do not claim human/device or screen-reader checks unless actually performed.

Use isolated synthetic verification data, never delete `.data`, and do not reload or close unsaved creator tabs. A temporary dev-only harness may be used; remove it before production build. If stale generated route imports remain, stop the server and clear only `.next/dev/types`.

Commit by stage with an explicit file list. Keep `HANDOFF.md` current, including completed work, tests, captures, source boundaries, commits and the mandatory visual-review gate.
