---
name: Flought
description: A light-first creator studio for personal pages.
colors:
  porcelain: "#FCFCF9"
  ink: "#171B24"
  cobalt: "#3155E7"
  cobalt-hover: "#2342C5"
  cobalt-wash: "#EDF0FF"
  raised: "#FFFFFF"
  stone: "#F1F3F8"
  line: "#DEE2EB"
  strong-line: "#9BA5B5"
  muted-ink: "#596173"
  tertiary-ink: "#626A79"
  focus-ring: "#2342C5"
typography:
  display:
    fontFamily: "var(--font-geist-sans), sans-serif"
    fontSize: "clamp(3.3rem, 8vw, 6.1rem)"
    fontWeight: 590
    lineHeight: 1.01
    letterSpacing: "-0.06em"
  gallery-headline:
    fontFamily: "var(--font-geist-sans), sans-serif"
    fontSize: "clamp(2.6rem, 5vw, 4rem)"
    fontWeight: 550
    lineHeight: 1.06
    letterSpacing: "-0.055em"
  section-headline:
    fontFamily: "var(--font-geist-sans), sans-serif"
    fontSize: "clamp(2.5rem, 4.8vw, 4.5rem)"
    fontWeight: 550
    lineHeight: 1.06
    letterSpacing: "-0.04em"
  landing-body:
    fontFamily: "var(--font-geist-sans), sans-serif"
    fontSize: "16px"
    lineHeight: 1.7
  studio-body:
    fontFamily: "var(--font-geist-sans), sans-serif"
    fontSize: "15px"
    lineHeight: 1.5
rounded:
  gallery-frame: "14px"
  action: "100px"
  field: "9px"
  studio-control: "10px"
  poster: "14px"
components:
  landing-primary:
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.raised}"
    rounded: "{rounded.action}"
    padding: "13px 21px"
  studio-primary:
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.raised}"
    rounded: "{rounded.studio-control}"
    padding: "9px 13px"
  studio-input:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "11px 12px"
---

# Design System: Flought

## Overview

**Creative North Star: “A clear stage for the many things you make.”**

Porcelain, deep ink and cobalt frame expressive creator pages. Generous typography introduces Flought in a clear product-led hero, then leads into eighteen authored templates and a guided view of choosing, personalizing and publishing. Eight curated choices introduce the collection; profession, visual-style and search filters help visitors explore the full set. Native scrolling carries the sequence.

Three launch audiences are tested side by side: influencers, musicians and DJs, and visual makers. Each has its own landing page at `/for/<slug>`, waitlist tag and templates (owner decisions of 24 October 2026, `docs/DECISIONS_2026-10-24.md`). Influencer templates join the first wave. The public address is `flought.com/{handle}`.

This system governs Flought marketing and application chrome. Creator pages keep their own saved colors, fonts and effects; the brand palette is a starting preset, not a migration of existing profiles.

**Key Characteristics:**

- Large, closely tracked Geist headings; quieter, readable supporting copy.
- Pale stone and thin rules organize working surfaces.
- Cobalt identifies primary actions, links and selection; primary-action text stays white.
- Actual-render template previews and original local demonstration imagery show the product's layouts.

## Colors

The frontmatter records the shared palette from `src/styles/globals.css`. Porcelain is the page canvas, raised white holds fields and panels, and pale stone separates secondary surfaces. Ink serves headings and primary text; muted and tertiary ink serve explanations and metadata. Cobalt marks actions and selection. The stronger line is for clearer boundaries and hover states.

The global keyboard outline uses the darker focus-ring color; the gallery, Studio and importer also have explicit local focus treatments. Preserve those visible states when extending components.

**The Theme Boundary Rule.** Brand colors apply to Flought chrome. A creator preview or published page renders its own theme, including dark themes.

Creator themes remain distinct from Flought's chrome. Sound is intentionally dark. Light, dark and photographic creator themes provide the gallery's visual variety; restrained neutral frames keep the pages themselves prominent.

## Typography

Geist is the shared display and UI family, loaded through Next's font setup. Creator font choices remain Geist, Inter, Outfit, Space Grotesk, Playfair Display, DM Serif Display, Crimson Pro and JetBrains Mono. Pair expressive headings with readable body text; use monospace selectively, such as Index's resource directory. New presentation body text generally starts at 15px, with smaller metadata kept secondary. No font family was added for the redesign.

**Approved on 24 October 2026, not yet implemented.** Instrument Serif is the approved accent face. Three creator fonts are added: Instrument Serif, Fraunces and Big Shoulders. Until they ship, the paragraph above describes the implemented system.

Use the frontmatter's roles as reference points, not a new modular scale. The landing display reaches its largest size on wide screens; below 360px it becomes `3rem`. Supporting landing copy generally uses `15–17px` with `1.6–1.8` line height and short measures around `35–37ch`. Gallery detail headings use `28–38px`; Studio section titles use `20px`, weight `600`, with `1.3` line height. Small captions and metadata recede from the main reading hierarchy.

## Layout

