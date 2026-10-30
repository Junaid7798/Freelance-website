# Flought upgrade audit: landing and Studio (31 Oct 2026)

Read-only audit. Nothing in the repo, production or billing was changed.

**Evidence.** Live site captured with headless Chrome on 31 Oct 2026. Screenshots are in
`C:/Users/Junaid/AppData/Local/Temp/claude/e--17-10-something/8a836a9e-1207-4993-8a89-b2cbb4f9078c/scratchpad/pw/design/`
(the filenames below refer to that folder; capture scripts `cap.mjs`, `cap2.mjs`, `js.mjs`, `sheet.mjs` are there too).
Code read from this worktree (`fix-auth-ux`, `0ae1c8d`, the same as `origin/main` and live).

Labels used: **[seen]** = rendered and looked at. **[code]** = inferred from source, not rendered. The signed-in Studio was **not** rendered (the test account is deleted). The only rendered view of the signed-in Studio is the capture embedded in the landing "How it works" section (`land1440-s3.png`).

---

## A. Landing page

### A1. What looks weak or generic today

1. **The best asset is hidden.** [seen] `template-thumbs-sheet.png` shows the 20 real-render template thumbnails in `public/templates/*.webp`. They are strong: Sound (lime on black), Frame (photo folio), Gather (poster), Corner and Market. The homepage shows none of them. The "Your purpose. Your starting point." section is a **text-only list** of names with arrows (`land1440-s2.png`, `land390-s2.png`). This is the biggest single miss.
2. **The hero looks like a settings panel, not a showcase.** [seen] `land1440-hero0.png`: a beige box with a "ILLUSTRATIVE PAGE" header bar, a tab picker and a cropped compact render, about 340px wide. Beige on porcelain gives little contrast. Nothing moves after 3 seconds (`land1440-hero3s.png` is identical to `hero0`). The headline type pairing is good. The image under it does not live up to it.
3. **Too many disclosure labels.** [seen] "Illustrative page" appears on the hero and on each of the 4 style cards, and "Illustrative creator. No page is published in this demo" appears in the story section. Disclosure is required (DESIGN.md), but one clear line per section is enough. Right now the labels read as clutter.
4. **The style gallery repeats one person 4 times.** [seen] `land1440-s1.png`, `land1440-s2.png`: Signal, Relief, Mallow and Lens all show "Avery Stone", cropped mid-card. The labels "Neo-Brutalism / Neumorphism / Claymorphism" are designer jargon the audience does not use. On mobile the cards are cut off by a sideways scroll (`land390-s2.png`).
5. **The same headline formula appears 5 times.** [seen] Every section uses "Bold sentence. *Italic serif sentence.*" ("All your worlds. *One place.*", "Find your *point of view.*", "Your purpose. *Your starting point.*", "A few choices. *A page of your own.*", "A good beginning. *At any stage.*"). Repeated this often, it stops feeling like a voice and feels like a template.
6. **The "How it works" product shot is too small to read.** [seen] `land1440-s3.png`, `land390-s4.png`: the Studio capture is about 0.4x scale and the text in it cannot be read. On mobile, four separate controls stack up: the 01/02/03 list, "Play the walkthrough", a legend and "Find your starting point".
7. **Pricing contradicts itself across pages.** [seen]
   - The landing shows a "Free $0, Available now" card and Pro at "$6 / month, $48 per year" (`land1440-s4.png`, `land1440-s5.png`).
   - `/pricing` shows "$36 / year, early-customer price: 99 of 100 places left" and no Free card (`price1440-s0.png`).
   - DESIGN.md says there is "no permanent free plan".
   - The landing says "Twenty ready-made templates"; the plan card says "All 18 templates" (`StyleGallery.tsx:57`, `PlansAndQuestions.tsx:29`).
8. **The final CTA band is mostly empty.** [seen] `land1440-s6.png`: a lavender field with a faint giant logo arc and the third headline style on the page ("Open up *your world.*"). The footer logo is indented further than the content column above it.
9. **Small inconsistencies.** [seen]
   - The nav "Open Studio" button is black on the landing but cobalt on /pricing.
   - The Studio sign-up screen uses a plain "flought." text wordmark instead of the logo (`studio1440-hero3s.png`).
