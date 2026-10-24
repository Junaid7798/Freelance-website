# Flought design direction V2: "Lit by the work"

23 October 2026. Art-direction recommendation, replacing the rejected `DESIGN_DIRECTION_2026-10-23.md`. No code changes with this document, and it does not approve anything. Each phase in section 5 has its own owner approval gate.

**What I looked at:**

- `DESIGN.md`, `PRODUCT.md`, `AGENTS.md` and `docs/LIINKS_VISUAL_REVIEW_2026-10-22.md`.
- The rejected direction document.
- The landing components, including the `landing-v2` hero prototype (`HeroStage.tsx` and `hero-stage.css`).
- `src/lib/templates/*`, `src/lib/themeTypes.ts`, `src/lib/blockTypes.ts`, `src/components/profile/*` and `src/components/studio/*`.
- Screenshots:
  - `landing-v2/hero-persona-1440.png`, `hero-gather-1440.png` and `hero-persona-375.png`;
  - `premium-visual/all-templates-finished-contact-sheet.png`, `final-landing-desktop.jpg`, `studio-1440.jpg`, `studio-375.jpg`, `studio-choose.jpg` and `studio-personalize.jpg`.
- The fonts available in the installed `next/font/google` data: Instrument Serif, Fraunces and Big Shoulders are all present.
- A check of current browser support for scroll-driven animation. Chrome, Edge and Safari support it. Firefox still ships it behind a flag, so every scroll-driven effect below has a fallback.

---

## 0. What went wrong last time, and the stance for V2

The rejected direction tried to create distinction by removing things: flat surfaces, no images, condensed type, a proof-table chrome. The owner's verdict was right. People choose a link-in-bio page because it makes them look good, and a stark tool doesn't promise that.

V2 creates distinction by adding things: photography, colour, depth and motion, all with a stricter idea behind them.

**North Star (kept): "A clear stage for the many things you make."**
**New art-direction idea: "Lit by the work."**

- **Chrome stays Flought.** Porcelain, ink, cobalt and Geist remain, so the brand doesn't restart.
- **Colour and light always come from the creator pages themselves.** Each design world has a deep "stage" hue. Behind every page sits a light leak made from that page's own cover photograph. The landing looks vibrant and photographic, but none of its colour is decoration. It's the product glowing.
- This is the clearest way to differ from the reference sites:
  - Liinks uses pastel mesh gradients and a tilted fan of phones.
  - Linktree uses flat, loud colour blocks.
  - Flought uses a dark-to-saturated cinematic stage, one straight page lit by its own photograph, and scroll-led scenes in which the visitor's own page changes its look.

**What we keep from the earlier work:**

- From the rejected direction:
  - the live handle input that personalises the page;
  - the job-based gallery;
  - honest social proof;
  - worlds that differ in structure;
  - switching that preserves content;
  - the "paste your links" idea.
- From the `landing-v2` prototype: the bold per-world stage colour behind one straight, real page. That was the right first step.

**What the prototype still lacks:**

1. The handle field doesn't personalise anything.
2. "See it as" swaps in *another person's* page (Mika Park becomes "An Evening of Ideas"), so it doesn't demonstrate keeping your content.
3. There's no motion, depth or light. The page is a flat screenshot on a flat colour.
4. At 375px the page sits below the fold, so the payoff is invisible on the device most creators use.

---

## 1. Cinematic landing storyboard

### 1.1 Global system

#### Colour

These are brand chrome tokens. They are never applied inside creator pages.

| Token | Hex | Role |
|---|---|---|
| `--fl-porcelain` | `#FCFCF9` | Calm sections (gallery, plans, FAQ) |
| `--fl-ink` | `#171B24` | Text on porcelain; buttons on colour stages |
| `--fl-cobalt` | `#3155E7` (hover `#2342C5`) | Primary action on porcelain, links, selection, focus on light surfaces |
| `--fl-night` | `#0E1116` | Cinematic dark scenes (signature, publish) and the hero's first frame |
| `--fl-night-text` / `--fl-night-muted` | `#F4F5F8` / `#A9B0BE` | Text on night (≥8:1) |
| `--fl-hairline-dark` | `rgba(255,255,255,.14)` | Rules on night and stage |
| `--fl-glass-dark` | `rgba(255,255,255,.08)` + `backdrop-filter: blur(16px)` | Chips and inspector cards over stages |

The ten world stage hues are the vibrant part. Each one is deep and saturated, so white text passes AA everywhere. The values are estimated; verify them with the palette checker.

| World | Stage hex | White text contrast |
|---|---|---|
| Lumen | Ember `#8E3B22` | ≈7.5:1 |
| Darkroom | Carbon `#141414` (warm glow `#E7C08A`) | ≈18:1 |
| Sleeve | Indigo `#26206B` | ≈13:1 |
| Masthead | Oxblood `#6E2219` | ≈11:1 |
| Billboard | Signal `#C23A15` | ≈5.4:1 |
| Shelf | Tobacco `#5A3A1E` | ≈10:1 |
| Table | Olive `#3E4A2C` | ≈10:1 |
| Mosaic | Flought cobalt `#2342C5` | ≈7.6:1 |
| Broadcast | Plum `#4A1F5C` | ≈12:1 |
| Ledger | Pine `#1F4A3D` | ≈10:1 |

**Stage recipe.** It's the same everywhere, which makes it recognisably Flought. Four layers, from the bottom up:

1. **Base.** `var(--stage)`.
2. **Key light.** `radial-gradient(60% 50% at 72% 30%, color-mix(in oklch, var(--stage), white 18%), transparent 70%)`. This is a single directional light, not a mesh.
3. **Light leak.** The page's own cover, pre-baked at build time as a 48×48 WebP of about 1 KB. It is upscaled with `image-rendering: auto`, so downscaling stands in for blur and no runtime `filter` is needed. Settings: `opacity .45`, `mix-blend-mode: soft-light`, positioned behind the page.
4. **Grain.** A 3% inline SVG `feTurbulence` grain tile of 2 KB, which keeps large colour fields photographic rather than flat.

**Rules:**

- Stage text is white.
- The stage CTA is a white fill with ink text. Cobalt CTAs appear only on porcelain.
- Never use pastel mesh gradients, purple-pink "AI glow", or more than one key light.

#### Type

Geist stays the brand face. One accent face is added.

| Role | Face / settings | 1440 | 375 | 320 |
|---|---|---|---|---|
| Display XL (hero, closing) | Geist 640, lh .95, tracking −.055em, `text-wrap: balance` | `clamp(3rem, 7.4vw, 7rem)`, about 106px | 46px | 40px |
| Display accent | **Instrument Serif Italic 400**, the same size, tracking −.02em, for 1–3 words per headline only ("…looks like you *meant it*.") | — | — | — |
| Scene title | Geist 620, lh 1.0, −.045em | `clamp(2.5rem, 5vw, 4.75rem)`, 72px | 36px | 32px |
| World name (signature scene) | Instrument Serif Italic | 88px | 30px | 28px |
| H3 / card title | Geist 600, −.02em | 24/30 | 20/26 | 20/26 |
| Lead | Geist 400 | 20/32, max 38ch | 17/27 | 16/25 |
| Body | Geist 400 | 16/26 | 16/26 | 15/24 |
| Label / kicker | Geist 600, uppercase, tracking .09em | 12/16 | 12/16 | 11/16 |
| Caption / sample tag | Geist 500 | 13/18, 70% opacity on stage | 12/17 | 12/17 |

Instrument Serif is also offered as a creator font (section 2). It loads through `next/font/google` with `preload: false` and `display: swap`. That's roughly 20–25 KB of woff2, and it adds no JS. It's the only new face in the chrome.

#### Motion language

The current rule "No scene pins the document" is revised, pending owner approval in Phase 0:

| Token | Value | Use |
|---|---|---|
| `--ease-out-expo` | `cubic-bezier(.16,1,.3,1)` | Entrances, rises |
| `--ease-morph` | `cubic-bezier(.2,.8,.2,1)` | View-transition morphs, chips flying into a page |
| `--ease-io` | `cubic-bezier(.65,0,.35,1)` | Scrubbed camera moves |
| Durations | 120 (state), 240 (fade), 520 (morph), 700–1000 (entrance), 1600 (photo settle) ms | — |

The rules:

1. Animate only `transform`, `opacity` and `clip-path`. Never animate `filter`, layout or `background-position` on large areas.
2. Sticky (pinned) scenes are allowed: at most 2 on the page, each 450vh or less. They **never** intercept wheel or touch input or change scroll speed. Each starts with a visually hidden "Skip to next section" link.
3. Motion with no end is forbidden on the landing. Anything that loops stops within 5 seconds or has a visible pause control (WCAG 2.2.2).
4. The LCP element (the hero H1 and the hero page) is never animated from `opacity: 0`. It rises with `translate` and `clip-path` only, so LCP isn't delayed.
5. `@media (prefers-reduced-motion: reduce)` gives every scene a static, complete alternative. These are specified per scene below.
6. **Scroll-driven:**
   - Use CSS `animation-timeline: view()` / `scroll()` inside `@supports (animation-timeline: view())`.
   - The fallback is an IntersectionObserver that adds `.is-in` and runs a one-time CSS transition. Scrubbed effects (parallax, camera moves) fall back to static.
