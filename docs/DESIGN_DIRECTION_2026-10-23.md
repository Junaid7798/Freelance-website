# Flought design direction

23 October 2026. Art-direction recommendation. This document changes no code and approves nothing. Each phase in section 6 has its own owner approval gate.

Evidence used: `DESIGN.md`, `PRODUCT.md`, `AGENTS.md`, `docs/LIINKS_VISUAL_REVIEW_2026-10-22.md`, `docs/PREMIUM_VISUAL_REVIEW_2026-10-23.md`, the template catalog, definitions and presentation CSS, the landing components, and the screenshots `final-landing-desktop.jpg`, `final-landing-768.jpg`, `all-templates-finished-contact-sheet.png` and `all-templates-creator-contact-sheet.png`. I also checked the production build: the homepage's initial scripts total 203,993 gzip bytes. None of those scripts contains the profile renderer. The renderer loads lazily as a 14,294-byte gzip chunk, and the template preview model loads as separate chunks of about 35 KB and 13.6 KB gzip. Every font named below exists in the installed `next/font/google` data (Next 16.4.2).

---

## 1. Diagnosis

Flought looks generic for three reasons: it uses the standard 2024–26 SaaS kit, it doesn't show its product at a readable size, and its templates differ mostly in tint. The chrome is Geist, cobalt `#3155E7`, porcelain, pill buttons, 14px radii, soft shadows and a radial glow. That combination is the house style of a thousand developer-tool landings and says nothing specific about a page builder. The hero follows the template exactly: dot eyebrow, a three-line headline with the last line in brand blue, pill CTA plus text link, small print, and three tilted phone screenshots in fake browser chrome. A "✳ A little more you." annotation sits beside them, and a filler strip ("Creators · Independent businesses · People with a point of view") runs underneath. The pages in the fan render at about 40% scale, so their text is 5–7px. They decorate the hero, but nobody can read them. Every section repeats the same device (heading left with its second line in blue, paragraph right) and the same kind of two-beat aspirational slogan: "All the things you are. One place." / "Good taste. Built right in." / "A page that comes together." / "Your taste. Every detail." / "Make room for all of you."

I agree with your template critique, and the creator-content contact sheet makes it worse. In the finished state:

- 13 of 18 backgrounds are pale tints between `#E5` and `#FB`.
- 9 of 18 set titles in DM Serif or Playfair.
- All 18 share one header order: avatar → name → handle → bio → share icon → cards.
- All 18 use the same bordered row card ending in ↗.

The eight "presentations" change only cover radius, cover height and title size. When identical creator content is applied, the 18 collapse into about four looks: cream-serif, pale-sans, dark, and coloured-card. Frame and Motion become nearly identical. The imagery adds to the sameness. Most photographs share one golden-hour terracotta grade (Persona, Corner, Table, Gather, Launch), and two pieces show obvious generated-image tells: Sound's glowing orb on water and Relay's red 3D ribbon.

---

## 2. The Flought visual identity

### Point of view: "the proof table"

Flought's chrome is a **print proofing table**. Creator pages lie flat at true scale, like proofs pinned for review. They get crop marks, measurement annotations in monospace, a highlighter for what matters and a red pencil for notes. Nothing is tilted, glowing or floating. Restraint in the chrome lets the pages be loud, because the creator pages carry the colour and the chrome is the neutral workbench they sit on.

This gives Flought one claim no competitor makes visually: *what you see here is the actual page, at the actual size.*

### Colour (brand chrome only; never applied inside creator pages)

| Token | Hex | Use | Contrast note |
|---|---|---|---|
| `--fl-paper` | `#F1F0EA` | Page canvas (light table) | — |
| `--fl-raised` | `#FFFFFF` | Inputs, dialog, plates behind pages | — |
| `--fl-ink` | `#121410` | Text, primary button fill, dark sections | 17:1 on paper |
| `--fl-ink-2` | `#55584F` | Secondary text, annotations | 6.3:1 on paper |
| `--fl-rule` | `#D6D4CA` | Hairlines, plate borders | decorative |
| `--fl-highlight` | `#E4FF3F` | Highlighter: fill *behind ink text* only (selected chip, hover CTA, underline bar under the typed name) | ink on it 17:1 |
| `--fl-pencil` | `#E8380D` | Red pencil: crop marks, arrows, circled annotations, focus ring | 3.7:1 on paper, 4.4:1 on ink (OK for non-text) |
| `--fl-pencil-text` | `#B42A06` | The only red allowed as text (error, small annotation) | 5.4:1 on paper |

The rules:

- Retire cobalt from the landing.
- Never use a gradient, glow or blur in chrome.
- Treat `--fl-highlight` as a fill and `--fl-pencil` as a line. Neither is a text colour, except `--fl-pencil-text`.
- Primary button: ink fill with paper text. On hover it becomes highlighter fill with ink text and does not lift.
- Focus: a 2px `--fl-pencil` outline with a 3px offset everywhere, on both paper and ink sections.
- Dark sections use ink `#121410` as the background, with paper text and the same highlighter.

