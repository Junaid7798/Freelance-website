# Flought

## Platform

Web, with mobile-first editing and public profiles.

## Purpose and audience

Flought lets independent creators, artists, makers and local businesses collect their work, destinations and contact options into a customizable public profile. Visitors explore examples, choose a starting style, customize it and publish. Existing Linktree profiles can be imported into browser drafts.

## Capabilities and constraints

- Eighteen authored starting templates: Canvas, Persona, Journal, Frame, Sound, Motion, Corner, Practice, Market, Relay, Gather, Learn, Index, Press, Table, Club, Resume and Launch. Eight optional presentation families add distinct header, card and typography treatments to the existing shared renderers.
- Search and profession/style filters, eight featured choices and an on-demand full preview at `#templates`; shared template selections and the older `#examples` anchor remain supported.
- Two-step private setup: personal details, then purpose-specific essentials. Finish later saves an incomplete private draft; illustrative identities, media, prices and destinations never become starter data.
- Optional Stack, Grid, Editorial, Directory and Agenda compositions, plus a separate cover image. Existing saved pages retain their rendering until explicitly restyled.
- Presentation families are Portrait, Portfolio, Publication, Media, Hospitality, Commerce, Poster and Professional. New template drafts and explicit template application select them; missing or unknown presentation values retain legacy rendering. Older saved template designs show Previous design with an option to try the update.
- Original generated demonstration imagery gives avatars, covers and content images separate roles. These images and illustrative content stay out of publishable starters and existing-page restyles. Native SVG marks and interface text remain separate from photographs.
- Editable content, themes, headers, typography, backgrounds, link styling, uploads and social links.
- Studio Appearance shows the current template (Change template, Reset to this template's look), a "Find a setting" search and eight groups (Colors, Fonts, Background, Header, Layout, Buttons & icons, Effects & badge, Start over). One group opens at a time with its essentials first; "Show all" reveals the advanced controls and "Reset section" restores the group. Settings a template cannot use are listed with the reason and stay searchable; the readability panel stays last (pinned from 1024px). Each template recommends three palettes and three font pairings using existing fonts.
- Studio content and appearance actions share chronological undo ordering, with up to 20 content and five appearance actions retained. Structural undo restores membership, order, visibility, shape, span and custom section settings while keeping surviving blocks' current text, destinations and product details. Template application with a layout change is one action. History resets on profile, ownership, recovery or writer-capability changes.
- Smart add: one field takes a pasted link or a typed title and picks the block type (social profile, video or music embed, map, WhatsApp, plain link or title). A chip offers Change type or Add as link instead until the next content change. Unsafe or non-http(s) addresses never become links.
- Link and card blocks can be drawn as Row, Thumbnail, Big image or Half width from the Shape control in Content. Shapes apply on the Stack arrangement of legacy templates; Grid, Editorial, Directory and Agenda arrangements and the redesigned templates keep their own layouts and use Card size where it applies.
- Background Mesh: eight curated palettes with Mesh, Blobs and Haze styles, two to four editable colors, size, strength, a new arrangement, and Still or Settle motion (one 4-second drift, off for visitors who ask for reduced motion). Randomize colors makes readable accent-based palettes with per-color locks and is one appearance undo step. Pages without these fields render as before.
- Template trials use the creator's latest content in one responsive preview. Compare with the current design, edit content, then Apply or Cancel before other appearance changes, saving or publishing. Five appearance undo steps restore layout and styling together without reverting content.
- Keyboard-accessible preview targets open and focus the corresponding editor. Select to edit suppresses visitor interactions; Test links is separate. Mobile Edit/Preview preserves each view's position.
- Shared published profiles and metadata; private drafts and owner-only subscriber export.
- Node 24+ with persistent SQLite/raster storage. Browser capability cookies authorize creator access.
- Connected account access depends on configured provider credentials. Paid checkout and live traffic aggregation remain gated until their production services are configured and verified. Custom domains are not offered.
- Samples and speed-audit illustrations must be identified; no invented testimonials, customers or measurements.

## Brand commitments

Flought uses a light-first porcelain, ink and cobalt identity with restrained, purposeful motion. The landing page explains the product, presents three actual-render flagship previews, and leads to template selection. Its creation demonstration has user-controlled Choose, Personalize and Publish steps; demonstration content is illustrative and no page is published by the demonstration. App chrome and new blank profiles use Flought Light; saved creator themes remain independent. Keep the Flought name and existing framework. No new dependencies without permission.

## Product principles

- Show real capabilities and distinct template examples before asking visitors to create a page.
- Customization must match the saved draft and published result.
- Keep existing creator data private and intact through visual changes.
- Preserve native scrolling, keyboard access and reduced-motion alternatives.

## Current redesign status

The following measurements are historical evidence from the earlier redesign, not the current layout/product build. Read [the layout/product execution record](docs/codex/layout-commerce/EXECUTION.md) for current checks and release gates.

All eighteen redesigned templates and the refreshed landing page are implemented, with eighteen actual-render thumbnails and three real Studio demonstration captures. Independent AI-assisted screenshot review accepted all 54 finished, minimal and different-creator states after the consolidated corrections. Studio trial comparison, editing, cancellation, application and undo were exercised. A scripted first run saved a useful private draft in 47.063 seconds; this is an automation result, not a human usability measurement.

Final verification passed: 413/413 tests with none skipped, clean typecheck/lint and a production build generating 47 pages. Homepage JavaScript measures 203,993 gzip bytes, 5,654 below the 209,647-byte cap. Physical-device, human usability, screen-reader and operating-system reduced-motion checks remain unverified. See [the delivery record](docs/archive/completed-reviews-2026-10/PREMIUM_VISUAL_DELIVERY_2026-10-23.md), [independent visual review](docs/archive/completed-reviews-2026-10/PREMIUM_VISUAL_REVIEW_2026-10-23.md) and [capture provenance](docs/PREMIUM_CAPTURE_ASSETS_2026-10-23.json) for evidence and limits.

## Custom layout and products — local implementation

This delivery adds bounded custom sections: List, Grid and Carousel, one to twelve sections, desktop/mobile columns, image shape, spacing, surfaces, alignment and grid spans. Template art direction is retained in storage and replaced only while custom layout is enabled. Turning custom layout off preserves the sections. Section deletion moves content into a neighbor; duplication is all-or-nothing within existing limits.

Products use optional metadata on existing link/card blocks and count toward existing link limits. Creators enter their own destinations, images, prices and availability. Flought provides no checkout, cart, inventory service, commission or affiliate network. Affiliate and sponsored links keep their exact destinations and carry visible relationship labels, sponsored link attributes and one automatic page notice. Disclosure settings are available on every plan; Pro adds product click statistics, never purchase or revenue claims.

Smart paste identifies common product/affiliate patterns without fetching remote pages. Its suggestion can be changed to an ordinary link. Unknown pages remain ordinary links; detection does not verify a merchant or affiliate agreement. Amazon prices default to hidden. The draft legal review records additional restrictions needing owner/counsel review before launch.

New writers are off by default. Activation requires additive SQL, compatible readers and `MIN_WRITER_VERSION=1` before enabling `LAYOUT_COMMERCE_WRITES_ENABLED`. The local preview uses isolated SQLite fixtures and process-only flags. No Supabase migration, production flag, deployment or merge is part of this delivery.