The main landing container is capped at `1240px`, with `20px` side gutters, `32px` from 600px, `50px` from 1100px and `18px` below 360px. Opening copy, the creation demonstration and customization become two columns at 760px. The hero composes three finished actual-render previews—Frame, Persona and Sound—with restrained overlap, depth and ambient color. Sections use generous vertical space rather than card grids for every idea.

The gallery at `#templates` uses larger actual-render image cards: one column on mobile, two from 600px and three from 1024px. Eight featured templates appear initially; Browse all reveals eighteen. Search/filter results use the complete catalog. A shared selected-template URL reveals its card even when it is outside the featured set. The older `#examples` anchor remains valid. One complete illustrative preview loads on demand in a native modal dialog, with an accessible scroll region, Escape dismissal and opener focus restoration. Its semantic page content remains available to assistive technology while visitor controls stay inactive.

Landing navigation is a sticky, inset white capsule with a `64px` bar, a thin border and a quiet shadow. The mobile disclosure becomes desktop links at 900px. Opening it focuses the first link; Escape returns focus to the toggle. Links, outside interaction and switching to desktop close it. Footer links wrap before becoming a horizontal footer at 900px.

Studio uses a mobile Edit/Preview switch and a sticky toolbar. Fields become two columns at 430px; the toolbar expands at 760px. From 1024px, the editor and one framed, sticky preview sit side by side. Below that, the same preview fills the available width and each view retains its scroll position. Below 360px, Save draft becomes an accessible 44px icon button. At 320px and 375px, Save and Publish share a row beside the status.

## Elevation & Depth

App surfaces rely on tonal separation and thin borders. Shadows primarily belong to the floating hero previews, Studio capture frame, importer form and mobile Studio switch. Pale ambient color supports the hero collection. Slight rotation and overlap give the page previews depth without obscuring their content.

Desktop hero motion starts at 1024px with no reduced-motion preference: one `550ms` CSS entrance using `cubic-bezier(.16,1,.3,1)`, with `40ms` and `80ms` offsets for the second and third previews. Gallery selection, button feedback and capture changes use approximately `180–200ms` transitions. The Choose / Personalize / Publish demonstration advances only through its labeled controls. No scene pins the document, loops decoratively or replaces native scrolling; essential copy and actions are available immediately.

**Approved motion rules (24 October 2026, not yet implemented).** A template's signature interaction may autoplay once it is in view, and it must offer a Pause control. Ambient motion stops within 5 seconds or shows a Pause control. No scene pins the document or hijacks scrolling. These rules extend the paragraph above and do not relax reduced-motion handling.

Mobile retains static compositions in normal page flow. Reduced motion suppresses these scene animations, transitions and hover translation; the gallery also disables its local animation and smooth scrolling. Interactive states remain visible without movement.

## Shapes

Landing actions, navigation and gallery preview labels use pill shapes. Studio controls and text fields retain restrained corners; gallery frames use a 14px radius. Avatar and theme swatches are circular. Creator-selected button and avatar shapes remain independent of chrome.

## Components

- **Primary actions:** cobalt with white text, a clear icon and a readable label. Landing actions are at least `50px` high; shared navigation and most Studio controls are at least `44px`. Landing hover lifts by `2px`; reduced motion removes the lift.
- **Templates:** Canvas, Persona, Journal, Frame, Sound, Motion, Corner, Practice, Market, Relay, Gather, Learn, Index, Press, Table, Club, Resume and Launch are purposeful starting points across the existing Bento, Editorial, Sonic and Local renderers. Composition, typography, header treatment and setup fields define each template. Color variations belong within customization. Preview identities and content are illustrative.
- **Presentations:** optional `ThemeConfig.presentation` selects shared header, card and type treatment; `contentLayout` still controls placement and reading order. Missing or unrecognized values retain legacy rendering, regardless of a saved template ID. New template drafts and explicit template application opt in. Saved older themes show Previous design and an explicit way to try the update.
- **Creation:** Your details then Essentials for this template creates a private draft from permitted user values. Optional details stay collapsed; Finish later saves incomplete blocks as inactive. Supported media URLs derive existing embed configuration; unsupported providers remain ordinary links. Example names, prices, dates, addresses, destinations and media identifiers never enter a starter. Blank-page and Linktree-import paths remain available.
- **Importer:** a white bordered form with cobalt submit action, explicit progress/error text and a pale green success surface. The landing reserves space while loading it and provides an explicit activation button. Query-string handle prefills remain supported.
- **Studio:** white fields and controls on warm white, fine separators, cobalt primary actions and outlined selected choices. Pale green notices, pale amber warnings and pale red errors include readable text. Loading, empty and save-error states share the light chrome. Keep generic button styling low in specificity so it cannot override primary or selected states or leak into profile previews.
- **Appearance:** Templates, Quick style and More options retain the Content/Appearance/Settings navigation. Quick style shows Colors, Fonts, Layout and Buttons, with one chooser open at a time. Three coordinated palettes change color fields only; three font pairings change fonts only. Detailed header/background/type/social/spacing/motion controls remain collapsed. Contrast feedback stays visible.
- **Preview editing:** labeled keyboard buttons for name, bio, avatar, cover, socials and blocks open the matching disclosure and focus its field. Select to edit makes visitor content inert and media static; Test links is an explicit separate mode. Missing blocks return focus to Content with a notice.
- **Trial and undo:** trying a template renders the latest content in the main preview. Apply, Cancel and Show current design remain available while content editing continues. Apply creates one atomic appearance history step; Cancel preserves content edits. Other appearance changes, Save and Publish require resolving the trial. Undo retains five meaningful layout/theme snapshots; continuous slider or color edits count as one step. Reload or profile/account/recovery changes clear in-session trial/history state.
- **Content and covers:** Stack, Grid, Editorial, Directory and Agenda preserve content order and keep unsuitable grid blocks full-width. Missing `contentLayout` retains legacy rendering. A solitary eligible grid item spans the row. Missing card imagery produces a compact text treatment. `coverImageUrl` separates the cover from the page background: missing uses legacy fallback, while an empty value explicitly clears it through validation, save/reload, restyling and undo. Opt-in presentations avoid enlarging an avatar-only fallback into a hero; legacy fallback remains intact. Styling never replaces uploaded imagery through an unrelated color/font choice.
- **New-profile defaults:** Flought Light is the named `flought-light` preset. New blank profiles clone it: solid warm white, Geist, rounded white links, classic header, centered layout, comfortable spacing, circular avatar and minimal socials. Entire-theme reset returns to this preset and clears presentation; legacy whole-theme presets also clear presentation. Section reset preserves presentation. Saved creator themes are preserved.

