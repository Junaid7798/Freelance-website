---
name: Flought
description: A light-first design gallery for personal pages.
colors:
  warm-white: "#FAFAF6"
  ink: "#20251F"
  gold: "#E6B64A"
  gold-hover: "#DBA932"
  gold-wash: "#F8EDD0"
  raised: "#FFFFFF"
  stone: "#F0F0E9"
  line: "#DCDDD5"
  strong-line: "#A5AA9F"
  muted-ink: "#62665E"
  tertiary-ink: "#6B7066"
  focus-ring: "#71520B"
typography:
  display:
    fontFamily: "var(--font-geist-sans), sans-serif"
    fontSize: "clamp(3.5rem, 7.6vw, 6rem)"
    fontWeight: 570
    lineHeight: 0.99
    letterSpacing: "-0.04em"
  gallery-headline:
    fontFamily: "var(--font-geist-sans), sans-serif"
    fontSize: "clamp(40px, 6vw, 72px)"
    fontWeight: 500
    lineHeight: 1.02
    letterSpacing: "-0.04em"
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
  gallery-frame: "6px"
  action: "8px"
  field: "9px"
  studio-control: "10px"
  poster: "14px"
components:
  landing-primary:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.ink}"
    rounded: "{rounded.action}"
    padding: "13px 21px"
  studio-primary:
    backgroundColor: "{colors.gold}"
    textColor: "{colors.ink}"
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

**Creative North Star: “Design gallery, more cinematic.”**

Warm paper, charcoal type and a golden signature frame expressive creator pages. Generous editorial typography leads into a collection of four authored page compositions, an interactive style gallery, and a scene showing customization becoming a published address. Native scrolling carries the sequence.

This system governs Flought marketing and application chrome. Creator pages keep their own saved colors, fonts and effects; the brand palette is a starting preset, not a migration of existing profiles.

**Key Characteristics:**

- Large, closely tracked Geist headings; quieter, readable supporting copy.
- Pale stone and thin rules organize working surfaces.
- Gold identifies primary actions and selection.
- Product compositions and local photography demonstrate the actual layouts.

## Colors

The frontmatter records the shared palette from `src/styles/globals.css`. Warm white is the page canvas, raised white holds fields and panels, and pale stone separates secondary surfaces. Ink serves headings and primary text; muted and tertiary ink serve explanations and metadata. The stronger line is for clearer boundaries and hover states.

Gold supports dark text on primary actions. Gold wash supports subtle emphasis. The global keyboard outline uses the darker focus-ring color; the gallery, Studio and importer also have explicit local focus treatments. Preserve those visible states when extending components.

**The Theme Boundary Rule.** Brand colors apply to Flought chrome. A creator preview or published page renders its own theme, including dark themes.

The publishing scene has a warmer gold field. Gallery mats and hero posters use example-specific sage, sand and slate tones; these are artwork colors, not additional app themes.

## Typography

Geist is the shared display and UI family, loaded through Next's font setup. Geist Mono is available for existing technical labels. The body uses slightly tight tracking (`-0.01em`). Georgia appears inside selected illustrative posters and the gallery swatch glyph, not as the application font.

Use the frontmatter's roles as reference points, not a new modular scale. The landing display reaches its largest size on wide screens; below 360px it becomes `3rem`. Supporting landing copy generally uses `15–17px` with `1.6–1.8` line height and short measures around `35–37ch`. Gallery detail headings use `28–38px`; Studio section titles use `20px`, weight `600`, with `1.3` line height. Small captions and metadata recede from the main reading hierarchy.

## Layout

The main landing container is capped at `1240px`, with `24px` side gutters, `40px` from 760px, and `18px` below 360px. The opening copy, publishing scene and start section become two columns at 760px. The hero collection uses four posters on wide screens and two columns below 760px. Sections use generous vertical space rather than card grids for every idea.

The gallery uses a three-part composition: layout index, one selected preview, and theme/action details. At 960px and below, the index becomes a horizontal row above the remaining two columns. At 600px and below, all content follows one column. The preview scroll region is `620px` high on desktop and `520px` on mobile; it remains keyboard focusable and contains its own overscroll.