**Flought Light is untouched.** It is a creator theme, not chrome. New blank profiles still clone it, and reset still returns to it.

### Type

| Role | Family | Settings | Size |
|---|---|---|---|
| Display XL (hero, closing) | **Archivo** variable (`wdth`, `wght`) | `wdth 62`, `wght 800`, `line-height .88`, tracking `-0.005em`, sentence case | `clamp(48px, 8.4vw, 136px)` |
| Display L (section heads) | Archivo | `wdth 68`, `wght 760`, `lh .92` | `clamp(36px, 4.6vw, 72px)` |
| Label | Archivo | `wdth 125`, `wght 600`, uppercase, tracking `.08em` | 12px |
| H3 / UI heading | Geist | `600`, tracking `-0.02em` | 22px / 28px |
| Body L / Body / Small | Geist | `400` | 18/28, 16/26, 14/20 |
| Annotation | Geist Mono (already declared, `preload:false`) | `400` | 12/16, `--fl-ink-2` |

Why Archivo: one variable file covers both very condensed headlines (`wdth 62`) and very wide labels (`wdth 125`), so the brand gets range from a single download. The condensed width also does a real job. It lets `flought.com/yourname` sit at display size on one line at 375px, and the recommended hero depends on that. Heavy condensed display type is rare on SaaS landings and immediately separates Flought from Geist-like competitors.

Cost: one woff2. A latin subset with `wght` and `wdth` axes should land around 50–90 KB (estimate; measure it). It is preloaded only on marketing routes. Fonts don't count toward the JS budget, but they do affect LCP, so use `display: swap` with `adjustFontFallback`. Geist stays as the body face at no extra cost.

### Layout grid

| Viewport | Columns | Margin | Gutter | Max content |
|---|---|---|---|---|
| ≥1280 | 12 | 48px | 24px | 1344px |
| 768–1279 | 8 | 32px | 16px | fluid |
| 375–767 | 4 | 16px | 12px | fluid |
| 320–374 | 4 | 16px | 8px | 288px |

The **page plate** is the core component. It shows a creator page at its native width: 390px on desktop, or full container width on phones. It has a 1px `rgba(18,20,16,.14)` border, radius 0 and no shadow. Crop marks are 12px × 1px `--fl-pencil` lines, set 8px outside each corner. A mono caption sits underneath, for example `390 px · SLEEVE / Sound · example content`. Plates are never rotated, overlapped or scaled below 1:1 on desktop.

### Spacing and radius

- Spacing scale (px): `4 8 12 16 24 32 48 72 96 144`. Nothing off-scale.
- Section padding: 144 on desktop, 96 on tablet, 72 on phones.
- Radius uses exactly three values on purpose:
  - `0` for plates, images, sections and dialogs;
  - `6px` for buttons, inputs and chips;
  - `999px` for status dots only.
- Pills are no longer used in chrome.
- Shadows are limited to one, on the modal dialog: `0 24px 64px rgba(18,20,16,.18)`.

### Motion

Motion shows cause and effect, and nothing else.

| Event | Motion |
|---|---|
| Typing a name | Page text updates in the same frame, with no animation |
| Switching a template | 200ms crossfade of the plate, `cubic-bezier(.2,.8,.2,1)` |
| Chip or tab state change | 120ms |
| Dialog open | 200ms fade with an 8px rise |

Forbidden: scroll-triggered entrances, parallax, loops, ambient drift, hover lifts and counters that animate up. Under `prefers-reduced-motion: reduce`, every state change is instant. The native text caret is the only repeating motion on the page.

### Imagery

1. **Roles stay separate**, as already established: avatar, cover and block imagery each have their own role.
2. **Each design world has its own grade** (see section 5). No two worlds share a colour treatment.
3. **Banned:**
   - glowing orbs and spheres;
   - 3D ribbons, swirls and blobs;
   - terracotta Mediterranean interiors;
   - golden-hour bokeh;
   - notebook-and-plant flatlays;
   - centred smiling headshots as the default portrait.
4. **Preferred:**
   - on-camera-flash and film-grain photography (Darkroom, Sleeve);
   - flat-colour geometric graphics, which can be generated as SVG (Poster, Sticker);
   - black-and-white documentary photography (Paper);
   - plain product shots on neutral plates (Storefront).
   - Portraits should vary in age, framing and crop, including off-centre, three-quarter and partly cropped faces.
5. **Each world is designed to look finished with zero images.** Type, colour and structure carry the identity, and photographs are a bonus. This is what makes the minimal and creator-owned states hold up.
6. Landing images show real pages at 1:1. Studio screenshots appear once, in the process section, never as decoration.

---

## 3. Hero concepts

The three concepts differ in substance: A personalises, B shows breadth, and C transforms what the visitor already has. None uses a capsule nav, ambient glow or tilted fan.

