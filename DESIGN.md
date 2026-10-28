---
name: Flought
description: A light-first creator studio for personal pages. Flought chrome is porcelain, ink and cobalt; every other colour comes from the creator's page.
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
  section-headline:
    fontFamily: "var(--font-geist-sans), sans-serif"
    fontSize: "clamp(2.6rem, 5vw, 4rem)"
    fontWeight: 550
    lineHeight: 1.06
    letterSpacing: "-0.055em"
  landing-body:
    fontFamily: "var(--font-geist-sans), sans-serif"
    fontSize: "16px"
    lineHeight: 1.7
  studio-body:
    fontFamily: "var(--font-geist-sans), sans-serif"
    fontSize: "15px"
    lineHeight: 1.5
rounded:
  action: "100px"
  studio-control: "10px"
components:
  landing-primary:
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.raised}"
    rounded: "{rounded.action}"
    padding: "14px 21px"
  studio-primary:
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.raised}"
    rounded: "{rounded.studio-control}"
    padding: "9px 13px"
---

# Design System: Flought

Status as of 25 October 2026. Each item is marked **Shipped** (in `main`) or **Approved, not built** (owner decision, no code yet). Values below were checked against `src/styles/globals.css`, `src/lib/brandTheme.ts`, `src/lib/themeCatalog.ts`, `src/components/landing/*.css`, `src/lib/templates/*` and `src/components/studio/*.css`. Decisions: `docs/DECISIONS_2026-10-24.md` (item 6), `docs/MASTER_PLAN_2026-10-24.md` §3.4, §6, §9; template record: `docs/original-templates-2026-10-24/`.

## Overview

**North Star: "A clear stage for the many things you make."** Flought is a link-in-bio and personal-page studio for creators. The product is the creator's page; Flought's own surfaces stay quiet (porcelain, ink, cobalt, Geist) so the pages carry the colour, photography and type.

- **Audiences, tested side by side:** influencers, musicians and DJs, visual makers. Each has `/for/<slug>` (`influencers`, `musicians`, `visual-makers`), its own waitlist tag and templates. Public address: `flought.com/{handle}`.
- **Plans:** Pro monthly $6, Pro annual $48, first 100 annual customers $36 for as long as they stay subscribed; 14-day trial, no card; no permanent free plan. After the trial the page stays live with the "Made with Flought" badge; export always works. Prices come from `src/lib/pricing/catalog.ts`, never hard-coded in copy.
- **Scope:** this system governs Flought marketing and app chrome. Creator pages keep their own saved themes (**Theme Boundary Rule**). Brand chrome never replaces an existing saved theme.

## Colour

Flought chrome uses the frontmatter palette, from `:root` in `src/styles/globals.css`. Porcelain is the canvas, raised white holds fields and panels, stone separates secondary surfaces. Cobalt marks primary actions, links and selection; primary-action text is white. Landing scope has its own near-identical muted and line values (`--landing-muted #5E636C`, `--landing-line #DFE1E7`).

**Flought Light** (`FLOUGHT_LIGHT_THEME`, preset id `flought-light`) is the default for new blank profiles and for explicit whole-theme reset: solid `#FCFCF9`, accent `#3155E7`, title `#171B24`, bio `#596173`, white `rounded` fill buttons with `#171B24` text and `#DEE2EB` border, Geist, classic header, centred, comfortable density, circular avatar, minimal socials. Whole-theme reset also clears `presentation` and `composition`. Gallery themes pass through `validateTheme`.

Template palettes are creator-page colour, not brand colour. Examples as shipped: Frame `#121514` with silver `#D4CEBF`; Sound `#111313` with lime `#D7F34B`; Journal `#F8F5EC` with wine `#8B3338`; Table `#431D27` with ochre `#EDC878`; Persona `#F5F1E8` with rust `#8A3F2D`; Market `#F7F3E9` with vermilion `#A83C24`; Gather `#E9E7DC` with ink-teal `#173A38`; Resume `#F3F1E9` with brass `#79602F`.

