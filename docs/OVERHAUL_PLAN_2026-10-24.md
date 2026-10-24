# Flought overhaul plan

24 October 2026. Planning document only. No phase starts until the owner approves it. Supersedes the phase lists in `DESIGN_DIRECTION_2026-10-23.md` (rejected) and the roadmap in `DESIGN_DIRECTION_V2_2026-10-23.md` (kept as reference for worlds, motion and Studio ideas).

Inputs: owner feedback through 2026-10-24; four read-only reviews in `docs/review/` (backend, Studio, public side) and the V2 direction; Codex image generation (verified working); five directed-template prototypes in `docs/prototypes/directed-page/`; a screenshot of a competitor's audience menu (13 audience types).

## 1. What we are building

A link-in-bio product where a creator picks a rich template for **their kind of work**, changes their details in a few taps, and publishes. Later they can restyle it completely (colours, fonts, buttons, motion, logo) from one simple panel, or build their own design and submit it to the public gallery.

Three rules decide every choice:

1. **Intentional.** Every template, block and control exists for a named audience and a named job. Nothing is decoration.
2. **Alive.** Each template has its own motion, button and link behaviour. A static card list is not acceptable.
3. **Original.** We learn from competitors, never copy their structure, copy, imagery or layouts. The differentiators are the directed-page feel, per-audience depth, one-panel customization and community-submitted designs.

## 1b. What the competitor PDF shows (added 24 Oct, after reading it)

Source: the owner's 23-page PDF print of the competitor's "Our Customers" gallery (about 200 real customer pages shown as phone-size thumbnails, read from low-resolution contact sheets, so details are approximate).

**Their taxonomy.** 13 filters plus "All": Digital Creators, Video & Photography, Apps & Services, Art & Design, Music & Performance, Brands & Commerce, Communities, Fitness & Coaching, Travel & Real Estate, Fashion & Beauty, Food & Drink, Tech & Gaming, Influencers & Bloggers. It is a *showcase of real customers*, not a set of starter templates.

**What the pages teach us**
1. **Variety comes from the customer's own branding more than from the template.** The pages differ in header photo, logo, colour field, imagery and content. A page looks "theirs" because they customized it. This confirms the customizer and brand kit are as important as template count, and that template quality is about being a rich starting point.
2. **Features visible on real pages that our blocks must cover** (we implement our own versions, we do not copy their layouts): full-bleed photo header; round avatar or logo header; large image cards with titles (poster-style tiles); link cards with thumbnails; embedded video and music players; email signup inside the page; dropdown or accordion sections (for example choosing a city); tab-like page sections; event and ticket cards; product cards with price and "new" badges; booking and enquiry buttons; follow, share and search controls at the top of the page; coloured and gradient full-page backgrounds.
3. **Coverage gaps in our taxonomy:** Travel & Real Estate, Fashion & Beauty, Apps/Tech/Gaming and Influencers are explicit categories for them. We already have most as segments 8, 11, 13 and 1, and add Writers, Professionals and Causes that they lack.
4. **Our edge is not copying this.** Their gallery is customers' pages; ours must be a set of *designed, directed starting points* that feel alive, plus a customizer that gets a user from template to their own brand in minutes, plus community designs.

## 2. Structure: audiences first

The competitor's gallery is organised by who the customer is. We do the same, with our own taxonomy built around the **job to do**, not just the profession. Each segment gets its own landing page, its own template set, its own starter blocks and its own primary action.

| # | Segment | Primary job | Primary action | Signature blocks |
|---|---|---|---|---|
| 1 | Creators & influencers | Grow and monetise an audience | Follow / sponsor enquiry | Social strip, featured video, media kit, affiliate links |
| 2 | Writers & publishers | Get readers and subscribers | Subscribe | Newsletter, reading list, latest posts, book shelf |
| 3 | Photographers & filmmakers | Get booked, show work | Book / enquire | Gallery, reel, packages, booking |
| 4 | Designers & artists | Show work, sell, take commissions | View work / commission | Project grid, shop, process, commission form |
| 5 | Musicians & performers | Streams, shows, tickets | Listen / tickets | Release, tracklist, tour dates, merch, mailing list |
| 6 | Podcasters & streamers | Subscribers and live viewers | Listen / watch live | Latest episode, platforms, schedule, live badge |
| 7 | Shops & brands | Sell products | Shop | Product tiles, drop countdown, shipping chips, discount |
| 8 | Fashion & beauty | Lookbooks, bookings, affiliate | Shop the look / book | Lookbook, shop, booking, affiliate |
| 9 | Food & drink | Fill tables, take orders | Reserve / order | Menu, open-now, map, reserve, delivery links |
| 10 | Fitness, coaching & education | Sell programmes, book clients | Book / enrol | Programmes, schedule, results, courses, booking |
| 11 | Local services & real estate | Get calls and bookings | Call / book | Services with prices, listings, reviews, WhatsApp, map |
| 12 | Communities, events & causes | RSVPs, members, donations | RSVP / join / give | Event, countdown, RSVP, donate, member join |
| 13 | Apps, tech & gaming | Installs, waitlist, community | Get it / join waitlist | Store badges, changelog, waitlist, Discord, trailer |
| 14 | Professionals & careers | Get hired or consulted | Hire / book a call | Experience timeline, services, credentials, booking |