**Shared nav for all three.** A full-width 64px bar (56px on mobile) with a hairline bottom border in `--fl-rule`, sitting directly on paper. The left side has the wordmark `flought` in Archivo at `wdth 62`, 28px. Next come the links Designs, How it works and Pricing, in Geist 14px. The right side holds Sign in and an ink **Start** button. On mobile the bar shows wordmark, Start and menu. The current disclosure behaviour is kept: it focuses the first link, Escape returns focus, and it closes at desktop width.

### Concept A: "Type your name" (live proof)

**Layout at 1440px.** The page uses a 12-column grid in reversed order: the product sits on the left and the words on the right. The DOM order is still H1 first.

- **Columns 1–5:** a page plate holding the real profile renderer at exactly 390px wide.
  - It is centred in the 546px column, with crop marks.
  - The plate starts 48px below the nav and runs past the bottom of the fold. The page visibly continues below the fold.
  - The plate is a labelled scroll region (`tabindex=0`, "Page preview, scroll to explore"), 760px tall on desktop.
  - A vertical mono annotation runs up its left edge: `390 × 760 · as on a phone`.
  - The caption underneath reads `SLEEVE / Sound · example links and images`.
- **Columns 6–12 (774px), top to bottom:**
  1. Label: `01 — YOUR ADDRESS` (Archivo `wdth 125`, 12px).
  2. **H1** in Display XL, at about 112px for this width: "Type your name. / See your page."
  3. An **address field**, 72px tall, with a 1px ink border and 6px radius.
     - The prefix `flought.com/` is set in `--fl-ink-2`; the input is in ink. Both use Archivo `wdth 62`, 44px.
     - An 8px highlighter bar sits under the typed text.
     - The prefix comes from the configured site origin at render time. It is never hard-coded.
  4. A derived-name line in 14px mono: `Shown as: Ana Ruiz · change`. The visitor types `ana-ruiz` and the page shows "Ana Ruiz". "change" reveals a second, small text field.
  5. A **"What's the page for?"** radio group: eight chips in a 4×2 grid, each 180×56. Every chip holds a 32×56 crop of the real page plus a label.
     - Labels: My work · New release · On tour · My shop · One product · Coming soon · Menu & hours · Bookings.
     - The selected chip gets a highlighter fill.
  6. **Primary CTA** (ink, 56px): "Start flought.com/ana-ruiz →". It reads "Start your page →" until something is typed. The secondary is a text link: "Or browse all designs ↓".
  7. Small print (mono, 12px, `--fl-ink-2`): "Free. Private until you publish. Nothing you type here is saved or sent."

**Above the fold at 1440×820 (usable height):** nav, label, H1, address field, chips, CTA and small print, which together take about 700px. Alongside them, the top 700px of a real, legible, 1:1 creator page: cover, name, the first two blocks.

**Above the fold at 375×667 (smallest common usable height),** in this order:

1. Nav (56px).
2. H1 at 40px over two lines.
3. The prefix `flought.com/` as a 14px mono label above a full-width 60px input with 32px text.
4. The **plate** at the container's 343px width. The renderer's container queries make it render natively at that width, not scaled down. It is clipped to a 320px window showing the cover and the visitor's name. A "Tap to see the whole page" button opens the existing preview dialog.
5. The chips, as a horizontal scroll-snap row 72px tall.
6. The CTA.

The visitor sees their own name on a real page before scrolling. After the first keystroke, a 64px sticky bottom bar appears with the CTA ("Start flought.com/ana-ruiz →"), and content gets matching bottom padding so nothing is covered.

**At 320px:** the H1 is 34px, the input text is 28px, and the prefix wraps above the input. There is no horizontal scroll.

**Interaction.**

- The plate renders a profile built from that template's *hero descriptor*: its theme plus neutral example blocks, tagged "Example". Name and handle are replaced with what the visitor types.
- The avatar becomes a generated initials monogram. It is never someone else's face under the visitor's name.
- Before the visitor types, the plate shows a finished illustrative identity, so the resting screenshot looks complete.
- A chip switches the plate's template with the 200ms crossfade.
- The CTA links to `/studio?new=1&template={id}&handle={handle}&name={name}`. Studio already reads `handle`; `name` must be added to the "Your details" step. Only declared user fields travel. Example blocks never leave the landing.

**How it shows the product.** Within five seconds the visitor sees four things: real rendering, their own identity in real typography, the range between design worlds, and that nothing is published. Personalisation and breadth come through one gesture.

**What sets it apart from competitors.** Be honest here: Linktree's hero also has a "claim your handle" URL input. The difference is that Linktree's input goes straight to signup with nothing to see, while Flought renders your page live as you type. Liinks shows a static fan of other people's pages. Carrd offers a row of thumbnails under "Choose a Starting Point". In the competitor pages researched so far, none rendered the visitor's own name on a real, full-size page in the hero.

**JS cost.**