Avoid in Flought's own brand and landing: purple-pink AI glow, orbs, ribbons, pastel mesh, tilted phone fans. Creator pages may choose the Mesh background option, which ships only curated, muted palettes (earthy and photographic, never neon or purple-pink); that colour belongs to the creator's page, not to Flought chrome.

## Typography

- **Chrome:** Geist (sans) and Geist Mono via `next/font`, variables `--font-geist-sans`, `--font-geist-mono`. Landing display `clamp(3.3rem, 8vw, 6.1rem)`, weight 590, tracking `-0.06em`; below 360px it becomes `3rem`. Section headlines `clamp(2.6rem, 5vw, 4rem)`, weight 550, `-0.055em`. Landing body 16px (some supporting copy 15-17px). Studio body 15px; Studio section titles 20px.
- **Creator fonts (Shipped, 11):** Geist, Inter, Outfit, Space Grotesk, Playfair Display, DM Serif Display, Crimson Pro, JetBrains Mono, plus **Instrument Serif** (400 normal/italic), **Fraunces** and **Big Shoulders** (600/700), added 24 Oct 2026. The three new families are loaded only when a theme uses them (`additionalCreatorFontVariables`) and add no files to the homepage; keep it that way.
- **Instrument Serif Italic accent on the landing (Approved, not built):** 1-3 words per headline. The current hero headline ("All the things you are. One place.") does not use it.
- Template pairings (title / body): Frame DM Serif / Inter; Sound Big Shoulders / Inter; Journal Instrument Serif / Crimson Pro; Table Fraunces / Crimson Pro; Persona Instrument Serif / Outfit; Market Space Grotesk / Inter; Gather Big Shoulders / Inter; Resume Fraunces / Inter.
- Generated tracking is tight on display sizes only. Use mono sparingly (Index resource directory).

## Layout

- Landing container max `1240px`; side gutters `20px` (18px below 360px), `32px` from 600px, `50px` from 1100px. Sticky white capsule nav, `64px` bar; desktop links from 900px.
- Template gallery at `#templates`: one column, two from 600px, three from 1024px; eight featured (Canvas, Persona, Journal, Frame, Sound, Motion, Corner, Practice), Browse all reveals eighteen; profession, style and search filters use the full catalog. `#examples` stays valid. One full preview loads on demand in a native modal dialog (Escape closes, focus returns to the opener). Preview links and forms are inactive and labelled as example.
- Studio: mobile Edit/Preview switch with a sticky toolbar; fields two columns from 430px; editor plus sticky preview from 1024px. **Toolbar check: after any layout change, verify at 320px and 375px.** Below 400px the toolbar becomes a two-row grid with the status chip and Save/Publish sharing the second row; Save draft is a 44px icon button below 360px. No horizontal overflow at 320/375/1024/1440px.
- Keep generic Studio button selectors low in specificity (the preview exclusion lives inside `:where(...)`), or they override primary and selected states.
- Studio Appearance (`styles-panel.css`): group summary rows are 60px with a name, a current-value preview, a setting count and a chevron; one group open at a time. Structural selectors use `:where(...)`; buttons that must beat the generic Studio button rule carry `.studio-shell`. The readability panel is `position:sticky;bottom:12px` from 1024px (the window scrolls; no ancestor clips it) and an ordinary block below.

## Motion

- **Shipped:** desktop hero entrance from 1024px, one `550ms` pass with `cubic-bezier(.16,1,.3,1)` and `40ms`/`80ms` offsets; transitions around `180-200ms`; landing buttons lift `2px` on hover. No pinned scenes, no looping decoration, native scrolling. `prefers-reduced-motion: reduce` collapses animation and transition durations and disables smooth scroll; static equivalents remain complete.
- **Approved 24 Oct 2026, not built:** a template's signature interaction may autoplay once in view and must offer a **Pause** control; ambient motion stops within 5 seconds or shows Pause; no pinned or scroll-jacked scenes; animate only `transform`, `opacity`, `clip-path`; the LCP element is never faded from 0. Rationale: WCAG 2.2.2. Continuous effects are expressive-level only with a Pause control (master plan §3.4).

