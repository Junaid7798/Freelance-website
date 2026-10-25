# Flought pricing

Owner decisions of 24 October 2026 (`docs/DECISIONS_2026-10-24.md`). This file is the current plan. It replaces the 19 and 23 October versions and every older note that quotes $29 a year, $5.99, $49, a $39, $99 or $199 lifetime pass, a founder offer, a pre-sale or a permanent Free plan. Do not follow those.

There are two plans: Pro monthly and Pro annual. Both have the same features.

## Prices

| Plan | Price | Notes |
| --- | --- | --- |
| Pro monthly | $6 / month | Same features as annual |
| Pro annual | $48 / year | Two months cheaper than twelve monthly payments ($72) |
| Pro annual, early customer | $36 / year | The first 100 annual customers. They keep $36 for as long as they stay subscribed. Everyone after pays $48 |

Rules for the early price:

- Users choose only Pro monthly or Pro annual. The server decides whether the early product applies. It is never a choice on the page.
- The cap is `EARLY_CUSTOMER_CAP` (100) in `src/lib/pricing/catalog.ts`. The billing status reports `earlyRemaining`. The pricing page and Studio must read that value and never hard-code a count.
- An unpaid early checkout releases its slot after 60 minutes, so abandoned sessions do not hold the 100 places.
- The lock means the $36 price continues on renewal. Server-side enforcement and its tests are described in `docs/operations/billing.md`.
- There are no lifetime passes, no one-time founding payment and no pre-sale.

## Trial

A page's first publish starts 14 days of Pro with no card. The clock belongs to Flought. It is not a Dodo trial, and the Dodo products have no `trial_period_days`.

It runs only when checkout is live: `DODO_CHECKOUT_ENABLED` and `FLOUGHT_PRO_READY` are true and `private.runtime_config.trials_enabled` is switched on in the same step. Do not advertise a running trial before then. Existing pages do not get a retroactive trial. Drafts, themes, links and subscriber rows are never deleted.

## After the trial

There is no permanent Free plan. The stored plan state `free` means a page without Pro, which includes every page after its trial. The page stays live.

What stays after the trial:

- The public page at `flought.com/{handle}`, with the creator's saved template, colors and type, and the links already published
- A small "Made with Flought" badge
- Light editing: text, photo swap, up to 5 links
- Linktree import
- Subscriber CSV export. Export always works, on every plan, for the signed-in owner of the profile

What needs Pro:

- Premium design controls
- Traffic analytics
- Scheduled links
- Custom domain
- The subscriber list and the join email to the creator
- More than 5 links
- Removing the badge, pixels and custom SEO

Do not lock layouts or the app handoff behind Pro. A page that cannot open Instagram or Spotify feels broken, and hiding a layout does not make Pro feel valuable.

## Pro

Pro is the same page run as a business. Monthly and annual are the same feature set. The list lives in `PRO_FEATURES` in `src/lib/pricing/catalog.ts` and is shown on the pricing page.

- The badge is removed
- Unlimited links
- Real traffic: page views, clicks per link, in-app browser, device and country
- The subscriber list and an email to the creator when someone joins
- Links that appear and expire on a schedule
- Meta, TikTok and GA4 pixels, sent to the creator's own ad accounts
- One custom domain
- SEO title, description and share image

Pro does not include extra domains, extra layouts or a commerce checkout.

## Promises on the public pages

Written as commitments on the pricing, Terms and Privacy pages:

- Refunds within 30 days of any payment, including renewals
- 90 days' notice before Flought closes
- The early price stays while the subscription continues
- Export on every plan
- A page that stays live after the trial

Also stated on the pricing and Terms pages:

- Cancel in two clicks: the Billing panel on `/account` (first click opens a confirm step with the end date, second click calls `POST /api/billing/cancel`). The subscription ends at the end of the paid period; Pro continues until then.
- A reminder email about 7 days before an annual renewal (annual plans only), sent by the mail job.

Both are true only once migration `20261025000200` is applied and `/api/jobs/mail` is scheduled; see `docs/operations/billing.md`.

## Not a Flought fee

Flought does not take a percentage of tips, digital products or shop sales. Those payments happen on the creator's own Shopify, Etsy, Stripe or PayPal link. Do not advertise "0% commission" on the pricing page. It implies a fee that does not exist.

## What each service covers

- **Supabase** stores profiles, subscribers and click events, handles sign-in, and stores uploaded images.
- **Cloudflare** serves the domain, HTTPS and the country on each request.
- **Resend** sends mail Flought initiates, such as "someone subscribed." It does not replace the creator's own newsletter.
- **Dodo Payments** charges the card. Checkout stays closed until the Pro features above work.

Do not add a separate analytics vendor, auth vendor or image host for this split. Creator pixels stay inside Studio and report to the creator's ad accounts, not to Flought's traffic page.

## Enforcement

A client `planStatus`, `planGrant` or `trialEndsAt` never grants Pro. `planStatus` is `trial`, `free` or `pro`. A stored `lifetime` value from older data loads as `pro`. `planGrant` is `free`, `trial`, `gift` or `paid`.

When the switch is on, the first publish inserts one entitlement: `source = 'trial'`, `tier = 'pro'`, `status = 'active'`, `ends_at` 14 days out. A draft save does not start it. A second publish does not move `ends_at`. A paid Dodo snapshot may replace an active trial. An unpaid snapshot may not. A gift redeem replaces the trial with `source = 'manual'` and does not stack on top of it.

Export: `GET /api/leads?username=...&export=1` requires only that the caller is the signed-in owner of the profile. It does not check the plan. The CSV builder is in `src/lib/leads.ts`.

Join email and the notification run for an active paid plan or an unexpired trial. A gift does not send the join email or hide the badge. A custom domain requires `planGrant = 'paid'`. Traffic history is empty without Pro. Do not show sample counts next to a real subscriber list.

### Where today's code differs from the decisions

These limits predate the decisions and are being changed separately. Until they are, the code enforces:

- After the trial: new destination links stop at 5 (or the current count when higher); migration `20261024000500_post_trial_five_links.sql`
- Before the trial switch is on: 15 links and 25 subscribers
- After the trial: new subscriber sign-ups stop at 5 stored addresses, with "This page is not collecting more addresses."

When the post-trial limits change, update this section and the pricing, Terms and Privacy copy together.