10. **No real creator proof exists yet, so don't fake it.** [seen]
    - `/junaid12` is a name with nothing else (`pg-j12-hero3s.png`).
    - `/junaid` shows five "Featured card (copy)" rows (`pg-j-hero3s.png`).
    - `/qa-t6a-persona` is a QA page ("Tess Sixa-Test… QA test page") listed in **`/sitemap.xml`** (`pg-qa-hero3s.png`).

    Proof on the landing has to come from real renders of templates, not from user pages.

**What is already good (keep):**
- Porcelain/ink/cobalt chrome, the Geist plus Instrument Serif italic pairing, generous whitespace.
- The FAQ (`land1440-s5.png`).
- No layout shift (CLS 0 measured at 1440).
- The LCP element is the hero image at about 830 ms in headless desktop (not a Lighthouse number).
- **`/for/musicians` is the best-looking page on the site** (`for-mus1440-hero.png`, `for-mus-hero3s.png`): a dark band, real photography and a real Sound render overlapping it. The main landing should learn from it.

### A2. Direction: "The Wall" (one concept)

**What it is.** The landing is a wall of real pages, hung like prints in a gallery. Each one has a small **wall label** naming the template, who it is for, its type pairing and its two colours ("Sound. For musicians and DJs. Big Shoulders / Inter. Lime on black.").

**Why it works.**
- Creators judge us by how good their page will look, so we show the pages large and almost nothing else.
- It is original. Liinks and Linktree lead with a phone mockup and a handle field. Nobody presents link pages as a curated, captioned collection.
- The wall labels do the "typography and colour" selling without any jargon.

**Rules.**
- Chrome stays porcelain/ink/cobalt.
- The wall itself sits on an **ink band** (`--brand-ink #171B24`), taken from `/for/musicians`, so the template colours glow.
- No tilted phone fans, orbs or purple glow (DESIGN.md "Avoid").

**Section order:**

| # | Section | Content |
|---|---|---|
| 1 | **Hero** | Porcelain top: headline, subhead, a handle claim field `flought.com/[yourname]` plus a primary CTA, and one disclosure line. Directly below, a full-bleed **ink wall** of 5 real renders at true phone scale (Sound, Persona, Frame, Gather, Corner), straight, not tilted, each with a wall label. Desktop: all 5 visible, centre one larger. Mobile: native horizontal scroll-snap, first card peeking. |
| 2 | **Proof** | No testimonials (none exist). Three plain, checkable facts in a row: "18 designed templates", "14 days of Pro, no card", "Bring your Linktree in one paste". Then one "before / after" pair: a plain Linktree-style list next to the same links in Journal. Both are real renders; the Linktree side is a neutral list we render ourselves, not a screenshot of their product. |
| 3 | **How it works** | Three steps, each paired with **one large, readable crop** of the real Studio (template picker, colour/font panel, publish bar with live URL). Crops at 1:1 pixel scale, not one tiny whole-app shot. |
| 4 | **Templates** | Grid of real thumbnails from `public/templates/*.webp`, 8 featured with a "Browse all 18" link, filter chips by profession. The existing on-demand preview dialog stays. Replaces both the text list and the Signal/Relief/Mallow/Lens gallery. |
| 5 | **Pricing** | One honest card set driven by `getPublicOffer`, identical to `/pricing` (same numbers, same early-customer line, same template count). |
| 6 | **FAQ** | Keep as is; add "Can I use my own domain?" (answer: not yet, as PRODUCT.md says). |
| 7 | **Final CTA** | Repeat the handle claim field over a strip of 3 renders (Market, Practice, Motion) on the ink band. Remove the empty lavender field and logo arc. Fix the footer logo alignment. |

### A3. Imagery

