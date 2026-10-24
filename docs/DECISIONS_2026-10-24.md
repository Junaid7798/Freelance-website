# Owner decisions, 24 October 2026

Recorded after the owner answered the eight open decisions in `MASTER_PLAN_2026-10-24.md` section 15, one by one. Where this file differs from the master plan, **this file wins**. The master plan should be edited to match before Phase 0 ends.

| # | Decision | Owner's answer | Difference from the master plan |
|---|---|---|---|
| 1 | Audiences to win first | **Influencers, musicians and DJs, and visual makers**, tested side by side. Each gets its own landing page, waitlist tag and templates, with equal outreach for the first 45 days, then focus goes to whichever converts best | Plan recommended musicians and visual makers only. Influencers added at the owner's request. Risk noted: this is the most crowded group (Linktree, Beacons and Stan all target it) and the hardest to stand out in |
| 2 | Pricing | **Only two plans: Pro monthly $6 and Pro annual $48.** Early-customer discount on the annual plan: **the first 100 annual customers pay $36/year and keep that price for as long as they stay subscribed**; everyone after pays $48. **No lifetime passes. No founding one-time payment. No pre-sale. No permanent free plan.** **Checkout is switched on and working** | Plan had a Free tier, a $29 founding offer and a pre-sale. All removed (updated 24 Oct, later the same day) |
| 2a | After the trial | Page **stays live** with the "Made with Flought" badge. Light editing remains: text, photo swap, up to 5 links. Locked until upgrade: premium design controls, analytics, scheduling, custom domain, subscriber list, extra links. **Export always works** | New. Replaces the Free tier. Still differs from Liinks, whose pages do not go live until paid |
| 2b | Trial | **14 days, no card** | Matches the existing design |
| 3 | Import and export | **Linktree import and subscriber export on every plan**, including after the trial | As planned |
| 4 | Public address | **`flought.com/{handle}` on the apex.** The apex must be switched to serve the app and `www` redirected to it. Today the apex is not the live app (`docs/operations/accounts-and-launch.md`). DNS and mail records are changed only after the owner sees the exact change | As planned, plus the DNS step in Phase 0 |
| 5 | Imagery and legal | **AI images (Codex) with visible disclosure, plus a fixed-fee legal review before launch** covering image commercial use, Terms, Privacy and community-design rules | As planned |
| 6 | Brand and motion rules | **Approved together:** Instrument Serif accent, three new creator fonts (Instrument Serif, Fraunces, Big Shoulders), signature autoplay with a Pause control, ambient motion that stops within 5 seconds or shows Pause, no pinned scroll scenes | As planned. `DESIGN.md` must be updated |
| 7 | Community designs | **Private saved designs at launch. Public gallery with credit in v1.1**, about 6 to 8 weeks later | As planned |
| 8 | Infrastructure spend | **Stay on Vercel Hobby until the first customers have paid**, then upgrade to Vercel Pro (about $20/month). Supabase Pro ($25/month) **at about 10 paying customers**. Until then, scripted weekly backups. Pre-sales go through a Dodo payment link so no money touches the free-tier app | Plan said pay at launch readiness, and an earlier note said upgrade before checkout. Owner (later on 24 Oct) keeps Hobby until the first users pay. Risk accepted: Vercel Hobby is non-commercial only, and Supabase Free has no automatic backups |

## Update: no pre-sale, checkout live (owner, 24 Oct)

The owner removed the pre-sale and the Founding $29 offer. The product sells two plans only, with working checkout. Consequences:

- **Checkout must be safe to turn on.** Before it is enabled: fix **H4** (one failed or abandoned checkout locks that product for that profile permanently), **M3** (a payment made in a revived session ends as a dead letter and the customer pays without getting Pro), and the H1, H2, H3 security items. Dodo **live-mode account verification** (product and payout details) must be complete. Run a real test payment and refund.
- **Early-customer discount:** build it as a Dodo discount code or a second annual product limited to 100 uses. Confirm which Dodo supports. It must be enforced server-side, and the count must not be bypassable. The lock means the discounted annual price continues on renewal.
- **Hosting:** the owner keeps **Vercel Hobby until the first customers have paid**, then upgrades to Vercel Pro (about $20/month). Hobby is non-commercial only; that risk is accepted until the first payment arrives. Supabase Pro stays at about 10 paying customers, with weekly scripted backups until then. `DODO_PAYOUT_COUNTRY` is **India**.
- **Demand testing without a pre-sale:** use waitlist sign-ups with an audience tag, trial starts per audience, and the trial-to-paid rate. The day-90 metrics change: replace "paying founding members" with paying customers and trial-to-paid conversion.
- **Pricing page:** two plans, the 14-day trial, the early price shown clearly with the remaining count, and the fairness promises (30-day refunds including renewals, cancel in two clicks, 7-day renewal reminder, export on every plan).

## What this changes in the plan

- Remove the Free tier everywhere (pricing page, `docs/PRICING.md`, entitlements, `PricingPlanCards`, copy). The fairness promise now reads: price lock, 30-day refunds including renewals, export on every plan, 90 days' notice before any shutdown, and **a page that stays live after the trial**.
- Phase 0 adds: apex DNS switch, weekly backup script, and a payment-link pre-sale.
- Phase 0 landing work now covers **three** audience pages (influencers, musicians, visual makers) instead of two, with one waitlist tag each so sign-ups can be compared.
- Influencer templates (header-led, social-strip-first, media-kit and sponsor enquiry, affiliate links) join the first wave alongside Release, Studio and Frame.
- Day-90 review adds a comparison of waitlist and pre-sale conversion per audience.

## Still open

- Whether Dodo supports one-time payment links for the pre-sale (unverified).
- Whether the "light editing" limits (5 links, text and photo only) should be tuned after the first beta feedback.

## Implementation notes (24 Oct, build session)

Recorded so the next session does not re-decide them. Details in `docs/HANDOFF_2026-10-24_session2.md`.

- **Prices in code:** 600, 4800 and 3600 cents (`src/lib/pricing/catalog.ts`). The earlier $5.99 and $49 are gone. Three Dodo products must match exactly.
- **Early-customer price:** a second annual product (`proAnnualEarly`, env `DODO_PRODUCT_PRO_ANNUAL_EARLY`), chosen by the server, capped by the existing 100 `founder_slots` rows. A discount code was rejected because checkout sends no code, product verification rejects discounted prices and payment checks reject a charge below the checkout amount. Renewals use the product's own price, which keeps the lock.
- **Admin access:** by Supabase account id (`FLOUGHT_ADMIN_USER_IDS`), not email, because sign-up confirms every address.
- **Promised, since built (25 October, branch `feat/renewal-and-cancel`):** a 7-day annual renewal reminder email and a two-click cancel on the account page. Until their migration is applied and the mail job is scheduled they must not be stated as facts on any page. The 30-day refund and 90-day shutdown notice are written as commitments; a refund process is the owner's.
- **Still open:** the public early-price count; the post-trial 5-link limit (code allows 7); whether the subscriber cap after the trial matches "subscriber list locked".