7. **Morphs:**
   - Use same-document `document.startViewTransition()` with `view-transition-name`s.
   - Where it isn't supported, fall back to a 240ms crossfade.

#### Budget architecture

This is the hard constraint.

- **Initial homepage JS** must stay at 209,647 gzip bytes or less.
  - The last measured value is 203,993. Re-measure on `landing-v2` first, because `HeroStage` is a new client island.
  - New initial JS allowed:
    - **hero island 2.8 KB or less**: handle input, world chips, DOM text personalisation and pointer tilt;
    - **scene loader 0.8 KB or less**: one IntersectionObserver with `rootMargin: 100% 0px` that calls `import()` for a scene's island as it approaches.
- **Recover headroom.** `StyleGallery` and `PublishingStory` are currently `'use client'` in the initial bundle. Convert both into server components with small islands. Target at least 6 KB recovered. Measure before and after.
- **Deferred JS** (outside the cap, but reported in every measurement): 95 KB gzip or less in total, and 30 KB or less per scene chunk. The renderer chunk (about 14.3 KB, measured earlier) is shared by scenes 2, 4, 5 and 9.
- **The hero page renders real HTML with zero JS.**
  - Add a server-safe `ProfileStaticFace` that reuses `ProfileHeader` and `LinkCard`. Neither is `'use client'`.
  - Add a pure `profilePageStyle(theme)` / `profilePageClassName(theme)` extracted from `ProfilePage.tsx`, so the markup and CSS are the renderer's own. That avoids the pixel-jump risk of swapping an image for a render.
  - The hero island only rewrites `[data-hero-name]` / `[data-hero-handle]` / the monogram text in place.
- **Images:**
  - The first viewport is 350 KB or less in total, and the hero cover is 90 KB or less (AVIF with a WebP fallback).
  - The whole landing is 3.5 MB or less, lazy below the fold.
  - At most one video, in the publish scene: 1.5 MB or less, lazy, with a poster, and never under `Save-Data` or reduced motion.
- **Targets** for a mid-tier Android on 4G: LCP ≤2.0s, CLS ≤0.02, INP ≤150ms.

**Shared visitor state.** The typed handle and name, the last world viewed and any pasted links live in a module-level store, mirrored to `sessionStorage` under the key `flought.landing`. Every read and write is wrapped in try/catch, and the page still works without it. Nothing is sent anywhere. Studio handoff:

- Handle, name and template go in the query string, which carries declared user fields only.
- Pasted links go through `profileDraftStorage`, as AGENTS.md requires.

### 1.2 Navigation

| | Behaviour |
|---|---|
| Top of page | The bar is transparent over the stage: white wordmark and links, a white "Start free" pill and an ink-on-white "Sign in" text link |
| After 80px of scroll | The existing inset capsule becomes porcelain glass: `rgba(252,252,249,.82)` with a 16px blur and ink text. Implemented with `animation-timeline: scroll()` over a 0–80px range; the fallback is a sentinel IntersectionObserver that toggles `.is-scrolled` |
| Links | Templates · How it works · Plans · Sign in · **Start free**. The existing disclosure and focus behaviour stays |

### 1.3 The scenes

#### Hero: "Your name, lit"

**Conversion job:** the visitor makes a small commitment (typing) and instantly owns something real. The CTA becomes personal.

**1440 layout:**

- **Section.** Full-bleed stage, height `min(100svh, 920px)`, inside a 1240px container on a 12-column grid.
- **Columns 1–7, top to bottom:**
  - Kicker: "Link in bio, designed."
  - **H1**: "A link in bio that looks like you *meant it*." The italic is Instrument Serif. Max 11ch, about 106px.
  - Lede, 20px: "Pick a look, add your links, publish when it's right. Free to start."
  - **Address form**, 560px wide:
    - The field is 64px tall with an 18px radius and a white fill.
    - The prefix `flought.com/` is set in `#6B7080`. The domain comes from config (see Q1).
    - The button is 64px: "Start free". After typing it becomes "Start flought.com/ana →".
  - World chips: "See it as" plus six glass pills, 44px tall: Persona · Frame · Sound · Gather · Table · Canvas.
- **Columns 8–12:**
  - **One straight page**, 390×720 visible, 32px radius.
    - Shadow: `0 50px 120px rgba(0,0,0,.45)`, with a 1px inner rim at `rgba(255,255,255,.18)`.
    - The bottom 80px fade into the stage through `mask-image`, so the page visibly continues.
    - The light leak sits behind it.
  - Caption, 13px: "**Persona** · illustrative page · showing your name".
  - The top 40px of scene 2's title peeks above the fold.

**375 layout.** The payoff is above the fold, which fixes the prototype.

1. Nav, 64px.
2. H1 at 46px over three lines.
3. **The page**, at an 84vw container width (315px). It renders natively, not scaled, through container queries. It is clipped to a 300px-tall window showing the cover, the name and the start of the first card, with a fade mask.
4. Address field, 56px, full width. The button is 56px, full width, below the field.
5. The chips as a horizontal scroll-snap row.
6. Lede, moved below the form at this width.

**Mobile focus behaviour.** On field focus, `scrollIntoView({block: 'center'})` keeps the page's name and the field visible above the keyboard. Below 360px, the prefix wraps above the input as a 13px label.

**Content:**

- Six worlds, using the finished flagship imagery.
- Before the visitor types, the page shows its illustrative identity, so the resting screenshot is complete.
- On the first keystroke:
  - the name becomes the derived display name ("ana-ruiz" becomes "Ana Ruiz");
  - the handle becomes `@ana-ruiz`;
  - the avatar becomes an **initials monogram** in the world's accent. It is never a stranger's face under the visitor's name;
  - the example blocks get a small "Example" tag.

**Choreography** (CSS only, on load, no-preference):

| t (ms) | What happens |
|---|---|
| 0 → 900 | Stage background goes from `--fl-night` to the world stage (opacity of the stage layers 0 → 1) |
| 80 → 780 | The H1's lines rise 28px, with a `clip-path: inset(0 0 100% 0) → inset(0)` line mask, `--ease-out-expo`, staggered 70ms per line. No opacity fade (LCP) |
| 150 → 1150 | The page rises 48px and settles from `perspective(1400px) rotateX(10deg)` to flat |
| 150 → 1750 | The cover image inside the page settles from `scale(1.08)` to 1 |
| 600 → 1000 | Form and chips fade in |

**After load:**

- **Pointer tilt.** Fine pointer, ≥1024px only. ±5° `rotateY`/`rotateX`, following the pointer, through CSS variables written in `requestAnimationFrame` and a 400ms transition. The light leak counter-moves ±12px. Together they give a real sense of depth and an object in light.
- **Chip switch.**
  - Morph: `startViewTransition`, 520ms with `--ease-morph`. The frame, cover, avatar, title and the first three blocks have `view-transition-name`s, so the header silhouette visibly changes shape.
  - Stage: the colour crossfades over 700ms.
- **Typing.** The text updates in the same frame with no animation. The caret is the only thing that moves.

**Reduced motion:**

- No entrance animation and no tilt.
- Chips switch instantly.
- Everything is visible at first paint.

**Implementation:**

- `LandingHero` (server) renders `ProfileStaticFace` for the active world. The other five are in the HTML as `hidden` siblings, with their images `loading="lazy"`.
- The `HeroIsland` (2.8 KB or less) handles the input, chips, monogram, tilt and the CTA href: `/studio?new=1&template={id}&handle={h}&name={n}`. Adding `name` to Studio's Your-details step is a small declared-field change.
- The world fonts load on chip hover or focus.

#### Scene 2 (signature moment): "Same you. Every world."

**Why it's the wow, and why it converts.** As the visitor scrolls, *their* page (their name, plus four content blocks they recognise) re-dresses itself through five design worlds. The structure visibly moves:

- the title flies from a bottom-left photo overlay (Lumen)
- to under a square record sleeve (Sleeve)
- to a giant poster headline knocked out of a photograph (Billboard)
- to a newspaper masthead (Masthead)
- to a product plate (Shelf).

The blocks change anatomy (glass rows → tracklist → ticket rows → numbered stories → product tiles) but stay the same four items in the same order.

That kills the biggest objection in this category, "what if I pick wrong?", and it shows range *with the visitor's own name* rather than a fan of strangers. It also demonstrates the real product contract: content-preserving switching through trial, Apply and undo. This moment is original to Flought: Liinks shows customer pages, Linktree flat themes and Beacons AI generation.