Navigation is sticky with a `72px` bar. The mobile disclosure becomes desktop links at 900px. Opening it focuses the first link; Escape returns focus to the toggle. Links, outside interaction and switching to desktop close it. Footer links wrap before becoming a horizontal footer at 900px.

Studio uses a mobile edit/preview switch and a sticky toolbar. Fields become two columns at 430px; the toolbar expands at 760px. At 1060px, the editor and sticky preview sit side by side and the mobile switch disappears. Below 360px, Save draft becomes an accessible icon button to preserve toolbar space. Keep both 320px and 375px in layout checks.

## Elevation & Depth

App surfaces rely on tonal separation and thin borders. Shadows primarily belong to the floating hero posters, settings/profile/address illustration, importer form and mobile Studio switch. The hero collection sits over a pale elliptical field. Slight rotation and overlap give the authored product scenes depth without obscuring their content.

Desktop motion starts at 1024px with no reduced-motion preference. CSS view timelines straighten the hero posters and assemble the publishing layers as they enter view. Browsers without view timelines use a one-time IntersectionObserver/Web Animations arrival (`650ms`, `70ms` stagger, `cubic-bezier(.16,1,.3,1)`). No scene pins the document or replaces native scrolling, and headings/actions remain visible before motion initializes.

Mobile retains static compositions in normal page flow. Reduced motion suppresses these scene animations, transitions and hover translation; the gallery also disables its local animation and smooth scrolling. Interactive states remain visible without movement.

## Shapes

Controls have restrained rounded corners rather than a universal pill shape. Primary landing actions use the action radius, Studio controls the studio-control radius, and text fields the field radius. Gallery frames are tighter; illustrative posters are softer. Avatar and theme swatches are circular. Creator-selected button and avatar shapes remain independent of chrome.

## Components

- **Primary actions:** gold with ink text, clear arrow icon and a readable label. Landing actions are at least `50px` high; shared navigation and most Studio controls are at least `44px`. Landing hover lifts by `2px`; reduced motion removes the lift.
- **Gallery:** Stack, Story, Player and Shop map to the existing Bento, Editorial, Sonic and Local renderers. Layout choices use `aria-pressed`; Flought Light, Midnight Pro and Cream Editorial use native radio inputs. Selected outlines and text identify choices without relying on animation. Only one full profile preview is mounted, near the viewport; its links/forms are inert and marked as illustrative.
- **Example creation:** “Use this example” creates an independent private draft matching the current layout/theme. The button shows “Creating your draft…” and disables repeat activation. Persistence errors appear as alerts; if navigation fails after saving, a visible saved-draft link supports recovery. Blank-page and Linktree-import paths remain separate entry points.
- **Importer:** a white bordered form with gold submit action, explicit progress/error text and a pale green success surface. The landing reserves space while loading it and provides an explicit activation button before it approaches the viewport. Query-string handle prefills remain supported.
- **Studio:** white fields and controls on warm white, fine separators, gold primary actions and outlined selected choices. Pale green notices, pale amber warnings and pale red errors include readable text. Loading, empty and save-error states share the light chrome. Keep generic button styling low in specificity so it cannot override primary or selected states or leak into profile previews.
- **New-profile defaults:** Flought Light is the named `flought-light` preset. New blank profiles clone it: solid warm white, Geist, rounded white links, classic header, centered layout, comfortable spacing, circular avatar and minimal socials. Entire-theme reset explicitly returns to this preset; section reset follows the current named preset, with brand defaults as its base. Saved creator themes are preserved.

## Do's and Don'ts

- Do make the product examples the visual subject and keep essential actions available before motion.
- Do preserve native scrolling, keyboard focus and static reduced-motion alternatives.
- Do identify sample identities, inactive preview interactions and publication illustrations.
- Do edit shared CSS in `src/styles/globals.css`; `src/app/globals.css` is generated.
- Don't apply global brand styles inside saved creator previews or published pages.
- Don't turn sample names, photographs or illustrative UI into customer claims, testimonials or measured performance proof.
- Don't add pinned scenes, perpetual animation or new typefaces as incidental polish.

Documented from the implemented source on 19 October 2026. Asset provenance is recorded in [the companion note](docs/LIGHT_BRAND_ASSETS_2026-10-19.md). Final visual and performance evidence belongs to the implementation verification record.