## Shape, elevation, components

- Landing actions, nav and preview labels are pills (`100px`); landing buttons are at least `52px` high. Studio controls `10px`, minimum `44px` target. Creator button and avatar shapes are independent of chrome.
- Separation is tonal plus thin `#DEE2EB` rules. Shadows belong to hero previews, Studio capture frame, importer form and the mobile switch.
- Primary: cobalt, white text, clear label. Notices use pale green / amber / red with readable text. Preview editing uses labelled keyboard buttons; Select to edit makes content inert, Test links is separate.
- Template trial: Apply, Cancel and Show current design stay available; Apply is one undo step; undo keeps five snapshots; content edits survive Cancel and undo.
- Optional theme semantics are load-bearing: absent `contentLayout` is legacy rendering; absent `coverImageUrl` uses the legacy fallback while `''` explicitly clears; absent `composition` is legacy. Frozen legacy goldens are never regenerated.

## Templates

Eighteen templates, ids stable: Canvas, Persona, Journal, Frame, Sound, Motion, Corner, Practice, Market, Relay, Gather, Learn, Index, Press, Table, Club, Resume, Launch. Eight presentation families: Portrait (Persona), Portfolio (Canvas, Frame), Publication (Journal, Learn, Index, Press), Media (Sound, Motion, Relay), Hospitality (Corner, Table), Commerce (Market, Launch), Poster (Gather, Club), Professional (Practice, Resume).

**Eight original compositions (Shipped; opt-in `ThemeConfig.composition`, `src/lib/templates/composition.ts`):**

| Composition | Direction |
| --- | --- |
| `frame:v2` | Dark photographic folio, large images, external captions; image-free: numbered title/caption list |
| `sound:v2` | Artist typography, square release sleeve, compact listening and show rows; image-free: typographic sleeve |
| `journal:v2` | Masthead, rules, leading essay, numbered reading list; fully typographic |
| `table:v2` | Evening menu, prominent reservation, aligned real prices, hours and address |
| `persona:v2` | Editorial portrait and one featured story, then compact destinations |
| `market:v2` | Small-edition shop; contained product images on a mat, external captions and prices; image-free products become text tiles |
| `gather:v2` | Cultural poster, condensed event identity, date rail, RSVP, supplied agenda |
| `resume:v2` | Personal dossier, numbered entries, selected work |

This checkout registers eleven explicit v2 compositions, including Canvas, Motion and Press. Other template designs use their authored presentation families. These are separate concepts: a presentation family is not an engine composition revision. Existing saved pages never upgrade automatically. Historical stage captures and bundle figures below must not be read as current layout/product acceptance; use the current execution record.

Every template needs reviewed finished, minimal (one useful item) and different-creator long-content states at 375 and 1440px (320/430/768/1024 for edge cases). More templates or passing functional tests do not equal visual acceptance. Starters accept only the selected template's declared user fields.

## Imagery and photography

- Photography does the work; the landing is "a gallery of lit objects, not a brochure". Use purpose-matched images with distinct roles for avatar, cover and per-block images; never reuse one image throughout a page.
- Demonstration imagery is original AI-generated fiction (Codex `image_gen`), shown with **visible disclosure** (decision 5; the exact wording and placement of the disclosure are not yet specified). Never claim exclusivity. Replace with real creators' pages, used with permission, as soon as partners consent.
- Cull checklist: anatomy, no text or signage, plausible instruments and objects, architecture, plastic "AI look", grade consistency across a set, legible crop at 320px and 375px, no likeness of a real person. The owner's eye decides; AI review only pre-screens.
- Native SVG marks and HTML text stay separate from photographs. Example names, destinations, prices, dates, addresses and media ids never enter starters or restyles. Local WebP with fixed dimensions; lower-page images lazy-load. Engine images check `complete` and `naturalWidth` in a URL-bound ref as well as `onError`.

