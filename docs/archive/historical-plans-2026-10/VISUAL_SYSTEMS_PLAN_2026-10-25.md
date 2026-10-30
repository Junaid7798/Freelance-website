# Twenty-four visual systems

Approved scope: independent visual systems, existing eighteen purpose/starter blueprints, and two curated layouts per system. Lower-model implementation agents (`gpt-6-luna`) do bounded tasks; the primary agent reviews specifications, code and actual renders, then requests corrections and re-verifies. No dependency, font-family, block-type, migration, checkout or deployment changes.

## Delivery checkpoint

This session delivers the shared foundation and four flagships only: Signal, Relief, Mallow and Lens. Stop for the owner's visual review before implementing the remaining twenty. A passing test suite does not establish visual acceptance.

Base: `f645cf0`, isolated managed workspace, branch `codex/visual-systems-pilot`. The original E: checkout and Claude worktrees remain untouched. Frozen legacy/Stage 2/3 fixtures and expected hashes are immutable. Never delete persistent data.

## Collection

First listed layout is the default. Each system's typography, header, content rhythm, surfaces, geometry, primary action, motion and opaque fallback must be authored together.

| System | Direction | Layouts |
|---|---|---|
| Prism | Translucent glass sheet, fine illuminated rims | Stack, Grid |
| Relief | Restrained same-tone raised/recessed geometry | Stack, Directory |
| Signal | Neo-brutalist outlines and hard offset shadows | Grid, Stack |
| Lens | Liquid-inspired primary controls with opaque content | Stack, Grid |
| Mallow | Inflated convex clay shapes and tactile actions | Grid, Stack |
| Margin | Open minimalist hierarchy and fine separators | Stack, Directory |
| Arctic | High-opacity frosted slabs and precise divisions | Directory, Editorial |
| Gridline | Swiss asymmetric masthead and aligned metadata rails | Editorial, Grid |
| Folio | Literary masthead, rules and reading rhythm | Editorial, Stack |
| Deco | Symmetry, stepped geometry and restrained ornament | Stack, Agenda |
| Form | Flat Bauhaus-inspired circles and geometric planes | Grid, Stack |
| Play | Memphis-inspired irregular shapes and static patterns | Grid, Agenda |
| Offset | Retro print blocks, overprint and halftone accents | Editorial, Agenda |
| Scrapbook | Layered paper framing and controlled overlap | Grid, Editorial |
| Prompt | Indexed destinations and monospace hierarchy | Directory, Stack |
| Chrome | Opaque Y2K metallic bevels and elliptical framing | Grid, Stack |
| Pixel | Stepped arcade geometry using existing fonts | Grid, Directory |
| Contour | Flat flowing silhouettes and organic sections | Stack, Editorial |
| Premiere | Cinematic title scale and letterbox proportions | Stack, Editorial |
| Draft | Lightweight technical grid and outlined modules | Directory, Grid |
| Surface | Opaque tonal panels and explicit elevation steps | Grid, Stack |
| Headline | Poster masthead and strong scale contrast | Stack, Agenda |
| Ledger | Ruled gutter, aligned entries and notebook rhythm | Agenda, Editorial |
| Foundry | Solid mechanical plates and structural rails | Directory, Grid |

## Flagship art direction

- **Signal:** Space Grotesk/Inter; paper `#F7F1D0`, ink `#17171A`, violet `#5138E6`; 2–3px dark outlines, square geometry, crisp offset shadows with no blur. Emphatic primary action, unmistakable focus and pressed states.
- **Relief:** Outfit/Inter; ground `#E7ECEF`, ink `#243446`, blue `#3C5879`; shallow same-hue raised surfaces, inset identity well, restrained depth. Visible outlines/labels retain affordances without shadows. Centered header and compact directory alternative.
- **Mallow:** Outfit/Inter; warm ground `#FFF2EB`, ink `#432D41`, purple `#7B3F98`; inflated matte cards, broad convex highlights, generous rounded geometry. Strongest depth belongs to important actions. Flat readable text; no embossed copy.
- **Lens:** Geist/Inter; ground `#F5F6F8`, ink `#172231`, blue `#275BC2`; quiet opaque content and geometric identity with optical-looking primary action capsules. CSS interpretation, not native Apple refraction. Glass never covers every reading card.

