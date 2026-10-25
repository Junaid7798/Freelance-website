# Flought master plan


> **Status (24 Oct 2026):** The decisions of 24 Oct 2026 are applied to this plan (`docs/DECISIONS_2026-10-24.md`; where the two differ, the decisions win). Phase 0 is built through commit `68a1bc2` on `main`: security lock-down, two-plan checkout behind flags, audience pages, waitlist and funnel counters. Production database migrations are pending the owner. Template Engine v2 (Phase 1) has not started. Retired and marked "Superseded" below: the Free tier, the founding offer, lifetime passes and the pre-sale. Details: `docs/HANDOFF_2026-10-24_session2.md`.

24 October 2026. Branch `landing-v2`. This is a planning document: it changes no code and approves nothing. Each phase in section 11 ends with an owner approval gate.

**Supersedes:** the phase list in `docs/OVERHAUL_PLAN_2026-10-24.md` and the roadmap in `docs/DESIGN_DIRECTION_V2_2026-10-23.md`. Both stay as reference. This plan keeps V2's "Lit by the work" identity, its worlds and its Studio audit. It replaces V2's 450vh pinned scenes, the 14-segment launch, and the lifetime pricing.

**Evidence base, all read for this plan:**
- Research: `docs/research/01-05`.
- Reviews: `docs/review/backend-2026-10-23.md`, `studio-2026-10-23.md` and `public-2026-10-23.md`.
- Product and design docs: `AGENTS.md`, `DESIGN.md`, `PRODUCT.md`, `docs/PRICING.md` and `docs/SESSION.md`.
- Images: `docs/prototypes/directed-page/*.png` and the landing-v2 and premium-visual screenshots.
- Prototype source: `lumen.html`, `sleeve.html`, `dp.css` and `custom.js`.

**How claims are labelled.**
- Facts from the research files carry the research file's own label: VERIFIED, SNIPPET or INFERRED.
- **[Unverified]** marks claims I could not check here. Some come from my general knowledge (for example, music-specific competitors and some library details). Check those before money depends on them.

---

## Contents

