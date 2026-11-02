# Evidence: Dodo Payments live mode (30 Oct 2026)

Two screenshots of Dodo Payments notification emails, supplied by the owner on 2 Nov 2026 and recorded as decision D10 in `docs/PRODUCTION_READINESS_2026-11-02.md`.

| File | What it shows |
| --- | --- |
| `2026-10-30-dodo-live-payment-7.08.png` | Email "Cha-ching! A new sale is in!". Amount **$7.08**, "Payment from Junaid Khan". Status **Success**. Date **2026-10-30**. Customer email `junaid557722@gmail.com`. Payment ID **`pay_0Nqt0ox3Y0evBoxpJmI1F`**. Line item "Flought Pro monthly x 1" **$6.00**; total excluding tax $6.00; tax **$1.08**; total **$7.08**. Bank-statement descriptor `DODOPAY_ZKENTERPRISES`. |
| `2026-10-30-dodo-subscription-started-6.00.png` | Email "Cha-ching! A subscription just started." Amount **$6.00**, "Subscription from Junaid Khan". Status **Activated**. Subscription ID **`sub_0Nqt0oxEtjFIBCIDM0eRv`**. Merchant **Flought**. Text: "A subscription for Junaid Khan has been started successfully for $6.00." |

## What this proves

- A real payment and a real subscription happened in Dodo **live mode** on 30 Oct 2026 for the Flought Pro monthly product at $6.00 plus $1.08 tax.
- The merchant account is named Flought and the product amount matches the catalog (600 cents).

## What this does not prove

- **Cancel:** neither screenshot shows a cancellation. The in-app cancel is recorded only in `docs/HANDOFF_2026-10-31_session5.md` (Dodo mailed "Cancels on December 1, 2026"; the production database shows `cancel_at_period_end = true` and `next_billing_at = 2026-11-30 21:09 UTC` for this subscription). Whether Dodo itself shows the subscription as cancelled or scheduled to cancel must be read in the Dodo dashboard.
- **Refund:** nothing here shows a refund, and nothing in the repo records one. A cancel does not refund.
- **Webhook, payout and business verification:** not shown. These are owner-reported as checked.

## Notes

- Both images are emails, not dashboard views, so they are weaker evidence than the dashboard. Replace or add dashboard screenshots of the payment and the subscription (showing `Cancelled` or the scheduled cancel date) when available.
- The ids are copied from the owner's message. The email font does not distinguish capital `I` from lowercase `l`; when searching in Dodo, search by customer email instead of typing the id.
- The screenshots contain a customer email address. Do not publish them outside the private repository.