## Creator presentation families

These families reuse shared rendering and existing block semantics. Each template supplies its own type pairing, coordinated colors, spacing and demonstration content.

| Family | Templates | Direction |
| --- | --- | --- |
| Portrait | Persona | Warm editorial portrait, expressive heading and prominent destination |
| Portfolio | Canvas, Frame | Graphic project tiles for Canvas; large photographs and restrained captions for Frame |
| Publication | Journal, Learn, Index, Press | Literary reading, course hierarchy, compact resources or editorial media kit |
| Media | Sound, Motion, Relay | Release artwork, cinematic stills or latest-episode listening destinations |
| Hospitality | Corner, Table | Welcome, place and opening hours; food, menu prices and reservations |
| Commerce | Market, Launch | Product merchandising or a focused product introduction and primary action |
| Poster | Gather, Club | Event hierarchy and RSVP details or community imagery and membership |
| Professional | Practice, Resume | Services and enquiries or experience and selected work |

## Imagery and delivery evidence

Demonstrations use original generated fictional portraits, products, places, artwork and film stills. Avatar, cover/background and per-block images have separate roles. Local WebP assets have fixed dimensions; lower-page images load lazily. Native SVG marks and HTML interface text stay separate from photographs. Neither demonstration images nor example destinations, prices, dates or identities enter user starters or existing-page restyles.

The controllable Studio demonstration uses three real captures, and all eighteen actual-render thumbnails have been refreshed. Independent AI-assisted review accepted all 54 finished, minimal and different-creator captures after the consolidated grid and hospitality corrections. Studio trial comparison, content editing, Cancel, Apply and undo were exercised. A scripted first run saved a useful private draft in 47.063 seconds without publishing it; this is automation evidence rather than a human usability study.

Final verification passed: 413/413 tests with none skipped, clean typecheck/lint and a production build generating 47 pages. Homepage JavaScript measures 203,993 gzip bytes against the 209,647-byte cap, leaving 5,654 bytes. Physical-device, screen-reader, human usability and operating-system reduced-motion checks remain unverified. Acceptance is limited to the recorded captures and scripted checks, not every possible creator input. See [the delivery record](docs/PREMIUM_VISUAL_DELIVERY_2026-10-23.md), [independent review](docs/PREMIUM_VISUAL_REVIEW_2026-10-23.md) and [capture provenance](docs/PREMIUM_CAPTURE_ASSETS_2026-10-23.json).

## Do's and Don'ts

- Do make the product examples the visual subject and keep essential actions available before motion.
- Do preserve native scrolling, keyboard focus and static reduced-motion alternatives.
- Do identify sample identities, inactive preview interactions and publication illustrations.
- Do edit shared CSS in `src/styles/globals.css`; `src/app/globals.css` is generated.
- Don't apply global brand styles inside saved creator previews or published pages.
- Don't turn sample names, photographs or illustrative UI into customer claims, testimonials or measured performance proof.
- Don't add pinned scenes, perpetual animation or new typefaces as incidental polish. The typefaces and motion rules approved on 24 October 2026 are deliberate, listed exceptions.

Updated from implemented source and recorded visual review on 23 October 2026. Exact generated-image prompts and source/output records are in [raster provenance](docs/PREMIUM_GENERATED_ASSETS_2026-10-22.json) and [native-mark provenance](docs/PREMIUM_NATIVE_MARKS_2026-10-23.json). See [the delivery record](docs/PREMIUM_VISUAL_DELIVERY_2026-10-23.md) for final verification status and limitations. [Earlier photo provenance](docs/LIGHT_BRAND_ASSETS_2026-10-19.md) remains historical context.
