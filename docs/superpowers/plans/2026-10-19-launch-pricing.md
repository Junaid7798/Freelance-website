# Flought Pricing Alignment Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Align public previews with the saved pricing decision without implying purchases or founder allocations are available.

**Architecture:** A typed, shared catalog supplies public prices and later server provider mappings. Entitlements remain a separate server concern; the pricing preview cannot grant a plan.

**Tech Stack:** Existing Next.js/TypeScript and Node test harness; no new dependency.

---

## Chunk 1: Canonical prices and preview UI

**Files:** Create `src/lib/pricing/catalog.ts`, `tests/pricing.test.cjs`; modify `src/app/pricing/page.tsx`, `docs/PRICING.md`, `README.md`.

The public page and `src/lib/pricing/catalog.ts` now follow the authoritative commercial definition below (Free; Pro preview at $5.99/month and $49/year; founder lifetime **$99** for the first 100, then **$199**; checkout remains unavailable). Currency is USD and prices are stored as integer minor units; do not infer tax inclusion.

```ts
export const PRICE_CENTS = {
  proMonthly: 599,
  proAnnual: 4900,
  founderLifetime: 9900,
  lifetime: 19900,
} as const;
export const FOUNDER_CAP = 100;
```

- [ ] Add catalog contract tests asserting `599`, `4900`, `9900`, `19900` and cap `100`. Assert annual and monthly Pro share one feature set and lifetime is the same capability set.
- [ ] Run `rtk proxy node --test tests/pricing.test.cjs`; expect failure before the catalog exists.
- [ ] Implement the catalog with explicit product keys and billing intervals. Avoid provider price IDs here; those belong in server-only configuration after provider selection.
- [ ] Replace hard-coded page prices; display $5.99/month, $49/year and the founder offer of $99, followed by $199 after 100 allocations. The annual total is $49, not a rounded monthly charge.
- [ ] Keep “preview / coming later” and route the action to Studio. State checkout is unavailable. Explain the future first-100 offer without a live counter, urgency animation or claim that a pass can currently be reserved.
- [ ] Update the stale paragraph in `docs/PRICING.md` only after the UI alignment is verified; retain its feature definitions and future billing boundary.
- [ ] Run focused tests, full typecheck/lint and `rtk proxy npm run build`; expect all to pass. Add page rendering assertions for correct prices, preview labels and absence of a checkout action.
- [ ] Check 320/375/768/1366px, keyboard toggle operation, focus and long price/period wrapping. Confirm the gold light brand and no horizontal overflow.

**Acceptance:** UI/catalog/document agree; no old prices remain in active code; historical reports may retain old values as history. No request can set `planStatus` via this catalog. Founder availability remains illustrative until the server allocator exists.

## Chunk 2: Prepare the commercial policy decision

**Files:** Later create `docs/operations/entitlement-policy.md`; implementation is owned by [billing](2026-10-19-launch-billing.md).

- [ ] Confirm what counts toward 15 links. Proposed default: destination `link` blocks; keep social icons under the existing separate validation limit. Inventory other destination-bearing block types before accepting this rule.
- [ ] Confirm the one-published-page rule and grandfathering for an existing browser owner with several published profiles. Proposed default: preserve existing publications and restrict new publication beyond the quota.
- [ ] Preserve all existing subscriber records, including lists already larger than 25. New Free collection stops at 25 unique entries; existing excess records remain readable, as the pricing decision requires.
- [x] Unpaid founder checkout reservations release after **60 minutes** (D1, 20 Oct). Refund/dispute behavior for claimed slots remains policy before live checkout.
- [ ] Decide how gated existing settings render after downgrade. Proposed default: retain stored values/design, add the Free footer and disable paid execution such as pixels, schedules, export, import, mail and domain routing. Never delete a creator's draft to enforce a plan.

These decisions are reviewable policy proposals, not silent changes to existing behavior. Capture them before implementing server enforcement.

**Verification:** `rtk proxy npm test`, `rtk proxy npm run typecheck`, `rtk proxy npm run lint`, `rtk proxy npm run build`. Expected: no regressions, no warnings and honest unavailable-checkout behavior.