**1440 layout:**

- Section height 450vh. A sticky inner viewport at 100svh. Night base with the stage layers on top.
- **Columns 1–4:**
  - Label: "World 2 of 5".
  - World name in Instrument Serif Italic, 88px: *Sleeve*.
  - One line on the job, 18px: "For a release that deserves a cover."
  - The link "Start with Sleeve →".
- **Columns 5–9:** the page, 390×760, real renderer, centred.
- **Columns 11–12:**
  - A vertical world index: five buttons, each with a 12px stage swatch, name and job.
  - A 2px progress rail filled by `animation-timeline: view()`.
  - The buttons scroll to their chapter, with smooth scrolling only under no-preference.
- **Above the page**, a small glass chip: "Your name · example content · nothing is saved".

**375 layout:**

- Sticky 100svh.
- Top: world name at 30px, with five dots to the right.
- The page at an 86vw container, clipped at 64svh with a bottom fade.
- Bottom: "Start with Sleeve" as a full-width white pill, 52px.
- A visible "Skip" text link at the top of the scene.

**Content.** The visitor's name and handle from the hero, with "Your Name" as the fallback. Four neutral blocks keep their identity in every world:

1. "Latest" (a release, project or story);
2. "Shop";
3. "Newsletter";
4. "Book a call".

Each world gets its own cover and photography from the flagship sets.

**Choreography:**

- **Trigger.** Five zero-height chapter markers sit at 0, 20, 40, 60 and 80% of the section, observed at the viewport midline (`rootMargin: -50% 0px -50% 0px`). Crossing one sets the world through `startViewTransition`.
- **Shared names:** `page-frame`, `page-cover`, `page-avatar`, `page-title`, `page-handle`, `block-1…4`.
  - Morph: 650ms with `--ease-morph`.
  - Blocks are staggered with `animation-delay` on `::view-transition-group(block-n)` at 40ms steps.
  - Stage hue and light leak crossfade over 800ms.
  - The world name swaps with an 8px vertical slide and a crossfade, 300ms.
- **Fallback without View Transitions:** a 240ms crossfade between two stacked renders.
- **Before the renderer chunk arrives** (it is prefetched when the hero is idle), static AVIF captures of the five worlds stand in with the same names. A morph from image to image still works.

**Reduced motion.**

- The scene isn't sticky.
- It becomes a `tablist` of five world tabs above one page, switching instantly.
- Below that sits a static "contact strip" of the five pages at 240px each in a scroll-snap row.

**Implementation:**

- `SignatureIsland`, about 9 KB gzip, plus the shared renderer and a `heroWorldDescriptors` module of 12 KB or less. That module holds themes plus the four neutral blocks. It must not import `previewContent.ts` or the full fixtures (AGENTS.md).
- The CTA uses the same `/studio?...` href with the world's template.

#### Scene 3: "Start from what you do" (job gallery)

**Conversion job:** self-identification. "There's one made for *my* job."

**1440 layout:**

- Porcelain background.
- Left: scene title. Right: "32 designs · organised by what you're doing".
- **Job chips** (a radio group): All · Music · Events & tours · Shop · Food & drink · Portfolio · Writing · Video & podcasts · Bookings & coaching · Career · Community · Learning.
- A 4-column grid at 1280px and up (3 columns from 1024, 2 from 600) of **stage cards**:
  - each card is 300×520 with a 20px radius;
  - the background is the world's stage recipe, so the gallery itself glows in ten coordinated hues;
  - the page capture sits inset 20px from the card edge, with a 16px radius;
  - below the card: name (H3), job, and world in caption type.
- Eight cards show at first. "Show all 32" reveals the rest. Search stays.

**375 layout:**

- Chips in a scroll-snap row.
- Cards in one horizontal snap rail per filter, each card 78vw wide so the next one peeks, with previous and next buttons.
- "Show all" switches to a single column.

**Choreography:**

- **Scroll scrub on hover and focus.** The capture inside each card is a full-length page image (390×~1400). On hover or `:focus-visible` it translates up to its end over 2.4s with `--ease-io`, so the visitor sees the whole page. It returns over 600ms.
- **Card entry.** Cards enter with `animation-timeline: view()` across the `entry 0% → entry 40%` range: `translateY(40px) → 0` and `opacity .001 → 1`. Each column's range is offset by 4%.
- **Filter change.** `startViewTransition` with `view-transition-name: card-{id}`, so the cards slide to their new positions (400ms).
- Card click opens the existing preview dialog. Its new primary action is "Use with my name".

**Reduced motion:** no scrub (the static top of the page is shown), no entry animation, and instant filtering.

**Implementation:** server-rendered grid, with the filter island at 2.5 KB or less (deferred). It keeps the `?template=`, `#templates` and `#examples` anchor contracts.

#### Scene 4: "Paste your links. Watch it build."

**Conversion job:** answers switchers' real question, "what happens to my stuff?". It also shows intelligence without saying "AI".

**1440 layout:**

- Porcelain background.
- **Columns 1–5:**
  - Scene title.
  - Tabs: **Paste links** | **Import a Linktree** (the existing importer moves here).
  - A 6-line textarea set in Geist Mono 15px, "One link per line".
  - A "Try with example links" text button.
  - A "Build my page" button (cobalt).
- **Columns 7–12:** a stage card in the suggested world, holding the page (390px) with the visitor's name.
  - Above the page, a chip: "Looks like music → Sleeve · change".

**375 layout:**

- Title, tabs, textarea (5 lines) and the button.
- On Build, the page section scrolls into view (`scrollIntoView`, smooth only under no-preference) and assembly runs there. Recognised chips appear in a row above the page.