**Mapping to the competitor's 13 filters:** Digital Creators and Influencers & Bloggers → segment 1; Video & Photography → 3; Apps & Services and Tech & Gaming → 13 (and 11 for local services); Art & Design → 4; Music & Performance → 5 (and 6); Brands & Commerce → 7; Communities → 12; Fitness & Coaching → 10; Travel & Real Estate → 11; Fashion & Beauty → 8; Food & Drink → 9. Segments 2 (Writers), 6 (Podcasters), 12's events and causes, and 14 (Professionals) go beyond their list.

Each segment launches with **2 templates** (28 total), growing to 3 per segment (42) by the end of Phase 3 and more afterwards through community designs. The 18 current templates are remapped into this set. Near-duplicates are merged or rebuilt, not kept for their count.

**Two axes, kept separate.** The *segment* decides content structure and blocks. The *world* (a visual and motion system, see the V2 direction) decides look and feel. A template is one segment on one world, for example Musicians on Sleeve, or Food on Table. This lets different segments share a world without looking alike, and lets a world serve several segments.

## 3. Template engine v2: what a template is

A template is **data, not code**: a typed bundle of settings the shared renderer reads.

- **Block set (new, from the competitor review):** poster-style image tiles, thumbnail link cards, video and music players, inline email signup, accordion or dropdown sections, page tabs, event and ticket cards, product cards with price and badges, booking and enquiry buttons, plus page-level follow, share and search controls.
- **Tokens:** colours (background, ink, accent, surfaces), heading and body fonts, radii, spacing.
- **Layout recipe:** header silhouette, content arrangement, card anatomy.
- **Interaction style:** button style, link hover, ambient motion, entrance choreography.
- **Starter content:** only declared user fields (name, links, images), never example identities, prices or dates.

Consequences:

- Customization is just editing the same settings, which is why it can be simple and safe.
- A creator-built design is the same bundle saved under a new name.
- Saved pages never change: new presentations are additive and the existing eight keep rendering byte-identically. A test proves it.
- Motion has three levels (Off, Subtle, Expressive) and always respects reduced motion. Page effects are CSS-first with no new dependency.
- No custom CSS or scripts from users, ever. Only validated settings and checked image uploads.

## 4. Customization: "Make it yours"

One panel, plain words, instant preview, no way to break the design. Prototype in `docs/prototypes/directed-page/`.

| Level | Who | What |
|---|---|---|
| **1. Fill in** | Everyone, first 60 seconds | Name, bio, links, photos. Publish. |
| **2. Restyle** | Most creators | Brand colour, background, heading font, button shape and style, motion, logo. One tap each, reset in one tap. |
| **3. Brand kit** | Businesses | Saved logo, palette and fonts reused across pages, per-link styling, custom thumbnails. |
| **4. Own design** | Designers and agencies | Edit layout and tokens, save as a new template, optionally submit it to the gallery. |

Guardrails: automatic contrast fixing, safe font list, upload checks, per-plan limits shown *before* a user hits them (not as save errors), and one-step undo.

## 5. Community designs

Creators submit a design; the owner approves; it appears in the gallery with credit.

- Submission stores only the validated settings bundle plus a preview render and approved image assets.
- Review queue for the owner: preview at three content states, contrast and safety report, approve / request changes / reject.
- Approved designs get a public page and a credit line; the creator keeps ownership of their images.
- Needs: new database tables with row-level security, an admin review screen, abuse limits, and a takedown path. This is why Phase 0 (security) comes first.
- Open point: rules for rights to the submitted imagery and whether others may reuse a design. Needs the owner's legal decision.

## 6. Landing and Studio overhaul (summary)

**Landing.** Segment-aware. A visible "Who it's for" menu leads to one page per segment (also good for search). Each page shows that segment's real templates rendered live, not screenshots. A hero where the visitor's own name appears on a real page; one signature scroll moment; a gallery of templates grouped by segment; honest proof only (no invented logos or numbers). Cinematic motion, CSS-first, with reduced-motion and Firefox fallbacks, inside the JavaScript budget.

**Studio.**
- Build before sign-up (guest draft, sign up at publish). Today it is about 7 screens with mandatory email and password first.
- Canvas-first layout with a mobile bottom sheet; fix the 375px toolbar clipping.
- Template picker that previews every template with the creator's own content.
- Content and appearance undo and redo, drag and drop, QR and share kit, Insights shell.
- Fix the review bugs (handle autosave rename, Linktree import for Free and signed-out users, focus loss, silent save errors).

## 7. Phases

Order is chosen so each phase is safe and shows visible progress. Sizes are relative (S, M, L, XL), not calendar promises. Every phase ends with an owner review of real screenshots before the next one starts.