- Initial: the input, chips and derived-name island come to about 2.5–3.5 KB gzip. That fits inside the ~5.6 KB headroom.
- First paint: the server-rendered resting state is a real-size WebP of the default template, which also serves as the LCP image.
- Deferred: the renderer chunk (14.3 KB gzip, measured) plus a new hero-descriptor module for 8 templates. The target is ≤12 KB. It must be a separate module and must not import `previewContent.ts` or full fixtures, as AGENTS.md requires.
- The deferred code is prefetched on `requestIdleCallback` and swapped in on first focus or keystroke. That is about 26–30 KB deferred in total. The homepage budget script measures only scripts declared in `index.html`, so this won't count against it. Report it anyway, as "deferred hero JS", in every measurement.
- Fonts: each template's fonts load when its chip is selected. Prefetch the default template's fonts on idle.

**Risks.**

1. The visitor's name sits beside example content. Example blocks are visibly tagged "Example", and the caption says so.
2. Handle availability isn't known on the landing, so copy never says "claim". Studio's existing availability gate decides. A debounced check could be added later.
3. Per-keystroke render cost on low-end phones. Target <16ms; pass the input through `useDeferredValue`.
4. The renderer swap must be pixel-aligned with the static image, or the plate visibly jumps.
5. At 320px the plate window is only 320px tall, so the name must sit in the top 200px of every world's header.

### Concept B: "The proof wall" (breadth at real size)

**Layout at 1440px.**

- **No split.** A headline runs across the full container, in Display XL over two lines: "Pick a page that / already looks finished."
- **Below it, one control row:**
  - On the left, job filter chips (radio): All · My work · Music · Tour · Shop · Launch · Food & drink · Bookings · Teaching.
  - On the right, a segmented control, "Show with:" **Example content | One link only | Long text**. It switches every plate between the three captured states: finished, minimal and creator-owned.
  - Previous and next arrow buttons.
- **Then a full-bleed row** that runs past the container edges. Real page plates sit at 390px with 24px gaps and crop marks. About 3.4 plates are visible, so the fourth is cut off, which signals scroll. Native `scroll-snap-type: x mandatory` handles the scrolling.
- **Under each plate:** a mono caption (`POSTER / Gather · for an event`) and a "Use Gather →" link.

**Above the fold at 1440:** the headline, controls and the top ~420px of 3.4 pages.

**Above the fold at 375:** the headline at 38px over three lines, the chips in a scrolling row, the "Show with" control collapsed into a native `<select>`, and plates at 300px wide (about 80% of the viewport, so the next one peeks) showing their top ~380px.

**Primary CTA:** the plates themselves, through "Use {name}". The secondary is "Start blank".

**Interaction.** Native horizontal scroll, the job filter, the content-state toggle, and arrow buttons that scroll by one plate. Plates are an ordered list, and each "Use" link is a tab stop.

**How it shows the product.** Range and robustness are visible at once. The "One link only / Long text" toggle is a confidence move almost nobody makes: it shows how the design survives *your* content, not a stylist's.

**What sets it apart.** Liinks shows a customer gallery lower down its page; Carrd's thumbnails are small. Flought's version is real-size, organised by job, and stress-tested in public.

**JS cost:** 1–1.5 KB gzip, for the chips, toggle and arrows. Images are the main cost: the first four plates load eagerly at about 50–70 KB WebP each, and the rest load lazily. It needs 3 states × 21 templates = 63 captures, regenerated whenever a template changes.

**Risks.**

1. The concept depends entirely on templates being visibly distinct (section 5). A wall of cream pages would make the current problem *more* obvious.
2. Horizontal scrolling is easy to miss with a desktop mouse, so the arrow buttons are mandatory.
3. Image weight and the cost of maintaining the captures.
4. There is no personalisation; the visitor is still browsing other people's pages.

### Concept C: "Paste your links" (transformation)

**Layout at 1440px.**

- **Columns 1–5:**
  - Label `01 — WHAT YOU HAVE`.
  - H1 in Display L over two lines: "Paste your links. / Get a designed page."
  - A 6-line textarea in mono, 16px: "One link per line". It is prefilled with four greyed, clearly fictional example URLs: `open.spotify.com/album/example`, `youtube.com/watch?v=example`, `example.shop/print-04`, `instagram.com/example`.
  - "Clear examples" and "Or import a Linktree username" as tabs.
  - CTA: "Keep this page →".
- **Columns 6–12:** two flat plates side by side.
  - The left plate, 300px, is a plain white "Your links now" list in mono.
  - The right plate, 390px, is the real render.
  - A red-pencil arrow connects matching lines. Each recognised line gets a highlighter mark plus a pencil annotation, for example "→ release card", "→ video", "→ product", "→ social icon".
  - "Suggested design: Sleeve · change", based on the mix of links.

**Above the fold at 1440:** everything.

**Above the fold at 375:** the H1 at 38px, the textarea at 5 lines, and the CTA. The resulting page is **below the fold**, which is this concept's main weakness.