## Tone and honesty

Plain, specific, calm. Say what the product does and what it costs; no hype, countdowns, scarcity or pressure.

- No fabricated facts, urgency, testimonials, logos, user counts, speed numbers or availability badges. Counts appear only when real and dated.
- Sample identities and content are labelled "example"; inactive preview interactions are stated.
- Do not promise unbuilt features: the 7-day renewal reminder email and two-click cancel screen do not exist yet. The 30-day refund and 90-day shutdown notice are commitments, not code.
- The early-customer price is shown with the real remaining count when available; never invent one.

## Accessibility minimums

WCAG 2.2 AA. Visible keyboard focus everywhere (global `:focus-visible` is a `2px` outline in `#2342C5`, offset `3px`; keep local focus treatments). Targets at least `44px` (landing buttons `52px`). Template body text 15-16px or larger; form controls 16px to avoid iOS zoom; 12px is the planned minimum for any text (master plan §6.7), though some Studio metadata is still smaller. Contrast feedback stays visible in the Studio. Reduced motion gets complete static scenes. Native scrolling, labelled controls, focus restoration for dialogs, accessible names on icon buttons. Not yet verified: physical devices, real screen readers, human usability, OS-level reduced-motion emulation.

## Do and don't

- Do edit `src/styles/globals.css`; `src/app/globals.css` is generated. Do keep public rendering and metadata on shared published records, never browser drafts.
- Do keep new engine CSS scoped to `data-engine="2"` so legacy pages are untouched.
- Don't apply brand styles inside creator previews or published pages.
- Don't turn sample content into customer claims, and don't add pinned scenes, perpetual animation or typefaces as incidental polish.
- Don't add landing-bundle weight casually: homepage JS cap is 209,647 gzip bytes (205,497 at Stage 3).

## Custom sections and products

Custom is an explicit, independent layout mode. It retains the saved template/composition and uses the creator's colors, typography, background, header and buttons. Its renderer is scoped to `data-custom="1"`; the existing legacy CSS and frozen rendered hashes remain unchanged. Turning it off retains every section and block assignment.

Sections use List, Grid or native Carousel, with one to four desktop columns and one or two mobile columns determined by the preview container. The shell is capped at 760px. Headings, forms, players, hours and social strips occupy full rows. A solitary card occupies a full row; stored grid spans remain intact when the section changes arrangement or column count. Section names are editor-only; visible headings remain ordinary content blocks.

Content groups section settings inline, with essentials first and a collapsed detailed set. Deleting a section moves its blocks into a neighbor. Duplicating refuses the entire operation at the section/block limit. Pointer, keyboard and explicit Move to section actions share the same structural mutation. Focus follows moved content; empty section headers remain usable destinations.

Products are existing link/card blocks with explicit metadata. The image, gallery choices and destination have separate interaction roles. Gallery choices are at least 44px and wrap at narrow widths. Editing makes visitor navigation inert. Sold-out items retain their information without a destination action; missing imagery has no empty image placeholder. Affiliate and sponsored labels remain visible independently of optional price, image or availability validity.

Section inverse surfaces adapt transparent-card ink without changing the stored theme; filled cards retain their selected button colors. Carousel controls retain readable ink against their own surface. Carousels use native overflow and scroll snap, no autoplay, with reduced-motion scrolling applied immediately.

Template trials use the latest content and offer Use template layout or Keep my layout when custom is enabled. Apply commits styling and layout atomically; Cancel retains content edits. A paused writer forces Keep my layout. Pending product details and uploads must be applied or discarded before structural changes or saving. Content and appearance actions share chronological undo ordering to prevent one control from partially undoing a compound action.

Product statistics are a separate Pro view using existing clicks. Show unknown values explicitly, explain current-page grouping and keep the purchase disclaimer visible. Disclosure tools are available on every plan. Legal wording remains a draft pending review, not an assertion that the implemented labels alone satisfy every jurisdiction.