- **Primary:** actual renderer output only. Use the existing `public/templates/*.webp` and `public/showcase/hero/*-compact.webp` plus full captures. Re-capture with the real renderer at 2x for the wall: 390px-wide device frame, hydration and image complete per AGENTS.md. Every image is labelled "Example page" once per section.
- **Photography inside the renders** comes from Codex image generation. Run it through the DESIGN.md cull checklist: no text or signage, no real likeness, consistent grade, legible at 320px. Six briefs:
  1. **Sound cover.** Square record-sleeve still life: matte black vinyl sleeve with a torn lime paper strip, hard side light, deep black background, film grain, no text.
  2. **Frame cover.** Coastal architecture at dusk: pale limestone arch framing a calm sea, warm low sun, long shadow, medium-format look, muted silver palette.
  3. **Persona portrait.** Creator at a sunlit studio table, mid-thirties, natural expression, linen shirt, rust and cream tones, shallow depth, eye level, no jewellery logos.
  4. **Gather event image.** Small lecture hall from the back row, warm wood, audience silhouettes, one speaker lit on stage, teal-ink shadows, no visible screens or text.
  5. **Corner hospitality.** Café doorway in morning light, green-painted wood, two bistro chairs, a pastry tray on the table, no signage, warm olive and cream grade.
  6. **Market product.** Small framed print leaning on a plaster wall, red circle and black block composition, soft daylight from the left, matte paper texture, vermilion and cream.

### A4. Motion and the JS budget

- **anime.js is not on the live landing.** The live homepage (`fix-auth-ux`/`main`) has no `animejs` dependency. Motion today is a 35-line IntersectionObserver reveal (`LandingMotion.tsx`) plus CSS. anime.js 4.5.0 exists only on the local `feat/studio-s0-schema` branch (`src/components/landing/motion/hero.ts`). **Decision: do not add anime.js to the homepage.** Budget left is about 2.6 KB against the 209,647-byte cap, and even anime's core module would take most of that.
- **Principles.**
  - The wall arrives in one pass: cards rise 16px and fade in, staggered 60ms, 550ms total, using the existing `cubic-bezier(.16,1,.3,1)`.
  - The centre card scrolls its full-length capture once (about 4s), then stops. The LCP image is never faded from 0.
  - Use CSS `@keyframes` plus `animation-timeline: view()` where supported, with a static fallback. Zero JS.
  - Respect `prefers-reduced-motion`.
  - No loops, no pinned scenes.
- **What to remove or lazy-load to afford the new visuals** (measure each with `scripts/measure-home.mjs`; numbers come from that script, not from my capture):
  1. **Remove `StyleGallery` and the lazy `VisualDesignConfigurator`** from the homepage (a `visualDesign` chunk loads at idle). Move the 4 visual systems into Studio, where they already exist.
  2. **Make the templates grid a server component.** Today `OriginalTemplateGallery` is a client component with `useSearchParams` and filters. Render the 8 featured thumbnails statically. Load filters and the dialog only on click (dialog is already lazy).
  3. **Make `PublishingStory` static.** Today it is a client stepper with `useState`/`useEffect`. Replace it with a server component and CSS-only step highlighting.
  4. **Trace why a chunk containing `supabase` loads on the homepage** at network idle (observed). If it comes from the root layout or the nav, keep it off `/`; `useNavSession` already uses `fetch('/api/account')` only.
  5. **Keep `HeroShowcase` as a client island** only if the template picker stays. Recommended: a static wall plus the claim form as a tiny client island (input to `/studio?new=1&handle=`).

### A5. Type and colour (existing tokens only, `src/styles/globals.css`)

- Use the italic serif accent once, in the hero only. All other section headlines go plain Geist 550 at `clamp(2.6rem,5vw,4rem)` (DESIGN.md section-headline).
- Use `--brand-ink` (`#171B24`) as the background of the wall bands, with `--background` (`#FCFCF9`) for text on ink and `--brand-accent-soft` for the wall labels' small caps.
- One primary colour for every CTA: `--brand-accent` (`#3155E7`). Make the nav "Open Studio" button cobalt on every page.
- Wall labels: Geist Mono 12px uppercase tracking `0.08em` for the meta line, Geist 15px for the name. Twelve px is the floor (DESIGN.md).
- Cut the lavender final band (`--brand-accent-soft` as a full-section fill reads washed out). Keep the soft wash for the Pro card only.

### A6. Copy (owner's voice: short, concrete)