**Interaction.** Client-side URL pattern matching that reuses the existing embed derivation for supported media. It maps links to block types: `audio_track` or media embed, `bento_card` with price, `social_strip`, `map_location`, and `whatsapp_chat` or booking link. Unrecognised links become plain rows. URLs never leave the browser. The Studio handoff goes through `profileDraftStorage`, never the query string.

**How it shows the product.** It answers the switcher's real question: "What happens to *my* stuff?" Recognising content types demonstrates intelligence without the word "AI".

**What sets it apart.** No competitor among those checked turns pasted links into a typed page live. Flought's existing Linktree import becomes the second tab.

**JS cost:** an initial island of 3.5–5 KB gzip (textarea, parsing, recognisers), which is close to the 5.6 KB headroom limit, plus the same ~26–30 KB deferred renderer.

**Risks.**

1. The payoff sits below the fold on phones.
2. The initial bundle is tight.
3. Recognition quality has to hold across messy real URLs.
4. A demo that uses fictional URLs feels less magical.
5. The concept speaks mainly to switchers, not first-timers.

### Ranking and recommendation

| Rank | Concept | Conversion logic | Build risk | Budget fit |
|---|---|---|---|---|
| **1** | **A: Type your name** | Small commitment and early ownership; CTA is personalised; works for first-timers *and* switchers | Medium (renderer swap, per-keystroke render) | Good (≈3 KB initial) |
| 2 | B: Proof wall | Choice through browsing; strong once templates are distinct | Low code, high content dependency | Excellent |
| 3 | C: Paste your links | Strongest for switchers, weakest on mobile | Medium–high | Tight |

**Recommendation: build A as the hero.** B becomes the second section and replaces the current gallery. C becomes the "Bring what you have" section and replaces the current importer block. The landing then argues in a clear sequence: it's yours (A), there's range (B), and your existing links come with you (C).

---

## 4. Whole-landing structure

| # | Section (anchor) | Purpose | Conversion logic |
|---|---|---|---|
| 0 | Nav | Orientation | Start is always one tap away |
| 1 | **Hero A** (`#start`) | Personal proof in five seconds | Typing creates investment; CTA carries `handle`, `name` and `template` |
| 2 | **Proof wall** (`#templates`, alias `#examples`) | Range, organised by job, with the three-state toggle | "Use X" passes the hero's typed handle along, so no work is lost |
| 3 | **Switch** (`#switch`): "Change the whole look. Keep every link." | One fixed content set shown in 4 worlds through a world switcher, using the renderer the hero already loaded | Removes the fear of choosing wrong; demonstrates trial, Apply and undo |
| 4 | **Bring what you have** (`#import`): Concept C | Paste links or a Linktree username, then a private draft | Captures switchers; replaces the current importer section |
| 5 | **Private until you publish** (`#how-it-works`) | One honest Studio capture plus three facts: private draft; try any design before applying; five-step undo | Lowers the risk of starting. Replaces the three-step carousel |
| 6 | **What's true today** (`#proof`) | Honest proof (below) | Builds trust without fabrication |
| 7 | Pricing and FAQ | Existing content, re-set in the new system | Removes the cost objection |
| 8 | **Closing**: the address field again | Same state as the hero ("flought.com/ana-ruiz is a good start.") | Repeats the action at the decision point |
| 9 | Footer | — | — |

Section rhythm: break the "heading left, paragraph right" monotony. Each section has its own composition:

- Hero: split, with the product on the left.
- Wall: full-bleed.
- Switch: one centred plate with the world tabs above it.
- Bring: before-and-after plates.
- How: a single ledger table.
- Proof: a mono ledger.
- Pricing: two columns.
- Closing: ink section.

The proof wall keeps the existing gallery contracts: search, the profession filter (now labelled as jobs), the `?template=` selection URL, the `#examples` anchor, the preview dialog with focus restoration, and "Start blank".

**Honest social proof.** No logos, testimonials or invented numbers.

1. **A "What's true today" ledger.** Verifiable product facts in mono rows:
   - number of designs;
   - what the free plan includes;
   - "Drafts are private until you publish";
   - "Switch designs without losing content";
   - "Import from Linktree".
   A row about page weight or speed appears only if it is measured on a real published page and dated.
2. **Measure on demand.** The existing `/audit` route can compare a visitor's current page with a Flought page live. A measurement the visitor runs counts as proof; a claim we make doesn't. Label it as a sample audit, per PRODUCT.md.
3. **The founder's own page** as the first real example, with a dated, signed note from a real person.
4. **A founding-pages offer**, only if you approve it (Q5): "The first 100 published pages can be featured on this wall, with permission." Real pages then replace the illustrative ones over time, and each one is labelled with its source.

---

## 5. Template system

### Audit

**Clusters in the finished state:**

