# Flought pricing

Decision recorded 19 October 2026. This file is the current plan. Older notes in `docs/LINK-IN-BIO-RESEARCH.md` and `docs/MASTER_ARCHITECTURE_AND_FEATURE_GUIDE.md` still quote $29 a year, $6 a month, and a $39 lifetime pass. Do not follow those prices.

The public pricing page shows these proposed prices as coming-later previews until checkout is on. While `trials_enabled` is false, every new page stays on today's Free plan: 15 destination links and 25 subscribers. Do not advertise a running trial before payments can take a charge.

Decision recorded 23 October 2026. When `DODO_CHECKOUT_ENABLED` and `FLOUGHT_PRO_READY` are both true, and `private.runtime_config.trials_enabled` is turned on in the same step, a page's first publish starts 14 days of Pro with no card. This clock belongs to Flought. It is not a Dodo trial, and the Dodo products stay without `trial_period_days`. On day 15 the public URL stays up with the creator's saved theme, colors, type, and every link already published. The Flought badge returns. Pro tools turn off. The creator can still fix the live page. Paying turns Pro back on, including badge removal. Existing pages do not get a retroactive trial. Drafts, themes, links, and subscriber rows are not deleted.

## Prices

| Plan | Price | Who it is for |
| --- | --- | --- |
| Free | $0 | A creator who needs one finished page on flought.com |
| Pro monthly | $5.99 / month | The same page, paid month to month |
| Pro annual | $49 / year | The same Pro features. About eight months of the monthly price ($5.99 × 12 = $71.88) |
| Founder lifetime | $99 once | The first 100 creators. Pro forever. About two years of the annual plan |
| Lifetime after the cap | $199 once | Pro forever after the 100 founder passes are gone. About four years of the annual plan |

$29 a year was about four months of a $5.99 plan, and $39 forever was cheaper than one year. Those prices make Pro look temporary. $49 and the two lifetime prices do not.

Show the founder cap on the pricing page. When 100 passes are claimed, the $99 price comes off the page and $199 is the lifetime price. A founder price that stays up becomes the real price.

An unpaid founder checkout reservation releases after **60 minutes** so abandoned sessions do not hold one of the 100 slots indefinitely (decision D1, 20 October 2026).

Sell the $99 pass only after Pro does what it charges for: real traffic, the subscriber email, CSV export, scheduled links, and one custom domain. The price will not hurt the brand. Charging for a forever plan before those exist will.

## Free

Free is a page someone can publish and share. The designed page stays public after a trial ends. Do not replace the creator's template with a Flought theme, hide links the audience already saw, or lock edits.

Until the trial switch is on:

- One published page at `flought.com/{handle}`
- All layouts, templates, colors, type, and the app handoff
- Up to 15 destination links
- One newsletter block
- Up to 25 stored subscribers, all readable by the owner
- A small “Made with Flought” footer

When the trial switch is on, the first publish includes 14 days of Pro. After `ends_at`:

- The saved design and every destination link already published stay on the public page
- New destination links stop at 7, or at the current count when that is already higher
- One newsletter block
- Addresses already stored stay readable. A page with fewer than 5 can collect up to 5. At 5 or more, new sign-ups stop with “This page is not collecting more addresses.”
- The Flought badge returns and links back to Flought
- No analytics, CSV export, join email, schedule changes, pixels, custom SEO, Linktree import, or custom domain

Do not lock layouts or the app handoff behind Pro. A free page that cannot open Instagram or Spotify feels broken, and hiding a layout does not make Pro feel valuable.

## Pro

Pro is the same page run as a business. Monthly and annual Pro are the same feature set.

- The footer is removed
- Unlimited links
- Real traffic: page views, clicks per link, in-app browser, device, and country
- The full subscriber list
- CSV export
- An email to the creator when someone joins
- Links that appear and expire on a schedule
- Meta, TikTok, and GA4 pixels, sent to the creator’s own ad accounts
- One custom domain
- SEO title, description, and share image
- Linktree import

Founder lifetime and the later lifetime pass include this list only. They are not a third feature set. They do not include extra domains, extra layouts, or a commerce checkout.

## Not a Flought fee

Flought does not take a percentage of tips, digital products, or shop sales. Those payments happen on the creator’s own Shopify, Etsy, Stripe, or PayPal link. Do not advertise “0% commission” on the pricing page. It implies a fee that does not exist.

## What each service covers

No other product service is required for Free and Pro beyond these three, plus a payment provider when billing is turned on.

- **Supabase** stores profiles, subscribers, and click events, replaces the browser owner cookie with sign-in, and stores uploaded images.
- **Cloudflare** serves the domain, HTTPS, and the country on each request. HTTPS is also what lets a phone keep the editor session.
- **Resend** sends mail Flought initiates, such as “someone subscribed.” It does not replace the creator’s own newsletter.
- **Stripe or Dodo** charges $5.99, $49, $99, and later $199. Connect this only when the Pro features above work.

Do not add a separate analytics vendor, auth vendor, or image host for this split. Creator pixels stay inside Studio and report to the creator’s ad accounts, not to Flought’s traffic page.

## Enforcement

Until `trials_enabled` is on, keep new saves on Free, keep the 15-link and 25-subscriber caps, and keep the footer. A client `planStatus`, `planGrant`, or `trialEndsAt` never grants Pro.

When the switch is on, the first publish inserts one entitlement: `source = 'trial'`, `tier = 'pro'`, `status = 'active'`, `ends_at` 14 days out. A draft save does not start it. A second publish does not move `ends_at`. The quota check for that first publish still uses Free limits, because the trial row is written after the check. A paid Dodo snapshot may replace an active trial. An unpaid snapshot may not. A gift redeem replaces the trial with `source = 'manual'` and does not stack on top of it.

After the trial date, or when any paid period ends:

- Reject a destination link past `greatest(7, previous count)` while the switch is on, and past `greatest(15, previous count)` while it is off. Reject a second newsletter block, pixel IDs, a schedule change, a custom domain, and a Linktree import while the plan is Free.
- With the switch on, stop new subscriber addresses at 5. With it off, stop at 25. Stored rows remain readable either way.
- Export and the Resend notification run for an active paid plan or an unexpired trial. A gift does not send the join email or hide the badge. A custom domain requires `planGrant = 'paid'`.
- Traffic history is empty on Free. Do not show sample view or click counts next to a real subscriber list.
- `planStatus` may be `free`, `pro`, or `lifetime`. `planGrant` may be `free`, `trial`, `gift`, or `paid`. The published design stays. The footer returns.
