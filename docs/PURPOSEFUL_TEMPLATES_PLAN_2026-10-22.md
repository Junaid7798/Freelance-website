# Purposeful templates and a simpler Studio — execution plan

Approved by the user on 22 October 2026. Grow the existing eight templates with Market, Relay, Gather, Learn, Index, Press, Table, Club, Resume and Launch. Each must have a distinct audience, action, composition, short setup and useful minimal-content presentation. Style variants remain customization choices.

## Focused stages

1. Establish backward-compatible theme settings (`contentLayout`, `coverImageUrl`), real compositions and Studio-only typed preview edit targets. Preserve absent legacy settings, explicit cleared covers and public rendering.
2. Expand typed template metadata, authored definitions and safe user-only setup data. Accept supported media URLs, derive readiness and keep incomplete operational blocks inactive. Complete two short setup steps with Finish later and failed-save retry.
3. Integrate one responsive Studio preview and a profile-scoped template trial derived from the latest draft. Preserve trials across tabs; offer Apply, Cancel and current-design comparison; block Save/Publish and other appearance edits until resolved. Apply one appearance history step; cancel preserves content edits.
4. Simplify Appearance to Templates, Quick style and More options. Show visual Colors, Fonts, Layout and Buttons choices; keep fine controls collapsed. Make palettes paint-only, font pairs font-only, continuous gestures one undo step. Connect keyboard-accessible preview targets to the focused content/appearance editor.
5. Add profession/style/search browsing, eight featured choices and Browse all, reveal shared nonfeatured selections, and generate actual-render thumbnails. Review six responsive widths, correct issues, run full verification and document results.

## Shared contracts

- `ThemeConfig.contentLayout`: optional stack/grid/editorial/directory/agenda. Absent retains current rendering. `coverImageUrl`: absent uses the legacy background/avatar fallback; empty explicitly omits the cover image. No database migration or new top-level profile fields.
- `PreviewEditTarget`: name, bio, avatar, cover, socials, or block with blockId. `PreviewEditRequest` adds profileId and requestId; it is in-memory only. Studio edit mode makes underlying visitor content inert/static and provides sibling labeled buttons. Public/gallery behavior stays independent.
- Template metadata adds typed profession/style tags. Setup fields identify stable starter block keys and allowed user values. IDs/types/order/activation/account settings never come from arbitrary setup input.
- Existing-page restyle preserves content, block IDs/order, uploads, entitlements and settings. All changes stay private until Publish. Three recommended palettes/font pairings per template use existing fonts and supported values.
- Documents/audio, purchases, bookings, enrollments and RSVP destinations are external links. Agenda order is manual; no paid visibility scheduling or commerce engine is implied.

## Verification and delivery

- Preserve the 340-test baseline and add meaningful safety, layout, setup, media, filtering, editing, trial, focus and undo regressions.
- Run focused checks after changes, then full tests/typecheck/lint/build. Measure homepage scripts below 209,647 gzip bytes (last measurement 203,280).
- Check 320/375/430/768/1024/1440px, keyboard/focus, reduced motion, contrast, long content, missing targets and failed saves. Record a scripted first-run timing separately from human usability evidence.
- No dependencies, extra font families, migration, checkout activation or deployment. Preserve persistent `.data`; use isolated synthetic browser data. Update product/design documentation and root SESSION.md with honest remaining limitations.

## Completion — 22 October 2026

All five implementation stages are complete. The catalog contains eighteen templates and their real-render thumbnails; safe two-step setup, shared gallery filters, compositions, separate covers, simplified appearance, click-to-edit and one scoped comparison preview are implemented.

The consolidated correction pass fixed inherited cover removal, missing product/menu price editing, mobile toolbar wrapping, preview/public hero typography agreement, low-specificity composition styling and stale undo feedback. All 382 tests pass, full typecheck/lint pass and the production build generates all 47 routes. Homepage scripts measure 203,999 gzip bytes, below 209,647.

Six-width browser checks, content-preserving trials/undo, private draft/public separation, mobile focus, modal Escape return and long-content fit passed. Scripted initial setup took about 38 seconds; a human usability study, physical devices, screen readers and OS-level reduced-motion checks remain unperformed. See `PURPOSEFUL_TEMPLATES_DELIVERY_2026-10-22.md` for evidence, provenance and launch boundaries.