| Cluster | Templates | Why they merge |
|---|---|---|
| Cream editorial | Journal, Press, Learn, Persona, Table, Corner | Warm paper background plus serif title plus bordered rows |
| Pale sans | Canvas, Market, Index, Resume, Launch, Relay | Pale tint plus grotesk plus outlined rows |
| Dark image-led | Frame, Sound, Motion | Dark background plus photographs; Frame and Motion nearly identical with creator content |
| Coloured cards | Practice, Gather, Club | Distinct only by card fill colour |

**In the creator-owned state:** about four looks. The pale-sans and cream clusters differ only in background hue.

**Root cause.** All 18 share the `ProfileHeader` order and the `LinkCard` row. Presentations change cover radius and height and title size, nothing structural. Distinctness has to come from *structure* (header silhouette, card anatomy, page edge), not from hue.

### New structural primitives (CSS-first, additive)

Each world adds **new** `presentation` values to `PRESENTATIONS` and to validation. **The existing eight values and their CSS stay byte-for-byte**, so every saved page renders exactly as it does today. Only new drafts and explicit template application opt in, through the existing "Previous design / try the update" mechanism. Nearly everything is achievable in CSS on top of the current DOM:

- **Overlay title:** grid-stack `.profile-cover` and `.profile-header-body` in one grid area.
- **Numbered rows:** CSS counters.
- **Dotted leaders:** a flex pseudo-element.
- **Sticker rotation:** `nth-child`.
- **Sleeve-from-name when there's no artwork:** an `aspect-ratio: 1` header body. It applies when `[data-cover-visible]` is absent.

Keep all of these under `:where(...)` at the same low specificity as the current presentation CSS.

### Eight design worlds

| World | Palette (bg / ink / muted / accent) | Type (title / body) | Header silhouette | Card anatomy | Radius | Zero-image state |
|---|---|---|---|---|---|---|
| **Paper** (editorial serif) | `#F3EEE3` / `#1D1A15` / `#5E574B` / oxblood `#8C2A1C` | **Instrument Serif** (new) / Crimson Pro | *Masthead*: 1px over 3px double rule, small-caps issue line ("No. 01 — Essays"), left title 52–64px, italic bio; avatar 40px square at the end of the issue line if present | *Rule*: no box, hairline separators, tabular "01" numerals, 22px serif title, optional 4:5 B&W thumbnail on the right | 0 | Masthead plus numbered list reads as a finished contents page |
| **Darkroom** (cinematic) | `#0B0B0A` / `#ECE8DF` / `#9A958A` / warm `#E6BD7B` | Instrument Serif or Geist uppercase / Inter | *Overlay*: full-bleed cover with no page inset (Frame 4:5; Motion 2.39:1 letterbox with black bars), title bottom-left over a `#0B0B0A` 0→70% scrim, mono handle | *Bleed*: edge-to-edge image, radius 0, mono caption below (`01 / Title — subtitle`; Motion adds timecode) | 0 | 64px title on black, one warm 1px rule, "Index of work" list |
| **Sleeve** (release, colour-drenched) | Sound `#1A1446`, Relay `#2A0F0B`, Release `#0F2A22` / `#F4F1FF` / 70% ink / Sound `#B9F25A`, Relay `#FFB38A`, Release `#FF8FE0` | Space Grotesk 700 / Inter, JetBrains Mono for metadata | *Sleeve*: 1:1 artwork at content width, then the title and an "OUT NOW · EP · 6 tracks" line | *Track*: numbered rows with duration or date right-aligned in tabular mono; primary = accent-filled "Listen" block with a 2×2 service grid | 4px artwork, 0 rows | The title is set *inside* a 1:1 accent square: a generated typographic sleeve, no image needed |
| **Poster** (Swiss / brutalist) | Gather `#FF5A1F`/`#120E0A`; Tour `#1E33FF`/`#F2F0E8`; Launch `#E4FF3F`/`#121410`; Canvas `#F2F0E8` with red `#E8380D`, blue `#1E33FF`, yellow `#FFD21F` | **Anton** (new), uppercase / Space Grotesk | *Poster*: no avatar by default; title fills the width at `clamp(56px, 24cqi, 120px)`, `lh .86`; date/venue strip between 2px rules | *Slab*: 2px ink border, radius 0, hard shadow `6px 6px 0` ink, uppercase title | 0 | Type is the image; a single link reads as a finished poster |
| **Sticker** (playful) | Corner `#FFF4D6`, Club `#FFD9E8`, Learn `#DDF3E4` / `#1B1B1B`; card cycle `#FF7A59 #6C8CFF #FFD23F #3DDC97` | Outfit 800 / Outfit 400 | *Sticker*: die-cut avatar (6px white outline plus 2px ink stroke, −6°); name on a rotated label block | *Tag*: radius 18, 2px ink, `4px 4px 0` shadow, rotations −1.5° / +1° / 0, fills cycle the palette | 18 | Name label plus one big sticker card |
| **Terminal** (mono) | `#0A0D0A` / `#9DF07A` / `#6F8F66` / amber `#F5D90A` | JetBrains Mono throughout | *Prompt*: `~/handle $ whoami` line, 32px mono name, bio as a `# comment`; optional square avatar | *Line*: `[01] Title ........ ↗` with dotted leader, subtitle `└ …`, no borders; badges as `[live]` | 0 | Already image-free by design |
| **Portrait** (photo plus glass) | Persona: photo background with 0.45 overlay at text areas / `#FFFFFF`; Practice: portrait over `#1F3A2E` | Instrument Serif / Inter | *Glass*: Persona uses a full-page photo background and frosted header card; Practice puts the photo in the top 56% and solid green below, with cards crossing the seam | *Frost*: `rgba(255,255,255,.16)`, 18px backdrop blur, 1px `rgba(255,255,255,.28)` | 20 | Solid `#1F3A2E` with a large outlined monogram at 30%; never a stock photo |
| **Storefront** (clinical commerce) | `#FFFFFF` / `#0A0A0A` / `#6B6B6B` / plate `#F2F2EF` | Geist 600 / Geist | *Product*: small brand row at the top, then a 1:1 hero product on a plate | *Tile*: 2-column squares on plates, 15/600 title, tabular price; primary = full-width black 56px "Buy — $32" | 12 images, 999 buy button | The plate shows the product name set large on `#F2F2EF` |