0. [Executive summary](#0-executive-summary)
1. [Positioning, differentiation and pricing](#1-positioning-differentiation-and-pricing)
2. [Product architecture and the template catalog](#2-product-architecture-and-the-template-catalog)
3. [Template Engine v2 specification](#3-template-engine-v2-specification)
4. [Customisation UX](#4-customisation-ux)
5. [Community designs](#5-community-designs)
6. [Landing page](#6-landing-page)
7. [Studio overhaul](#7-studio-overhaul)
8. [Backend, security, legal and operations](#8-backend-security-legal-and-operations)
9. [Imagery and asset production](#9-imagery-and-asset-production)
10. [Libraries, skills and tools](#10-libraries-skills-and-tools)
11. [Phases, critical path and the launch cut line](#11-phases-critical-path-and-the-launch-cut-line)
12. [Verification strategy](#12-verification-strategy)
13. [Go-to-market and the first 90 days](#13-go-to-market-and-the-first-90-days)
14. [Risk register and decision log](#14-risk-register-and-decision-log)
15. [Open decisions for the owner](#15-open-decisions-for-the-owner)

---

## 0. Executive summary

### The thesis

Link-in-bio is a crowded, commoditised category. Feature parity is cheap:
- Liinks already has one-panel styling, 30 presets, try-first onboarding and a $5 entry price (01, VERIFIED).
- Linktree has the distribution.

Flought cannot win on features. It can win, or at least earn a living, with three things the incumbents are structurally bad at.

1. **Pages that look art-directed and alive for a specific kind of creator.** Today's themes change colours and fonts. A Flought template changes the *structure*:
   - the header silhouette;
   - the card anatomy;
   - the way buttons and links move.

   It is shot with purpose-made photography for one job: selling out a tour, selling a ceramic collection, booking a shoot. The five directed prototypes (`five-templates.png`) show this is achievable. The 18 current templates (`all-templates-finished-contact-sheet.png`) show what happens without it: one avatar-plus-rows skeleton in different colours.
2. **Fairness as a product feature.** The category's verified complaints are:
   - renewal shock;
   - unwanted charges and refused refunds;
   - lock-in, including Bento's shutdown, which deleted user data;
   - slow support.

   (01, VERIFIED on Trustpilot.) Flought makes four promises. Each one is a written policy, not a slogan:
   - a price lock;
   - 30-day refunds that include renewals;
   - export on every plan;
   - a page that stays live after the trial. Liinks pages do not go live until the creator subscribes (01, VERIFIED).
3. **Focus.** Three launch audiences are tested side by side (owner decision 1, 24 Oct). Each gets its own landing page, waitlist tag and templates, with equal outreach for the first 45 days. Focus then goes to whichever converts best:
   - **influencers** (the most crowded group: Linktree, Beacons and Stan all target it);
   - independent **musicians and DJs**;
   - **visual makers** (photographers, illustrators, designers, ceramicists and print sellers).

   The other audience groups still get templates, but marketing does not chase them until the three launch audiences have been compared.

### What we are betting on

- **Bet 1.** Creators in visually driven work will choose, and pay for, a page that makes them look better than a Linktree list. This is plausible but unproven for Flought. Test it with waitlist sign-ups per audience, trial starts and the trial-to-paid rate before building 28 templates (there is no pre-sale).
- **Bet 2.** A solo founder with AI help can produce about 200 strong, distinct, art-directed images and 28 structurally distinct templates. This is proven at small scale (the prototypes) but not at volume.
- **Bet 3.** Fair pricing plus a page that stays live after the trial plus build-before-signup will produce word-of-mouth through the "Made with Flought" badge. This is a mechanism with no verified effect size (03).

### The five numbers that decide day 90

Day 0 is the day this plan is approved. The Founders' preview (a private beta) opens around day 56.

| # | Metric | Target by day 90 | Concern line | Why it matters |
|---|---|---|---|---|
| 1 | Paying customers (cash received) and trial-to-paid conversion | ≥ 40 paying customers | < 10 | Proves willingness to pay before the big build |
| 2 | Waitlist sign-ups including handle reservations, compared per audience (influencers, musicians and DJs, visual makers) | ≥ 600 in total | < 200 | Proves the message reaches the launch audiences and shows which converts best |
| 3 | First-session publish rate among beta starters | ≥ 50% | < 25% | Proves the first-60-seconds flow works |
| 4 | Live-in-bio rate: published pages with ≥ 10 visits in their second week | ≥ 40% | < 20% | Proves people actually *replace* their current link |
| 5 | "Very disappointed if Flought disappeared" among active beta users | ≥ 40% | < 25% | The Sean Ellis heuristic. It is a heuristic, not a law |

### What could make this fail

**1. Distribution.** This is the most likely way to fail.
- The owner has no audience.
- The median Product Hunt launch gets about 3 upvotes (03, SNIPPET).
- SEO pays back slowly.
- If manual outreach to influencers, musicians and makers does not turn into waitlist sign-ups and paying trials, beautiful templates will not save the business.

**2. Liinks moves fast.** It shipped 41 changelog entries in 2026 (VERIFIED) and could copy "structural" templates within months. Our edge must therefore compound: imagery, beachhead depth, the community and fairness. Template count alone does not compound.

**3. Artists may react badly to AI-generated demo imagery.** This hits precisely the beachheads, because artist communities are often hostile to AI art [Unverified, but a real pattern].

**4. One abuse wave could get `flought.com` flagged** by browser safe-browsing lists. That would break every creator's page at once.

**5. Scope can exhaust a solo founder.** Everything here totals 130-185 engineer-days.

### Kill and pivot criteria (written in advance)

At day 90:
- **Stop or pivot positioning:** fewer than 10 paying customers **and** fewer than 200 waitlist sign-ups, after at least 150 targeted outreach conversations. Options:
  - (a) a narrow music-release product;
  - (b) selling templates and design services;
  - (c) stopping.
- **Rebalance focus:** an audience converts at less than a third of the best audience's rate. Shift to the strongest one.
- **Pause template work:** first-session publish rate below 25%. Fix onboarding first.
- **Interview churned users before building more:** live-in-bio rate below 20%.

---

## 1. Positioning, differentiation and pricing

### 1.1 Target customer and beachheads

At launch the product serves 10 audience groups (section 2). Marketing, waitlists, landing pages and outreach serve **three launch audiences first** (influencers, musicians and DJs, visual makers; owner decision 1, 24 Oct), tested side by side with equal outreach for 45 days, plus an optional fourth at day 60. Rows A and B were the plan's original two beachheads; the influencer row was added at the owner's request.

| Beachhead | Who | Why them | Build cost | Confidence |
|---|---|---|---|---|
| **A. Musicians and DJs** | Independent artists, bands, DJs and producers releasing music and playing shows | They need a visual identity (artwork-led pages). Their needs recur: every release or tour means a page update, which drives retention. Their communities are reachable online by a solo founder. They already pay for tools like distribution services [Unverified]. | Low. `audio_track`, `media_embed` and `tour_date` already exist (`blockTypes.ts`). The Sleeve prototype is the strongest of the five. | **Medium.** Music has specialised smart-link tools (Linkfire, Feature.fm, ToneDen, Hypeddit). These were **not researched** [Unverified], and some musicians will compare us to them. We position as "your whole artist home", not a pre-save tool. |
| **B. Visual makers** | Photographers, illustrators, designers, ceramicists and print sellers | "Looks good" is their purchase criterion. Many sell products, and creators who sell are the proven payer in this category (03). They value portfolio quality and are the audience most likely to *submit designs* later (section 5). | Low to medium. `bento_card` and grid layouts exist; this group needs `gallery` and `product` blocks. The Lumen and Mosaic prototypes exist. | **Medium.** Competes with portfolio sites (Format, Squarespace, Carrd). We stay the link page that also shows the work. |
| **I. Influencers** (added by owner decision 1) | Digital creators, influencers and streamers | Highest volume. Header-led, social-strip-first pages with a media kit, sponsor enquiry and affiliate links. | Low to medium. Influencer templates (header-led, social-strip-first, media-kit and sponsor enquiry, affiliate links) join the first wave beside Release, Studio and Frame. | **Low-medium.** The most crowded group: Linktree, Beacons and Stan all target it, and creators here often pay through brand-deal tools. It is the hardest group to stand out in; the side-by-side test shows whether Flought can. |
| C (optional, from day 60) | Cafés, restaurants and food trucks | Distinct, practical needs (menu, hours, reserve). Strong imagery. | Low. `store_hours` and `map_location` exist; the Table prototype exists. | Low for a solo founder. They are reached through local, slow sales and compare us to Google Business Profile. Use only if A or B stalls. |

Rejected as beachheads:
- **Coaches and wellness.** Stan dominates them with commerce.
- **Influencers.** Rejected by this plan as a beachhead, then **added back by the owner** (decision 1, 24 Oct) as one of three launch audiences. The risk stands: highest volume, least differentiated.
- **Apps and gaming.** Weak fit.

**The promise, in one sentence:** *Flought gives influencers, musicians and makers a link-in-bio page that looks art-directed, moves with personality and stays theirs: 14 days free with no card, a page that stays live afterwards, fair to upgrade, easy to leave.*

### 1.2 Differentiation, scored honestly

| Candidate | Real or not | Defensible? | Confidence |
|---|---|---|---|
| Templates that differ in **structure** (silhouette, card anatomy, interaction), shot with purpose-made photography per job | Real if we execute. Liinks presets set colours, fonts, background, header and block styles (VERIFIED). We could not see whether their headers differ structurally. | Copyable in months; the art direction and imagery take longer | **Medium** |
| Per-template **interaction personality** (EQ-bar Listen button, ticket stamp, menu leaders) | Real; we saw no competitor doing it per template | Easily copied once seen; strong as a *demo* and a reason to share | Medium as a demo, **low** as a moat |
| **A page that stays live after the 14-day trial**, with a badge | Real against Liinks (pages not live until subscribed, VERIFIED). Not unique against Linktree. | Policy, not technology | **High** as a reason to try |
| **Build before signup, with your name** on the page from the first keystroke | Partly offered by Liinks (VERIFIED, partial) | Low | Medium |
| **Fair pricing promises** (price lock, refunds including renewals, export, shutdown notice) | Targets the verified top complaints | Incumbents are structurally resistant: Linktree raised prices (VERIFIED). Trust compounds. | **Medium** |
| **Portability**: export page, links and subscribers; static HTML export | Beacons' lock-in and Bento's deletion show the need | Cheap to build, credible to promise | Medium |
| **Community-submitted designs with credit** | No verified competitor has one; Liinks lists theme sharing as "coming soon" (VERIFIED) | Network effect, *if* designers come. Demand is unproven. | **Low-medium** |
| **One-panel customisation** | Not unique (Liinks, VERIFIED, high confidence) | None | Table stakes |
| **Per-audience gallery** | Not unique (Linktree and Liinks, VERIFIED) | None | Table stakes |

### 1.3 Honest comparison

| | Flought (planned) | Liinks (VERIFIED, 01) | Linktree (01/03; prices SNIPPET) |
|---|---|---|---|
| Live page after the trial | Yes, with badge (no permanent Free plan) | No: build free, live only on a paid plan | Yes |
| Entry paid price | $6/mo or $48/yr; first 100 annual customers $36/yr, kept while subscribed | $5/mo or $48/yr Starter | About $8/mo Starter (SNIPPET) |
| Mid tier | Not at launch | $12/mo or $120/yr Pro (5 profiles, domains) | About $15/mo Pro (SNIPPET) |
| Trial | Pro features for 14 days on first publish, no card (`PRICING.md`) | 14-day trial | Free plan |
| Templates | 10 at launch, then 28; structural, per job, purpose-made imagery | 30 presets, unnamed and uncategorised | Themes; design called "outdated" in reviews (SNIPPET) |
| Customisation | One panel, contrast auto-fix, brand kit (Pro) | One Styles panel with Flat, Concave, Convex, Inset and Glass blocks; animated and AI backgrounds | Present |
| Community designs | Post-launch, credited | "Coming soon" (sharing between own profiles) | Marketplace not examined |
| Commerce fees | None. Flought takes no cut; sales happen on the creator's own store | Not found | 9-12% on lower tiers (SNIPPET) |
| Export / portability | JSON + static HTML, every plan | Public API for all accounts | Bento shutdown deleted data (SNIPPET) |
| Reviews | None yet | Trustpilot 4.6 / 82 | Trustpilot 4.0 / 7,160 |
| Pace | Solo founder | 41 changelog entries in 2026 | Large team |

What this says honestly: Liinks is roughly equal on price and ahead on features and reputation. Flought's openings are the page that stays live after the trial, art direction and structure, fairness, and focus. Against Linktree, the opening is design quality plus pricing trust.

### 1.4 Pricing recommendation

**Superseded by `docs/DECISIONS_2026-10-24.md` (decisions 2, 2a, 2b):** only two plans, Pro monthly $6 and Pro annual $48. The first 100 annual customers pay $36/year and keep it while subscribed. There is no permanent Free plan, no founding one-time payment, no lifetime pass and no pre-sale. The earlier recommendation (a Free tier, a $29 founding offer, retiring lifetime passes) is replaced by the table below. The current pricing is in `docs/PRICING.md`.

| Plan | Price | Includes |
|---|---|---|
| **Pro monthly** | **$6/month** | Everything in Pro: badge removal, unlimited links, analytics, full subscriber list, join email, scheduling, pixels, custom SEO, one custom domain, brand kit, saved designs (20), and video backgrounds when they ship |
| **Pro annual** | **$48/year** (shown as "$4/month, billed yearly"; the annual plan is the default toggle) | The same features as monthly |
| **Pro annual, early customer** | **$36/year** for the first 100 annual customers, kept for as long as the subscription stays active; everyone after pays $48 | The same features. The server chooses the early product, capped at 100 (`founder_slots`); users never pick it |
| **14-day trial, then no plan** | $0, no card | Pro for 14 days from the first publish. After the trial the page **stays live** at `flought.com/{handle}` with its saved design and the "Made with Flought" badge. Light editing remains (text, photo swap, up to 5 links). Linktree import and export work on every plan. Locked until upgrade: premium design controls, analytics, scheduling, custom domain, subscriber list, extra links |
| "Studio" multi-page tier, about $12/mo | Not at launch | Add it only after at least 10 users ask for several pages. It would be a third plan, so it needs a new owner decision |

Superseded and retired (kept for the record): the Free tier with 15 links and 25 subscribers; the Founding member offer ($29 first year, cap 200); lifetime passes ($99 / $199, because lifetime deals hurt when costs scale, research 03); and the Dodo pre-sale payment link.

**Net after Dodo fees.** Rates are VERIFIED (03): 4% + $0.40 per payment, plus 1.5% on non-US cards, plus 0.5% on subscriptions.

| Charge | US card | Non-US card |
|---|---|---|
| $48/year (subscription: 4.5% or 6% + $0.40) | $48 − $2.56 = **$45.44** | $48 − $3.28 = **$44.72** |
| $6/month (subscription) | $6 − $0.67 = $5.33/month, which is $63.96/year | $6 − $0.76 = $5.24/month, which is $62.88/year |
| $36/year early-customer annual (subscription: 4.5% or 6% + $0.40; computed with the same formula) | $36 − $2.02 = **$33.98** | $36 − $2.56 = **$33.44** |
| Refund | −$1 fee plus the refunded amount | same |
| Dispute | −$30 | same |

**What the numbers mean (INFERRED).**
- **Fixed infrastructure** is about $65-90/month once commercial: Vercel Pro (Hobby is non-commercial, 04 VERIFIED; Pro is about $20/month [Unverified]), Supabase Pro $25/month for backups (`SESSION.md`), Resend, a domain, and R2 at about $0.
- **Spend triggers (decision 8):** free tiers until paying customers. Vercel stays on Hobby until the first customers have paid, then Pro (Hobby is non-commercial; the owner accepts that until the first payment). Supabase Pro at about 10 paying customers, with scripted weekly backups until then.
- **Break-even on infrastructure** is about 20-25 annual Pro customers.
- **A modest living** needs many more. Netting $3,000/month requires about 800 annual Pro customers at about $45 each. That is the honest scale of the goal. It is achievable for a category niche (Liinks reportedly reached $20-25k MRR about three years after launch, 03 SNIPPET), but it is a multi-year build, not a launch spike.

**Refund and billing policy.** This is designed against the category's top complaint, and it is published word for word on the pricing page.
1. **30-day refund, no questions, on every charge**, including annual renewals. Each refund costs $1 plus the revenue; this policy is the cheapest trust we can buy.
2. **Renewal reminder 7 days before every annual renewal**, with a one-click cancel link. The existing Resend mail job sends it (annual plans; built on `feat/renewal-and-cancel`, shipped once its migration is applied and the mail job is scheduled). The email links to the account page rather than cancelling in one click, because cancelling needs a signed-in session.
3. **Cancel in two clicks** from the Billing panel on the account page. No retention maze. Built on `feat/renewal-and-cancel`; ships with its migration.
4. **Price lock:** "Your price never goes up while your subscription is active." If prices rise for new customers, existing subscribers keep theirs.
5. **After the trial, or on cancel or downgrade**, the page stays live with its design intact and the "Made with Flought" badge (this matches `PRICING.md`). Nothing is deleted.
6. **Export any time**, on every plan: page JSON, a static HTML zip and the subscriber CSV. Export of a creator's own subscribers works after the trial too, because the data is theirs; analytics stay Pro.
7. **Custom domains:** the creator keeps their DNS. Flought never registers or holds domains, so there are no transfer fees.
8. **Shutdown promise:** at least 90 days' notice plus a static export. This answers Bento directly.

---

## 2. Product architecture and the template catalog

### 2.1 Two axes, plus structure

- **Audience group** (who the page is for) decides starter blocks, the primary action and the setup fields.
- **World** (the art direction) decides the photographer brief, type voice, stage hue and motion temperament.
- **Structure** is now explicit engine data, not per-family CSS:
  - `headerSilhouette` (14 values);
  - `cardAnatomy` (12 values);
  - `ctaStyle` (12 values);
  - `linkHover` (12 values).

  This is the change from V2. V2 tied structure to a world and so could only say "a world is a structure". Here every template is a distinct combination.

**Distinctness rules.** They are enforced by a test over the catalog data.
1. Every `(headerSilhouette, cardAnatomy)` pair is unique across the 28 templates.
2. Every `(ctaStyle, linkHover)` pair is unique across the 28 templates.
3. Each silhouette is used by exactly two templates, in **different** audience groups.
4. Every `(displayFont, bodyFont)` pair is unique.
5. No image file is shared between templates. Avatar, cover and block images have separate roles (`AGENTS.md`).
6. With starter content, every template fits in about **1.5 screens at 390×844**. A longer page is only acceptable when the creator adds that much content. This is the owner's rule against long scroll-scene pages.

### 2.2 Audience taxonomy, final for launch

There are 10 groups. This replaces the 14-segment table in `OVERHAUL_PLAN`. `TemplateProfession` in `catalog.ts` changes from 13 values to these 10, and the old values map onto them.

| # | Group (public filter label) | Merges | Templates | Why this shape |
|---|---|---|---|---|
| 1 | Creators & influencers | Digital creators, influencers, streamers | 3 | Launch audience (owner decision 1); header-led, social-strip-first, media-kit and sponsor enquiry, affiliate links |
| 2 | **Music & DJs** | Musicians, bands, DJs, producers | 4 | Beachhead A |
| 3 | **Photo & film** | Photographers, videographers, filmmakers | 3 | Beachhead B |
| 4 | **Art, design & makers** | Illustrators, designers, ceramicists, craft | 3 | Beachhead B |
| 5 | Writers & podcasters | Newsletters, authors, podcasts | 3 | Strong text-led looks; cheap to build |
| 6 | Shops & brands | Small brands, fashion & beauty lookbooks, print shops | 3 | Proven payers (03) |
| 7 | Food & drink | Restaurants, cafés, food trucks | 3 | Optional beachhead C |
| 8 | Coaches, fitness & classes | Coaches, trainers, teachers, wellness | 2 | Bookings; Stan territory, so kept small |
| 9 | Events, communities & causes | Events, clubs, fundraisers | 2 | Event and ticket cards, RSVP |
| 10 | Pros & local services | Consultants, agents, trades, real estate | 2 | Practical; covers the competitor's Travel & Real Estate filter |

**Deliberately not at launch:** Apps, Tech & Gaming (competitor filter) and Travel as its own group. Community designs (section 5) can fill these later. Beachhead groups get 10 of the 28 templates.

### 2.3 Worlds

There are 10 worlds, kept from V2. A world is now art direction, not structure. Hex values are starting points; the palette checker verifies AA in P1.

| World | Stage hue (landing glow) | Type voice | Motion temperament | Photographer brief |
|---|---|---|---|---|
| Lumen | Ember `#8E3B22` | Serif display, warm | Slow settles, glass, light | Window light, environmental portraits, 35-50mm, warm-neutral grade |
| Darkroom | Carbon `#141414` | Tight sans or serif plus mono captions | Clip reveals, image zoom | Film-like stills, hard light, deep blacks |
| Sleeve | Indigo `#26206B` | Geometric grotesk plus mono metadata | Artwork slide, signal glyphs | Graphic cover art: collage, risograph, abstract photography. No orbs or ribbons |
| Masthead | Oxblood `#6E2219` | Literary serif | Underlines draw, quiet fades | Documentary, muted colour, people at work |
| Billboard | Signal `#C23A15` | Condensed poster | Mask reveals, stamps, presses | Crowds, stages, flash, duotone-ready |
| Shelf | Tobacco `#5A3A1E` | Clean sans, tabular prices | Image swaps, plate rises | Studio product photography on seamless colour, 45° key light |
| Table | Olive `#3E4A2C` | Soft serif (Fraunces) | Leaders draw, gentle fades | Overhead food, tungsten interiors, hands serving |
| Mosaic | Cobalt `#2342C5` | Grotesk | Tile stagger, pointer tilt | Process shots, mockups, colour-blocked graphics |
| Broadcast | Plum `#4A1F5C` | Grotesk plus mono | Live pulse (≤ 3 beats), sheen | Studio mics, streamer setups, duotone |
| Ledger | Pine `#1F4A3D` | Neutral sans or serif | Rails draw, rows rise | Workplace portraits in daylight, desks, on stage |

### 2.4 The catalog: 28 templates

The **first 10** are marked ★. They ship by the minimum lovable launch (section 11). **P1 flagships** are marked ◆: Release, Studio and Frame.

#### Table A: purpose and blocks

The "competitor features" column cites the feature list from the competitor gallery PDF (`OVERHAUL_PLAN` 1b).

| # | Template | Group | World | Visitor's primary action | Signature blocks (new block types marked †) | Competitor features covered |
|---|---|---|---|---|---|---|
| 1 | ★ **Persona** | Creators | Lumen | Follow / read latest | Featured story tile, social strip, `lead_capture`, links | Full-bleed photo header, inline email, follow/share |
| 2 | **Media Kit** | Creators | Ledger | "Work with me" enquiry | stats†, past-partners row, rate rows, enquiry link, quote† | Booking/enquiry, thumbnail link cards |
| 3 | **Live** | Creators | Broadcast | Watch live | `media_embed` (stream), schedule†, platform links | Video player, tabs (schedule days) |
| 4 | ★◆ **Release** | Music & DJs | Sleeve | Listen / pre-save | Artwork, countdown†, Listen with service grid, tracklist via `audio_track`, `tour_date`, `lead_capture` | Music player, inline email, event cards |
| 5 | ★ **Tour** | Music & DJs | Billboard | Buy tickets | `tour_date` × n as the hero, countdown†, `lead_capture` ("tell me when you're near") | Event/ticket cards, full-bleed photo header |
| 6 | ★ **Afterhours** | Music & DJs | Sleeve (night) | Play a mix / book | Mix rows (`media_embed`), booking link (`intent: book`), `tour_date` | Music player, booking |
| 7 | ★ **Artist Hub** | Music & DJs | Darkroom | Listen / watch / merch | Latest release tile, video stills, product† (merch), shows | Poster tiles, video player, product cards |
| 8 | ★◆ **Frame** | Photo & film | Darkroom (light) | Enquire / book a shoot | gallery†, project captions, enquiry link | Poster tiles, booking |
| 9 | **Reel** | Photo & film | Darkroom | Watch the reel | Trailer `media_embed`, film stills with captions, credits | Video player |
| 10 | ★ **Sitting** | Photo & film | Lumen (light) | Book a session | Packages (story rows with price), faq†, booking link, quote† | Booking, accordion |
| 11 | ★◆ **Studio** | Art, design & makers | Lumen | Shop the collection / learn | Photo tiles with price pills, product†, workshop link, `lead_capture` | Full-bleed header, poster tiles, product cards, inline email |
| 12 | ★ **Folio** | Art, design & makers | Mosaic | See work / commission | Bento project tiles, colour tiles, availability link | Poster tiles, thumbnail cards |
| 13 | **Exhibit** | Art, design & makers | Darkroom (white wall) | View the show / enquire | gallery†, exhibition `tour_date`, enquiry | Event card, poster tiles |
| 14 | **Dispatch** | Writers & podcasters | Masthead | Subscribe | `lead_capture` as the lead story, numbered issues, search (page control) | Inline email, thumbnail cards, search |
| 15 | **Author** | Writers & podcasters | Masthead | Buy the book | Book covers as product† plates, events, newsletter | Product cards, event cards |
| 16 | **Episode** | Writers & podcasters | Broadcast | Listen | Latest episode player, episode rows, platform pills | Music/audio player |
| 17 | **Drop** | Shops & brands | Shelf | Buy | gallery† of the product, product†, countdown†, quote† | Product cards with "new" badge, countdown |
| 18 | ★ **Market** | Shops & brands | Shelf (gallery wall) | Shop prints / goods | product† plates (2-col), shipping chips, search | Product cards, search |
| 19 | **Lookbook** | Shops & brands | Mosaic | Shop the look / book | Collage header, look tiles with "Shop" captions, booking link | Poster tiles, product cards, booking |
| 20 | **Table** | Food & drink | Table | Reserve | Menu with tabs (`sectionNav: tabs`), hours, map, reserve | Tabs, booking, full-bleed (arch) photo |
| 21 | **Corner** | Food & drink | Table | Visit / order | "Open now" pill, today's menu, hours, map, faq† | Accordion, booking |
| 22 | **Counter** | Food & drink | Billboard | Order now | Location-today card, menu, order link, hours | Poster header, product rows |
| 23 | **Session** | Coaches, fitness & classes | Lumen (soft) | Book a session | Services with price, booking (`intent: book`), quote†, faq† | Booking, accordion |
| 24 | **Class** | Coaches, fitness & classes | Ledger | Book a class | schedule†, class passes as ticket rows, enrol | Event/ticket cards, tabs |
| 25 | **Gather** | Events, communities & causes | Billboard | RSVP | Ticket-stub event header, run of show (timeline), RSVP, map | Event card, accordion (venue info) |
| 26 | **Cause** | Events, communities & causes | Masthead | Donate | stats† (creator-entered goal), updates, donate link, `lead_capture` | Inline email, thumbnail cards |
| 27 | **Practice** | Pros & local services | Ledger | Book a call | Services, process timeline, credentials, faq† | Booking, accordion |
| 28 | **Listing** | Pros & local services | Ledger | Call / view listing | Property or service plates with price, `whatsapp_chat`, map | Product cards, booking, follow/share |

#### Table B: structure, interaction and type

Fonts:
- New: Instrument Serif (IS), Fraunces, Big Shoulders (BS).
- Existing: Geist, Inter, Outfit, Space Grotesk (SG), Playfair, DM Serif (DMS), Crimson Pro, JetBrains Mono (JBM).

| # | Template | Silhouette | Card anatomy | CTA style | Link behaviour | Entrance and ambient | Display / body |
|---|---|---|---|---|---|---|---|
| 1 | Persona | portrait-bleed | glass-row | chip-arrow | arrow-nudge | mask-title; cover-settle | IS / Outfit |
| 2 | Media Kit | split | row | glow-pill | lift | stagger | Geist / Inter |
| 3 | Live | now-playing | episode | signal (pulse) | sheen | fade; live-pulse | Outfit / JBM |
| 4 | Release | sleeve | tracklist | signal (EQ) | number-to-play | rise; artwork-glow | SG / Inter |
| 5 | Tour | poster | ticket | slab | press-collapse | mask-title | BS / Inter |
| 6 | Afterhours | collage | episode | glow-pill | pointer-tilt | stagger; artwork-glow | SG / JBM |
| 7 | Artist Hub | letterbox | photo-tile | outline-sweep | caption-rise | rise | DMS / Inter |
| 8 | Frame | compact | caption-frame | underline | image-zoom | fade (clip reveals) | Geist / JBM |
| 9 | Reel | now-playing | caption-frame | glass | image-zoom | fade; grain-drift | IS / JBM |
| 10 | Sitting | arch | story | outline-sweep | underline-draw | rise | Playfair / Inter |
| 11 | Studio | portrait-bleed | photo-tile | chip-arrow | image-zoom | mask-title; cover-settle | IS / Inter |
| 12 | Folio | compact | bento | solid | pointer-tilt | stagger | Geist / Outfit |
| 13 | Exhibit | wall | story | underline | underline-draw | fade | Crimson / Geist |
| 14 | Dispatch | masthead | story | solid | underline-draw | fade | IS / Crimson |
| 15 | Author | split | plate | pressable | lift | rise | Playfair / Crimson |
| 16 | Episode | sleeve | episode | signal (play) | fill-sweep | rise | SG / Outfit |
| 17 | Drop | brand-row | plate | pressable | image-swap | rise | Outfit / Geist |
| 18 | Market | wall | plate | solid | image-swap | stagger | SG / Geist |
| 19 | Lookbook | collage | photo-tile | glass | caption-rise | stagger | DMS / Outfit |
| 20 | Table | arch | menu | plaque | leader-draw | fade | Fraunces / Inter |
| 21 | Corner | classic | menu | pressable | leader-draw | rise | Fraunces / Geist |
| 22 | Counter | poster | menu | slab | fill-sweep | mask-title | BS / Outfit |
| 23 | Session | classic | glass-row | glow-pill | arrow-nudge | rise | Fraunces / Outfit |
| 24 | Class | ticket-stub | ticket | stamp | press-collapse | stagger | BS / Geist |
| 25 | Gather | ticket-stub | timeline | ticket | sheen | mask-title | BS / SG |
| 26 | Cause | masthead | row | stamp | fill-sweep | fade | Playfair / Geist |
| 27 | Practice | brand-row | timeline | solid | arrow-nudge | rise | Outfit / Inter |
| 28 | Listing | letterbox | plate | plaque | image-zoom | rise | DMS / Geist |

#### Table C: palette

Columns are bg / surface / ink / muted / accent / accent-ink. "glass" means `rgba(255,255,255,.10-.14)` with blur.

| # | Template | Palette |
|---|---|---|
| 1 | Persona | `#2A1A14` / glass / `#FFF7F0` / `#E8D3C4` / `#F2A97E` / `#2A1A14` |
| 2 | Media Kit | `#FBFAF7` / `#FFFFFF` / `#16171B` / `#5C606A` / `#E4572E` / `#FFFFFF` |
| 3 | Live | `#0F1216` / `#1A1F26` / `#F2F4F7` / `#9AA3AF` / `#FF4D3D` / `#FFFFFF` |
| 4 | Release | `#17133F` / glass / `#F5F3FF` / `#B9B4E6` / `#FF8A5B` / `#1A0F2E` |
| 5 | Tour | `#F3EBDD` / `#FFFFFF` / `#15100C` / `#5B5148` / `#C8361A` / `#FFFFFF` |
| 6 | Afterhours | `#0A0F0D` / `#131B18` / `#E8FFF4` / `#8FB3A3` / `#7CF5C4` / `#06120D` |
| 7 | Artist Hub | `#0E0E0C` / `#191816` / `#F2EEE6` / `#A39E94` / `#E7C08A` / `#0E0E0C` |
| 8 | Frame | `#F5F4F0` / `#FFFFFF` / `#111111` / `#6B6862` / `#111111` / `#F5F4F0` |
| 9 | Reel | `#0B0B0B` / `#161616` / `#EDEAE4` / `#8F8A82` / `#D9A441` / `#0B0B0B` |
| 10 | Sitting | `#F6F1EA` / `#FFFFFF` / `#2B2320` / `#6E625B` / `#8E5A44` / `#FFFFFF` |
| 11 | Studio | `#1B130E` / glass / `#F4E9DC` / `#CDBBA8` / `#C9784A` / `#FFFFFF` |
| 12 | Folio | `#F4F1EA` / `#FFFFFF` / `#15161A` / `#55565C` / `#2F4BE0` / `#FFFFFF`; tile accents `#F0502F` and `#F7C948` |
| 13 | Exhibit | `#F4F2EE` / `#FFFFFF` / `#1A1A18` / `#66625C` / `#1A1A18` / `#F4F2EE` |
| 14 | Dispatch | `#F4EFE6` / `#FBF8F2` / `#1C1915` / `#5F574B` / `#8E2C20` / `#FFFFFF` |
| 15 | Author | `#EFE9DF` / `#F8F4EC` / `#211C17` / `#62584D` / `#2E5A4B` / `#FFFFFF` |
| 16 | Episode | `#101418` / `#1A2027` / `#F2F4F7` / `#9AA3AF` / `#FF5A36` / `#FFFFFF` |
| 17 | Drop | `#F3F1EC` / `#E7E3DA` / `#111111` / `#5E5A52` / `#111111` / `#FFFFFF` |
| 18 | Market | `#FAF7F2` / `#EFE9E0` / `#1B1A17` / `#5F5A52` / `#C2410C` / `#FFFFFF` |
| 19 | Lookbook | `#F7EFEA` / `#FFFFFF` / `#1E1416` / `#6D5C5F` / `#B23A5B` / `#FFFFFF` |
| 20 | Table | `#F6F0E6` / `#FFFDF8` / `#2A1B14` / `#6B5A4E` / `#8A2E2A` / `#FFFFFF` |
| 21 | Corner | `#EEF0E6` / `#FFFFFF` / `#1F2A1C` / `#5A6352` / `#3E6B2F` / `#FFFFFF` |
| 22 | Counter | `#FFD84D` / `#FFFFFF` / `#141414` / `#4A4232` / `#141414` / `#FFD84D` |
| 23 | Session | `#F3EEE8` / `#FFFFFF` / `#2C2622` / `#6B6058` / `#6F7F5C` / `#FFFFFF` |
| 24 | Class | `#F2F1ED` / `#FFFFFF` / `#15171C` / `#5A606B` / `#E2471B` / `#FFFFFF` |
| 25 | Gather | `#1B1530` / `#261E42` / `#F6F2FF` / `#B8AED6` / `#FFB547` / `#1B1530` |
| 26 | Cause | `#FBF7EE` / `#FFFFFF` / `#1A1612` / `#5E554A` / `#D23A2A` / `#FFFFFF` |
| 27 | Practice | `#FBFBF9` / `#FFFFFF` / `#15171C` / `#5A606B` / `#2F5D50` / `#FFFFFF` |
| 28 | Listing | `#F2F1ED` / `#FFFFFF` / `#16181B` / `#5B6068` / `#1F4A6B` / `#FFFFFF` |

Each template also carries **five alternate palettes** for the customiser (section 4), generated in OKLCH from the base and contrast-checked at build time.

#### Table D: imagery brief and minimal state

These briefs are for demonstration images only. Nothing here enters starters (`AGENTS.md`). Every template's **minimal state** is one link, a name and no images, and it must still look designed.

| # | Template | Imagery to generate (avatar / cover / blocks) | Minimal state (no photos) |
|---|---|---|---|
| 1 | Persona | Off-centre three-quarter portrait at a window; a lived-in room cover at 4:5; three story tiles (market, desk, walk) | Ember-to-ink gradient field with grain; name in IS 64px bottom-left; glass row |
| 2 | Media Kit | Daylight half-body portrait with a crisp background; three past-work stills (product in hand, event, set) | Split header becomes a monogram square plus name; stats row carries the page |
| 3 | Live | Streamer desk with key light and monitor glow (no readable screen text); a 16:9 stream thumbnail; game-agnostic setup shots | 16:9 duotone placeholder with LIVE pill and schedule grid |
| 4 | Release | 1:1 abstract cover (sand ripples, risograph collage); ambient glow uses the same cover; 2 alternate covers for test creators | Cover square becomes a typographic sleeve: title in SG 700 on accent, a ring motif drawn in CSS |
| 5 | Tour | Crowd and stage shot with flash and motion blur, duotone-ready; one venue exterior | Giant title on a solid band colour; ticket rows carry the page |
| 6 | Afterhours | Three 1:1 mix covers (night city, neon reflection, record crate macro). No faces needed | Three overlapping CSS-drawn sleeves in mint/ink with the name |
| 7 | Artist Hub | 2.39:1 band photo in a rehearsal room or on a rooftop; 4 stills (live, studio, merch flat-lay, video still) | Letterbox becomes a carbon band with the name in DMS and a mono meta line |
| 8 | Frame | 6 portfolio stills at 4:5 and 3:2 (architecture, street, portrait, landscape), one consistent eye; small avatar | Contact-sheet grid of numbered empty frames with mono captions. It looks like a photographer's index |
| 9 | Reel | 16:9 trailer still, 4 film stills with distinct grades; director-at-monitor avatar | 2.39:1 black band, play glyph, title in IS |
| 10 | Sitting | Arch-cropped portrait session in soft light; 3 package images (couple, family, headshot) | Arch filled with a warm tonal gradient and a serif monogram |
| 11 | Studio | Maker portrait at the bench (the existing prototype image `img/a/a.png` is the reference style); collection tiles; studio film still | Ember field, name in IS 72px, photo tiles become colour tiles with price pills |
| 12 | Folio | 2×2 hero project (graphic poster on a wall), packaging, process desk, colour-blocked graphic | Colour tiles in the three accents with project names; it reads as deliberate bento |
| 13 | Exhibit | One large artwork on a white wall with a correct gallery shadow; 3 works; an installation view | Wall with one framed empty rectangle and a wall label with name and dates |
| 14 | Dispatch | Desk still life with paper and coffee (no readable text); 2 issue thumbnails | Pure masthead: wordmark, double rule, issue line. The subscribe card is the lead story |
| 15 | Author | Author portrait in a library or study; 3 book-cover mockups with **no real title text**, typography added in HTML | Book plates become typographic covers set in Playfair |
| 16 | Episode | Square podcast artwork (two mics, duotone); host portrait; guest still | Typographic square cover, play button, episode rows |
| 17 | Drop | 4 product shots on seamless colour (hero, detail, in-hand, packaging), consistent 45° key light | Plate with a large product name, price chip and one Buy pill |
| 18 | Market | 6 print and goods shots framed on a wall or flat on plates | 2-col plates with titles and prices only; works as a list |
| 19 | Lookbook | 3 collage looks (full body, detail, mood), editorial fashion with no logos | Collage of three colour cards with look names |
| 20 | Table | Arch interior at dusk (the `five-templates.png` reference); 3 dish overheads | Arch in olive with an emblem; menu leaders carry the page |
| 21 | Corner | Café counter in morning light; pastry and coffee macro | Round stamp logo plus "Open now" pill; menu |
| 22 | Counter | Food truck or takeaway window; 2 hero dishes | Yellow poster with a giant dish word in BS; menu rows |
| 23 | Session | Calm studio portrait (yoga mat, plants, consulting chair); 2 setting shots | Soft sage field, classic centred name, glass rows |
| 24 | Class | Group class in motion (dance, spin, yoga) with blur, faces small or turned; studio exterior | Ticket stub with class name; schedule rows |
| 25 | Gather | Venue at night, lights, crowd from behind; a detail (wristband, lanterns) | Night ticket stub with date block and timeline |
| 26 | Cause | Documentary community scene, people from behind or small; one object detail | Masthead with a stamp CTA and a creator-entered stats row |
| 27 | Practice | Workplace portrait at a desk; meeting-room detail | Logo row becomes a monogram plus name; timeline rail |
| 28 | Listing | 2.39:1 property exterior or service van; 3 interior or job shots | Letterbox band in deep blue; plates with prices |

**Mapping of the 18 existing templates.**
- **Kept** for every saved page: legacy templates stay renderable and their saved pages never change (golden test).
- **Hidden** from the new picker when retired.
- **Reused IDs:** `persona`, `frame`, `market`, `table`, `corner`, `practice` and `gather` keep their IDs for the new versions. Saved pages using the old version show "Previous design / try the update", the existing mechanism.
- **Retired from the picker:** `sound` (becomes Release and Artist Hub), `motion` (becomes Reel), `canvas` (becomes Folio), `journal` (becomes Dispatch and Author), `press` (becomes Media Kit), `relay` (becomes Episode), `launch` (becomes Drop), `learn` (becomes Class), `club` (becomes Gather and Cause), `resume` (becomes Practice), `index` (no successor).

---

## 3. Template Engine v2 specification

This builds on `docs/research/05-engine-feasibility.md`. Its code-level claims were partly re-verified by the owner's session: `getButtonInlineStyle` is applied inline in `LinkCard`, `MediaEmbed`, `LeadCapture`, `BusinessHours` and `AudioTrack`.

### 3.1 Principles

1. A template is **data**: a validated bundle of flat scalar keys. There is no template-specific code or CSS.
2. **Legacy is frozen.** A page without `designVersion` renders byte-identically, which the golden test proves. Every v2 rule lives in new CSS files scoped under `[data-engine="2"]`.
3. **Rollback-safe.** New keys are parsed leniently, and validator support ships one deploy before any code writes them.
4. **No user CSS, HTML or script**, ever.

### 3.2 Settings schema

These are new optional keys on `ThemeConfig`, flat because undo uses shallow equality (`themeHistory.ts:25-29`). They are emitted by `validateTheme` only when present. Render-time defaults apply only when `designVersion === 1`, and those defaults are never written to storage.

| Key | Type | Allowed values | Render default (v2) |
|---|---|---|---|
| `designVersion` | literal | `1` | absent means legacy path |
| `headerSilhouette` | enum | `classic`, `portrait-bleed`, `letterbox`, `sleeve`, `poster`, `masthead`, `arch`, `brand-row`, `split`, `compact`, `now-playing`, `wall`, `ticket-stub`, `collage` | `classic` |
| `cardAnatomy` | enum | `row`, `glass-row`, `photo-tile`, `tracklist`, `ticket`, `story`, `menu`, `plate`, `bento`, `timeline`, `episode`, `caption-frame` | `row` |
| `ctaStyle` | enum | `solid`, `glow-pill`, `glass`, `outline-sweep`, `slab`, `ticket`, `plaque`, `pressable`, `underline`, `signal`, `chip-arrow`, `stamp` | `solid` |
| `linkHover` | enum | `lift`, `arrow-nudge`, `sheen`, `fill-sweep`, `underline-draw`, `image-zoom`, `caption-rise`, `number-to-play`, `press-collapse`, `pointer-tilt`, `image-swap`, `leader-draw` | `lift` |
| `motionLevel` | enum | `off`, `subtle`, `expressive` | `subtle` |
| `entrance` | enum | `none`, `fade`, `rise`, `stagger`, `mask-title` | `rise` |
| `ambient` | enum | `none`, `cover-settle`, `artwork-glow`, `grain-drift`, `live-pulse` | `none` |
| `radiusScale` | enum | `sharp` (0/2px), `soft` (10/14), `round` (18/24), `pill` (999 for buttons, 24 for cards) | `soft` |
| `spaceScale` | enum | `tight`, `normal`, `airy` | `normal` |
| `displayFont`, `bodyFont` | enum | the 8 existing `FontId` values plus `instrument-serif`, `fraunces`, `big-shoulders` | from template |
| `titleScale` | enum | `m`, `l`, `xl` | `l` |
| `titleCase` | enum | `as-typed`, `upper` | `as-typed` |
| `inkColor`, `mutedColor`, `surfaceColor`, `accentInkColor` | hex string (3/4/6/8 digits only; also fixes ST-18) | — | derived from bg and accent |
| `bgTreatment` | enum | `plain`, `grain`, `paper`, `cover-glow`, `duotone`, `video` | `plain` |
| `bgMediaId` | string `^[a-z0-9-]{3,40}$` | first-party video library id only | absent |
| `sectionNav` | enum | `none`, `tabs`, `jump` (built from `header_text` blocks) | `none` |
| `pageSearch` | boolean | — | `false` |
| `showShare` | boolean | — | `true` |
| `logoPlacement` | enum | `none`, `header`, `corner`, `replace-title` | `none` (`header` if `logoUrl` is set) |

**Legacy keys on the v2 path.**
- **Honoured:** `accentColor`, `bgColor`, `bgGradient` (the regex is tightened for submitted designs), `bgImageUrl`, `coverImageUrl` (the absent versus `''` semantics are preserved exactly), `logoUrl`, `titleColor`, `bioColor`, `buttonColor`, `buttonTextColor`, `avatarShape`, `showTitle`, `showBio`, `socialPosition`, `socialIconStyle`, `contentLayout`, `contentWidth`, `badgeEnabled`, `themePresetId`.
- **Ignored, because superseded:** `presentation`, `buttonStyle`, `buttonShape`, `glassmorphism`, `visualEffect`, `animateEntrance`, `fontFamily`, `titleFontFamily`, `headerLayout`, `density` and `textSize`. They stay stored, so a page can return to legacy only through an explicit "Previous design" action.

**The design bundle.** `DESIGN_KEYS` is the v2 keys plus the colour keys. It excludes user media and identity (`coverImageUrl`, `bgImageUrl`, `logoUrl`, `badgeEnabled`, `showVerifiedBadge`), matching `restyleWithTemplate` (`templates/model.ts:141-149`). It is stored as `{ v: 1, name, theme }`, and is at most 8 KB. Built-in templates, saved designs and community designs all share this shape.

### 3.3 Versioning and lenient parsing

- **Lenient parsing.** A new helper, `choiceOrOmit(value, allowed)`, drops unknown values instead of throwing. The current `choice()` throws (`validation/values.ts:27-32`). Use the lenient helper for all v2 keys.
- **Migration.** `migrateDesign(theme)` is a pure chain inside `validateTheme`. It runs on read only, and stored rows change only when the owner saves.
- **Two-deploy rule.** Deploy N teaches the validator the new keys and block types, and nothing writes them. Deploy N+1 starts writing. Rolling back to N then never throws.
- **New block types** fall back to `link` (if they have a URL) or are dropped (if they don't) when unknown. This is a deliberate strictness change, for new types only.

### 3.4 Motion levels and the ambient-motion policy

| Level | Entrance | Hover | Ambient |
|---|---|---|---|
| `off` | none | colour change only | none |
| `subtle` | fade plus 8px rise, 360ms, `cubic-bezier(.16,1,.3,1)` | template `linkHover` at 70% amplitude | `cover-settle` only (a 1.06 to 1 scale over 1.6s, once) |
| `expressive` | template `entrance`, stagger of 60ms per item capped at 8 items, 480-900ms | full `linkHover` | template `ambient`, under the rule below |

**The ambient rule** keeps the pages alive and compliant with WCAG 2.2.2. The prototypes break it today: `breathe 22s infinite`, `sweep 7s infinite` and the infinite EQ bars.
- Any motion that **starts on its own** stops within **5 seconds**. This covers EQ bars, the live pulse (3 beats), a sheen sweep (once) and the artwork-glow drift (one 5s pass).
- Motion re-plays on **hover, focus or tap**, because interaction-triggered motion is allowed.
- **Continuous** effects (`grain-drift` and video backgrounds) are allowed only at `expressive`. They render a 36px **"Pause motion"** control in the page-controls cluster, and they pause when off-screen or when the tab is hidden.
- `prefers-reduced-motion: reduce` turns all of it off. The existing `profile.css:118-120` rule stays the default. v2 allows only 120ms opacity fades under reduced motion.
- Animate only `transform`, `opacity` and `clip-path`. The LCP image is never set to `opacity: 0`.
- Studio pauses ambient effects while `data-editing` is set, and offers a "Replay motion" button.

### 3.5 Button (CTA) styles

There are 12. Each one is intentional and implemented in CSS via `--btn-*` variables on the v2 path, never through `getButtonInlineStyle`.

| Style | Look | Interaction | Used for |
|---|---|---|---|
| `solid` | Flat accent fill, radius from scale | Hover darkens 6% (`color-mix`), press scale .98 | Clear, neutral primary actions |
| `glow-pill` | Pill fill | Hover blooms `0 10px 30px` accent at 40% | Creators and nightlife |
| `glass` | `rgba(255,255,255,.14)`, 16px blur, 1px inner rim | Hover brightens the rim | Over photography |
| `outline-sweep` | 1.5px outline | Accent fill sweeps left to right (clip-path, 260ms) | Editorial and dark cinematic pages |
| `slab` | Square, BS uppercase, 4px hard ink offset shadow | Press collapses the offset (translate 3px) | Posters and food trucks |
| `ticket` | Notched sides (radial-gradient mask), perforation before the arrow | Hover tears the stub 2px | Events |
| `plaque` | Deep fill, serif label, 3px inset hairline | Hover warms the fill | Hospitality and property |
| `pressable` | 4px ledge in a darker shade | Press drops 3px and the ledge shrinks | Shops and books |
| `underline` | Text plus a 2px underline offset 4px | Underline thickens | Photographers and galleries |
| `signal` | Fill with a leading live glyph: EQ (audio), pulse (live) or play (video), chosen from the block type | Glyph animates ≤ 5s after load, then on hover | Music, live, podcasts |
| `chip-arrow` | Row or pill with a round accent arrow chip | Chip nudges 4px and rotates −45° | Lumen pages |
| `stamp` | Outlined letter-spaced caps, slight rotation | Hover settles to 0° with a thump (scale 1.04 to 1) | Classes and causes |

### 3.6 Link behaviours

There are 12. All are mirrored on `:focus-visible`. On touch devices, only press states apply.

| Behaviour | What it does | Duration |
|---|---|---|
| `lift` | translateY(−2px) plus a deeper shadow | 200ms |
| `arrow-nudge` | Arrow moves 4px and rotates −45° | 400ms expo |
| `sheen` | One diagonal highlight sweep (pseudo-element) | 900ms |
| `fill-sweep` | Accent wipes in from the left | 260ms |
| `underline-draw` | Underline grows from 0 to 100% width | 300ms |
| `image-zoom` | Image scales 1.05 inside its frame | 900ms |
| `caption-rise` | Title slides up over the image; always visible on touch | 320ms |
| `number-to-play` | Track number becomes a ▶ glyph | 160ms |
| `press-collapse` | Hard shadow collapses on press | 120ms |
| `pointer-tilt` | ±2° tilt following the pointer (fine pointer, ≥ 1024px) | rAF plus a 400ms settle |
| `image-swap` | Crossfade to the second image | 300ms |
| `leader-draw` | Dotted menu leaders draw on first view (view timeline, with an `.is-in` fallback) | 600ms |

### 3.7 Silhouettes, anatomies and backgrounds

- **Header silhouettes (14).** Each is one attribute-driven rule set in `engine/silhouettes.css`. Their shapes come from the prototypes and V2 section 2.2. The new ones:
  - `ticket-stub`: an event-ticket-shaped header with a perforation and a date block;
  - `collage`: three overlapping, slightly rotated frames;
  - `compact`: a 40px avatar plus name and role, content-first;
  - `wall`: a white wall, one framed image and a wall label.

  Every silhouette has a **no-image** form (Table D), selected automatically when its image is absent.
- **Card anatomies (12).** Implemented in `engine/anatomies.css`. Every block type renders in every anatomy; an anatomy that does not suit a block falls back to `row` for that block. `cardAnatomy` overrides `cardTreatment` (`presentation.ts:34-38`) before the family switch.
- **Background treatments:**
  - `plain`;
  - `grain`: a 2 KB inline SVG `feTurbulence` tile at 3%;
  - `paper`;
  - `cover-glow`: a pre-baked 48px WebP of the cover at 45% opacity in soft-light, the V2 light-leak;
  - `duotone`: CSS `mix-blend-mode` over the cover, using the ink and accent colours;
  - `video`: a library loop with a required poster, never under `Save-Data` or reduced motion. **Pro, and it ships after launch.**

### 3.8 CSS architecture

- **Files** (new, never edited into legacy files): `src/components/profile/engine/{tokens,silhouettes,anatomies,cta,hover,motion,blocks}.css`. They are imported once by `ProfilePage.tsx`.
- **Scope.** Every selector is `:where(.profile-page[data-engine="2"]) …`, at zero specificity, so creator-level and Studio rules stay predictable. This follows the `compositions.css` pattern and the `AGENTS.md` specificity rule.
- **Attributes on `.profile-page`:** `data-engine`, `data-silhouette`, `data-anatomy`, `data-cta`, `data-hover`, `data-motion`, `data-entrance`, `data-ambient` and `data-bg`.
- **Variables:** `--fl-bg`, `--fl-surface`, `--fl-ink`, `--fl-muted`, `--fl-accent`, `--fl-accent-ink`, `--fl-r-btn`, `--fl-r-card`, `--fl-space`, `--fl-display`, `--fl-body`, `--btn-bg`, `--btn-ink`, `--btn-border` and `--btn-shadow`.
  - `LinkCard`, `MediaEmbed`, `LeadCapture`, `BusinessHours` and `AudioTrack` emit `--btn-*` **instead of** inline colours on the v2 path only.
- **Layout.** Container queries on the existing `.profile-container` (`inline-size`) reuse the 340px and 500px breakpoints. Type uses `cqi` with `clamp()`, so Studio previews and public pages render identically.
- **Stagger:** `animation-delay: calc(var(--i) * 60ms)`, with `--i` set by `ProfileBlocks`.
- **Scroll reveals:** `animation-timeline: view()` inside `@supports`. The fallback is a lazy IntersectionObserver of about 0.5 KB that adds `.is-in`.
- **Size targets:** engine CSS ≤ 3 KB gzip per page on top of the current 4.6 KB. The renderer chunk grows by ≤ 8 KB gzip in total, and interactive blocks are lazy.

### 3.9 Golden test (blocking)

`tests/engine-legacy-golden.test.cjs`, following research 05 section 2.5:
1. Build a corpus on the *current* commit. It contains:
   - the four `lib/fixture-*.ts` profiles;
   - `buildTemplatePreview(id)` for all 18 legacy templates;
   - every `THEME_PRESETS` entry, with and without `presentation`;
   - absent versus `''` `coverImageUrl`;
   - absent `contentLayout`;
   - `glassmorphism:false` without `buttonStyle`;
   - all layouts;
   - preview, interactive and editing modes.
2. Store a sha256 of `JSON.stringify(validateProfile(p))` and of `renderToStaticMarkup(<ProfilePage/>)` for each case.
3. **CSS guard:** hash the legacy CSS files (`profile.css`, `compositions.css` and `presentation*.css`). A test fails if any of them changes, or if any rule in the new `engine/*.css` files lacks the `[data-engine="2"]` scope.
4. **Pixel layer:** Playwright screenshots of the corpus at 375px and 1440px, diffed at 0 pixels (section 12).

### 3.10 Block types to add

| Block | Purpose | Clickable? | Quota class | SQL migration | Phase |
|---|---|---|---|---|---|
| `product` | Image, title, price, badge ("New", "Few left"), buy URL | Yes | Counts as a destination link (post-trial 5-link cap) | Analytics ingest allow-list plus quota class | P1 |
| `gallery` | 2-12 images, required alt text, optional per-image link, native scroll-snap with prev/next buttons | Yes (per image) | Counts as 1 destination | Analytics plus quota | P1 |
| `countdown` | Target datetime plus timezone, label, after-label ("Out now"), optional link. Updates once a minute, once a second only in the final hour; not a live region | If linked | Counts as 1 if linked | Analytics | P1 |
| `faq` | Up to 12 Q/A pairs, native `<details>` | No | None (cap 3 per page) | None | P3 |
| `quote` | The creator's own words plus attribution. Starters never include a fake testimonial | No | None | None | P3 |
| `stats` | 2-4 creator-entered figure and label pairs. Studio copy: "Only publish numbers you can stand behind." | No | None | None | P3 |
| `schedule` | Weekly slots (day, time, label), shown in the visitor's timezone | Optional link | Counts as 1 if linked | Analytics | P3 |

**No new type is needed for:**
- **booking:** `link` with `metadata.intent = 'book'` plus `availability` text;
- **thumbnail link:** a `link` rendered by the anatomy;
- **poster tile:** `bento_card`;
- **single event:** `tour_date` gains `time` and `doors` metadata;
- **tabs and accordion sections:** `header_text` acts as a divider, with `metadata.collapsible` and the theme's `sectionNav`.

**SQL migration** (`2026xxxx_engine_v2_blocks.sql`):
- extend the analytics ingest allow-list (`20261019000500_analytics.sql:38`) with `product`, `gallery`, `countdown` and `schedule`;
- add `product` and `gallery` to the quota classes (`trial_entitlements.sql:55-58`);
- ship the TypeScript validator first (two-deploy rule);
- add RLS check scenarios.

### 3.11 Out of scope (explicit)

- User CSS, HTML, script or custom embeds.
- Creator-side commerce checkout or payments.
- Multi-page sites.
- AI page generation.
- User video upload. It needs transcoding, quota and MIME work: +6-10 days, post-launch.
- Custom font upload.
- Lottie, Rive and 3D.
- Turning the profile renderer into a server component. That is a 4-7 day refactor, worth doing post-launch for performance.
- Team seats.
- A "follow" button with its own backend. Follow means a link-out to the creator's social profile.

---

## 4. Customisation UX

### 4.1 The four levels

| Level | Who | Where | What they can change | Plan |
|---|---|---|---|---|
| 1. Fill in | Everyone, first 60 seconds | First-run sheet | Name, short bio, 1-3 links (smart paste), optional photo | Every plan (text, photo swap and up to 5 links stay editable after the trial) |
| 2. Restyle | Most creators | Design, then Style | Colour, type, buttons and links, header, background, motion, logo | Trial and Pro (premium design controls are locked after the trial; video background is Pro) |
| 3. Brand kit | Businesses, repeat users | Design, then Brand | Saved logo (light and dark), up to 6 brand colours, a font pair and a button style, applied to any template in one tap with contrast mapping | Pro |
| 4. Own design | Designers | Design, then Style, then "Advanced" | Silhouette, anatomy, every token, entrance and ambient; "Save as my design"; "Submit to the gallery" (section 5) | Trial and Pro: up to 20 saved designs; the cap after the trial is not yet decided |

The prototype customiser (`customizer.png`, `custom.js`) proved the interaction. Its weakness, which the owner pointed to as "only one template", is that one generic sheet offers the same six accents and three button styles everywhere. In v2 the panel is **template-aware**:
- each template supplies its own 5 palettes;
- it supplies its own recommended 4 CTA styles, shown first;
- its own button and link personality appears as the first chip in each row.

### 4.2 Panel structure and copy

**Design** mode has three tabs: **Looks · Style · Brand**.

**Looks** shows every template rendered as a live mini-page with *your* content (section 7).
- Tap a look to **Try it on**. The existing trial flow continues: Apply, Cancel, Show current.
- Header copy: "Try any look. Your words, links and photos stay put."

**Style** is a single scrolling column of sections. Each section has a one-line hint and a "Reset" link.

| Section | Controls | Copy (exact) |
|---|---|---|
| Colour | 5 template palettes, **From your photo** (5 palettes extracted client-side from the avatar or cover with k-means over 64×64 pixels), Custom (background, text, accent, button) with a live contrast meter | "Pick a palette, or pull one from your photo." |
| Type | 6 pairing cards rendering *your* name; size S/M/L; Case: As typed / UPPERCASE | "Fonts that suit this look, shown with your name." |
| Buttons & links | 12 CTA chips drawn live (template's 4 first), shape (from radius scale), 12 link behaviours as tiny animated previews | "How your buttons look, and how they move when someone touches them." |
| Header | Silhouette thumbnails rendered with your photo and name (Level 4 shows all 14; Level 2 shows the template's own plus 3 compatible ones); avatar shape | "The first thing visitors see." |
| Background | Plain, Grain, Paper, Glow from cover, Duotone, Video (Pro badge) | "Behind everything." |
| Motion | Off, Subtle, Expressive, plus Replay | "Visitors who prefer less motion always see a still page." |
| Logo | Upload, then placement (Header, Corner, Replace name) | "PNG or WebP with a transparent background works best." |

A footer link at the bottom reads "Advanced: build your own design", which opens Level 4.

### 4.3 Guardrails

**Contrast.** WCAG 2.2 AA is a hard gate: 4.5:1 for body and button text, 3:1 for large titles and UI boundaries. It is computed with about 20 lines of our own code (04).
- When a choice fails, adjust lightness in OKLCH toward the nearest passing value. Use `culori` in the Studio chunk only.
- Show the note: "We adjusted your text colour slightly so everyone can read it. Undo." There is no "keep anyway" for body text.
- **Photo backgrounds:** sample the luminance under the text area and apply a scrim automatically (0-60%).
- **Gradients:** check against every stop. This fixes ST-17.

**Fonts.** There are 11 families. Each loads through `next/font/google` with `preload: false` and `display: swap`, only on pages that use it. There is no font upload.

**Uploads.**
- Accepted: JPEG, PNG, WebP and AVIF, at most 10 MB in.
- Every upload is re-encoded with `sharp`: EXIF stripped, longest edge capped at 2400px, written as AVIF and WebP at 3 widths.
- Logos are PNG or WebP. **SVG is rejected at launch** (04: SVG is a script risk).
- HEIC: support depends on the sharp build [Unverified]. If it is unsupported, show "Please export as JPEG" rather than failing silently.
- Per-account quota (fixes M5): without Pro (after the trial) 50 MB and 100 files; Pro 1 GB.

**Plan limits.** Show them *before* someone hits them, as small "Pro" chips on the controls. Never surface them as save errors (fixes ST-10).

### 4.4 Mobile behaviour

- The page fills the screen.
- **Design** opens a bottom sheet with snap points at 40% (the page stays visible above it) and 92%.
- Each section is a horizontal chip row, so the page updates above the sheet as the creator taps.
- Swipe down or Esc closes the sheet, and focus returns to the opener.
- All targets are at least 44px.
- Tested at 320px and 375px per `AGENTS.md`.

### 4.5 Undo

- One **unified history** covers content and appearance, up to 100 in-session steps.
- Typing is coalesced over 500ms, and a slider drag counts as one step.
- Try-on and Apply stay atomic.
- Keyboard: Ctrl/Cmd+Z and Shift+Ctrl/Cmd+Z, plus top-bar buttons.
- Flat keys keep `sameAppearance` working.

### 4.6 The first 60 seconds: landing to published page

| t | Step | Notes |
|---|---|---|
| 0s | The landing hero shows a real page. The visitor types `ana-ruiz` into the address field, and the page shows "Ana Ruiz" | Zero network calls; a monogram replaces the example portrait |
| 8s | The visitor taps the chip "Musician". The page morphs into Release with their name | View Transition, 520ms |
| 12s | "Build my page" opens `/studio?new=1&template=release&handle=ana-ruiz&name=Ana%20Ruiz` | **No sign-up.** Guest draft on the local scope, written through `profileDraftStorage` (`AGENTS.md`) |
| 15-45s | The first-run sheet asks for "Your name ✓", "Paste a link (Spotify, Bandcamp, Instagram…)" with smart paste via `parseMediaUrl`, and "Add a photo (optional)" | Spotify becomes a Listen button plus embed; Instagram goes to socials |
| 45-55s | **Publish** | Opens the account step: email plus a magic link or password. Handle availability is checked here, not earlier |
| 60s+ | Live at `flought.com/ana-ruiz`. A share sheet shows the link, a QR code and "Add to your Instagram bio" | The trial clock starts on first publish (existing design) |

**Switching templates without losing content.**
- Content blocks, socials, name, bio and uploaded media are **never** changed by a template switch. Only `DESIGN_KEYS` change.
- If the new template has signature blocks the page lacks, Studio offers "Add Release's countdown and tracklist?" and inserts empty, inactive blocks only on confirmation.
- Blocks that do not suit the new anatomy render with the `row` fallback.
- One undo step restores the previous look.

---

## 5. Community designs

### 5.1 What a submission is

A community design is **a settings bundle only**: the `DESIGN_KEYS` subset described in 3.2. It contains enumerated tokens, colours and library ids.
- **No images, no URLs, no text identity.** The preview is rendered with Flought's neutral sample content, not the designer's own.
- This choice removes the hardest IP problem, which is redistributing someone's photos, and the hardest abuse problem, which is phishing via design content.
- Users who apply the design see it with *their* content.

### 5.2 Flow

1. **Submit.** From a saved design: name (1-60 characters), one-line description, the audience group it suits, and the credit name, which defaults to `@handle`. The submitter ticks a box accepting the contributor terms.
2. **Automated gate.**
   - re-run the TypeScript validator, because SQL does not validate themes;
   - contrast gate across all text and button pairs;
   - render at 375px with three content states (finished, minimal, long);
   - near-duplicate check: Hamming distance over enums plus ΔE over colours against approved designs and built-in templates. Too close means it is rejected as "too similar to Release".
3. **Review queue** (admin): live render in 3 states × 2 widths, a contrast report, a diff against the nearest template, and actions **Approve / Ask for changes (with reason) / Reject (with reason)**.
4. **Listing.** Approved designs appear in the gallery under "Community" with "Design by @handle" linking to the designer's Flought page. They are also shown in Studio Looks.
5. **Credit on user pages:** optional and off by default. Studio shows the credit; the published page does not.
6. **Takedown.** A report button on every listing goes to an admin takedown with a reason. Pages that already applied the design keep it, because it is just settings on their page.

### 5.3 Abuse controls

- Submitters need an account at least 7 days old with a published page.
- At most 3 pending submissions and 10 per month.
- The name and description pass a blocklist filter.
- Repeated copy-submissions lead to suspension of the submission right.
- All `bgGradient` values are re-validated with a tightened regex.

### 5.4 Database (reuses the gift-code pattern)

All tables are `private`, with RLS enabled, no end-user policies, and grants revoked from `public`, `anon` and `authenticated`. Access is through `security definer` RPCs with `set search_path = ''`, called only by service-role routes.

| Table | Key columns |
|---|---|
| `private.saved_designs` | `id`, `owner_user_id`, `name` (1..60), `bundle jsonb` (object, ≤ 8 KB), `bundle_version`, timestamps; unique `(owner_user_id, name)`; per-user cap in the RPC (Pro 20; the cap after the trial is not yet decided) |
| `private.design_submissions` | `id`, `design_id`, `owner_user_id`, `snapshot jsonb` (immutable), `status` (`pending`, `approved`, `rejected`, `withdrawn`, `taken_down`), `credit_name`, `group`, `submitted_at`, `decided_at`, `decided_by` (**user id**), `reason`; partial unique index giving one pending submission per design |
| `private.listed_designs` | `submission_id`, `slug`, `sort_order`, `listed_at` |
| `private.design_reports` | `id`, `submission_id`, `reporter_hash`, `reason`, `created_at` |

**RPCs:** `save_design`, `delete_design`, `list_my_designs`, `submit_design`, `withdraw_submission`, `list_public_designs` (approved rows plus credit only), `admin_review_queue`, `admin_decide_design`, `admin_takedown_design` and `report_design`.

**Routes:** `app/api/designs/*` and `app/api/admin/designs/*`. These are **blocked on H3**, so admin rights must use a user id (section 8).

**Tests:** scenarios in `scripts/rls-check/lib/scenarios.mjs`, run against a real Postgres (the drill project). SQLite is not proof (`AGENTS.md`).

### 5.5 IP terms (for counsel; not legal advice)

The contributor grants Flought a non-exclusive, worldwide, royalty-free, perpetual licence to display, distribute and let users apply the design. The contributor:
- warrants originality;
- keeps ownership;
- may withdraw future listing, but cannot revoke the design from pages that already applied it;
- may use their credit link.

Flought may remove any design. There is no revenue share in v1. The incentive is **free Pro for 12 months per approved design** (capped at 1 grant per designer) plus credit. That costs us about $45 of foregone revenue per designer.

### 5.6 v1 or later?

**Later**: v1.1, about 4-6 weeks after public launch. Ship **private saved designs** (Level 4) in the launch build, because they are cheap and Level 4 needs them.

Reasons for waiting:
- The gallery needs users to have designers.
- It needs H3 fixed and admin tooling proven.
- Its demand is unverified (low-medium confidence).

**Before launch**, invite 5-10 design-minded beta users (beachhead B) to build designs privately. Their approved designs seed the Community tab on day one of v1.1.

---

## 6. Landing page

### 6.1 Visual identity: "Lit by the work", sharpened

- **The chrome stays Flought:** porcelain `#FCFCF9`, ink `#171B24`, cobalt `#3155E7` and Geist. One accent face is added: **Instrument Serif Italic**, for 1-3 words per headline.
- **All colour comes from the creator pages.** Each scene's deep "stage" hue is the world hue of the page shown, lit by one key light and by the page's own cover as a light leak, with 3% grain.
- **Rejected looks, and how we avoid them:**
  - **The stark proof-table direction:** we use photography, colour and depth instead.
  - **Liinks:** no tilted phone fans and no pastel mesh. We show **one straight, real page**, as large as possible.
  - **Generic SaaS:** no purple-pink AI glow, no orbs and no ribbons.
- **What makes it photographic and rich:** the page imagery itself is full-bleed and art-directed, and the stage takes its colour from it. The landing looks like a gallery of lit objects, not a brochure.
- **Tokens:** V2 section 1.1 (colour, type scale, motion tokens `--ease-out-expo cubic-bezier(.16,1,.3,1)`, `--ease-morph cubic-bezier(.2,.8,.2,1)`, and durations 120/240/520/700-1000ms) is adopted as written. The exception is the pinned-scene rule, which is replaced by rule 2 below.

**Global motion rules for the landing:**
1. Animate only transform, opacity and clip-path.
2. **No pinned or scroll-jacked scenes. No scene taller than about 1.5 viewports.** The signature runs in place, triggered by view and controllable. It works identically in Firefox and needs no scroll-driven support.
3. Anything that moves on its own for more than 5 seconds has a visible Pause control (WCAG 2.2.2).
4. The LCP element (the H1 and the hero page) rises with translate and clip-path only; it is never faded from 0.
5. Every scene has a static, complete reduced-motion form.
6. View Transitions run only where `document.startViewTransition` exists. Elsewhere, a 240ms crossfade.

### 6.2 Storyboard

The landing is a hero plus seven scenes, about 7.5 viewport heights at 1440px. Copy is final unless the owner edits it.

**Count rule:** wherever copy says a number of designs, the number comes from the catalog at build time. It reads 10 at the minimum lovable launch and 28 later. It is never hard-coded.

#### Hero: "Your name, lit"

- **Purpose and conversion job:** a small commitment (typing) that instantly produces ownership.
- **Copy:**
  - Kicker: "Link in bio, art-directed"
  - **H1:** "A link in bio that looks like you *meant it*."
  - **Subhead:** "{count} designed pages for influencers, musicians, makers, photographers and more. Type your name, pick a look, publish with a 14-day trial and no card. Sign up only when you're ready to go live."
  - Field prefix `flought.com/`, placeholder `yourname`.
  - **CTA:** "Build my page". After typing it becomes "Build flought.com/ana-ruiz →".
  - Chips: "See it as: Influencer · Musician · Maker · Photographer · Café · Writer · Coach".
  - Caption: "**Release** · example page, showing your name".
- **1440 layout:**
  - Full-bleed stage, `min(100svh, 920px)`, in a 1240px container.
  - Columns 1-7 hold the copy. The H1 uses `clamp(3rem, 7.4vw, 7rem)`. The field and button are 64px tall.
  - Columns 8-12 hold **one straight page** at 390×720 with a 32px radius and shadow `0 50px 120px rgba(0,0,0,.45)`. The bottom 80px are masked into the stage. The light leak sits behind it.
  - The top 40px of scene 1 peeks above the fold.
- **375 layout (the payoff above the fold):**
  - nav 64px;
  - H1 at 44px;
  - the page at an 84vw container width, rendered natively and clipped to a 300px window with a fade;
  - field and button (56px) stacked;
  - chips in a snap row;
  - subhead below the form.
- **Imagery:** the Release flagship cover and its 48px light-leak bake. The default chip is "Musician", because beachhead A comes first; this is A/B-testable.
- **Choreography** (CSS on load, under no-preference):

  | t (ms) | What happens |
  |---|---|
  | 0-900 | Stage fades in from `#0E1116` to the world hue |
  | 80-780 | H1 lines rise 28px with a clip-path line mask, staggered 70ms |
  | 150-1150 | Page rises 48px from `perspective(1400px) rotateX(10deg)` to flat |
  | 150-1750 | Cover settles from scale 1.08 to 1 |
  | 600-1000 | Form and chips fade in |
  | 1200 | The page's **signature CTA performs once**: Release's EQ bars bounce for 2.4s, then rest |

- **On type:** text updates in the same frame. The avatar becomes an initials monogram in the world accent, never a stranger's face under the visitor's name.
- **Chip switch:** `startViewTransition`, 520ms, `--ease-morph`. The stage hue crossfades over 700ms.
- **Pointer tilt:** ±4° at ≥ 1024px with a fine pointer, with the light leak counter-moving ±12px.
- **Implementation tier:**
  - The page is a server-rendered `ProfileStaticFace` (zero JS).
  - **HeroIsland ≤ 2.8 KB gzip**, initial, handles the input, chips, monogram, tilt and CTA href.
  - The other worlds' faces are `hidden` siblings with `loading="lazy"` images.
- **Reduced motion and Firefox:** everything is static at first paint and chips switch instantly. Firefox gets the crossfade.
- **Fixes on the way in:**
  - `landing-v2/hero-persona-1440.png` has a flat colour block, no light and a stranger's page.
  - **P-02 must be fixed first** (static shell) or LCP is unachievable.

#### Scene 1, the signature moment: "Same you. Every look."

- **Purpose:** kill the "what if I pick wrong?" fear, show range *with the visitor's own name*, and show that pages are **alive**.
- **What is original to Flought:** the visitor's own page **re-dresses** in place. Its *structure* visibly changes shape:
  - portrait-bleed becomes a record sleeve;
  - the sleeve becomes a poster;
  - the poster becomes an arch;
  - the arch becomes a bento grid.

  On each arrival, the look **performs its signature interaction once**: EQ bars bounce, a ticket stamp thumps, menu leaders draw, bento tiles tilt. The same four blocks ("Latest", "Shop", "Newsletter", "Book") stay in order throughout. No competitor we researched shows content-preserving structural morphs with the visitor's name: Liinks shows customer pages and Linktree shows flat themes.
- **Copy:**
  - Title: "Same you. Every look."
  - Sub: "Switch designs whenever you like. Your name, links and photos stay exactly where you put them."
  - Look labels: "Persona · for people with many sides", "Release · for a record that deserves a cover", "Tour · for dates that should sell out", "Table · for filling tables", "Folio · for work that speaks for itself".
  - CTA: "Start with {look} →"
- **1440 layout:**
  - One viewport, 100svh, max 900px tall, not sticky.
  - Night base plus the stage layers.
  - Left columns 1-4: label "Look 2 of 5", the look name in Instrument Serif Italic at 88px, and the one-line job.
  - Centre: the page at 390×760, real renderer.
  - Right: a vertical **look dial** of 5 buttons (swatch, name, job), a **Pause/Play** button and a 2px progress rail.
- **375 layout:**
  - The look name at 30px plus 5 dots and a Pause button.
  - The page at 86vw, clipped at 62svh with a fade.
  - A full-width 52px "Start with Release" pill.
- **Choreography:**
  - **Trigger:** 60% in view (IntersectionObserver) starts **one cycle** of 5 looks, 2.6s each (13s in total). It stops on the last look. The Pause control is visible from the start, so this meets WCAG 2.2.2.
  - **Each change:** `startViewTransition` with shared names `page-frame`, `page-cover`, `page-avatar`, `page-title` and `block-1…4`. The morph takes 650ms with `--ease-morph`. Blocks stagger 40ms. The stage hue and light leak crossfade over 800ms. The look name slides 8px and crossfades over 300ms.
  - **After the morph:** a 900ms "signature performance" on the new look (CSS class toggle).
  - Clicking the dial jumps to a look and cancels autoplay.
- **Before the renderer chunk arrives:** static AVIF captures of the five looks morph image-to-image with the same names.
- **Tier:** `SignatureIsland` ≤ 10 KB gzip plus the shared renderer chunk (about 14.3 KB, prefetched while the hero is idle) plus a `landingLookDescriptors` module ≤ 8 KB. That module must not import `previewContent.ts`, the full catalog or the fixtures (`AGENTS.md`).
- **Reduced motion:** no autoplay. A `tablist` of the 5 looks switches instantly; signature performances are off.
- **Firefox:** View Transitions are supported in Firefox 144 and later (02, VERIFIED caniuse). Older versions get the 240ms crossfade.
- **Conversion job:** choosing a look is choosing a template. The CTA hands the template id and name to Studio.

#### Scene 2: "Made for what you do." (audience gallery)

- **Copy:**
  - Title: "Made for what you do."
  - Sub: "Each design is built around one job (selling out a tour, filling tables, booking shoots), so the button that matters is the first thing your visitors see."
  - CTA: "Browse all {count} designs".
- **1440 layout:**
  - Porcelain background.
  - Audience chips form a radio group: All · Music & DJs · Photo & film · Art, design & makers · Creators · Writers & podcasts · Shops · Food & drink · Coaches & classes · Events & causes · Pros & local.
  - A 4-column grid of **stage cards**, each 300×520 with a 20px radius. Each card's background is its world's stage recipe, so the gallery glows in 10 coordinated hues. The page capture is inset 20px. Below the card sit the name, job and audience.
  - 8 cards show at first; "Show all" reveals the rest.
- **375 layout:** chips in a snap row, cards in a 78vw horizontal snap rail per filter with prev/next buttons.
- **Motion:**
  - On hover or `:focus-visible`, the full-length capture scrolls inside its card over 2.4s with `--ease-io`, and returns over 600ms.
  - Cards enter via `animation-timeline: view()` (entry 0-40%) or the `.is-in` fallback.
  - Filtering uses a View Transition (400ms).
- **Tier:** a server-rendered grid. The filter island is ≤ 2.5 KB, deferred.
  - It uses a **tiny id/name/group/world list**, not `catalog.ts`. That list keeps the homepage headroom, as research 05 section 8 warns.
  - It keeps the `?template=`, `#templates` and `#examples` contracts.
- **Conversion job:** self-identification. Clicking a card opens the existing preview dialog, whose primary action becomes "Use with my name".
- **Reduced motion:** no scrub, no entry animation and instant filtering.

#### Scene 3: "Buttons with a personality." (the "alive" specimen board)

- **Purpose:** prove "alive" is real and specific, not a claim. It is cheap, delightful and **zero JS**.
- **Copy:**
  - Title: "Buttons with a personality."
  - Sub: "Hover, tap, play. Every design moves in its own way, and all of it holds still for visitors who prefer less motion."
- **Layout:**
  - At 1440: a 3×2 board on a night stage. At 375: a 2-column board, with tap as the trigger.
  - There are six live specimens, each a real engine component with a caption naming its template:
    1. Release "Listen" with EQ bars;
    2. Tour ticket row with a slab press;
    3. Table menu line with a leader draw;
    4. Drop product with an image swap;
    5. Dispatch story with an underline draw;
    6. Persona glass row with an arrow nudge.
- **Motion:** each specimen performs once when it enters view (≤ 2.4s) and again on hover, focus or tap. Nothing loops.
- **Tier:** CSS only. The engine CSS (≤ 3 KB) is loaded on the landing behind a `[data-engine]` wrapper. The `.is-in` observer is shared with scene 2.
- **Conversion job:** sharable delight. This is the screen people screenshot.
- **Reduced motion:** static end states with captions.

#### Scene 4: "Make it yours in a minute." (live mini-Studio)

- **Copy:**
  - Title: "Make it yours in a minute."
  - Sub: "Your colours, your fonts, your logo. Every change is checked so your page stays readable, and anything can be undone."
  - Annotations: "Contrast checked as you choose" · "Undo anything" · "Your links stay put".
  - CTA: "Open Studio with this look".
- **1440 layout:** porcelain background. The page sits centre. A floating inspector (320px) has five rows: Palette (including "From the photo"), Type (three pairings rendering the visitor's name), Buttons (six chips), Background, Motion.
- **375 layout:** the page first, clipped at 58svh. Below it, a bottom control strip mirrors the mobile Studio sheet.
- **Motion:** colours and radii animate through registered `@property` values (300ms, `--ease-morph`). Fonts crossfade over 160ms. "Expressive" replays the entrance once.
- **Tier:** `TryIsland` ≤ 16 KB, lazy, plus the shared renderer.
- **Reduced motion:** instant changes.
- **Conversion job:** proves depth without fear.

#### Scene 5: "Bring your links. Keep them for good." (import and portability)

- **Copy:**
  - Title: "Bring your links. Keep them for good."
  - Sub: "Paste your Linktree address or a list of links and we'll build the page. Export everything (page, links, subscribers) whenever you like, on every plan."
  - Tabs: "Import a Linktree" | "Paste links".
  - CTA: "Build it from my links".
- **Layout:**
  - At 1440: the form on the left; on the right, a stage card with the page assembling and a chip such as "Looks like music → Release · change".
  - At 375: the form, then the page scrolls into view.
- **Motion:**
  - Lines become chips (60ms stagger).
  - Chips fly into the page via a WAAPI FLIP: 520ms, `--ease-morph`, 110ms stagger.
  - Each chip expands into its typed block.
- **Tier:** `AssembleIsland` ≤ 18 KB, reusing `mediaUrl.ts` and `linktreeInput.ts`. URLs never leave the browser except through the existing import API on submit.
- **Dependency:** ST-03 must be fixed, and Linktree import works on every plan (decision 3).
- **Reduced motion:** the finished page is shown instantly.
- **Conversion job:** answers switchers' fear of losing their stuff; portability is the trust message.

#### Scene 6: "Fair by design." (plans, promises, FAQ)

- **Copy:**
  - Title: "Fair by design."
  - Sub: "One clear price. Locked for as long as you stay. Refunds within 30 days, renewals included."
  - Plan cards: Pro monthly ($6) and Pro annual ($48), the 14-day trial, and the early-customer price ($36) shown clearly with the remaining count (read from the billing status, never hard-coded). No Free card.
  - **The promises ledger** (each line links to its policy):
    - "Your price never goes up while you're subscribed."
    - "30-day refund on every charge, renewals too."
    - "We email you 7 days before any annual renewal." (Built; publish with the migration and mail job schedule.)
    - "Cancel in two clicks." (Built on the account page; publish with the migration.)
    - "Export your page and subscribers any time, on every plan."
    - "Your page stays live after the trial and keeps its design."
  - Then the FAQ as native `<details>`.
- **Layout:** porcelain background, two columns at 1440 and one at 375 (recommended plan first).
- **Motion:** `<details>` content fades over 160ms. Nothing else.
- **Tier:** zero JS beyond the existing billing toggle. Fix P-14 (toggle semantics).
- **Conversion job:** removes the price and trust objection with verifiable policy.
- **Social proof here:** only real items. See 6.4.

#### Scene 7, closing: "flought.com/ana-ruiz is a good start."

- **Copy:**
  - Display line personalised with the typed handle. The fallback is "Your page is a good start."
  - Sub: "14 days of Pro. No card. Sign up when you go live."
  - CTA: "Build my page".
- **Layout:**
  - At 1440: full-bleed stage in the last look viewed. The field holds its state on the left; the visitor's assembled page (their name, any pasted links, the chosen palette) is on the right.
  - At 375: headline (40px), a 300px page window, the field and the button.
- **Motion:** the stage washes in through a view timeline (entry 0-60%) with the `.is-in` fallback, and the page rises 32px.
- **Tier:** shares the hero island's store (`sessionStorage` key `flought.landing`, try/catch guarded).
- **Reduced motion:** static.

**Footer:** on night. It includes "Report a page" (an abuse link) and legal links.

#### What was cut from V2, and why

- The 450vh pinned signature and the 300vh camera dolly break the owner's rule against long scroll scenes and add jank risk on mid-tier Android.
- The phone-in-hand photo scene adds a commissioned asset and is not needed for conversion. Revisit after launch.

### 6.3 Per-audience landing pages (SEO and outreach)

**Structure** (one template, hand-written content per audience; no mass generation, because Google's guidance on scaled content was not checked, 03):
1. An H1 written for the audience.
2. Their 2-4 templates rendered live, with the visitor's name field.
3. "Three things your page does":
   - three audience-specific blocks;
   - each with a real interaction specimen.
4. "Switch from Linktree in a minute", the import box.
5. An audience FAQ (5-7 real questions, from interviews).
6. Plans.
7. CTA prefilled with the audience's template.

| URL | H1 | Primary template | Phase |
|---|---|---|---|
| `/for/influencers` | Copy not yet written (owner decision 1 added this audience) | An influencer template (header-led, social-strip-first) | P0 (static version on the existing renderer), rebuilt in P4 |
| `/for/musicians` | "A link in bio that sounds like your record." | Release | P0 (static version on the existing renderer), rebuilt in P4 |
| `/for/makers` | "Your shop, your studio, your story, on one beautiful page." | Studio | P0 (static), rebuilt in P4 |
| `/for/photographers` | "Let the photographs do the talking. Then take the booking." | Frame | P4 |
| `/for/restaurants` | "Fill tables from your Instagram bio." | Table | P6 |
| `/for/writers` | "Turn bio clicks into subscribers." | Dispatch | P6 |

Before writing them, verify keyword volumes in Ahrefs or Semrush (03 found none). Expect little SEO return within 90 days (INFERRED).

### 6.4 Social proof, with nothing fabricated

1. **The founder's own page**, labelled as such.
2. **Design partners' real pages**, with written permission, labelled "Real page, used with permission". The offer (a gift, not a plan): free Pro for 12 months in exchange for feedback and permission to feature.
3. **The promises ledger and a public changelog.** Shipping cadence is visible proof.
4. **Counts only when real and dated.** For example, "312 pages published since 3 March". Shown only after crossing a meaningful threshold (≥ 100).
5. **Never:** invented logos, testimonials, user counts or speed numbers. P-07 shows the audit page already slips here; fix or remove it in P0.

### 6.5 Performance budget

| Metric | Budget | Notes |
|---|---|---|
| Initial homepage JS | ≤ 209,647 gzip bytes (the existing cap) | Measured 203,993 before `HeroStage`. **Recover ≥ 6 KB** by converting `StyleGallery` and `PublishingStory` to server components with small islands, and by replacing landing imports of `catalog.ts` with the tiny list. Re-measure with `scripts/measure-home.mjs --budget` after every landing change |
| New initial JS | HeroIsland ≤ 2.8 KB plus scene loader ≤ 0.8 KB | |
| Deferred JS (reported) | ≤ 70 KB gzip in total; ≤ 18 KB per island | Renderer chunk about 14.3 KB is shared |
| LCP | ≤ 2.0s lab (mid-tier Android, 4G); ≤ 2.5s field p75 | Requires P-02 (static shell) |
| CLS | ≤ 0.05 | Reserve the space for every island |
| INP | ≤ 200ms | No per-frame scroll handlers |
| First viewport images | ≤ 350 KB; hero cover ≤ 90 KB AVIF | `fetchpriority="high"` on the hero cover only |
| Whole landing images | ≤ 3 MB, lazy below the fold | `content-visibility: auto` plus `contain-intrinsic-size` on scenes 2-6 |
| Fonts | Geist (existing) plus Instrument Serif (about 20-25 KB woff2, `preload: false`) | World fonts load on chip hover or focus |

### 6.6 The motion stack decision

| Tier | Decision |
|---|---|
| 0 (default) | CSS transitions and keyframes, `@property`, View Transitions with a crossfade fallback, `animation-timeline` inside `@supports` with an `.is-in` fallback |
| 1 | Hand-written islands using the Web Animations API (FLIP in about 1 KB). **Motion (`motion` LazyMotion, about 5 KB) is not adopted on the landing.** Nothing in the storyboard needs it, and the headroom is too small |
| 2 | **GSAP and ScrollTrigger: rejected for v1.** The licence text was not read (02), it costs about 46 KB, and there is no pinned scene left to justify it. Revisit only if a future scene truly needs a timeline that CSS cannot express |
| Rejected | three.js / R3F (about 90 KB), Rive (about 128 KB), Lenis (it changes native scroll), Theatre.js |

### 6.7 Accessibility rules (landing and pages)

- WCAG 2.2 AA throughout.
- Every autoplaying sequence has Pause and stops within 5s, or offers a control.
- Reduced motion gets complete static scenes.
- Focus order follows the visual order. Islands never trap focus.
- Chips are a radio group. Dials are buttons with `aria-pressed`. The reduced-motion signature is a `tablist`.
- Form controls are 16px to prevent iOS zoom (fixes P-08). The minimum text size is 12px.
- Sample content is labelled "example". The visitor's own name is announced politely, at most once per edit, via a debounced live region.
- Skip link and landmarks stay. There is a visible focus ring at 3:1 or better on every stage colour (white ring on stages, cobalt on porcelain).

---

## 7. Studio overhaul

### 7.1 Information architecture

There are five modes, and the page is always the largest thing on screen. This is adopted from V2 section 3.2 with changes.

| Mode | Contents |
|---|---|
| **Page** | Outline (header, sections, blocks, socials), add with smart paste, drag reorder, block inspector, scheduling chip |
| **Design** | Looks (all templates with *your* content), Style, Brand (section 4) |
| **Share** | Copy link, QR code (SVG or PNG, theme colours, avatar centre, error-correction level H), "Add to your Instagram/TikTok bio" helper, share-card preview, custom domain (Pro) |
| **Insights** | Views, clicks, per-block CTR, sources and devices over 7/30/90 days for Pro; an honest empty or gated state otherwise. Never sample numbers next to real data (`PRICING.md`) |
| **Settings** | Short cards: Address · Search & sharing · Subscribers & export · Tracking · Plan & billing · Account |

### 7.2 Layouts

- **Desktop (≥ 1280px):**
  - a 56px top bar with page switcher, honest autosave state, Undo/Redo, device toggle (Phone 390 / Desktop 1024), Share and **Publish**;
  - a 72px left rail with labels;
  - a 360px panel;
  - a fluid canvas on a neutral stage that can switch between porcelain and night;
  - a collapsible 320px inspector.

  Clicking on the canvas selects an element and shows a floating mini-toolbar: Edit · Duplicate · Hide · Schedule · Delete · drag handle.
- **1024-1279px:** the inspector opens as a drill-in inside the panel.
- **Mobile (< 760px; must work at 320 and 375px):**
  - The canvas is full-screen.
  - A 52px top bar holds back, the truncated page name, undo, and **Publish**, which becomes an icon below 360px but stays at least 44px. There is no overflowing select.
  - A 64px bottom tab bar (plus the safe area): Page · Design · Share · Insights · More.
  - Tapping an element opens a bottom sheet snapping at 40% or 92%.
  - The Edit/Preview toggle retires: the canvas *is* the preview, and "Test links" is a toggle.
- **Chrome:** porcelain, ink and cobalt, with low-specificity `:where(...)` button rules. The preview exclusion lives inside `:where` (`AGENTS.md`).

### 7.3 Key features

| Feature | Spec |
|---|---|
| Looks with your content | Live mini-renders in 2 columns with `content-visibility: auto`, rendered lazily in batches of 6, filtered by audience. Try-on plus a **compare slider** on the canvas. Fixes V2 audit finding 5 |
| Drag and drop | `@dnd-kit` (section 10): canvas and outline, keyboard lift/move/drop with announcements, 4px threshold, auto-scroll near edges. The arrows stay as a fallback |
| Unified undo/redo | Section 4.5 |
| Preview | Phone and Desktop widths, zoom Fit/100%, porcelain or night stage |
| QR and share kit | `qrcode.react` (SVG). Download as PNG via canvas. The "Add to bio" helper copies the link and deep-links to the Instagram profile edit page where possible [Unverified per platform] |
| Smart paste | `parseMediaUrl` runs on every URL field (fixes ST-14). Pasting in "Add" detects the type |
| Insights shell | Overview cards plus a per-block table plus a "Show clicks on page" overlay for Pro. Built on H2-fixed ingest |
| First-run sheet | Section 4.6 |
| Guest mode | Local scope draft, sign-up at Publish. Imports are held in `starterHandoff` until sign-in (fixes ST-03b) |

### 7.4 Review findings mapped to phases

All IDs are from `docs/review/studio-2026-10-23.md`.

| Phase | Findings |
|---|---|
| **P0 (before any beta user)** | **ST-01** (handle autosave rename), **ST-02** (stale copy and 409 loop), **ST-03** (import blocked for post-trial and signed-out users), **ST-05** (reserved handles), **ST-09** (URL without a scheme), **ST-10** (plan limits shown only as save errors), **ST-11** (dead link card), ST-21 (export uses the unsaved handle) |
| **P2 (customiser and first run)** | ST-06 (reload recovery), ST-07 (rebase without a conflict check), ST-08 (re-parse on every keystroke), ST-12 (focus loss), ST-13 (duplicate ids), ST-14 (media URL), ST-16 (social rows remount), ST-17 (colour and gradient), ST-18 (colour validation), ST-19 (touch targets), ST-20 (navigation guard) |
| **P6 (Studio shell)** | ST-04 (toolbar height variable; superseded by the new shell, but fix it in P2 if the old shell remains in beta), ST-15 (mobile chrome), ST-22 (dead code; `FLAGSHIP_PROFILES` in the Studio bundle), ST-23 (tab semantics, assertive status) |

---

## 8. Backend, security, legal and operations

### 8.1 Review findings, ordered and phased

All IDs are from `backend-2026-10-23.md` (H, M, L) and `public-2026-10-23.md` (P).

| Order | Finding | Fix summary | Phase / gate |
|---|---|---|---|
| 1 | **H1** Anonymous writes to any subscriber list | Revoke `anon`/`authenticated` execute; require a published `lead_capture` block; per-profile capture rate in SQL; owner notices batched into a digest | P0 |
| 2 | **H2** Analytics forgeable and stoppable; purge never runs | Server-only ingest with the service role and a verified IP; per-profile caps; scheduled purge; drop `count(*)` | P0 |
| 3 | **H3** Admin by unverified email | Admin allow-list by Supabase **user id**; real email confirmation, since SMTP works (`SESSION.md`) | P0, **blocks community admin** |
| 4 | **M1** Spoofable client IP | Use `x-real-ip` / `x-vercel-forwarded-for`, or a secret header from Cloudflare | P0 |
| 5 | **M2** Hidden and scheduled blocks leak | Strip inactive and out-of-window blocks in the server projection and in the RPC | P0 |
| 6 | **M4** Chained trials | One trial per account; trial pages count as non-Pro in the publish check | P0, before `trials_enabled` |
| 7 | **M5** No upload quota | Per-owner byte and count quota in `register_asset`; orphan sweeper | P0 |
| 8 | **P-01 / ST-05 / L5** Robots and reserved handles | Exact-path robots rules; add `account`, `robots.txt`, `sitemap.xml`, `opengraph-image`, `flought-mark.svg`, `templates`, `showcase`, `for`, `designs`; a test derives the list from `src/app` | P0 |
| 9 | **P-06** Embeds mis-sized and popups blocked | Always set `data-embed-type`; aspect ratios; `allow-popups allow-popups-to-escape-sandbox` | P0 (music beachhead depends on it) |
| 10 | **P-07** Audit page shows invented numbers | Omit unmeasured fields and qualify samples, or remove the audit page from navigation | P0 |
| 11 | **P-08** Form zoom and tiny text | 16px controls, 12px minimum | P0 |
| 12 | **P-15** Personal phone on legal pages; stale copy | Business email contact; fix the copy | P0 |
| 13 | P-16 CSV guard; L2 shared lockout bucket; L3 PKCE reset on another device | Small fixes | P0 |
| 14 | **H4** Checkout lockout | Expire stale `creating`/`ready` rows for every product; recreate the session | **Before `DODO_CHECKOUT_ENABLED`** (P5) |
| 15 | **M3** Founder revival rejects payment on the old session | Session-id history per checkout. Note: founder lifetime is retired (decision 2), but the fix also protects any revived checkout | P5 |
| 16 | L8 Portal hidden by an abandoned checkout; L4 mail lease; L9 rate-limit cleanup; L7 export gate; L1 one-year image cache | Read the customer from the active subscription; lease column; schedule cleanup; export gate decided: export works on every plan (decision 3); shorter max-age plus purge on unpublish | P5 |
| 17 | **P-02** Landing has no static shell | `src/proxy.ts` host rewrite; static `/` | P4 start (LCP depends on it) |
| 18 | **P-03** Profiles uncached and read twice | React `cache()` now; `'use cache'` with a `profile:{handle}` tag, revalidated on publish | P4 |
| 19 | P-09 canonical and JSON-LD; P-13 dead code and archetype chunks; P-18 nav session fetch; P-19 sitemap | Hygiene | P4 |
| 20 | **P-10** Pixels fire with no consent | Consent gate for creator pixels for EU/UK visitors (Cloudflare country), plus legal text. Counsel to confirm | P5 |
| 21 | P-04, P-05, P-20, L6 custom domains | Metadata, analytics and host matching; hostname RPC validation and release on downgrade | Before custom domains are sold (P5 or later) |
| 22 | P-11 hidden h1; P-12 focus ring; P-17 analytics errors; P-21 OG and soft 404 | Accessibility and QA | P3 / P5 |

### 8.2 New tables

| Table | Phase | Purpose |
|---|---|---|
| `private.waitlist` (`email_hash`, `email` encrypted or plain under RLS, `audience`, `handle_reservation`, `source`, `created_at`, `confirmed_at`) | P0 | Waitlist and handle reservation: 1 per confirmed email, released after 60 days without sign-up |
| ~~`private.founding_members`~~ | n/a | Superseded by `docs/DECISIONS_2026-10-24.md`: no pre-sale, so no pre-sale ledger. Early-customer slots use the existing `founder_slots` rows (100) |
| `private.funnel_events` (`anon_id`, `event`, `props jsonb` with a small whitelist, `variant`, `created_at`) | P0 | First-party funnel and A/B. No PII; 90-day retention |
| `private.abuse_reports` (`profile_id`, `url`, `reason`, `reporter_hash`, `status`, `decided_by`) | P0 | Report-a-page flow |
| `private.link_checks` (`url_hash`, `verdict`, `source`, `checked_at`) | P0/P5 | URL reputation cache |
| `private.saved_designs`, `design_submissions`, `listed_designs`, `design_reports` | P2 (saved) / P7 (community) | Section 5.4 |
| `private.brand_kits` (`owner_user_id`, `logo_light`, `logo_dark`, `colors[]`, `display_font`, `body_font`, `cta_style`) | P6 | Brand kit |

### 8.3 Abuse and phishing controls (required before public launch)

Phishing through link pages is documented (KnowBe4, 03 VERIFIED). One bad week could get `flought.com` itself flagged by safe-browsing lists, which would break every creator's page. So:

1. **Report a page** link in every public page footer (small, accessible) and on the landing. Reports go to the admin queue. Respond within 24 hours.
2. **New-account limits.**
   - Accounts younger than 24 hours: at most 5 links, no `whatsapp_chat` to unknown numbers [policy to tune], no custom SEO.
   - New pages are `noindex` for 7 days.
3. **Destination checks at publish:**
   - Block `data:`, `javascript:` and credentials in URLs (already done, P review).
   - Block known open-redirect and shortener chains on new accounts.
   - Run keyword and lookalike heuristics for login brands (Microsoft, Google, Apple, banks, wallets) on paths containing "login", "verify" or "wallet".
   - Look up URL reputation. **Google Web Risk** is the commercial option; Safe Browsing's non-commercial terms likely do not fit [Unverified: verify terms and pricing]. Open feeds such as URLhaus are a free supplement.
4. **Flagged links:** the page still publishes, but the link goes through an interstitial ("You're leaving Flought for example.com") until reviewed.
5. **Lead capture abuse:** H1 fix plus per-page rate limits plus a honeypot field.
6. **Sign-up:** real email confirmation; per-IP and per-email limits on the fixed IP source (M1).
7. **Takedown policy and DMCA-style notice address** published. Counsel advises on registering a DMCA agent [Unverified: fee and process].

### 8.4 Dodo checkout readiness (P5 gate)

- **Fixes:** H4, M3, L8.
- **Dodo sandbox tests:**
  - session TTL (unverified in the review);
  - webhook idempotency and replay;
  - refund flow ($1 fee);
  - dispute webhook;
  - subscription renewal and cancel;
  - non-US card surcharge in the receipt.
- **Commercial checks:**
  - **Read Dodo's payout schedule, reserve policy and data-export and migration terms** before taking money at scale (03: young company, about $1.1M pre-seed, SNIPPET).
  - Keep billing logic provider-agnostic in the projection layer.
- **Pre-sale path:** superseded by `docs/DECISIONS_2026-10-24.md`. There is no pre-sale and no one-time founding payment. Checkout is the in-app two-plan checkout, which must be safe to turn on first (H4, M3, H1-H3, a real test payment and refund, Dodo live-mode verification). The early-customer price ($36/year, first 100 annual customers) is a second annual product chosen by the server and capped at 100; renewals use that product's own price, which keeps the lock.
- **Receipts and tax:** Dodo is merchant of record for VAT and sales tax. The owner's own income tax goes to a local accountant (03).

### 8.5 Privacy and legal (counsel required; budget a fixed-fee review)

- **Terms of Service:** plan terms, refund policy word for word, price lock, acceptable use, termination, export and shutdown promise.
- **Privacy Policy:** cookies (`flought_owner`, session), the funnel-events log, analytics, processors (Supabase, Vercel, Cloudflare, Resend, Dodo, Sentry).
- **DPA:** creators collecting subscriber emails and firing pixels make Flought their processor. Provide a standard DPA page.
- **Pixel consent:** P-10.
- **Contributor terms:** section 5.5.
- **AI imagery disclosure:** "Example photos are AI-generated", in the gallery and on previews.
- **Contact:** business email and a postal address if required. Remove the personal phone (P-15).
- The Terms and Privacy pages keep their draft banner until counsel signs off.

### 8.6 Observability

| Need | Tool | Where |
|---|---|---|
| Errors | Sentry: server, API routes and the Studio client. **Not loaded on the landing or on public pages' initial bundle** | P0 |
| Uptime | A free uptime monitor on `/`, one profile, `/api/health` and the mail job heartbeat | P0 |
| Funnel | `private.funnel_events`: `landing_view`, `hero_typed`, `look_switched`, `studio_open`, `first_link`, `publish_click`, `signup_done`, `published`, `shared`, `upgrade_view`, `paid` | P0 |
| Web vitals | The existing `fieldWebVitals.ts` reporter | — |
| Billing alerts | Dead-letter webhook count > 0, or reconcile 503 for more than 1 hour, emails the owner | P5 |
| Weekly dashboard | One SQL view of the 5 KPIs plus the funnel, emailed on Mondays | P1 |
| Backups | Supabase Pro daily backups before public launch, with a restore drill re-run; set RPO and RTO in `docs/operations/backup-restore.md` | P5 |

---

## 9. Imagery and asset production

### 9.1 Volume

| Set | Count kept |
|---|---|
| 28 templates × 6 images (avatar, cover, 3-4 block images) | 168 |
| Landing extras: signature stage alternates, specimen imagery, audience-page heroes | about 15 |
| 3 alternate "creator-owned" test sets × 5, for proving templates with other people's content | 15 |
| **Total kept** | **about 200** |
| Generated, at about 3 candidates per kept image | about 600 |

### 9.2 Production method (Codex `codex exec` with `image_gen`, ChatGPT login)

1. **World bible first.** For each world, a one-page brief:
   - lens and focal length;
   - light source and direction;
   - grade (described in words and as two reference hexes);
   - palette;
   - subject rules;
   - banned list.

   Write it from Table D and section 2.3.
2. **The prompt template**, the same for every image:

   ```
   [ROLE: avatar|cover|block] for a fictional [AUDIENCE] link page, world [WORLD].
   Subject: [specific subject, action, setting; no real people, no brands].
   Camera: [lens] at [aperture], [framing/crop for ROLE: 1:1 avatar off-centre three-quarter | 4:5 cover | 2.39:1 letterbox | 1:1 artwork].
   Light: [source, direction, time]. Grade: [world grade words]; dominant tones near [hex], [hex].
   Composition: leave [area] calm for overlaid text; subject in [third].
   Must not contain: text, letters, logos, watermarks, signage, screens with readable content, extra fingers, distorted hands,
   glowing orbs, 3D ribbons, liquid swirls, plastic skin, centred stock smile.
   Photographic, natural imperfections, real materials.
   ```
3. **Consistency.**
   - Generate each template's set in one session.
   - Repeat the identical camera, light and grade lines across the set.
   - Use the chosen cover's description as the reference text for the block images.
   - Whether `image_gen` accepts reference images was not verified [Unverified]. If it does, pass the cover as a reference.
4. **Throughput test in P1.** Generate the 3 flagship sets (about 18 kept, about 55 generated). Record time per image, failure rate and any quota limits. The real quota is unknown (`OVERHAUL_PLAN` risk 1). Plan P3 imagery from these measured numbers.

### 9.3 The art-director cull

Reject any image that fails any of these checks:
- **Anatomy:** hands, finger counts, ears, teeth, eye symmetry, jewellery merging into skin.
- **Text:** any letters, fake signage, labels on vinyl or bottles, screen content.
- **Objects:**
  - instrument strings, frets and piano keys must be plausible. This is critical for the music beachhead, whose members will notice;
  - microphone grilles;
  - bicycle and chair geometry;
  - cutlery count.
- **Architecture:** warped verticals, impossible reflections and shadows.
- **AI look:** plastic skin, over-smooth bokeh, generic golden-hour terracotta, orbs, ribbons.
- **Set consistency:** grade drift inside a template set. No two templates share a grade family more than twice.
- **Crop test:** legible and well composed at 320px and 375px in the real renderer, and in the 48px light-leak bake.
- **Likeness:** no resemblance to a real public figure.

The cull is done by the owner (art director) and logged. AI-assisted review may pre-screen, but the owner's eye decides. That rule follows from the owner rejecting earlier AI-accepted imagery.

### 9.4 Naming, pipeline, storage and cost

- **Naming:** `{templateId}-{role}-{nn}` (for example `release-cover-01`, `studio-block-03`). Variants are `@{width}.{avif|webp}`.
- **Pipeline:** `scripts/images.mjs` uses `sharp` (Apache-2.0; added as a dev dependency) to process each master:
  - AVIF at quality about 50 and WebP at about 72;
  - widths 360, 720 and 1080, plus 1440 for covers;
  - a 16px LQIP data URI;
  - a 48px light-leak WebP;
  - a manifest JSON with `{id, role, template, width, height, alt, provenanceId, sha256}`.
- **Storage:**
  - Masters (PNG) go in a private R2 bucket, never in git.
  - Encoded variants are served from R2 behind `img.flought.com` through Cloudflare. Egress is free; storage is $0.015/GB-month with 10 GB free (04 VERIFIED).
  - About 200 images × 8 variants × about 60 KB is about 100 MB, so effectively **$0/month**.
  - Pages use `<img srcset>` with `unoptimized`, avoiding metered Vercel or Supabase transforms (04).
  - Add `img.flought.com` to CSP and `remotePatterns`.
  - User uploads stay on Supabase Storage with sharp re-encoding at upload.
- **Provenance log:** `docs/provenance/images-2026.jsonl`, one line per kept image:
  - `{id, prompt, tool:"codex image_gen", account:"ChatGPT", date, candidates, chosen, cullNotes, reviewer, edits}`.
  - Re-encoding strips embedded C2PA metadata, so the log is the provenance record.

### 9.5 Video loops

Not in the minimum lovable launch. When added (P8):
- a first-party library of 6 loops of 6-15s at ≤ 720×1280;
- muted, `playsinline`, with a required AVIF poster ≤ 80 KB;
- ≤ 1.5 MB mobile and ≤ 3 MB desktop;
- never under `Save-Data` or reduced motion;
- a visible Pause control.

**Sources:** licensed stock (the Pexels video licence allows commercial use and modification, 04 VERIFIED; template redistribution needs counsel) or commissioned clips. AI video tools were not evaluated [Unverified].

### 9.6 Licensing and legal position (counsel needed; do not overclaim)

- **Ownership.** Secondary summaries say OpenAI terms assign output to the user "as between you and OpenAI" (04, SNIPPET). Assets are being generated through a **ChatGPT consumer login via Codex**, so counsel must confirm that the applicable plan terms allow commercial use for a product's template imagery.
- **Copyright.** Pure AI output may not be copyrightable (US Copyright Office Part 2, 04). Competitors may copy our demo imagery and we may have no copyright remedy. Never claim "exclusive" imagery.
- **Disclosure.** State that example photos are AI-generated: it is honest, it pre-empts backlash from beachhead artists, and counsel can say whether any market requires it.
- **Mitigation for artist backlash.** As soon as design partners consent, replace landing hero imagery with **real creators' real pages**. AI imagery is the scaffold, not the brand.

---

## 10. Libraries, skills and tools

"Size" is gzip unless stated. A bracketed **[Unverified]** marks numbers not measured in research.

| Item | Decision | Reason | Size | Licence | Risk |
|---|---|---|---|---|---|
| CSS, View Transitions, `@property`, `animation-timeline` | **Adopt** | Zero JS; covers the whole storyboard | 0 | Platform | Firefox scroll-timeline is behind a flag, so the fallbacks are mandatory |
| `motion` (LazyMotion) | **Adopt later**, Studio only, if sheets or drag need spring physics | Not needed on the landing; headroom too small | about 5 KB initial (02 VERIFIED via motion.dev) | MIT | Strict Mode warnings |
| GSAP + ScrollTrigger | **Reject (v1)** | Licence text unread; about 46 KB; no pinned scene left | 28.3 + 18.0 KB | "Standard no-charge" [text unread] | Licence and size |
| Lenis, three.js / R3F, Rive, Theatre.js, OGL | **Reject** | Scroll hijack or weight, with no use case | 5.4 / 90 / 128 KB / — / small | MIT / MIT / MIT / see licence / Unlicense | INP, Android GPU |
| `@dnd-kit/react` 0.5.1 | **Adopt** (Studio), pinned exactly | Keyboard sensors, ARIA and live regions built in (04 VERIFIED). Better than hand-rolling accessible drag-and-drop. Fallback: the stable `@dnd-kit/core` 6.x line [Unverified] | Studio chunk only [Unverified] | MIT | 0.x API churn |
| `vaul` 1.1.2 | **Adopt with a check** (mobile sheets) | Fast path to snap-point sheets. **Check the README's maintenance status first**: I recall it being marked as no longer actively maintained [Unverified]. Fallback: native `<dialog>` plus CSS snap | [Unverified] | MIT | Maintenance |
| Radix primitives (Dialog, Popover, Tabs, Slider, ToggleGroup) | **Adopt selectively** (Studio) | Accessible behaviour for complex controls; styled with our CSS | Per primitive, Studio only | MIT | Version alignment with React 19 (peer range OK, 04) |
| `qrcode.react` 4.2.0 | **Adopt** (Studio Share) | Better than V2's hand-written encoder: a QR bug is invisible until a scan fails | Studio only | ISC | Low |
| `next/og` ImageResponse (satori) | **Adopt** | Per-profile share cards; already part of Next, so no new dependency | Server | MPL-2.0 (satori) | CSS subset |
| `sharp` 0.35.5 | **Adopt** | Upload re-encoding and the image pipeline | Native, server | Apache-2.0 | Native binary on Windows dev (already used by Next optionally) |
| Contrast | **Own code** (about 20 lines) | WCAG 2.x is simple (04) | <1 KB | — | None |
| `culori` 4.0.2 | **Adopt** (Studio chunk; tree-shaken imports only) | OKLCH palettes, auto-fix, "from your photo" | Measure; about 1.1 MB unpacked | MIT | Bundle size, so measure |
| Colour picker (`react-colorful`) | **Adopt** for the Custom colour control | Small and accessible [Unverified: size about 3 KB, MIT] | small | MIT [Unverified] | Low |
| Funnel analytics | **Own first-party events** (`private.funnel_events`) | Zero landing JS cost and no new vendor (`PRICING.md` spirit) | <0.5 KB beacon | — | DIY effort |
| PostHog / session replay | **Reject now; reconsider after launch** | Size and privacy; replay is not needed at this volume | large | MIT client | Consent |
| Sentry (`@sentry/nextjs`) | **Adopt**: server plus Studio only | Errors are currently invisible | Studio chunk tens of KB [Unverified] | MIT SDK; SaaS free tier [Unverified] | Keep it off the landing |
| `@playwright/test` | **Adopt** | Visual regression, flows, captures at 4 widths | Dev | Apache-2.0 | Flake management |
| `@axe-core/playwright` | **Adopt** | Automated accessibility checks per template and per scene | Dev | MPL-2.0 | Catches only a subset of issues |
| Lighthouse CI (`@lhci/cli`) | **Adopt** | Budget gate for LCP, CLS and JS on `/` and 3 profiles | Dev | Apache-2.0 | Lab only |
| Skill: `frontend-design` (installed) | **Use** for each template's art-direction pass | Already present | — | — | Treat as advice; the owner decides |
| Skill: `ui-ux-pro-max` (installed) | **Use selectively** (palette and font exploration, UX checks). Ignore its GSAP presets | Already present | — | — | Generic defaults leak in |
| Skill: `e2e`, `security-review`, `code-review` (installed) | **Use**: `security-review` at the end of P0 and before launch; `e2e` for Playwright journeys | Already present | — | — | — |
| Codex plugin (installed) | **Use** for image generation | Proven in tests | — | — | Quota unknown |
| `impeccable` skill | **Evaluate before installing** | I could not verify its contents. Before installing: read every hook and script; refuse it if it registers hooks that run on every edit, make network calls or send telemetry; if acceptable, install at **project** scope in a git worktree first | — | Check | Hooks and network |
| More orchestration (swarm or multi-agent frameworks) | **Reject** | The bottleneck is taste and review, not code throughput | — | — | Noise |

---

## 11. Phases, critical path and the launch cut line

### 11.1 Capacity assumptions

- One owner plus AI assistance.
- About **4.5 effective engineer-days per week**, because about 1 day per week goes to outreach, support and review.
- Engineer-day ranges include tests and QA but not the owner's review time.
- The research 05 engine estimate (40-65 days for the full engine) is the anchor. This plan schedules a launch subset (about 25-38 days) before launch and the rest after it.

### 11.2 Phases

#### Phase 0: Safe to show, and is anyone buying? (Weeks 1-3; 13-19 engineer-days)

- **Goal:** fix launch-blocking security and correctness, and test demand in parallel.
- **Scope:**
  - **(A) Security and correctness.** All P0 rows in 8.1 and 7.4, abuse basics (8.3 items 1, 2, 5, 6), Sentry, uptime, funnel events. 8-12 days.
  - **(B) Demand.**
    - a waitlist with handle reservation;
    - static `/for/influencers`, `/for/musicians` and `/for/makers` pages built on the existing renderer and prototype imagery, with one waitlist tag each so sign-ups can be compared;
    - the apex DNS switch (`flought.com/{handle}`) and a scripted weekly backup, each applied only after the owner sees the exact change;
    - (the founding pre-sale via a Dodo payment link is superseded: no pre-sale; demand is measured by waitlist sign-ups per audience, trial starts and trial-to-paid);
    - an interview script;
    - recruiting 10 design partners.

    3-4 days of engineering plus owner outreach.
  - **(C) Engine preparation.** The golden corpus and CSS guard, then lenient validators plus `designVersion` and new block types, **shipped alone** (deploy N). 2-3 days.
- **Owner-visible demo:**
  - each fix shown as a diff plus a failing-then-passing test;
  - waitlist pages live for all three audiences;
  - the first 20 interview notes.
- **Acceptance:**
  - every P0 finding is closed by a test or a reproduction;
  - `npm test`, `typecheck`, `lint` and `build` pass;
  - the homepage budget passes;
  - `security-review` has no high findings;
  - the waitlist works with JavaScript off;
  - a real test payment through the in-app checkout has been made and refunded before checkout is switched on.
- **Dependencies:** none. **Risks:** Vercel stays on Hobby until the first customers have paid (Hobby is non-commercial; the owner accepts that); Supabase Free has no automatic backups until the weekly script or Supabase Pro is in place.
- **Gate:** the owner approves the fixes and sees demand. Continue as planned with **at least 250 waitlist sign-ups in total**, compared per audience. With very few sign-ups after 40 conversations, re-examine the audiences *before* spending on imagery. (The earlier pre-sale thresholds are superseded: no pre-sale.)

#### Phase 1: Engine v2 plus three flagships (Weeks 4-8; 18-26 days)

- **Scope:**
  - **Engine.** Schema (3.2) written behind deploy N+1, `resolveDesign`, `engine/*.css` (14 silhouettes, 12 anatomies, 12 CTAs, 12 behaviours, motion levels, ambient policy) and `--btn-*` variables in the 5 inline-style components.
  - **Blocks:** `product`, `gallery`, `countdown`, plus the SQL migration.
  - **New fonts:** Instrument Serif, Fraunces, Big Shoulders.
  - **Flagships:** **Release, Studio and Frame** with full image sets, in finished, minimal and creator-owned states. Influencer templates (header-led, social-strip-first, media-kit and sponsor enquiry, affiliate links) join this first wave (decision 1).
  - **Imagery:** the throughput test.
- **Demo:** the three flagships on a real device, with recordings of the entrances and the signature CTAs.
- **Acceptance:**
  - the golden test passes with 0 changed hashes and 0 changed pixels;
  - the flagships are **at least as good as the prototypes** (side by side with `five-templates.png`);
  - all three are distinct at 25% greyscale;
  - they fit about 1.5 screens at 390×844 with starter content;
  - AA contrast passes in all three states;
  - no AI tells pass the cull;
  - reduced motion is complete;
  - the profile route grows by ≤ 8 KB gzip of JS.
- **Gate:** the owner approves the look. **Founders' preview opens at the end of P1 (about day 56)**, for founders and design partners, on the existing Studio with the P0 fixes.

#### Phase 2: "Make it yours" plus first run (Weeks 8-11; 14-20 days)

- **Scope:**
  - the template-aware Style panel (4.2);
  - Looks with your content plus compare;
  - contrast auto-fix and "from your photo";
  - logo;
  - unified undo;
  - **guest build and sign-up at publish** (4.6);
  - smart paste;
  - saved designs (private);
  - plan chips;
  - the P2 Studio fixes (7.4);
  - the share sheet with QR.
- **Demo:** an unassisted tester on a phone, recorded from the landing link to a published page.
- **Acceptance:**
  - 5 test users (not the owner) change colour, font, buttons and logo in under 60 seconds each on a phone;
  - no control can produce text below AA;
  - median time from Studio open to published page ≤ 3 minutes in moderated tests;
  - Publish is visible at 320px and 375px.
- **Gate:** the owner approves the flow.

#### Phase 3: Library wave 1, from 3 to 10 templates (Weeks 11-15; 16-24 days)

- **Scope:**
  - Persona, Tour, Afterhours, Artist Hub, Folio, Market and Sitting;
  - blocks `faq`, `quote`, `stats` and `schedule`;
  - `sectionNav`;
  - catalog metadata split (a tiny list for the landing);
  - provenance log;
  - Playwright visual suite.
- **Acceptance:**
  - a **blind sort**: 5 people outside the project sort 10 unlabelled creator-state captures by audience, with ≥ 80% correct;
  - the squint test is distinct at 25% greyscale;
  - every template is complete with one link and no images;
  - no starter leaks example data (test);
  - every image passes the cull.
- **Gate:** the owner approves the wave contact sheet (10 templates × 3 states × 2 widths).

#### Phase 4: Landing plus audience pages (Weeks 14-18, overlapping P3's imagery time; 15-22 days)

- **Scope:**
  - P-02 static shell;
  - P-03 caching;
  - headroom recovery;
  - the hero and scenes 1-7 (6.2);
  - `/for/musicians`, `/for/makers` and `/for/photographers` rebuilt;
  - P-09, P-13, P-18 and P-19.
- **Acceptance:**
  - the 6.5 budget is met on a real build (`measure-home.mjs`, LHCI);
  - at 375×667 the typed name is visible on the page above the fold;
  - no horizontal scroll at 320px;
  - recordings in Chrome, Safari and Firefox;
  - reduced-motion recordings;
  - keyboard walkthrough;
  - axe has no serious issues.
- **Gate:** the owner approves the landing.

#### Phase 5: Launch readiness and public launch (Weeks 18-20; 8-12 days) — the minimum lovable launch

- **Scope:**
  - H4, M3, L8, L4, L9, L1 and P-10;
  - Dodo sandbox tests and payout and terms review;
  - checkout on; `trials_enabled` on;
  - legal pages signed off by counsel;
  - abuse items 3, 4 and 7;
  - Supabase Pro and backups;
  - Vercel commercial plan;
  - support inbox and macros;
  - renewal-reminder email.
- **Acceptance:**
  - a full purchase, refund and cancel cycle in production with a real card;
  - a restore drill passes;
  - every launch gate in `docs/SESSION.md` is closed or explicitly deferred by the owner.
- **Gate:** the owner says go. Public launch follows (section 13).

#### Phase 6: Library wave 2 (10 to 28 templates) plus the Studio shell (Weeks 21-29; 30-42 days)

- **Scope:**
  - the remaining 18 templates in two waves of 9 (about 9-14 days of code plus imagery each);
  - the canvas-first Studio (7.1-7.3) with dnd-kit;
  - the inspector;
  - the mobile sheet and tab bar;
  - the P6 Studio fixes;
  - brand kit (Pro);
  - Insights shell;
  - `/for/restaurants` and `/for/writers`.
- **Acceptance:** per wave, as in P3. Studio: Publish reachable at 320px; trial, Apply and Cancel semantics unchanged; drag-and-drop works by keyboard.

#### Phase 7: Community designs (Weeks 29-33; 12-18 days)

- **Scope:** section 5 in full. It requires H3 to be fixed and counsel's contributor terms.
- **Acceptance:**
  - a design goes through submit, automated gate, review, approve, gallery and apply on another page, end to end;
  - unsafe and duplicate input is rejected;
  - RLS is proven on real Postgres;
  - takedown works.

#### Phase 8 and beyond: depth

- video background library (Pro);
- the server-component renderer refactor;
- the "Studio" multi-page tier, if asked for;
- user video upload;
- more community features.

### 11.3 Totals and honest calendar

| Milestone | Cumulative engineer-days | Calendar at about 4.5 days/week |
|---|---|---|
| End of P0 | 13-19 | Week 3-4 |
| Founders' preview (end of P1) | 31-45 | **Week 7-10** |
| **Minimum lovable launch (end of P5)** | **84-123** | **Week 19-27 (about 4.5-6 months)** |
| 28 templates plus new Studio (end of P6) | 114-165 | Month 6-9 |
| Community designs (end of P7) | 126-183 | Month 7-10 |

This is longer than anyone wants. It is honest: about half of every template's cost is art direction and review, and AI cannot make the owner's eye faster. Cash arrives from the first paying customers once checkout is switched on, not from a pre-sale (there is none); the Founders' preview (private beta) opens from about week 8.

### 11.4 Critical path

**P0(C) golden test and lenient validators → P1 engine and the 3 flagships' imagery → P2 guest build and customiser → P3 wave-1 imagery → P4 static shell and landing → P5 checkout fixes and legal → launch.**

Imagery for each wave is the long pole. Generate the next wave's images in the background while the current phase's code is built.

### 11.5 The minimum lovable launch cut line

If time or money runs short, this ships, in this order of protection:

1. **Must ship:**
   - P0 security;
   - the engine with the 3 flagships;
   - guest build to publish;
   - restyle controls;
   - **10 templates** (the ★ list);
   - hero plus signature plus gallery plus pricing on the landing;
   - `/for/influencers`, `/for/musicians` and `/for/makers`;
   - checkout fixes;
   - legal pages;
   - abuse controls 1-6.
2. **Cut first, in this order:**
   1. landing scenes 4 and 5 (link to Studio instead);
   2. `/for/photographers`;
   3. saved designs;
   4. `faq`, `stats` and `schedule` blocks;
   5. Afterhours and Sitting, leaving 8 templates;
   6. the hero pointer tilt.
3. **Never cut:**
   - the golden test;
   - contrast gates;
   - reduced motion;
   - the security P0 items;
   - the refund and price-lock promises;
   - the image cull.

   Fewer, better templates beat more, weaker ones. This is the owner's own rule from `OVERHAUL_PLAN` risk 2.

---

## 12. Verification strategy

| Check | How | Pass bar | When |
|---|---|---|---|
| Golden render | `engine-legacy-golden.test.cjs`: hashes plus the CSS guard | 0 diffs | Every commit from P0 |
| Visual regression | Playwright `toHaveScreenshot` for every template × {finished, minimal, creator-owned} × {320, 375, 768, 1440}, plus landing scenes at 375 and 1440, plus Studio key states | Reviewed diffs only; 0 unexpected | Every PR from P1 |
| Legacy pixel identity | The same corpus as the golden test, at 375 and 1440 | 0 pixels | Every PR |
| Contrast | Unit test over every template palette, its 5 alternates and every auto-fix result | All AA | Build |
| Distinctness | Catalog test for the 2.1 rules (unique pairs, silhouette counts, font pairs, unique image files) | All pass | Build |
| Blind sort | 5 outside reviewers sort unlabelled creator-state captures into audience groups | ≥ 80% correct; no pair confused by more than 2 reviewers | End of each library wave |
| Squint test | Captures at 25% in greyscale | Every template recognisable by silhouette | Each wave |
| Accessibility | axe via Playwright on templates, landing and Studio; a manual keyboard pass; screen readers (VoiceOver on iOS, NVDA or TalkBack) on 2 flagships and the landing | No serious or critical axe issues; manual pass recorded | P1, P4, P5 |
| Reduced motion | Playwright with `reducedMotion: 'reduce'` plus a real OS setting on one device | Every scene complete and static | P1, P4 |
| Performance | LHCI on `/`, `/for/musicians` and 3 profiles; `measure-home.mjs --budget` | 6.5 budgets | Every PR touching landing or profiles |
| Real devices | iPhone (Safari), a mid-tier Android (Chrome), desktop Firefox and Safari | No jank in the signature; QR scans on iOS and Android cameras | P4, P5 |
| First-run usability | 5 moderated users per round (phone), think-aloud | Section 11.2 P2 targets | P2, P5 |
| Hero A/B | Cookie-assigned in `proxy.ts`; logged to `funnel_events` | See below | After launch |
| KPIs | Weekly SQL view (section 0 plus the funnel) | Section 0 targets | From P0 |

**Hero A/B plan.**
- **Variant A:** hero with name personalisation and a static page.
- **Variant B:** A plus the signature scene auto-cycle.
- **Primary metric:** Studio-open rate. **Secondary:** guest publish rate.
- **Sample size:** to detect a lift from 4% to 6% with α = .05 and 80% power needs about **1,900 visitors per arm** (INFERRED, standard two-proportion formula).
- Until there are about 4,000 qualified visitors, **do not run it**. Use 5-user qualitative tests and the funnel instead. The research found no controlled evidence for interactive demos (02).

---

## 13. Go-to-market and the first 90 days

### 13.1 What the evidence supports versus guesses

| Claim | Status |
|---|---|
| Narrow segments help small players (Carrd, Liinks) | SNIPPET, anecdotal: **weak but consistent** |
| Product Hunt is a spike, not a channel (median 3 upvotes) | SNIPPET: **moderate** |
| A badge on post-trial pages drives sign-ups | Mechanism plausible; **effect unmeasured** |
| SEO pays back slowly | INFERRED: **likely** |
| Waitlist sign-ups per audience and the trial-to-paid rate validate demand (there is no pre-sale) | **Reasonable practice; no category-specific data** |
| Influencers, musicians and makers will pay $48 a year ($36 early) | **Guess, to be tested by waitlist, trial starts and trial-to-paid** |

### 13.2 Weeks 1-13

| Week | Build (section 11) | Go-to-market |
|---|---|---|
| 1 | P0 security | Write the interview script. Make lists of 100 influencers, 100 musicians and 100 makers (equal outreach for the first 45 days) using Linktree-type links (Instagram, Bandcamp, Etsy). Waitlist with handle reservation goes live |
| 2 | P0 | **20 interviews per audience**, by DM and email, personalised, 15-20 per day. Ask about current tool, cost, pains and what "looks like me" means. Start building in public (weekly posts showing the flagships being made) |
| 3 | P0 gate | Demand checkpoint (≥ 250 waitlist sign-ups, compared per audience; no pre-sale). Recruit **10 design partners** (spread across the three audiences): free Pro for 12 months for feedback and permission to feature their page |
| 4-7 | P1 | Design partners review the flagships weekly (their content in the creator-owned state). Post one "how a template was made" piece per week. Continue waitlist outreach |
| 8 | **Founders' preview opens** | Founders and partners publish real pages. Daily support. Measure KPIs 3-5 |
| 9-11 | P2 | Fix the onboarding problems we see. Write the first audience FAQ from interview language. Ask partners for permission to feature. Run 5-user tests |
| 12-13 | P3 starts | **Day-90 review** against section 0. Decide whether to continue as planned, rebalance the audiences (the 45-day side-by-side test ends here) or pivot |

### 13.3 After day 90, through launch

- **Public launch, about weeks 19-27:**
  - one coordinated day: waitlist email, design partners sharing their pages, build-in-public followers, a Product Hunt post as a bonus rather than the plan, and relevant communities within their self-promotion rules;
  - a launch offer: the early-customer price ($36/year) lasts only for the first 100 annual customers, whenever they arrive. Do not run a discount war.
- **Creator outreach as a habit:** 10 personalised outreach messages a day to creators in the launch audiences, each with a 30-second recording of *their own name* on a Flought page.
  - Use only their public name.
  - Put it on an unlisted preview link that is deleted after 14 days.
  - Never publish a page in someone's name without their consent.
- **The badge loop:** "Made with Flought" on post-trial pages links to `/?ref={handle}`, with a canonical tag fixing P-09 duplicates. Track badge-referred sign-ups.
- **SEO:** the 5 audience pages plus a "Linktree alternative for musicians" comparison page, honest and dated.
- **Pricing experiments, after launch and only with at least 1,000 pricing-page views a month:** default toggle annual versus monthly, and the post-trial link cap (decision 2a sets 5). Never raise prices on existing subscribers (the price lock).
- **Support plan:**
  - a 24-hour first-response target in a shared inbox;
  - public refund and cancel instructions;
  - a status page from the uptime tool;
  - a "What's new" changelog page;
  - every billing complaint handled within 24 hours, because it is the category's reputation trap.
- **Metrics:** weekly KPI email (8.6). Monthly: MRR and ARR, net after fees, refund rate (target < 5%), churn by cohort, and paid conversion by audience and template.

---

## 14. Risk register and decision log

### 14.1 Top 14 risks

| # | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| 1 | No distribution: outreach does not convert | High | Fatal | P0 waitlist-per-audience gate; kill criteria; side-by-side audience test then focus; design partners as evangelists |
| 2 | Liinks copies the structural templates and interaction styles | Medium | High | Compound the advantages that are slow to copy: imagery, beachhead depth, community and fair-policy trust. Ship quickly in waves |
| 3 | Imagery quality or throughput fails at volume | Medium | High | Measured throughput test in P1; cull checklist; cut template count, not quality |
| 4 | Artist backlash against AI imagery | Medium | Medium-high | Disclosure; replace the landing with real partner pages quickly; template images are scaffolding |
| 5 | Phishing abuse gets `flought.com` flagged | Medium | Fatal | Section 8.3 before launch; report flow; interstitials; new-account limits |
| 6 | Legacy pages change visually after the engine work | Low (with the guard) | High | Golden test, CSS guard and pixel identity are blocking |
| 7 | Rollback throws on v2 data | Low (with the two-deploy rule) | High | Lenient parsing and the two-deploy rule |
| 8 | Founder burnout from scope (126-183 days) | High | High | The cut line; phase gates; no XL phases without a demo; one day a week off-build for GTM |
| 9 | Dodo payout, reserve or longevity problems | Low-medium | High | Read the terms in P5; provider-agnostic projection; keep Paddle as a fallback (5% + $0.50, VERIFIED) |
| 10 | Landing JS budget blown by islands or the catalog | Medium | Medium | Tiny catalog list; server-component conversions; budget check in CI |
| 11 | Legal exposure (pixels, DPA, contributor IP, AI terms) | Medium | Medium-high | Counsel review before P5; draft banners stay until then |
| 12 | Music audience prefers specialised smart-link tools | Medium | Medium | Position as an artist home, not pre-save; rebalance toward the strongest audience at day 90 if numbers say so |
| 13 | Influencers are the most crowded audience (Linktree, Beacons and Stan all target them) | High | Medium | Equal outreach for 45 days, then compare waitlist and trial-to-paid per audience; drop focus on influencers if they convert worst |
| 14 | Taking payments on Vercel Hobby (non-commercial) and Supabase Free (no automatic backups) | Medium | High | Vercel stays on Hobby until the first customers have paid, then Pro; Supabase Pro at about 10 paying customers; scripted weekly backups until then |

### 14.2 Decision log

| # | Decision | Rejected alternative | Why |
|---|---|---|---|
| D1 | Three launch audiences tested side by side (influencers; Music & DJs; visual makers) with ten audience groups in the product. Updated by owner decision 1 (was two beachheads) | 14 segments marketed at once | Solo capacity; research favours narrow segments; existing blocks and prototypes fit |
| D2 | 28 templates, 10 by launch, with uniqueness rules on structure | 32-42 templates, two per segment | Quality over count; the owner's "every template intentional" rule |
| D3 | Structure as engine keys (silhouette × anatomy × CTA × behaviour) | One CSS family per world (V2) | Scales to 28 or more without per-template CSS; enables Level 4 and community designs |
| D4 | Flat optional keys plus `designVersion` | Nested design object | Undo and "Customized" use shallow equality (05) |
| D5 | New v2 keys instead of extending legacy enums | Adding values to `buttonStyle`, `FontId` and `presentation` | A rollback would throw on unknown enum values (05 section 2.4) |
| D6 | CSS-first with no landing motion library; GSAP rejected for v1 | GSAP ScrollTrigger signature scene | Licence unread, 46 KB, and the owner rejected long scroll scenes |
| D7 | Signature as an in-viewport autoplay with controls | V2's 450vh pinned scroll | Owner feedback; Firefox parity; WCAG 2.2.2 |
| D8 | Superseded by decision 2: two plans only (Pro $6/month, Pro $48/year), first 100 annual customers $36 and locked | Founding $29 offer, $99/$199 lifetime, a Free tier, a pre-sale | Lifetime-deal economics (03); keeps recurring revenue; the page still stays live after the trial |
| D9 | Linktree import and subscriber export on every plan | Import and export as Pro | Import is the main switching hook (ST review); export is the portability promise |
| D10 | Community designs are token-only, after launch | v1 submissions with images | Removes image IP and phishing vectors; needs users and H3 first |
| D11 | Pre-encoded images on R2 behind Cloudflare | next/image runtime optimisation | Cost and predictability (04) |
| D12 | Founders' preview at about week 8 | Launch after the full overhaul | Cash and feedback early; the founder's situation |
| D13 | dnd-kit and qrcode.react | Hand-written drag-and-drop and QR encoder (V2) | Accessibility and correctness risk outweigh the bytes |
| D14 | First-party funnel events | PostHog or session replay now | Landing budget, privacy, no new vendor |
| D15 | Ambient motion ≤ 5s, or a Pause control | Infinite loops (prototypes) | WCAG 2.2.2; the "alive" feel is kept through interaction-triggered replays |
| D16 | AI imagery with disclosure, replaced by real partner pages over time | AI imagery presented as real, or stock only | Honesty, backlash risk, and licence limits on stock (04) |

---

## 15. Open decisions for the owner

**All eight were answered by the owner on 24 Oct 2026; see `docs/DECISIONS_2026-10-24.md`, which wins.** Rows 1, 2 and 8 below carry the answers. Rows 3 to 7 were accepted as recommended.

| # | Decision | My recommendation | Cost of being wrong |
|---|---|---|---|
| 1 | **Beachheads.** Decided 24 Oct: influencers, musicians and DJs, and visual makers, tested side by side, then focus on the best converter | Original recommendation (superseded by the decision): Music & DJs plus visual makers; food is the optional extra from day 60 | About 4-6 weeks of misdirected imagery, outreach and audience pages. The day-90 review limits the damage |
| 2 | **Pricing.** Decided 24 Oct: only Pro $6/month and Pro $48/year; first 100 annual customers $36/year, kept while subscribed; no Free tier, lifetime pass, founding payment or pre-sale; 14-day trial, then the page stays live with the badge | Original recommendation (Free tier, $29 founding offer, retire lifetime) is superseded by the decision | Early cash comes only from trials that convert. Measured by trial-to-paid and waitlist per audience |
| 3 | **Linktree import and subscriber export on every plan** | Yes (decided as planned) | Some lost upgrade pressure. Analytics, domain and badge removal remain strong Pro reasons |
| 4 | **Public address** `flought.com/{handle}` for launch | Confirm it; it is printed in the hero, signature and closing scenes | If it changes later: landing copy and QR codes reprinted, and creators' shared links break |
| 5 | **AI imagery as the default** plus disclosure, and a fixed-fee legal review covering ChatGPT-plan commercial use, Terms, Privacy, DPA, pixels and contributor terms | Yes, and book the review before P5 | Skipping counsel risks a forced asset swap or legal exposure after launch |
| 6 | **Brand and motion rules:** Instrument Serif accent; 3 new creator fonts; the signature autoplay with Pause; the ambient-motion policy (≤ 5s or Pause); no pinned scenes | Approve all together | Too much motion reads as gimmicky (fixable in CSS); too little loses the "aww" |
| 7 | **Community designs timing** | Saved designs at launch; community gallery in v1.1 (P7), seeded by beta designers | Launching it early adds legal and abuse surface with an empty gallery; launching late lets Liinks' "theme sharing" arrive first |
| 8 | **Infrastructure spend.** Decided 24 Oct, updated later the same day: free tiers until paying customers; Vercel stays on Hobby until the first customers have paid, then Pro (about $20/month); Supabase Pro ($25/month) at about 10 paying customers; scripted weekly backups until then | Original recommendation (pay at P5), and the earlier “upgrade before checkout” note, are superseded | Without backups, one bad migration loses customer data, which breaks the fairness promise. Hobby is non-commercial until the first payment |

---

*End of plan. Section 15 is answered (24 Oct 2026). Phase 0 is built through commit `68a1bc2`; the next steps are the owner's production database migrations and the start of Phase 1.*