Three coordinated palettes and font-pair choices per completed system. Body text normally 16px, interactive targets at least 44px. Standardized-content and grayscale/no-imagery comparisons must make the four systems visibly distinct.

## Shared contracts

- Add a separate versioned visual-design registry. Existing `presentation`, `composition` and `TemplateId` meanings remain unchanged. Only the four implemented pilot revisions are selectable/resolvable initially; the other twenty are roadmap entries.
- Persist optional flat `ThemeConfig.designRevision` and `reduceEffects`. Validate a bounded revision reference, retain well-formed unknown references through round trips, and resolve only registered revisions. Unknown/absent revisions render the existing saved fallback; unknown selections show a notice rather than silently choosing another design.
- A definition provides identity, family, exactly two allowed `ContentLayout` values, default layout, theme/palette/font recipes, header/card variants, reduced-effects treatment and preview assets. Keep lightweight metadata/allowlists separate from full recipes and fixtures.
- Known visual revisions select an explicitly scoped renderer before the current engine path. Reuse semantic links, media, forms, hours, tracking and click-to-edit; do not put the new branch under `[data-engine="2"]` specificity rules or create twenty-four separate renderers.
- New-page selection is `{designRevision,purposeId,layout}`. Configure the existing validated purpose starter, then apply appearance. Example data stays out of starters. Preserve selected values through authentication and both setup steps; blank creation wins, and existing-handle URLs never auto-restyle.
- Existing-page selection is appearance-only. Preserve content, IDs/order, uploads, destinations, settings and entitlements. Keep the current layout when supported; otherwise preview the design default with a notice. Preserve `reduceEffects` until its explicit control/full reset changes it.
- Trial state freezes the resolved revision and layout, uses current content, supports comparison/editing/Cancel, blocks Save/Publish until Apply/Cancel, and applies as one history step. Five meaningful undo steps remain. Ignore stale imports after another selection/profile change. Loading failures retain the editor and offer retry/current design.
- Resolve current design, palette/font recommendations and section resets before legacy helpers. Original templates/legacy whole presets explicitly clear the new revision. Section resets retain it; full Flought Light reset clears the new settings. Keep fallback purpose context without using its old styling recipes for new designs.
- Preserve cover/background/avatar roles, owned imagery and `coverImageUrl: ''`. No stretched avatar covers or empty image boxes. Reading order stays unchanged; headings/forms/media remain full width and solitary grid items fill the row.

## Creator experience

- Keep Content/Appearance/Settings and Templates/Quick style/More options. New visual systems and Original collection share Templates; only two approved layouts appear for a selected visual system.
- Keep one quick chooser open at a time. Curated colors/fonts/buttons lead; detailed material/motion controls stay collapsed. Palette and font changes affect their own properties only.
- Public collection stays at `#templates`, preserves `#examples` and legacy `template=` URLs. Show available pilot styles and one lazy full preview; purpose/layout configuration loads on demand. Actual-render thumbnails, illustrative labels, shareable validated selections and private draft creation are required for the checkpoint.
- Final collection features Prism/Relief/Signal/Lens/Mallow/Margin/Arctic/Gridline, Browse all twenty-four, search and Material/Typographic/Graphic/Analog/Digital categories. Keep the eighteen Original designs available. Palette/purpose combinations do not inflate the template count.
- Leave the current landing hero intact except necessary collection entry/copy changes. Do not activate paid features or change quotas.

## Material/accessibility rules