Contrast for every text pair above was checked against WCAG AA; each is ≥4.5:1, or ≥3:1 for text 24px and up. Re-verify with the existing automated palette checks.

**Fonts.** Two creator fonts are added: Anton (one weight) and Instrument Serif (regular and italic). Each is an estimated 15–30 KB woff2. They follow the same pattern as `src/lib/fonts.ts`: `preload: false`, and the browser downloads them only on pages that use them. Every page that declares the font variables gains about 1 KB of `@font-face` CSS. `FontId`, validation and the Studio font picker all need the new IDs. Instrument Serif replaces Playfair in the new templates, because Playfair reads as "wedding invitation". Playfair stays available for saved pages.

### Mapping the existing 18, plus merges and new templates

| Template | World | Action |
|---|---|---|
| Journal | Paper | Rebuild; **absorbs Press** (adds an optional "Press kit" link field) |
| Press | — | **Merge into Journal.** Hide it from the gallery; keep the definition resolvable so saved pages and "Previous design" still work |
| Table | Paper (menu dialect: centred, small caps, dotted price leaders) | Rebuild |
| Resume | Paper (CV dialect: date column and role column from 360cqi) | Rebuild |
| Frame | Darkroom (stills, 4:5, white space) | Rebuild header and cards; keep the imagery |
| Motion | Darkroom (letterbox 2.39:1, timecode) | Rebuild; new film stills, separated from Frame |
| Sound | Sleeve | Rebuild; **replace the orb artwork** |
| Relay | Sleeve (episodes as tracks) | Rebuild; **replace the ribbon artwork** |
| Gather | Poster (one event, giant date) | Rebuild |
| Canvas | Poster (Swiss grid portfolio, numbered projects) | Rebuild |
| Launch | Poster (**repurposed as the "Coming soon / waitlist" job**: email capture first, launch date) | Rebuild, keep the ID |
| Corner | Sticker (neighbourhood café; hours as a sticker) | Rebuild |
| Club | Sticker | Rebuild |
| Learn | Sticker (numbered lesson stickers) | Rebuild |
| Index | Terminal | Rebuild (currently light) |
| Persona | Portrait (full photo background) | Rebuild |
| Practice | Portrait (split photo and green) | Rebuild |
| Market | Storefront (multi-product) | Rebuild |

**New job-to-do templates** (four new, giving 21 in total):

| New template | World | Job | Blocks used (existing types) | Declared setup fields |
|---|---|---|---|---|
| **Release** | Sleeve | "My single or album is out / coming" | `audio_track`/`media_embed`, link grid, `lead_capture` | Name, handle, release title, release date, one streaming URL, optional cover |
| **Tour** | Poster | "I'm on tour" | `tour_date` list as the hero, ticket links | Name, handle, up to 3 dates (date, city, venue, ticket URL) |
| **One Thing** | Storefront | "I sell one item" | `bento_card` with price, detail images in a native scroll-snap row, one buy link | Name, product title, price, buy URL, optional image |
| **Shipped** | Terminal | Indie builders: projects plus changelog | link rows with `[live]/[beta]` badges, `lead_capture` | Name, handle, up to 3 project URLs |

Resulting distribution:

| World | Count | Templates |
|---|---|---|
| Paper | 3 | Journal, Table, Resume |
| Darkroom | 2 | Frame, Motion |
| Sleeve | 3 | Sound, Relay, Release |
| Poster | 4 | Gather, Canvas, Launch, Tour |
| Sticker | 3 | Corner, Club, Learn |
| Terminal | 2 | Index, Shipped |
| Portrait | 2 | Persona, Practice |
| Storefront | 2 | Market, One Thing |