- **Eyebrow:** "Link in bio, made properly"
- **Headline:** "A page as good as *your work.*"
- **Subhead:** "Pick one of 18 designed templates, add your links, and share flought.com/yourname. 14 days of Pro free, no card."
- **Primary CTA** (with handle field): "Claim your page". **Secondary:** "See all templates".
- **Disclosure line under the wall:** "Example pages. Names and photos are made up."
- **Proof row:** "18 designed templates · 14 days of Pro, no card · Bring your Linktree in one paste"
- **Final CTA:** "Your page could be live in five minutes." The number is a promise, so test it before using it; otherwise use "Your page, live tonight."

---

## B. Studio: 10 improvements ranked by value/effort

Base for all ten: the three tabs Content / Appearance / Settings (`page.tsx:36`). Share actions render at the **bottom of the edit column, only after publishing** (`StudioPageChrome.tsx:61`). Undo lives separately in the Content section header and in the Appearance header. The plan and checkout sit inside Settings > "Your account". The page heading is the marketing line "Your page, your world." next to a "New page" button (`page.tsx:159`; seen in `land1440-s3.png`). The mobile Edit/Preview switch is rendered twice (`StudioToolbar.tsx:34` and `page.tsx:181`).

| # | Improvement | Why | Files likely to change | Size |
|---|---|---|---|---|
| 1 | **Publish/Share bar in the toolbar.** A live URL chip `flought.com/handle` with a Copy button and View; states "Draft, not live yet" / "Live" / "Live · unpublished changes". Remove the bottom-of-column `ShareActions`. | The one thing every creator needs after publishing, today buried below the fold. [code] | `StudioToolbar.tsx`, `StudioPageChrome.tsx` (ShareActions), `src/lib/studio/statusChip.ts`, `src/app/studio/page.tsx`, `studio-controller.css` | S |
| 2 | **Sign-up screen shows the chosen template.** The `template=persona` render sits beside the form ("You're starting with Persona"); use the real logo lockup. | [seen] `studio1440-hero3s.png`, `studio390-hero3s.png`: the template choice is invisible at the moment of commitment; the wordmark is off-brand. | `StudioStart.tsx`, `StudioPageChrome.tsx` (StartShell), `studio.css` | S |
| 3 | **Replace the marketing heading with a page identity row.** Avatar, name, `/handle`, plan badge. Move "New page" into the profile switcher menu. | It frees about 90px and tells you which page you are editing. [code] | `page.tsx:159`, `StudioToolbar.tsx`, `studio.css` | S |
| 4 | **"Published!" sheet after the first publish.** URL, Copy, "Add to your Instagram bio" steps, View page. | The emotional payoff; drives sharing. | new `StudioPublishedDialog.tsx` (reuse `StudioDialog.tsx`), `page.tsx` | S–M |
| 5 | **One Undo/Redo in the toolbar**, plus Ctrl/Cmd+Z. History is already shared and chronological (PRODUCT.md). | Today it sits in 2 places and is hidden on Settings. | `StudioToolbar.tsx`, `ContentPanel.tsx:197-198`, `AppearancePanel.tsx:58-60`, `useStudioHistoryControls.ts` | M |
| 6 | **Plan/trial state always visible.** Chip "Pro trial · 9 days left" or "Free · 3 of 5 links" opens a "Plan" section at the top of Settings. | Billing is live (PR #46); users cannot see their status without digging. | `StudioToolbar.tsx`, `SettingsPanel.tsx`, `PlanCheckout.tsx` | M |
| 7 | **Publish checklist / empty state.** "Add a photo · Add one link · Pick your address" with ticks. Warn before publishing default titles ("Featured card (copy)"). | [seen] `/junaid12` went live empty; `/junaid` went live with placeholder titles. | `ContentPanel.tsx`, publish-reason logic in `src/lib/studio/*`, `BlockRow.tsx` (duplicate naming) | M |
| 8 | **Rename the IA, keep 3 tabs.** Content / **Design** / Settings. Inside Design: "Template · Colours & fonts · Advanced" instead of "Templates · Quick style · More options". | Plainer words; no structural risk. | `page.tsx` (TABS label only; keep the `EditorTab` id), `AppearancePanel.tsx`, `StylesPanel.tsx` | S |
| 9 | **"Change template" button on the preview header.** Opens the existing trial flow (Apply/Cancel/Compare). | Template switching is the most loved action and currently sits 2 levels deep. | `StudioPreview.tsx`, `PreviewViewport.tsx` | S |
| 10 | **Mobile: one bottom bar** with Edit · Preview · Publish (and Share once live). Remove the duplicate switch. | Thumb reach; one control instead of two. Verify at 320/375. | `StudioToolbar.tsx`, `page.tsx:181`, `studio-controller.css` | M |

**Do not touch:**
- Freeform/canvas builder internals: `CanvasPlacement*.tsx`, `FreeformLayoutControls.tsx`, `CustomLayoutControls.tsx`, section/grid mutation code.
- Frozen engine goldens (`tests/fixtures/engine-legacy-profiles.json`, never regenerate hashes) and renderer CSS under `data-engine="2"` / `data-custom="1"`.
- Writer-version / 426 save handling and `profileDraftStorage`.
- Billing RPCs and the checkout logic inside `PlanCheckout` (move it, don't rewrite it).
- Autosave: tempting, but it collides with writer compatibility and draft/publish semantics. Not now.

---

## C. Phased build plan (solo, limited time)

Model use: **Sonnet builds, Opus reviews** each PR against the screenshots and this audit. Haiku only for capture runs.

**Acceptance for every phase:**
- Screenshots at 320 / 375 / 430 / 768 / 1440 for every changed surface.
- No horizontal overflow; CLS 0.
- Homepage JS at or under 209,647 gzip bytes via `scripts/measure-home.mjs` and `home-budget.mjs`.
- Lighthouse mobile at least 90 on `/` (Performance and Accessibility). Not measured in this audit; must be run.
- `npm test`, `npm run typecheck` and `npm run lint` clean.
- Studio toolbar checked at 320 and 375 (AGENTS.md).

### Phase 1: one session, low-risk quick wins

1. Landing: replace the text template list with the real thumbnail grid (8 featured, server-rendered, existing `/templates/*.webp`, lazy below the fold, fixed dimensions).
2. Landing: fix the pricing contradictions. Use one template count everywhere (count `TEMPLATES` in `src/lib/templates/catalog.ts`). The landing plan cards reuse the same `getPublicOffer` copy as `/pricing`, including the early-customer line.
3. Landing: cut the "Illustrative page" labels to one line per section; make the nav button cobalt everywhere; fix the footer logo alignment; remove the empty lavender final-band art.
4. Remove QA and test handles from `sitemap.ts` (exclude `qa-*`, or require a minimum of content).
5. Studio #1 (share bar in toolbar), #2 (template on sign-up plus real logo), #3 (identity row).

Checks: the above, plus the homepage JS delta at or below 0 (the grid change should save bytes).

### Phase 2: the Wall plus the post-publish loop (2–3 sessions)

1. Generate the 6 image briefs with Codex. The owner culls. Re-capture the renders at 2x.
2. Build the new hero (handle claim plus ink wall with wall labels), the proof row, and 3 readable Studio crops for How it works.
3. Remove `StyleGallery`, `VisualDesignConfigurator` and the client `PublishingStory` from `/`. Trace and remove the homepage supabase chunk. CSS-only motion.
4. Apply the copy changes (A6).
5. Studio #4 (Published sheet), #5 (single undo), #6 (plan chip), #9 (Change template on preview).

Checks: Opus side-by-side review of old vs new at 375 and 1440; Lighthouse mobile at least 90; LCP image not faded; reduced-motion static scene complete; the owner approves the hero from real screenshots before merge.

### Phase 3: depth (2 sessions)

1. Studio #7 (publish checklist and empty states), #8 (IA renames), #10 (mobile bottom bar).
2. A `/templates` page with full filters and all thumbnails, so the homepage stays light.
3. Bring the `/for/*` pages onto the Wall system (they are already closest to it).
4. When real creators consent, swap one wall slot per audience for a real published page and label it as real.

Checks: as above, plus a scripted first-run (sign-up, template, publish, copy link) under 60s, and the 320px toolbar and bottom bar with no overlap.