### Phase 0: Foundation and safety (M)
- Commit the pending docs and prototypes; decide the fate of the `landing-v2` hero prototype.
- **Security and correctness fixes** from the reviews: open subscriber and analytics endpoints (H1, H2), admin access by unverified email (H3), handle autosave rename (ST-01), stale-copy and 409 loop (ST-02), Linktree import for non-Pro and signed-out users (ST-03), reserved handles and robots rules (P-01, ST-05). Checkout lockout (H4) before checkout goes live.
- Each fix: a diff shown to the owner before it is applied, a regression test, then commit.
- Measure the real homepage JavaScript headroom and font cost so later targets are real numbers.
- **Acceptance:** all new tests pass; review items verified fixed by test or reproduction; build still passes.

### Phase 1: Template engine v2 (L)
- Settings schema, layout recipes, interaction styles, motion levels, additive presentation values, validation and migration guard.
- Two flagship templates built in the real renderer (suggest Musicians/Sleeve and Food/Table) with Codex-generated imagery, in finished, minimal and creator-owned states.
- Pixel-identity test: every existing saved fixture renders unchanged.
- **Acceptance:** the two flagships look as good as or better than the prototypes in the real renderer, work at 320px, and are told apart at 25% greyscale. Owner approves the look.

### Phase 2: "Make it yours" customizer (L)
- Real panel in Studio with live preview and reset, levels 1 to 3 above, contrast auto-fix, brand kit, logo upload, plan limits shown up front.
- **Acceptance:** a first-time tester with no help can change colour, font, buttons and logo in under a minute on a phone; no setting can produce an unreadable page.

### Phase 3: Template library, wave 1 and wave 2 (XL, two waves of 7 segments)
- Build segments 1 to 7, then 8 to 14, two templates each, with segment-specific blocks and starters.
- Imagery: Codex generation with logged prompts, an art-director cull, and a review checklist (hands, text, faces, repeated grades). About 5 images per template.
- **Acceptance per wave:** a reviewer can sort unlabelled captures into the right segment; no two templates share a header dialect or image; every template looks finished with one link and no images.

### Phase 4: Landing overhaul (XL)
- Segment menu and one page per segment, live template rendering, hero with the visitor's name on a real page, signature scroll scene, gallery by segment, proof section, pricing.
- **Acceptance:** at 375px the payoff is above the fold; initial JavaScript within budget; Chrome, Safari and Firefox recordings; owner approves.

### Phase 5: Studio shell and onboarding (L)
- Canvas-first layout, mobile sheet, template picker with own content, build-before-sign-up, import fixes, undo and redo, drag and drop, QR and share kit, Insights shell.
- **Acceptance:** Publish visible at 320 and 375px; first run to a published page is shorter than today; saved pages and trials behave as before.

### Phase 6: Own designs and community gallery (L)
- Design builder (level 4), submission, owner review queue, public gallery pages with credit, abuse limits, takedown.
- **Acceptance:** a test design goes submit, review, approve, appear in the gallery; unsafe input is rejected; RLS proven on a real Postgres.

### Phase 7: Polish and launch gates (M)
- Accessibility audit and reduced-motion check, performance measurement on a real build, remaining medium-severity review items, Dodo checkout, backups and recovery target, legal text.
- **Acceptance:** the launch gates in `docs/SESSION.md` are closed or explicitly deferred by the owner.

## 8. How the work is run

- **Models:** Haiku sub-agents for web search and bulk lookups; Sonnet for building; Opus only for art direction, design critique and the hardest security or architecture calls. Codex for image generation.
- **Show, don't claim:** the owner reviews real renderer screenshots at each gate. Tests passing never counts as visual approval.
- **Safety:** one branch per phase, small commits, tests before every commit, `.data/` never touched, new presentation values additive only.
- **Constraints kept:** the project rules in `AGENTS.md` (JavaScript budget, Flought Light default, low-specificity Studio selectors, 320 and 375px, declared-fields-only starters, optional theme semantics).

## 9. Risks

1. **Imagery volume and quality.** About 200 images across 28 templates. Codex output is good but not guaranteed consistent; some pass limits (account quota) are unknown. Mitigation: prove two flagships first, cull hard, log prompts.
2. **Scope.** XL phases are the risk. If time runs short, cut template count before cutting template quality.
3. **JavaScript budget.** About 5.6 KB of headroom. Motion stays CSS-first; interactive islands are lazy.
4. **Browser support.** Scroll-driven animation is weaker in Firefox; every effect has a fallback.
5. **Community content.** Submissions add legal and abuse risk. Hence validated settings only, review before listing, and takedown.
6. **Backend risk.** Several security findings are unfixed until Phase 0.
7. **Prototypes are hand-built.** The real renderer may expose gaps the HTML hid.

## 10. Decisions needed from the owner

1. Approve this segment taxonomy (14 segments, 2 templates each to start), or change it.
2. Approve the phase order, starting with Phase 0.
3. Rules for creator-made designs: validated settings only (recommended), owner approval before listing, creator credit.
4. Brand rules: pinned scroll scenes, three new creator fonts (Instrument Serif, Fraunces, Big Shoulders).
5. Is `flought.com/{handle}` the real launch address?
6. Subagent default model: options A, B or C from earlier.
