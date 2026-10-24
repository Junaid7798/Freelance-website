# Flought premium creator experience — approved implementation plan

Implement the user-approved light-first creator journey: understand → templates → personalize → preview → publish. Porcelain white, deep ink, cobalt, existing fonts, real product previews and purposeful motion define the new identity. Preserve saved creator appearance, ownership, private drafts, explicit publishing and commercial gates.

## Execution

1. Build a typed shared catalog for Canvas, Persona, Journal, Frame, Sound, Motion, Corner and Practice. Separate small browsing metadata from full preview fixtures. Give new starters safe, empty identity and fresh block IDs; leave unconfigured links/media/hours/contact data inactive. Preserve legacy starter aliases and blank/import/recovery routes.
2. Rebuild the homepage with a clear product hero, eight-template gallery, accessible on-demand preview, controllable three-step demonstration, customization examples, truthful plans/FAQ and final creation action. Use `#templates`, preserve `#examples`, and support allowlisted shareable selections without reserving a creator handle.
3. Carry template selection through authentication and quick setup. Add optional avatar/bio and up to three useful destinations; save privately before entering Studio. Support content-preserving restyle preview/apply for existing pages and five-step in-session undo of both archetype and theme.
4. Reorganize Appearance into Templates, Colors & type, Header, Background, Links & socials, Spacing & motion. Use desktop split panes from 1024px and persistent mobile/tablet Edit/Preview controls. Refresh shared navigation, account, pricing, fields, loading and error surfaces.
5. Generate local thumbnails from actual template renders, inspect desktop/mobile together, make a consolidated repair batch and verify. Update product/design/session documentation.

## Contracts

- `src/lib/templates/catalog.ts`: lightweight `TemplateId`, `TemplateCategory`, metadata list `TEMPLATES`, `getTemplateMetadata(value)` and `templateStudioHref(id)`.
- `src/lib/templates/model.ts`: `getTemplateDefinition(id)`, `buildTemplatePreview(id)`, `applyTemplateStarter(id, profile, input)`, `restyleWithTemplate(id, profile)`; applied themes normalized with existing validation. Input fields: optional displayName, username, bio, avatarUrl, and linkUrls keyed by stable block key.
- Definition includes `id`, `archetypeId`, `themeConfig`, `starterBlocks` with stable keys, and `quickStartFields` (key/label). Preview-only identities and filled content remain separate.
- Lightweight metadata fields: id, name, category (`creators`, `artists`, `businesses`), purpose, description, color, thumbnail (`/templates/<id>.webp`).
- Existing-profile restyle changes only archetype and presentational theme, preserving badge/verification preferences and all profile content/settings. Preview/cancel does not mutate the draft. Appearance history stores `{archetypeId, themeConfig}`, retains five snapshots, and resets on profile switch/reload.
- New blank/reset uses refreshed Flought Light; existing saved theme values/fallbacks remain independent. No new profile field, database migration, runtime dependency or checkout activation.

## Verification and limits

- Baseline: 326 tests; homepage 208,274 gzip JS bytes. Hard script budget stays 209,647 gzip bytes. No additional font families. Native scroll, visible content before JS, reduced-motion/static alternatives and bounded 500–650ms hero / 160–220ms selection transitions.
- Focused checks after meaningful batches, followed by full tests/typecheck/lint/build and resource measurements. Cover all templates, demo-data isolation, authentication return, content preservation, undo and draft/publication separation.
- Inspect 320/375/430/768/1024/1440px, focus/keyboard, contrast, reduced motion, long content, loading/error states and the guided three-minute draft target. Distinguish scripted checks from unavailable physical-device/screen-reader testing.
- Deployment, live commercial activation and remaining launch gates are separate. Never delete persistent `.data` or change external services.

## Progress

- Completed: implemented the light-first brand across app chrome and refreshed the default Flought Light theme for new pages and explicit reset; saved creator themes remain untouched. Updated navigation, account, pricing, loading and shared status styles.
- Completed: added the typed eight-template catalog, safe starter blocks, illustrative previews and eight static 390×650 WebP thumbnails captured from the actual browser renderer. Homepage now has a product-led hero, shareable/filterable gallery at `#templates`, retained `#examples`, accessible lazy single-template dialog, controllable three-step demo, customization, truthful plans/FAQ and final creation action.
- Completed: template selection carries through the Studio setup and sanitized authentication return. Quick setup saves a private draft with only supplied destinations active. Existing pages can preview a restyle on their own content and apply it with presentation-only changes and atomic five-step appearance undo. Appearance has six clear groups; desktop split starts at 1024px and narrower Studio keeps Edit / Preview controls.
- Review repairs: removed an invalid gallery CSS selector that broke Next's build in development; fixed authored-template section reset defaults and stopped hidden link URLs from another template from blocking setup.
- Verification: all 338 tests pass before the two review repairs; focused regressions for those repairs pass. Production build passes. Typecheck and touched-file lint pass across implementation batches. Homepage declared script bundle is 203,280 gzip bytes, under the 209,647-byte budget and down from the 208,274 baseline. Landing and Studio checked at 320, 375, 430, 768, 1024 and 1440 CSS px with no horizontal overflow. Synthetic setup saved a private `premium-check-20261022` draft with two user-entered destinations; Publish remained an explicit action. No account credentials were used.
- Limits: the three-minute outcome was timed using a scripted setup (about 45 seconds including browser startup and checks), not a user usability study. Physical devices and a screen reader were not available. Reduced-motion preference, keyboard/focus, publication separation and restyle undo are covered in code/tests; OS-level assistive-technology checks remain to do. No deployment or commercial gate was changed.