**Choreography** (after Build, or a one-time auto-demo with example links when the scene is 40% visible and the visitor hasn't interacted):

1. Each line turns into a chip in place, showing the detected type's icon and label (for example "Spotify → Release card"). 60ms stagger.
2. Each chip flies into the page with FLIP via the Web Animations API: `translate`/`scale` from the chip's rect to the block's rect, 520ms, `--ease-morph`, 110ms stagger.
3. On landing, the chip expands into its typed block:
   - release card, video, product tile, booking button or social icon;
   - unrecognised links become plain rows;
   - the expansion happens through the block's natural layout inside a view transition.
4. The stage hue settles to the suggested world.

**Reduced motion:** no auto-demo. Build renders the finished page instantly, with the chip list as a static "recognised as" legend.

**Implementation:**

- `AssembleIsland`, 18 KB gzip or less, reusing `mediaUrl.ts` / `linktreeInput.ts`.
- URLs never leave the browser.
- "Keep this page" writes through `profileDraftStorage` and opens Studio.

#### Scene 5: "Make it yours. Right here." (live mini-Studio)

**Conversion job:** proves that customisation is deep *and* effortless, and previews the Studio.

**1440 layout:**

- Porcelain background with a soft stage card behind the page.
- **Centre:** the page (390×760, with the visitor's name).
- **Left:** a floating inspector card, 320px wide, white, with a 1px line and a 20px radius. It has five rows:
  1. **Palette**: five chips, including "From the photo"; the colours are extracted client-side from the cover.
  2. **Type**: three pairing cards that render "Ana Ruiz".
  3. **Buttons**: six chips (shape × fill × shadow).
  4. **Background**: Photo · Gradient · Colour · Video.
  5. **Motion**: Off · Subtle · Expressive.
- **Right:** three short annotations connected to the page with 1px lines:
  - "Contrast checked as you choose";
  - "Every change can be undone";
  - "Your links stay put".
- CTA: "Open Studio with this look".

**375 layout:**

- The page first, clipped at 58svh.
- Below it, a sticky (within the scene) bottom control strip: five icon tabs, and the active tab's chips in a horizontal scroll. This mirrors the new mobile Studio in section 3, so it doubles as a preview.

**Choreography:**

- Colours, radii and shadows animate through registered `@property` custom properties (`<color>`, `<length>`), 300ms, `--ease-morph`, so the change is a smooth wash rather than a jump.
- Changing fonts crossfades over 160ms.
- **Motion presets play on the page itself:**
  - "Expressive" triggers the creator entrance stagger once and the link shine on the featured block;
  - "Video" swaps the cover for a looping clip. It pauses off-screen and shows a pause button.

**Reduced motion:** all changes are instant, and the Motion row explains that "Visitors who prefer less motion see a still page."

**Implementation:**

- `TryIsland`, 16 KB or less, plus the shared renderer.
- The handoff carries only the template ID and recommended palette or font IDs (already-declared style choices, not example data).

#### Scene 6: "Every detail, full size." (camera dolly)

**Conversion job:** perceived craft. The owner's insight is that users care that their page *looks good*, so this scene sells quality directly.

**1440 layout:**

- Night background, 300vh, with a sticky 100svh viewport.
- A page capture at 2.5× (a static AVIF, 975px wide, about 250 KB, lazy), seen through a 1100×700 "lens" window with a 24px radius.
- The scroll moves a camera across **four stops**. A caption fades in at the lower left at each stop:
  1. **Type**: a serif title at 140px, with the caption "Typography set like a magazine, not a form."
  2. **Buttons**: shadow, radius and shine, with the caption "Buttons with real depth: shadow, shape, shine."
  3. **Photography**: the cover's grade, with the caption "Your photos, framed and graded to match."
  4. **Details**: menu dotted leaders and prices, with the caption "Prices, dates and hours that line up."

**375 layout.** Not sticky. A horizontal snap rail of the four detail crops (88vw), with captions below.

**Choreography:**

- `animation-timeline: view()` on the capture's `transform: translate() scale()`. Keyframes at 0/33/66/100% with `--ease-io` between them.
- The caption opacity uses the same timeline with narrow ranges.
- At stop 2, the link shine plays once as a CSS animation triggered by the `.is-in` class from the fallback observer.

**Reduced motion and fallback (including Firefox):** a 2×2 grid of the four crops with captions. Zero JS.

#### Scene 7: "Private until you publish. Then everywhere."

**Conversion job:** lowers the risk of starting (it's private) and shows the payoff (it's shareable everywhere).

**1440 layout:**

- Night background.
- **Columns 1–4:**
  - Scene title.
  - A status pill demo: "Draft · only you can see this" → "Live at flought.com/ana".
  - Three facts:
    - "Drafts stay private";
    - "Try any design before applying";
    - "Undo anything".
- **Columns 5–8:** an **owner-approved photograph of a hand holding a phone**, with the visitor's page composited onto the screen. The composite is a real capture placed with a CSS `matrix3d` that matches the photo's perspective.
- **Columns 9–12:** a share kit:
  - a QR code card (generated SVG, labelled "Example QR");
  - an "Add to your Instagram bio" field with a copy button;
  - a mini Insights card labelled "**Sample insights view**". It never presents invented numbers as real.

**375 layout:** stacked, in this order: title, phone photo (88vw), status pill, QR and copy, facts.

**Choreography** (a one-time sequence when 50% of the scene is in view):

1. The Publish button presses (scale .97, 120ms).
2. The status pill morphs between its draft and live states through a view transition (400ms).
3. The phone screen brightens (overlay opacity .35 → 0, 500ms).
4. The QR modules sweep in (`clip-path` from left to right, 600ms).

**Reduced motion:** the end state, shown statically.

**Implementation:** CSS plus a 1 KB or smaller deferred class toggler. The QR is a pre-built static SVG for the sample, with no QR library on the landing.

#### Scene 8: Plans, honest proof and FAQ

**Conversion job:** removes the cost objection and builds trust without fabrication.

**1440 layout:**

- Porcelain background.
- Two plan cards side by side, plus the existing pricing content.
- Below them, a **"What's true today"** ledger. Each row is a verifiable product fact:
  - the number of designs;
  - what the free plan includes;
  - "drafts are private";
  - "switch designs without losing content";
  - "import from Linktree".
  - A speed row appears only if it was measured on a real published page and dated.
- Then the FAQ as native `<details>`.

**375 layout:** a single column. Plan cards stack with the recommended plan first.

**Motion:** the `<details>` content fades in over 160ms. No other motion.

**Proof roadmap:**

- the founder's own page;
- then real creator pages with written permission. The "first 100 pages may be featured" offer needs owner approval (Q2).
- No logos, testimonials or user counts until they are real.

#### Scene 9 (closing): "flought.com/ana is a good start."

**Conversion job:** repeats the action at the decision point, carrying everything the visitor did.

**1440 layout:**

- Full-bleed stage in the **last world viewed**.
- Left: Display XL, personalised with the typed handle. Without one it reads "Your page is a good start."
- The address field again, holding the same state.
- Right: the visitor's page in its final assembled state:
  - their name;
  - the pasted links, if any;
  - the chosen palette, if any.

**375 layout:** headline at 40px, the page window (300px tall), then the field and button.

**Choreography:**

- The stage washes in through a view timeline, entry 0–60%.
- The page rises 32px.
- The headline's handle is set in italic Instrument Serif.

**Reduced motion:** static.

**Implementation:** the server markup plus a small portion of the hero island, which shares the store.

#### Footer

Unchanged structure, restyled on night.

### 1.4 Imagery direction and the landing asset list

**Direction:**

- **Cinematic, authored and specific.** Every world has a "photographer brief": lens, light, grade, palette and subject (section 2).
- **Variety is enforced.**
  - No two templates share an avatar, cover or block image.
  - No more than two templates may share a grade.
  - Avoid generic AI tells:
    - glowing orbs, 3D ribbons and liquid swirls;
    - mangled hands or text;
    - a uniform golden-hour terracotta;
    - centred smiling headshots as the only portrait style.
  - Avatars vary in age, ethnicity, crop (three-quarter, off-centre, profile) and setting.
- **Roles stay separate**, as now: avatar, cover and block images. Covers are composed for a 4:5, 1:1 or 2.39:1 crop as each world requires.

**Landing-specific assets.** Most come from the template sets.

| Asset | Count | Source |
|---|---|---|
| World flagship sets (avatar, cover, 3–4 block images) for the six hero worlds | 6 sets | AI-generated with logged prompts, then art-direction review |
| Light-leak 48px bakes | Per template | Build script (code) |
| 2.5× page captures for scene 6 | 4 crops from 1 page | Code (Playwright capture) |
| Hand-holding-phone photograph, neutral background, matching stage light | 2 (desktop and mobile crops) | Commission (preferred), licensed stock, or AI with hand QA |
| Sample QR SVG | 1 | Code |
| Short video loop for the Video background demo (scene 5) | 1 × 8s, 720×1280, 1.5 MB or less, plus a poster | Licensed or AI video (no people's faces, to avoid uncanny artefacts) |
| Grain tile SVG | 1 | Code |

---

## 2. Template system: ten worlds, 32 templates

### 2.1 Principles

1. **A world is a structure, not a tint.** Each world owns:
   - a header silhouette;
   - a card anatomy;
   - a background treatment;
   - a motion signature;
   - a photographer brief.
   The palette and type belong to the world but can be customised.
2. **Within a world, no two templates share a header dialect.** For example, Frame's 4:5 overlay versus Motion's letterbox.
3. **Premium with zero images.** Every template's minimal state, with one link and no photos, uses colour fields, monograms and type so it still looks designed, never like an empty box. Photographs make it better, but their absence never breaks it.
4. **Implementation.**
   - Each world becomes a **new** `presentation` value, added to `PRESENTATIONS` and to validation: `lumen`, `darkroom`, `sleeve`, `masthead`, `billboard`, `shelf`, `table`, `mosaic`, `broadcast` and `ledger`.
   - A `presentationVariant` field covers dialects such as `frame`, `letterbox` or `wall`.
   - **The eight existing values and their CSS stay byte-identical**, so saved pages render unchanged.
   - New drafts and explicit template application opt in through the existing "Previous design / try the update" mechanism.
   - All CSS stays under `:where(.profile-page[data-presentation=…])` and is container-query driven (`cqi`).
5. **Starters accept only declared user fields.** Every identity, price, date, venue and media ID below is demonstration fixture data only.

### 2.2 The ten worlds

The fonts already available are Geist, Inter, Outfit, Space Grotesk, Playfair, DM Serif, Crimson Pro and JetBrains Mono. There are three proposed **new creator fonts**, all present in `next/font/google`, loaded only on pages that use them, with zero JS:

- **Instrument Serif** (editorial, modern);
- **Fraunces** (variable, soft and warm, for hospitality);
- **Big Shoulders** (variable, condensed, for posters).

| World | Header silhouette | Card anatomy | Background treatment | Motion signature | Default palette (bg / ink / muted / accent) | Type (title / body) | Photographer brief |
|---|---|---|---|---|---|---|---|
| **Lumen** (portrait in light) | Full-bleed portrait photo, 78% of first screen; the name sits bottom-left over a scrim, Instrument Serif 48–60px; handle and bio in a glass chip | Frosted glass rows: `rgba(255,255,255,.14)`, 18px blur, 1px `rgba(255,255,255,.26)`, radius 22. The featured card is a 16:10 photo with an overlaid title | The photo fades into a deep tone sampled from it | Cover settle (1.06 → 1); parallax cover at 0.35×; glass rows rise in a stagger | `#2A1A14` / `#FFF7F0` / `#E8D3C4` / `#F2A97E` | Instrument Serif / Inter | Natural window light, environmental three-quarter portraits, 35–50mm, warm-neutral grade, real places |
| **Darkroom** (cinema) | Edge-to-edge cover with no inset and radius 0; title overlaid bottom-left; mono handle | Edge-to-edge images with 2px gaps and a mono caption "01 — Title"; text links as hairline rows | Near-black `#0C0C0B` with warm film grain | Images reveal with `clip-path: inset(8% 0)` → 0 on view; hover scales the image 1.03 | `#0C0C0B` / `#F2EEE6` / `#A39E94` / `#E7C08A` | Geist 560 tight / JetBrains Mono captions | Architectural and street stills, hard light, deep blacks, Kodak Vision-style grade |
| **Sleeve** (release) | A 1:1 artwork at content width (radius 6, long soft shadow), then "OUT NOW · EP" and a Space Grotesk 700 title. The primary "Listen" button is accent-filled, with a 2×2 service tile grid | Tracklist rows: numbered, tabular durations, hairlines; tour rows with status | A colour field derived from the artwork, with the artwork blurred to 300% as an ambient top glow | Artwork slides out of the sleeve once (translateY 20 / rotate −2° → 0). An optional ambient glow drift (30s, max 6% shift) has a pause control | `#1B1748` / `#F5F3FF` / `#C3BEEA` / `#FF8A5B` | Space Grotesk / Inter | Graphic cover art: collage, risograph, photographic abstracts. No orbs, ribbons or generic 3D |
| **Masthead** (editorial) | Wordmark-width title (Instrument Serif 56–72px), a 1px + 3px double rule, a small-caps issue line ("Vol. 3 — Essays & notes"), then a 3:2 photo with caption | The lead story: a 3:2 image, a 26px serif headline and a dek. Then numbered rows with 4:5 thumbnails on the right; the bio has a drop cap; the subscribe card has a rule frame | Paper `#F4EFE6` with subtle paper grain | Underlines draw on hover and focus; images fade in on view | `#F4EFE6` / `#1C1915` / `#5F574B` / `#8E2C20` | Instrument Serif / Crimson Pro or Inter | Documentary black-and-white or muted colour, people at work, still life with purpose |
| **Billboard** (poster and event) | A full-bleed photo for 70% of the first screen in a duotone or high-contrast grade. The **giant title** is Big Shoulders 800 uppercase, `clamp(64px, 26cqi, 128px)`, lh .85, knocked out bottom-left over the photo. A colour band below holds the date strip (DATE / CITY / VENUE) between 2px rules | Ticket rows: date block, city/venue, and a status pill (On sale / Few left / Sold out); slab buttons | A solid band colour under the photo | The title reveals through a mask on load (800ms); the arrow slides on row hover; an optional countdown block | `#F6EFE4` / `#140F0B` / `#5B5148` / band `#C23A15` | Big Shoulders / Inter | Crowd, stage and venue shots with motion blur, flash, duotone-ready contrast |
| **Shelf** (commerce) | A compact brand row (logo square, name and a "Ships worldwide" chip), then a 4:5 hero product on a tonal plate with a floating price chip | Two-column 1:1 product tiles on plates (title 14/600, tabular price); a full-width black 56px "Buy" pill; an optional sticky "Shop all" bar | Warm grey `#F3F1EC`, plates `#E7E3DA` | Hover swaps to the second image (300ms crossfade); tiles rise on view | `#F3F1EC` / `#111111` / `#5E5A52` / `#C2410C` | Geist 600 / Geist | Studio product photography on seamless colour, consistent 45° key, real shadows |
| **Table** (hospitality) | An arch-topped photo of the place (radius `999px 999px 8px 8px`), a centred wordmark with a small emblem, and an **"Open now · until 22:00"** pill computed from `store_hours` | Menu: small-caps section heads, dotted leaders and right-aligned prices; an hours card; an address card with a Directions button; a Reserve primary | Warm paper `#F6F0E6` | Gentle fade-ups; the menu leaders draw on view | `#F6F0E6` / `#2A1B14` / `#6B5A4E` / `#8A2E2A` | Fraunces (soft) / Inter | Overhead food, warm tungsten interiors, hands serving; distinct grades for café and evening restaurant |
| **Mosaic** (bento portfolio) | Left-aligned compact header (48px rounded-square avatar, a 28px name, a role line) beside a 2×2 intro tile | A bento grid with varied spans (2×2 hero, 1×1, 2×1), image tiles that reveal their title on hover or focus, colour tiles for text links, radius 18, 8px gaps | Light `#F4F1EA` | Tiles enter with a stagger (scale .96 → 1); a ±2° pointer tilt on tiles (fine pointer only) | `#F4F1EA` / `#15161A` / `#55565C` / tiles `#2F4BE0` `#F0502F` `#F7C948` | Space Grotesk 600 / Geist | Project shots, process and mockups, a mix of colour-blocked graphics and photos |
| **Broadcast** (podcast, video, live) | A "now playing" hero: 16:9 episode art in duotone, a NEW or LIVE badge, a big play button, a progress line; the show name in Space Grotesk 700 | Episode rows (number, title, duration, date); a platform pill row; a weekly schedule grid (Live) | Dark `#101418` with an accent duotone | The LIVE dot pulses three times, then stops; static waveform bars | `#101418` / `#F2F4F7` / `#9AA3AF` / `#FF5A36` | Space Grotesk / Inter | Studio-mic and streamer setups, two-person conversations, duotone-ready |
| **Ledger** (professional and learning) | A split header: a 120px rounded-square portrait on the left, name and role on the right, and an availability chip ("Taking projects from Nov") | A timeline rail (year column plus role), priced service rows with duration, credential chips, numbered modules (Learn); a "Book a call" primary | Stone `#F2F1ED` or white | The rail draws on view (scaleY through a view timeline); rows rise on view | `#FBFBF9` / `#15171C` / `#5A606B` / `#2F5D50` | Geist 600 / Inter | Workplace portraits in daylight, desks, workshops, speaking on stage |

### 2.3 Mapping the existing 18 templates, plus near-duplicates

**Near-duplicates flagged** (from the finished and creator-state contact sheets):

| Pair or cluster | Why they collapse | Resolution |
|---|---|---|
| **Frame ≈ Motion** | Same dark background with photo and rows; they shared a clothing photo; nearly identical with creator content | Frame = Darkroom 4:5 stills grid. Motion = Darkroom **letterbox** dialect with a video hero and timecode captions |
| **Journal ≈ Press** | Cream, serif and bordered rows | Journal = Masthead reading list. Press = Masthead **media-kit** dialect: a stats row, a press-photo grid and a "Download kit" action |
| **Corner ≈ Table** | Warm paper, arch cover, rows | Corner = Table **café** dialect: a hours sticker, today's specials, a map card. Table = **dinner** dialect: menu leaders and Reserve |
| **Persona ≈ Practice ≈ Resume** | Avatar, name and bordered rows | Persona = Lumen. Practice and Resume = Ledger, in two different dialects |
| **Canvas ≈ Market** | Cream with graphic image tiles | Canvas = Mosaic bento. Market = Shelf plates |
| **Learn ≈ Index ≈ Resume** | Pale tint, rows | Learn = Ledger modules dialect. Index = Ledger directory dialect (grouped, compact). Resume = Ledger timeline dialect |
| **Sound ≈ Relay** | Dark media rows | Sound = Sleeve. Relay = Broadcast |

**Mapping:**

| Existing | World | Dialect / key change |
|---|---|---|
| Persona | Lumen | Full-bleed portrait, glass rows |
| Frame | Darkroom | 4:5 stills, numbered captions |
| Motion | Darkroom | Letterbox 2.39:1 with a video hero |
| Sound | Sleeve | Artist home: latest release plus shows |
| Journal | Masthead | Reading list |
| Press | Masthead | Media kit |
| Gather | Billboard | One event with a giant date |
| Market | Shelf | Multi-product |
| Launch | Shelf | Product launch: hero, preorder or buy, date |
| Corner | Table | Café |
| Table | Table | Dinner and reservations |
| Canvas | Mosaic | Designer bento |
| Club | Mosaic | Community photo collage plus Join |
| Relay | Broadcast | Audio podcast |
| Practice | Ledger | Services and enquiries |
| Resume | Ledger | Timeline |
| Index | Ledger | Resource directory |
| Learn | Ledger | Workshop modules |

### 2.4 Fourteen new templates (32 in total)

Every new template ships three states: finished, minimal and creator-owned. Every one has its own image set.

| New template | World / dialect | Job | Signature first screen | Blocks (★ = new block type, section 2.5) | Declared setup fields |
|---|---|---|---|---|---|
| **Release** | Sleeve / single | Single or album out now, or a presave | 1:1 artwork, "OUT FRI 14 NOV" and a countdown | `media_embed`/`audio_track`, ★`countdown`, service links, `lead_capture` | Name, handle, release title, release date, streaming URL, optional artwork |
| **Mixtape** | Sleeve / DJ | DJ or producer: mixes, sets, bookings | A stacked "sleeve" of three mix covers | `media_embed` list, `tour_date`, booking link | Name, handle, up to 2 mix URLs, booking email or URL |
| **Tour** | Billboard / dates | On tour | A photo poster with the date list *as* the hero | `tour_date` × n, ticket links, `lead_capture` | Name, handle, up to 3 × (date, city, venue, ticket URL) |
| **Cause** | Billboard / campaign | Fundraiser or petition | Poster headline plus a goal bar | ★`stats` (goal and raised, creator-entered), donate link, updates | Name, campaign title, donate URL, optional goal |
| **Waitlist** | Lumen / teaser | Coming soon for any project | Full-bleed teaser photo or video, a countdown, an email field above the fold | ★`countdown`, `lead_capture` (primary) | Name, project title, launch date, optional image |
| **Session** | Lumen / bookings | Coach, stylist, therapist, trainer | Portrait plus "Next openings" glass cards and a Book button | Booking link with availability text, priced services, ★`quote` | Name, handle, booking URL, up to 3 services (title, price) |
| **Exhibit** | Darkroom / white wall | Fine artist or gallery show | A white wall `#F4F2EE` with one large artwork and a wall-label caption | ★`gallery` (scroll-snap), exhibition `tour_date`, enquiry | Name, handle, show title, dates, enquiry email or URL |
| **Dispatch** | Masthead / newsletter | Newsletter-first writer | Masthead plus the subscribe form as the lead story | `lead_capture` (primary), latest issues as numbered rows | Name, newsletter title, latest issue URL |
| **Drop** | Shelf / single product | Sell one thing beautifully | A ★`gallery` of product shots, price, one Buy pill | ★`gallery`, product `bento_card`, ★`quote` | Product title, price, buy URL, optional image |
| **Counter** | Table / quick menu | Food truck, bakery, takeaway | A big "Today at…" location card plus an order button | `store_hours`, `map_location`, menu `bento_card`s, order link | Business name, order URL, address, hours |
| **Folio** | Mosaic / studio | Design studio or agency | Bento of case studies with client names | Image `bento_card` (2×2 / 1×1), contact | Studio name, up to 3 project URLs and titles, contact email |
| **Live** | Broadcast / streamer | Twitch, YouTube or Kick streamer | LIVE now (or next stream) card plus a weekly schedule | ★`schedule`, `media_embed`, platform links | Name, handle, channel URL, up to 3 weekly slots |
| **Course** | Broadcast / video course | Video course or cohort | Trailer 16:9, module list with durations, Enroll | `media_embed`, module rows, enroll link, ★`quote` | Course title, enroll URL, trailer URL, price |
| **Speaker** | Ledger / talks | Speaker or consultant | Split portrait, "Talks" timeline, Book me | `tour_date` (talks), ★`stats`, booking link, press link | Name, handle, booking URL, up to 3 talk titles |

**Distribution:**

| World | Templates |
|---|---|
| Lumen | Persona, Session, Waitlist |
| Darkroom | Frame, Motion, Exhibit |
| Sleeve | Sound, Release, Mixtape |
| Masthead | Journal, Press, Dispatch |
| Billboard | Gather, Tour, Cause |
| Shelf | Market, Drop, Launch |
| Table | Corner, Table, Counter |
| Mosaic | Canvas, Folio, Club |
| Broadcast | Relay, Live, Course |
| Ledger | Practice, Resume, Index, Learn, Speaker |

That is 32 templates in total. All twelve requested jobs are covered:

| Job | Template(s) |
|---|---|
| Release | Release |
| Tour | Tour |
| Event | Gather |
| Waitlist | Waitlist |
| Single product | Drop |
| Bookings | Session |
| Menu | Counter, Table |
| Portfolio | Folio, Canvas, Frame |
| Newsletter | Dispatch |
| Course | Course, Learn |
| Podcast | Relay |
| Resume | Resume |

**Catalogue metadata.** Add `world` and `jobs[]` to `TemplateMetadata` in the browsing catalogue. Keep it separate from the fixtures, as AGENTS.md requires. The landing gallery filters by jobs.

### 2.5 New block types, kept minimal

| Block | Why | Notes |
|---|---|---|
| `countdown` | Release, Waitlist, Launch, Gather | Target date plus timezone. The number updates once a minute (once a second only in the final hour). Not a live region. Static under reduced motion; shows "Out now" after the date |
| `gallery` | Drop, Exhibit, Frame | 2–12 images in a native scroll-snap row with previous and next buttons and alt text required |
| `quote` | Session, Drop, Course | The creator's own quote with attribution. The fixture text is illustrative, so it never ships as a fake testimonial in a starter |
| `stats` | Press, Cause, Speaker | 2–4 creator-entered figure and label pairs. Studio says "Only publish numbers you can stand behind." |
| `schedule` | Live, classes | Weekly recurring slots (day, time, label) with timezone conversion for visitors |

### 2.6 Page effects creators can enable

There is one **Motion** setting with three levels (Off · Subtle · Expressive) and per-effect toggles under "Customise". These replace `sparkle` and `gradient-shift` **for new choices only**. Saved themes using them keep rendering exactly as they do now; the old options are hidden from the picker unless already selected.

| Effect | Subtle | Expressive | Limits (performance and accessibility) |
|---|---|---|---|
| **Entrance** | Fade plus a 8px rise, 360ms | Header then blocks rise 16px, 480ms, 50ms stagger | Once per load; the stagger caps at 8 items, then the rest appear together. Never delays the LCP image (no opacity 0 on it) |
| **Hover / press** | Lift 2px plus a deeper shadow; press scale .98 | Plus a fill sweep (accent wipes in, 260ms) | Mirrored on `:focus-visible`; on touch, press only |
| **Link shine** | — | A diagonal highlight sweep across the featured (spotlight) block: once 1.2s after load, and on hover or focus | One block only; the total stays under 5s; a transform on a pseudo-element only |
| **Parallax cover** | 0.2× | 0.35× | CSS `animation-timeline: scroll()` only; static fallback; disabled under 360px container width |
| **Image reveal** | — | `clip-path` reveal on view (Darkroom, Mosaic) | View timeline with an `.is-in` fallback |
| **Background motion** | Gradient drift (60s cycle, ≤6% shift) | Ambient glow drift, or **video background** | Only one continuous animation per page. Pauses when off-screen or when the tab is hidden, through a ≤1 KB IntersectionObserver and `visibilitychange`. Shows a visible pause button (WCAG 2.2.2). Video: MP4/WebM, ≤20s, ≤6 MB, ≤720×1280, muted, `playsinline`, a poster is required, never under `Save-Data` or reduced motion |

**Global rules:**

- Under `prefers-reduced-motion: reduce`, every effect is off and the page is static and complete.
- Nothing flashes more than three times per second.
- Animate only transform, opacity and clip-path.
- CLS stays 0.
- The Studio preview shows a "Motion preview" replay button.

---

## 3. Studio and customisation redesign

### 3.1 Audit

**Evidence:** `studio-1440.jpg`, `studio-375.jpg`, `studio-choose.jpg`, `studio-personalize.jpg`, `ContentPanel.tsx`, `QuickStylePanel.tsx`, `MoreAppearanceOptions.tsx`, `SettingsPanel.tsx`, `themeTypes.ts` and `blockTypes.ts`.

| # | Finding | Impact |
|---|---|---|
| 1 | **The 375px toolbar overflows.** The profile select and Publish are clipped at the right edge, and Publish is cut off (`studio-375.jpg`). This breaks the AGENTS.md 320/375 rule | High: it's a first-impression defect on the main device |
| 2 | The page heading "Your page, your world." and "New page" take about 180px at the top of every visit; the working area starts low | Medium |
| 3 | The preview is a small framed phone in a side column, with no desktop view or zoom. The page, which is the thing people care about, is the smallest element on screen | High |
| 4 | Navigation is nested: Content / Appearance / Settings tabs, then Templates / Quick style / More options, then five accordions of `<select>`s. Styling feels like filling in a form | High |
| 5 | The template picker shows **other people's thumbnails** (Ari Lane, Mika Park), not the creator's content, even though the trial renders their content. The visitor can't judge a look on their own content without trying each one | High |
| 6 | Blocks reorder with ↑/↓ buttons only; every row shows four icon buttons (noisy); "Add content" opens a text list of types with no visual cue | Medium |
| 7 | Undo covers only five appearance snapshots. Content edits can't be undone, and there are no keyboard shortcuts | High (fear of breaking things) |
| 8 | Customisation is broad in the data model but hidden: button styles, backgrounds (image, gradient or blur with overlay), header layouts and effects exist but are exposed as selects | Medium |
| 9 | The effects (sparkle, gradient-shift at 14s infinite, glow) feel dated, and two of them loop forever | Medium |
| 10 | Scheduling exists (`scheduleStart`/`scheduleEnd`) but is buried in the block editor, with no countdown | Low–medium |
| 11 | There's no QR code or share kit, and no Insights view in Studio. `/analytics` exists, but live aggregation is gated | Medium |
| 12 | Settings mixes account, billing, gift code, handle, SEO, audience and pixels into one long column | Low–medium |
| 13 | **Strengths to keep:** trial with Apply / Cancel / Show current, preview edit targets (click to edit), Finish later, contrast feedback, the mobile Edit/Preview position memory, and low-specificity selectors | — |

### 3.2 New information architecture

There are five modes, and the page is always the hero of the screen:

| Mode | Contains |
|---|---|
| **Page** | An outline of the page (header, sections, blocks, socials), add, reorder, block properties, scheduling |
| **Design** | **Looks** (every template rendered with *your* content) and **Style** (Colour, Type, Buttons, Background, Header, Layout, Motion) |
| **Share** | Copy link, QR (SVG and PNG), share-card preview, "Add to Instagram / TikTok bio" helper, custom domain (gated) |
| **Insights** | Views, clicks, CTR per block, sources, devices, over 7/30/90 days. An honest empty or gated state while aggregation is unavailable. A "Show clicks on page" overlay |
| **Settings** | Address and timezone · Search and sharing · Audience export · Tracking · Plan and gift code · Account. Each is a short card, not one long column |

**Desktop layout (≥1280):**

- **Top bar, 56px:**
  - wordmark, page switcher, autosave state ("Saved · 2s ago");
  - **Undo / Redo**, device toggle (Phone 390 / Desktop 1024 with a scaled canvas), zoom (Fit / 100%);
  - Share and **Publish** (cobalt).
- **Left rail, 72px:** the five mode icons, each with a label.
- **Panel, 360px:** the content for the current mode.
- **Canvas** (fluid):
  - The live page at true scale on a neutral stage. It can switch between porcelain and night to check a dark page.
  - Hover shows outlines, and a "+" inserter appears between blocks.
  - Clicking selects an element and shows a floating mini-toolbar: Edit · Size S/M/L · Duplicate · Hide · Schedule · Delete · drag handle.
  - Name, bio and block titles can be edited inline: double-click, or Enter on the focused target, through an input overlay. A labelled keyboard target sits behind each one, as now.
- **Inspector, 320px, collapsible.** Shows properties for the selection: block fields, or the style for the selected region, such as button style when a link is selected.

**From 1024 to 1279:** the inspector opens inside the panel column as a drill-in with a back arrow.

**Mobile layout (<760; must work at 320 and 375):**

- **The canvas comes first**: the full-screen live page.
- **Top bar, 52px:**
  - back, page name (truncated), undo, **Publish** (an icon below 360px, at least 44px);
  - no overflowing select; the page switcher moves into a sheet.
- **Bottom tab bar, 64px plus safe area:** Page · Design · Share · Insights · More.
- **Editing.** Tap an element to open a **bottom sheet** for its fields.
  - The sheet snaps to 40% (canvas still visible above it) or 92%.
  - Drag or Esc dismisses it, and focus returns to the element.
- **Design mode on mobile** is the scene-5 pattern: the page above, with chips in a horizontal strip in the sheet.
- The current Edit/Preview toggle retires. The canvas *is* the preview, and "Test links" is a toggle in the top bar.

**Chrome.** Studio stays on porcelain, ink and cobalt, with low-specificity `:where(...)` button rules. The canvas stage colour never leaks into previews.

### 3.3 Customisation controls

Each control is visual (a swatch, chip or thumbnail rendered with the creator's content), not a `<select>`.

| Area | Controls |
|---|---|
| **Looks** | 32 templates as live mini-renders of *your* content: 2 columns, `content-visibility: auto`, rendered lazily, grouped by world, with job filter chips. Tap to **Try on** (the existing trial). A **compare slider** splits current and trial on the canvas with a draggable divider. Then Apply or Keep current. **Shuffle** cycles coordinated palette, font and button combinations within the world; each one is a single undo step |
| **Colour** | World palettes (5 per world). **From your photo**: 5 palettes extracted client-side from the avatar or cover with a canvas k-means over 64×64 pixels, about 1.5 KB in the Studio chunk. Custom (background, text, accent, button) with a live contrast meter and an auto-fix suggestion |
| **Type** | Pairing cards that render your name and bio; separate title and body pickers; a size scale (S/M/L); title case (as typed / uppercase); 3 new fonts |
| **Buttons** | Shape (square · rounded · rounded-lg · pill) × Fill (solid · outline · glass · gradient) × Shadow (none · soft · hard offset · coloured offset), as a 4×4 visual matrix; border width 0/1/2; icon position; hover (lift · press · sweep · none) |
| **Background** | Colour · **Gradient** (12 curated, plus an editor with 2–3 stops, angle and linear/radial) · **Photo** (upload, focal point, blur 0–24, overlay 0–80%, duotone option) · **Video** (upload or URL, a poster required, limits as in 2.6) · **Texture** (grain or paper, at 0–6% strength) |
| **Header** | 8 silhouettes as thumbnails: Classic centred · Cover banner · Full-bleed photo (Lumen) · Overlay (Darkroom) · Sleeve · Poster · Masthead · Split (Ledger). Avatar shape, size and border; verified badge |
| **Layout** | Stack / Grid / Editorial / Directory / Agenda; width; spacing; **sections** (`header_text` becomes a collapsible group with its own layout) |
| **Blocks** | A visual add palette with mini illustrations. **Smart paste**: paste any URL into "Add" and its type is detected through `mediaUrl.ts` (Spotify becomes a release card, a shop becomes a product). Per-block size (S row / M card / L feature, or 1×1 / 2×1 in a grid), thumbnail, spotlight, the 5 new block types |
| **Motion** | Off / Subtle / Expressive, per-effect toggles, a Replay button, and the note "Visitors who prefer less motion see a still page." |
| **Scheduling** | A "Show from / until" chip on every block in the canvas toolbar, a visible status ("Scheduled · shows Fri 9:00"), and "Add a countdown to this" for future items |
| **QR and share** | A QR code with the theme's colours and the avatar in the centre (ECC H), as SVG or PNG. Hand-written encoder: no dependency, about 4 KB in the Studio chunk, tested against reference vectors |
| **Insights** | Overview cards, a per-block table and a click overlay on the canvas. Fixtures stay visibly labelled "Sample" in development |

### 3.4 Interactions that make it delightful

1. **Instant live canvas.** Every change renders in the same frame. Colours wash through `@property` (300ms).
2. **Unified undo and redo.**
   - Covers content and appearance, 100 in-session steps.
   - Typing is coalesced over 500ms, and sliders count as one step.
   - Ctrl/Cmd+Z and Shift+Z, plus top-bar buttons.
   - The trial and Apply semantics stay atomic.
3. **Drag and drop**, on the canvas and in the outline. Built with Pointer Events and FLIP, with no library:
   - a 4px drag threshold;
   - auto-scroll near the edges;
   - drop indicators;
   - the keyboard alternative stays (Space to lift, then ↑/↓, then Space to drop), with live-region announcements.
4. **Try on, with compare.** Uses the slider described in 3.3. "Show current" remains.
5. **Publish moment.**
   - The button morphs into "Live ✓".
   - A share sheet opens with the link, QR and "Copied".
   - A one-time 600ms lift of the page, and nothing under reduced motion.
6. **Autosaved drafts**, with honest status. Publish stays explicit.
7. **Empty states that teach.** For example "Paste a link to start", which uses smart paste.

### 3.5 Priority: impact versus cost

| Priority | Item | Impact | Cost |
|---|---|---|---|
| P0 | Fix the 375/320 toolbar overflow; remove the page heading block | High | S |
| P0 | Looks rendered with your content, plus the compare slider | High | M |
| P0 | Visual Style controls (palette chips, from-your-photo, pairing cards, button matrix, header thumbnails) replacing the selects | High | M |
| P1 | Canvas-first layout: rail, panel, canvas, inspector; mobile bottom sheet and tab bar | High | L |
| P1 | Unified undo and redo with shortcuts | High | M |
| P1 | Drag and drop with the keyboard alternative | Medium–high | M |
| P1 | Motion levels and the new effects; retire the looping effects for new choices | Medium | S–M |
| P1 | Share mode with QR | Medium | S–M |
| P2 | Background: gradient editor, video, texture, duotone | Medium | M |
| P2 | New blocks: countdown, gallery, quote, stats, schedule | Medium | M |
| P2 | Inline text editing on the canvas | Medium | M |
| P2 | Smart paste | Medium | S |
| P3 | Insights mode (depends on production aggregation) | Medium | M (plus backend) |
| P3 | Settings regrouped into cards | Low | S |

---

## 4. Phased roadmap

Every phase re-runs:

- `npm test`, `npm run typecheck`, `npm run lint` and the homepage budget (initial JS 209,647 bytes or less, with deferred JS reported);
- captures at 320, 375, 430, 768, 1024 and 1440;
- keyboard-only checks, reduced-motion captures and the palette contrast checks.

These checks are necessary but **never sufficient**. Acceptance is visual, and the owner signs it off.

| Phase | Scope | Visual acceptance criteria | Shown to the owner before the next phase |
|---|---|---|---|
| **0. Proof of look** (about 1.5 weeks) | Scratch prototypes outside `src/app` (no temporary routes, to avoid stale `.next/dev/types`): the hero and the signature scene in static HTML/CSS with real captures. Four flagship worlds as real-renderer pages with **new imagery**: Lumen/Persona, Sleeve/Release, Billboard/Tour, Masthead/Journal | (a) At 1440 and 375, the hero is judged *better than both* the current landing and the `landing-v2` prototype in a side-by-side review. (b) The four pages pass a **squint test**: at 25% in greyscale they are told apart by silhouette alone. (c) No banned imagery or AI tells (hands, text, orbs). (d) Each zero-image state looks deliberate | 1440 and 375 stills; two 20-second screen recordings (typing a name in the hero; scrolling the signature scene); reduced-motion stills; the 4 × 3-state contact sheet. **Owner approves the look, the motion rule change and the fonts** |
| **1. World primitives plus 4 flagships** (2–3 weeks) | New `presentation` values (additive), `presentationVariant`, world CSS, Instrument Serif, Fraunces and Big Shoulders, light-leak bakes, the motion-effects system | The 8 original presentation values are **pixel-identical** before and after (diff of saved fixtures). The 4 flagships in finished, minimal and creator-owned states at 390 and 320. Effects off under reduced motion. No CLS | Contact sheet; the identity diff; a motion recording of each effect |
| **2. Landing: hero plus signature** (2 weeks) | Nav, `ProfileStaticFace`, hero island, scene loader, signature scene, the server-component conversions that recover headroom | At 1440×820: H1, form, chips and at least 600px of a legible page. At 375×667: the typed name is visible on the page above the fold. At 320: no horizontal scroll. LCP ≤2.0s (lab, mid-tier, 4G). Initial JS ≤209,647, deferred ≤40 KB so far. The view-transition morph visibly changes the header silhouette; the Firefox fallback crossfade works | Built captures at 6 widths; recordings in Chrome, Safari and Firefox; the budget report; a keyboard walkthrough |
| **3. Remaining six worlds; restyle the other 14 existing templates** (2–3 weeks) | Darkroom, Shelf, Table, Mosaic, Broadcast, Ledger; new image sets for every template | **Blind sort:** a reviewer sorts 18 creator-state captures into worlds without labels, with no errors. Within each world no header dialect repeats. No shared assets across templates | Full 18 × 3 contact sheet; the blind-sort result; 320px captures |
| **4. 14 new templates plus 5 blocks** (3–4 weeks, two waves of 7) | Release, Mixtape, Tour, Cause, Waitlist, Session, Exhibit, Dispatch, Drop, Counter, Folio, Live, Course, Speaker; `countdown`, `gallery`, `quote`, `stats`, `schedule` | Each job's primary action is the most prominent element in the first 600px. Each is complete with only its required fields. No example data leaks into starters (functional test plus capture) | 14 × 3 contact sheet per wave; the Studio setup screens |
| **5. Landing scenes 3–9** (2–3 weeks) | Gallery, Assemble, Try, Dolly, Publish, Plans and proof, Closing | Every scene has its own composition; all motion has reduced-motion equivalents; deferred JS ≤95 KB; the proof ledger holds verifiable facts only | Full-page captures at 1440, 768 and 375, plus a 90-second scroll recording of the whole landing |
| **6. Studio shell** (3–4 weeks) | Canvas-first IA, rail, inspector, mobile sheet and tabs, unified undo, drag and drop, Looks with your content, compare slider, P0 fixes | Publish visible and tappable at 320 and 375; primary and selected states not overridden by generic buttons; trial, Apply and Cancel unchanged; a scripted first run no slower than the current 47s | Studio captures at 320, 375, 1024 and 1440 (selected, error and trial states); a recording of drag and drop plus undo |
| **7. Customisation depth** (3–4 weeks) | Visual Style controls, background editor (gradient, video, texture), header thumbnails, Motion levels, colour from photo, Share and QR, Insights shell | Every control previews on the creator's own content; contrast auto-fix works; the video background respects all limits; the QR scans on iOS and Android cameras | Control-by-control recording; scans of the QR on devices; an Insights empty-state capture |

### 4.1 Assets that code can't produce, and how to source them

| Need | Volume | Recommended source | Guardrails |
|---|---|---|---|
| Template photography (avatar, cover, 2–4 block images per template) | About 32 × 5 = 160 images, plus 3 alternate creator sets for testing | **AI-generated** with a per-world photographer brief and logged prompts (the existing provenance practice), then human art-direction culling | Use a review checklist: hands, text, faces, repeated grades. No competitor customer identities or likenesses. No real brand marks |
| Hand-holding-phone hero photo (publish scene) | 2 crops | **Commission** a half-day shoot, the best option, or use licensed stock with a commercial licence | Use a neutral or diverse hand; record the model release |
| Video loops (Motion world, Waitlist and the scene 5 demo) | 3–4 × 8–15s | Licensed stock video or AI video without faces | Each 1.5–6 MB or less, with a poster |
| Album and cover art (Sleeve, Broadcast) | About 12 | AI plus designer finishing, or graphic artwork made in code (SVG collage or risograph textures) | No orbs or ribbons; each one original |
| Real pages for social proof | Gradual | **Owner-supplied**: the founder's own page, then creators with written permission | Labelled with their source; no invented logos, counts or quotes |

Licensing note: some free stock licences restrict use in services that compete with the photo platform or that redistribute images as templates. Prefer AI-generated, commissioned or paid commercial licences for anything that appears in a template preview.

### 4.2 Honest risks

1. **Imagery is the critical path.** The premium look depends on about 170 strong, distinct images. Weak AI output would sink the whole direction, as it partly did before (orbs, ribbons, repeated terracotta). Mitigation: Phase 0 proves the four image sets *before* any code at scale.
2. **Scope.** 32 templates × 3 states = 96 reviewed captures, plus 10 worlds of CSS. The Studio redesign is large. If time is short, cut new templates to the 8 strongest jobs (Release, Tour, Waitlist, Drop, Session, Counter, Dispatch, Course) before cutting world quality.
3. **JS budget.** The initial headroom is about 5.6 KB, and possibly less after `HeroStage`. The plan relies on server-component conversion to recover bytes. If that recovers less than 3 KB, the hero tilt and the scene loader merge, and the tilt is dropped first.
4. **Browser support.** Firefox lacks scroll-driven animation by default, and View Transitions support varies. The fallbacks are specified, but the "wow" is weaker in those browsers. Test real devices, including mid-tier Android, for jank in the sticky scenes.
5. **Motion and accessibility.** Pinned scenes and morphs can trigger vestibular discomfort. The reduced-motion alternatives and skip links are mandatory, and an operating-system-level reduced-motion check on real devices is still unverified (DESIGN.md).
6. **Saved creator pages must never change.** New presentation values are additive, and the old effects keep rendering. Any shared CSS refactor risks regressions, which the pixel-identity diff in Phase 1 guards against.
7. **Trend risk.** The serif-italic accent and dark cinematic stages are 2025–26 trends. They are used sparingly and tied to the "lit by the work" idea, but the look will need review in about 18 months.
8. **Social proof gap.** Without real customers, the landing can't use the strongest conversion lever. Fabricating it is off the table, so the founder page and the permission programme matter.
9. **Studio retraining.** Existing users lose the familiar Content/Appearance/Settings layout. Mitigation: a "What's new" walkthrough and keeping the click-to-edit targets.
10. **Insights depends on production aggregation**, which is currently gated. It ships as an honest shell until then.

---

## 5. Open questions only the owner can answer

1. **Address.** Is `flought.com/{handle}` the exact public address at launch? The hero, signature scene and closing print it at display size, so it must be true.
2. **Imagery and proof budget.** Do you approve AI-generated template photography as the default, plus a paid half-day shoot (or licensed stock) for the phone photo and video loops? Will you put your own page on the landing and approve the "first 100 published pages may be featured, with permission" offer?
3. **Brand rule changes.** Do you approve these together?
   - Allowing up to two pinned (sticky) scroll scenes and one-time cinematic entrances, revising DESIGN.md's "no pinned scenes" rule.
   - Instrument Serif as the single landing accent face.
   - Three new creator fonts: Instrument Serif, Fraunces and Big Shoulders.
4. **Plan gating.** Which of these are Free and which are Pro?
   - video backgrounds;
   - Expressive motion;
   - QR with avatar;
   - Insights;
   - the 14 new templates.
5. **Sequencing.** If capacity forces a choice after Phase 2, should the next priority be the **templates** (Phases 3–4, so that what users publish looks better) or the **Studio** (Phases 6–7, so that it's easier and more delightful to make)? My recommendation is templates first: the landing and the gallery both depend on them, and users judge Flought by their published page.