The rule inside a world: **no two templates share a header silhouette** (for example, Frame 4:5 versus Motion letterbox; Gather's giant date versus Tour's date list).

Every starter takes only its declared fields. Example identities, dates, prices, venues and media IDs stay in the preview fixtures. Each template ships with authored finished, minimal (one link, no images) and creator-owned states, and the zero-image column above is that template's minimal design.

---

## 6. Phased build order

Every phase also re-runs `npm test`, `npm run typecheck`, `npm run lint`, the homepage budget, and checks at 320/375/768/1024/1440. Those are necessary but never sufficient. Each phase is accepted on the visual criteria below.

| Phase | Scope | Visual acceptance (what a reviewer must see) | Show the owner before starting the *next* phase |
|---|---|---|---|
| **0. Concept stills** | Static HTML/CSS mockups of hero A, B and C at 1440 and 375, built as scratch files outside `src/app` (avoids the stale `.next/dev/types` issue) | All three concepts are visually different from each other and from the current hero; nothing rotated, glowing or capsule-shaped | 6 stills (3 concepts × 2 widths). **Owner picks the hero.** |
| **1. World primitives + 4 flagships** | New presentation values and CSS; Frame (Darkroom), Sound (Sleeve), Gather (Poster), Journal (Paper); new imagery following the grading rules; Instrument Serif and Anton | **Squint test:** at 25% scale in greyscale, the 4 creator-state captures are instantly told apart by silhouette alone. Each zero-image state looks deliberately designed, with no empty cover box. No banned imagery. All 8 original presentation values render pixel-identical to before (before/after diff of saved fixtures) | 4 × 3-state contact sheet, 390px and 1440 captures, and the saved-page identity diff |
| **2. Brand chrome + hero A** | Tokens, Archivo, hairline nav, page plate, hero with lazy renderer, 4 chips (the flagships) | At 1440×820: H1, address field, chips and CTA, plus ≥600px of a legible 1:1 page, nothing overlapping. At 375×667: the typed name is visible on the page before scrolling. At 320: no horizontal scroll, prefix wraps. No cobalt, gradient or glow in landing chrome. Every text pair is AA; the pencil focus ring shows on every control. Reduced motion: switching is instant. Initial scripts ≤209,647 gzip; deferred hero JS reported and ≤35 KB | Built captures at 4 widths plus a 20-second screen recording of typing a name and switching 4 chips; a keyboard-only run-through |
| **3. Remaining worlds** | Sticker, Terminal, Portrait, Storefront; rebuild the other 13; merge Press | 21 × 3 contact sheet: a reviewer sorts the creator-state captures into 8 worlds without labels, with no mistakes; within each world no two headers share a silhouette; no two templates share a cover or avatar asset | Full contact sheet, the blind sort result, and 320px captures of all 21 |
| **4. Job templates** | Release, Tour, One Thing, Shipped; Launch repurposed | Each job's main action is the most visually prominent element in the first 600px; each one is complete with only its required setup fields filled in (no example data leaks — functional test plus capture) | 4 new templates × 3 states, plus the Studio setup screens for each |
| **5. Landing body** | Proof wall with 3-state toggle, Switch, Bring-what-you-have, Private-until-publish, What's-true ledger, closing field; hero chips grow to 8 | Each section has its own composition (no repeated heading-left/paragraph-right); the wall shows real 1:1 plates at 1440 and 300px plates at 375 with the next one peeking; the ledger contains only verifiable facts; no logos, testimonials or unmeasured numbers | Full-page captures at 1440, 768 and 375 |
| **6. Studio chrome** | Bring Studio onto ink, highlighter and pencil (replacing cobalt), keeping the `:where(...)` low-specificity rule | Primary actions and selected states keep their look over generic buttons; toolbar is correct at 320 and 375; previews are untouched by chrome styles | Studio captures at 320, 375 and 1440, including selected and error states |

---

## 7. Open questions for the owner

1. **Brand colour.** Do you approve retiring cobalt for ink + highlighter `#E4FF3F` + red pencil, first on the landing (phase 2) and then in Studio (phase 6)?
2. **Fonts.** Do you approve three Google font families: Archivo for the brand, and Anton and Instrument Serif for creator pages? Each loads only where it is used. Archivo is roughly 50–90 KB on marketing pages; the other two are about 15–30 KB each.
3. **Catalogue changes.** Is it OK to merge Press into Journal, repurpose Launch as the waitlist template, and add Release, Tour, One Thing and Shipped (21 designs)? Pages already saved with Press or Launch keep rendering exactly as they do now.
4. **The hero's promise.** Is `flought.com/{handle}` the address you'll actually launch with? The hero will print it at display size, so it must be true.
5. **Honest proof.** Will you put your own published page and a signed founder note on the landing? Do you want the "first 100 pages can be featured, with permission" offer?
