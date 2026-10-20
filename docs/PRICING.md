# Flought pricing

Decision recorded 19 October 2026. This file is the current plan. Older notes in `docs/LINK-IN-BIO-RESEARCH.md` and `docs/MASTER_ARCHITECTURE_AND_FEATURE_GUIDE.md` still quote $29 a year, $6 a month, and a $39 lifetime pass. Do not follow those prices.

The public pricing page shows these proposed prices as coming-later previews. Billing is not connected. Every saved profile is stored as the free plan until this definition is enforced.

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

Free is a page someone can publish and share.

- One published page at `flought.com/{handle}`
- All four layouts: Stack, Story, Player, and Local
- Logo, colors, photo or color background, link style, and type
- Social and shop icons, including the app handoff and the web fallback
- Up to 15 links
- One newsletter block
- The latest 25 subscribers visible in Studio
- A small “Made with Flought” footer

Free does not include a custom domain, ad pixels, scheduled links, traffic history, CSV export, or an email when someone joins.

Do not lock the four layouts or the app handoff behind Pro. A free page that cannot open Instagram or Spotify feels broken, and hiding a layout does not make Pro feel valuable.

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

Until billing exists, keep new saves on Free and keep the footer. When a plan is stored on the profile:

- Reject a 16th link, a second newsletter block, pixel IDs, a schedule, a custom domain, and a Linktree import while the plan is Free.
- Store at most 25 subscribers for a Free page. Further joins can succeed for the visitor only if the creator is not promised the address. Prefer a clear “this page is not collecting more addresses” response.
- Export and the Resend notification run only for Pro and lifetime.
- Traffic history is empty on Free. Do not show sample view or click counts next to a real subscriber list.
- `planStatus` may be `free`, `pro`, or `lifetime`. A paid period that has ended returns the page to Free limits. The published design stays. The footer returns. Stored subscribers above 25 remain readable, and new ones stop.