- Opaque, readable foundations first; enhance with CSS `@supports` backdrop filters. Limit to two visible non-nested live backdrop surfaces. No WebGL/Canvas/refraction dependencies or animated blur/background loops.
- Respect reduced motion, reduced transparency and forced colors; provide a public reduced-effects preference independent of creator data. Reduced-transparency media support is limited, so do not depend on it alone.
- Protect text/actions on arbitrary media with controlled opaque surfaces/scrims. Report uncertain composited contrast as needing review. Normal text 4.5:1; large text and required control/state boundaries 3:1; keep 44px targets.
- Short transform/opacity interactions (160–220ms); static reduced motion. Decorative patterns/SVG cannot mimic nonfunctional controls or fabricate information.

## Work order and review

1. Save plan, confirm clean 634-test baseline, inspect installed Next.js guides and preserve current resources/fixtures.
2. Lower-model worker: typed registry, validation, model/restyling and selection contracts, with focused regressions. Primary agent plus independent spec reviewer, then quality reviewer; send defects back and re-review.
3. Lower-model worker: shared renderer and four scoped flagship recipes. Review actual no-image/sparse/long-content renders and request corrections.
4. Lower-model worker: Studio trial/reset/quick-style integration and public selection-to-draft journey. Verify private saving/authentication handoff and legacy compatibility.
5. Generate actual-render pilot thumbnails, review mobile/desktop together, correct defects, run final tests/typecheck/lint/build and absolute JS budget. Commit focused stages and update SESSION/handoff.
6. Stop with four working, reviewed flagships for owner visual acceptance. After approval, remaining batches: materials (Prism/Arctic/Margin/Surface), type (Gridline/Folio/Headline/Deco), expression (Form/Play/Contour/Premiere), print/digital nostalgia (Offset/Scrapbook/Ledger/Chrome), technical (Prompt/Draft/Foundry/Pixel).

## Verification and limits

- Preserve 634-test baseline plus new validation, versioning, unknown-reference roundtrip, safe starters, auth handoff, curated layouts, trial races, history/reset, failed saves, images and draft/publication tests. Never regenerate old golden hashes.
- Pilot: 8 design/layout combinations × finished/minimal/creator states × 375/1440 = 48 captures, plus four default designs at 320/430/768/1024 = 16. Also test no imagery, failed/cached images, effects fallbacks, keyboard/focus and long content.
- Full collection later: 288 principal captures plus 96 additional-width captures, with separate effects/accessibility checks. Record human/device/screen-reader gaps honestly.
- Hard homepage cap **209,647 gzip bytes**; baseline **206,600**, headroom **3,047**. Keep recipes, full fixtures, configurator and renderer deferred. Measure prerendered and served HTML scripts; report HTML/CSS/fonts/images separately.
- Existing SonarCloud access/security/duplication gate remains externally unresolved. No claim that local work establishes remote acceptance. No push, merge or deployment in this checkpoint.

## Progress

2026-10-25 quality correction: the owner rejected the first visual pass as below the required standard. Keep the four-system scope, but review and improve composition, typography, structural rhythm and content controls before accepting surface effects. Identical-content and grayscale/no-image comparisons are mandatory; bug fixes alone do not satisfy this checkpoint.

- [x] Approved scope and lower-model review workflow recorded; isolated branch created.
- [x] Baseline 634 tests and 206,600 gzip-byte JS rechecked. Foundation implemented with lower model; 640 tests, typecheck and scoped lint pass. Spec/quality review corrections re-verified: default layouts, keyed recipes, fallback context, visibility/readability and owned images preserved.
- [x] Shared renderer and four flagship systems, reviewed and corrected.
- [x] Studio/gallery/setup integration.
- [x] Internal browser review and final verification; evidence and limits in `visual-systems-2026-10-25/VERIFICATION.md`. Owner aesthetic acceptance remains separate.
- [ ] Owner review gate; remaining twenty intentionally deferred until approval.

2026-10-26: the owner's further-polish request is implemented on `codex/visual-layout-polish`. The current layout, mobile-control, capture and performance record is [the polish handoff](visual-polish-2026-10-26/HANDOFF.md). This supersedes the first pilot's presentation evidence while retaining the same four systems and owner review gate.
