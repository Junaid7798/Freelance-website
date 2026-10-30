# Custom layout + product showcase for Flought (plan for Codex execution)

## Context
Templates are great starting points but can feel like a cage. Two gaps, raised by the owner on 27 Oct 2026:
1. **Freedom to design the layout** when a template does not fit.
2. **Product showcase** (e-commerce style): creators add items they want to promote, with images, description and link, and may earn through their OWN affiliate programs.

Owner decisions (final, 27 Oct 2026):
- Keep it simple. **Flought takes nothing: no commission, no revenue share, no Flought-run affiliate network.** Creators use their own affiliate links.
- **No in-page checkout, cart or payments.** Product cards link out to the merchant or the creator's own shop.
- **Custom layout and products are free on every plan.** Disclosure is never locked. Per-product click stats are Pro (Analytics is already Pro). Products count toward the existing link limits (no new billing rules).
- Execution is by **OpenAI Codex**, so the documentation must be explicit and self-contained.

Prerequisite: the Studio work (commit `ec44143`, branch `feat/studio-s0-schema`, 740 tests) is NOT yet pushed or merged. Codex slices build on it. Owner decision pending: push, open a PR, review the Vercel preview, merge.

## Review log: Codex's six questions (27 Oct 2026)
Each point was checked against the code before the plan was changed. All six are valid.

| # | Codex point | Verdict | Evidence in the code | What changed in this plan |
|---|---|---|---|---|
| 1 | Old Studio tabs can strip new fields; need a server-enforced writer-version check | **Valid** | The browser runs `validateProfile` when loading (`src/lib/profileApi.ts:29`) and for recovery storage. A stale tab that reloads latest (409 path, `useStudioProfileSave.ts:92`) re-reads the new document with old validators, strips new keys, then saves with the correct revision, so the revision check does not catch it. | New "Writer-version gate" (header `X-Flought-Writer`, `MIN_WRITER_VERSION`, HTTP 426 + reload notice); slices 0 and 7. |
| 2 | Rollback promise is wrong once products are published | **Valid** | Old `validateBlocks` whitelists metadata keys and drops unknown ones (`src/lib/validation/blocks.ts`), so old readers render products as plain links without `rel="sponsored"`, label or disclosure, and old saves strip the data. | Rollback rewritten: keep readers and gate, switch writers off with a kill switch; do not re-create the old SQL once data exists. |
| 3 | Undo must be complete and atomic | **Valid** | `ContentSnapshot` is `{ blocks, socials }` only (`contentHistory.ts`). Template apply goes through appearance history (`useStudioPreviewController.ts:82-86`, `applyAppearance`), a separate history from content history. One Ctrl+Z would undo half. | New "Undo and redo" section: extended snapshot, which fields restore vs persist, one-action-one-step, shared `groupId` transaction for template apply + disable Custom. |
| 4 | Section lifecycle rules missing; cross-section drag needs hook changes | **Valid** | The plan only listed "header drop targets". `useBlockReorder.ts` and `reorderMachine.ts` work on one flat list. | New "Section lifecycle rules" (delete to neighbour, minimum one section, duplicate, missing section ids, heading seeding, spans vs columns) and explicit reorder-hook changes in slice 8. |
| 5 | Sponsorship is mixed up with commission | **Valid** | The plan had one "affiliate or sponsored" toggle but `relationship` was `own|affiliate` and the disclosure line said "I may earn a commission". Wrong for paid or gifted items. | Three-way select (None / Affiliate commission / Paid or gifted) with accurate labels and page-line wording per case. |
| 6 | Preserve affiliate destinations fully; invalid optional details must not remove disclosure | **Valid** | `handleSmartLinkClick` calls `convertToNativeDeepLink` on a normal click (`src/lib/deepLinks.ts:55`), rewriting Spotify, YouTube, Instagram and others to app URIs, which also changes the destination. The earlier "malformed object dropped" rule would drop `relationship` too. | `preserveDestination` option (no UTM, no native rewrite, click still counted) with a test for every native-link host; `relationship` validated first and independently; malformed product object becomes `affiliate`, not "dropped". |

## Product definition

### A. Custom layout (bounded freedom, no custom CSS)
- A page is the profile header followed by **1-12 sections**. Each section is a track of blocks with controls drawn from a fixed vocabulary:
  - Arrangement: List | Grid | Carousel
  - Columns: 1-4 wide screens, 1-2 phones (container queries)
  - Image shape: Auto | Square | Portrait | Landscape
  - Gap: Tight | Normal | Roomy; Spacing above: None | S | M | L
  - Align: Start | Center; Surface: None | Tint | Card | Inverse; Width: Content | Full-bleed (capped by the 760px shell)
  - Per-block span 1-4 columns in Grid (replaces Half width). Newsletter, embeds, hours and social strip always take a full row.
- NOT in scope: custom CSS/HTML, absolute positioning, freeform canvas, pixel sizes, draggable header, tabs.
- Why this model: it keeps the safety of the earlier research rule ("a layout recipe is a fixed vocabulary, never free CSS") while giving the creator real freedom over sections, order and arrangement. Combinations stay finite and testable (contrast, responsive, a11y).
- Coexists with templates: Appearance -> Layout gets a **Template layout / Custom layout** switch.
  - "Customize layout" seeds sections from the current page (each `header_text` starts a section). "Start blank" gives one List section.
  - "Back to template layout" sets `enabled:false` and KEEPS the sections (lossless).
  - `composition` and `presentation` are never touched. Custom uses the theme's colours, fonts, background, buttons, header; the template's own art direction is replaced (the UI says so).
  - Applying a different template while Custom is on asks: Use template layout / Keep my layout. "Reset to this template's look" restyles the theme only.
- Studio UX: blocks grouped under section header rows (name, arrangement, columns, menu: Settings, Move up/down, Duplicate, Delete); settings inline (no modal, works at 320px), essentials first then "Show all"; drag across sections with the existing native reorder, plus "Move to section" in the block menu; section selection in the preview; all steps in existing content undo (20).
- Carousel: native horizontal scroll with snap, labelled focusable region, Prev/Next buttons at >=640px (44px), no autoplay, no smooth scroll under reduced motion.

### B. Product showcase (simple)
- **A product is a `link` or `bento_card` block with an optional `metadata.product` object.** No new block type (a new block type or enum value would make published pages 404 on older code: `choice()` and the block-type check throw; unknown KEYS are silently dropped, so only optional keys are added).
- Fields a creator fills in: title, short description, link, up to 4 images with alt text, price (amount + currency) with optional "was" price, availability (in stock / low / pre-order / sold out), badge, store name, button label, and one select **"How do you earn from this link?"** with three options: **None** (default) | **Affiliate commission** | **Paid or gifted (sponsored)**. (Revised after the Codex review: a single "affiliate" toggle was inaccurate for paid or gifted items, see Review log #5.)
- Disclosure, kept minimal but accurate: any product that is not "None" gets `rel="sponsored noopener noreferrer"` and a visible label next to the product: "Affiliate link" or "Sponsored". If any visible product is not "None", one page-level line renders above the products, with wording that matches what is present (the creator can edit it, never remove it):
  - only affiliate: "Some links are affiliate links: I may earn a commission if you buy through them."
  - only sponsored: "Some items are sponsored or were gifted to me."
  - both: "Some links are affiliate or sponsored: I may earn a commission or other compensation."
- **Destinations are preserved exactly.** For any product that is not "None", Flought must NOT append UTM parameters AND must NOT rewrite the URL to a native-app link (`convertToNativeDeepLink` in `src/lib/nativeLinks.ts` rewrites Spotify/YouTube/Instagram and others to app URIs on a normal click; see `handleSmartLinkClick` in `src/lib/deepLinks.ts:55`). The click is still counted. (Review log #6.)
- Amazon note: on Amazon hosts the price is hidden by default ("Show price" off) because Amazon restricts showing prices; legal to confirm.
- Display: Custom sections (Grid, List, Carousel, shapes; a Big image product is the featured one; sections act as collections). Legacy pages: product card in Stack/shapes. Engine pages: minimal (disclosure label, rel, alt text, "Sold out"; price shows via the mirrored `metadata.price`).
- Add flow: manual entry, plus smart paste that recognises Amazon/Etsy/Shopify and common affiliate link patterns (amzn.to, `tag=`, awin, shareasale, impact, linksynergy, LTK, ShopMy), pre-selects "Affiliate commission" and shows a hint. **No server-side fetch in v1.**
- Product stats (Pro): ranked table on `/analytics` from the existing per-block click data: product, clicks, share, clicks per 100 page views, subtotal per section. Footnote: "We count clicks, not purchases." No new measurement, so no new consent.
- Out of scope v1: checkout/cart/payments/coupons/variants/inventory sync, conversion or revenue attribution, any Flought affiliate network or commission, metadata fetching from product URLs (later, needs owner approval and SSRF design: DNS pinning, private/metadata IP blocking per redirect hop, https only, 5s/256KB, per-owner rate limit, Open Graph parsing only, no third-party image caching).
- Cap: products count toward the 60-block cap (about 50 products). Upgrade path if reached: products table + catalog section (v2).

## Data model (all optional, absent => byte-identical output)
- New `src/lib/pageLayoutTypes.ts`: `LayoutSection { id, name?, arrangement, columns, mobileColumns, aspect, gap, align, spaceAbove, surface, width }`, `PageLayout { version:1, enabled, sections[] }`.
- New `src/lib/productTypes.ts`: `CURRENCIES` (20 codes), `Money { amount (minor units 0-100,000,000), currency }`, `ProductInfo { v:1, relationship:'own'|'affiliate'|'sponsored', price?, compareAt?, availability?, merchant?, cta?, imageAlt?, images?[<=4 {url,alt}], showPrice? }`, `CommerceSettings { disclosureText? }`.
- `BlockMetadata` += `product?`, `section?` (id regex `/^[a-z0-9-]{1,40}$/`), `span?` 1-4. `CreatorProfile` += `pageLayout?`, `commerce?` (TOP LEVEL, not inside `themeConfig`, because theme reset/restyle/Randomize rebuild themeConfig and drop unknown keys). `ContentSnapshot` += `pageLayout?`. `ContentAction` += `'layout' | 'section'`. `PreviewEditTarget` += `{ kind:'section', sectionId }`.
- Validation (new `src/lib/validation/pageLayout.ts`, `product.ts`): emit keys only when present; lenient inside new objects: unknown enum -> default, and **an invalid optional detail is dropped on its own and never removes the disclosure**. Rules (Review log #6):
  1. The `relationship` field is validated first and independently of every other product field. Missing or unknown `relationship` on a product that has a `product` object defaults to `affiliate` (the safe side: label and `rel` stay on).
  2. A malformed `metadata.product` (for example a string instead of an object) becomes `{ v:1, relationship:'affiliate' }`, not "dropped". A product never silently becomes an undisclosed plain link.
  3. Invalid price, compare-at, availability, merchant, cta, alt or one bad image URL: drop only that field (or that image), keep the rest.
  4. Never throw on the read path for optional product fields (a throw 404s a published page). On the write path an over-long text field may throw like `text()` does, but never for `relationship`.
  Caps: sections 1-12, section name 40, merchant 60, cta 24, alt 150, images <=4 (via `imageUrl()`, per-image drop), disclosureText 280, `compareAt` dropped unless same currency and larger than price. Per-section caps and lifecycle are in "Section lifecycle rules".
- Size: typical product 1.5-2.5KB (60 blocks ~150KB). Worst case can pass 512,000 bytes, so add `assertDocumentSize` (500,000 UTF-8 bytes) in the Studio save path (`useStudioProfileSave.ts`), NOT in `validateProfile` (which also runs on reads).
- Storage: inside the profile document. No new tables. `profile_asset_ids` already scans `$.**` so gallery uploads get ownership checks.
- SQL (owner approval required before applying): new migration `supabase/migrations/20261028000100_page_layout_commerce_keys.sql` re-creating `private.clean_profile` from `20261019000410_validation.sql` lines 1-26 verbatim, adding `pageLayout` and `commerce` to the key whitelist, a shape check (`pageLayout` object with `sections` array <=12; `commerce` object), and the revoke. Grep first that no later migration redefines `clean_profile`. No change to `save_profile` or `check_profile_quota`.
- Release order (forward compatibility): validators + writer-version header -> SQL applied -> renderers -> **writer-version gate enabled** -> Studio writers. If writers shipped first, Supabase would silently drop `pageLayout` (data loss).
- **Writer-version gate (server-enforced; Review log #1).** Shipping validators early is NOT enough. Verified in code: the Studio runs `validateProfile` in the browser when it loads a profile (`src/lib/profileApi.ts:29`) and for local recovery/draft storage (`recovery.ts`, `profileDraftStorage.ts`, `localProfile.ts`). An old tab that stays open across the deploy and then does "reload latest" (the 409 path, `useStudioProfileSave.ts:92`) re-reads the new document with OLD validators, which drop `metadata.product`, `metadata.section`, `pageLayout` and `commerce`, and the next save carries the correct revision, so the server accepts the stripped document. The revision check alone does not prevent this. Design:
  - New constant `STUDIO_WRITER_VERSION` (integer, starts at 1) in a shared file, sent by `saveRemoteProfile` (`src/lib/profileApi.ts`) as header `X-Flought-Writer` on every save and publish. Clients before this change send nothing (treated as version 0).
  - `src/app/api/profiles/route.ts` (and any other write route for profiles) compares it to `MIN_WRITER_VERSION` (server env/constant). When the header is missing or lower, respond `426` with JSON `{ "code": "studio_reload_required", "message": "Flought Studio was updated. Reload this page to keep your changes safe." }` and do not write.
  - Studio shows a blocking notice with a Reload button and keeps the unsaved draft in recovery storage; it must not auto-retry the save.
  - `MIN_WRITER_VERSION` stays at 0 until the first slice that can write new fields goes live (slice 3 for products, slice 7 for layout), then is raised to 1 in the same release. It must also be checked for the SQLite and Supabase repositories identically.
  - Apply the same gate to publish.

## Section lifecycle rules (Review log #4)
Codex implements exactly these; unit tests cover each (`tests/section-lifecycle.test.cjs`).
- **Order and contiguity.** The block array stays the single source of truth. After every mutation `normalizeSectionOrder` makes blocks contiguous by section order (blocks of section 1 first, and so on), preserves relative order inside a section, and rewrites `sortOrder` to the array index (as `validateBlocks` already does).
- **Minimum one section.** The last section cannot be deleted (the Delete action is disabled with the reason "A page needs at least one section"). Turning Custom layout on always yields at least one section.
- **Delete a section.** Its blocks move, in order, to the END of the previous section; if it is the first section, to the START of the next one. Undo restores membership exactly. Blocks are never deleted by deleting a section.
- **Duplicate a section.** New section id; new ids for all its blocks (use `duplicateBlock`); the copy is placed directly after the original; refuse with a notice when it would exceed 12 sections or 60 blocks (copy nothing, never partially).
- **Add a section.** Appended at the end (or after the selected section). Defaults: List, 1 column, Normal gap. Cap 12.
- **Missing or unknown `metadata.section`.** The renderer places the block in the FIRST section (render-time fallback only; stored data untouched). Studio runs `normalizeSections` on the next edit, which rewrites such blocks to the first section's id. Validation keeps the raw value if it matches the id regex and does not throw.
- **Duplicate section ids** in stored data (bad import): validator keeps the first occurrence and drops later ones; their blocks fall back to the first section.
- **Headings seed sections, once.** When the creator chooses "Customize layout", each `header_text` block starts a new section (a leading section is created for blocks before the first heading). The heading text becomes the section's editor-only `name`. The `header_text` block STAYS as the first block of its section and is rendered as that section's visible heading, so nothing is duplicated and no content is lost. `name` is never rendered. After seeding, headings are ordinary blocks (changing a heading does not rename a section; deleting a heading does not delete its section).
- **Span exceeds available columns.** Stored `span` is never rewritten when columns change. Effective span = `min(span, columns visible at the current container width)`; at 1 column every block spans 1. Blocks that must be full-width (newsletter, embeds, hours, social strip) ignore `span`.
- **Switching a section from Grid to List/Carousel** keeps `span` stored but unused; switching back restores it.
- **Cross-section dragging needs changes to the reorder hook (verified).** `src/components/studio/useBlockReorder.ts` currently measures and moves rows in ONE flat list (handles are found with `[data-block-handle]`; the machine in `src/lib/studio/reorderMachine.ts` works on indexes of that list). Slice 8 must: (1) add section header rows as drop targets (dropping on a header puts the block first in that section; this is how empty sections get filled), (2) make the reorder machine section-aware (index space = blocks, plus header anchors), (3) on drop assign `metadata.section` from the destination, (4) keep keyboard reorder working with live announcements that name the section ("Moved to Section 2, position 3"), and (5) provide "Move to section" in the block menu as the non-drag path (also the iOS fallback).

## Undo and redo (Review log #3)
Content history today (`src/lib/studio/contentHistory.ts`) snapshots only `{ blocks, socials }`, restores structure while keeping each surviving block's current text, and is SEPARATE from appearance history (`useStudioThemeHistory`). The new features need:
- **Snapshot extended:** `ContentSnapshot` gains `pageLayout` (enabled flag, sections list with all section settings). `ContentAction` gains `layout`, `section-add`, `section-delete`, `section-duplicate`, `section-edit`, `move-to-section`, `span`.
- **Structural fields restored on undo/redo:** block membership, order, `isActive`, `metadata.layout`, `metadata.section`, `metadata.span`, and the whole `pageLayout`. **Content fields are NOT restored (later text edits are preserved):** title, subtitle, URL, thumbnail, `metadata.product` and its fields, badge, price text. Rule of thumb: "structure and arrangement undo; words and numbers stay". The merge function in `contentHistory.ts` (the one that merges snapshot structure with current text) must be extended and unit tested for each action.
- **One user action = one history step.** Section settings edits made by dragging a control use the same begin/end gesture grouping as appearance sliders so a drag is one step. Delete section (blocks moving to the neighbour) is one step. Duplicate section is one step.
- **Atomic template apply + disable Custom.** "Use template layout" when applying a template sets `pageLayout.enabled=false` (content history) AND restyles the theme (appearance history, `applyTrial` in `useStudioPreviewController.ts:82`). Today these are two separate histories, so one Ctrl+Z would undo only half. Required: a shared transaction id. A function (for example `applyTemplateTransaction`) records one entry in each history with the same `groupId`; undo or redo of either entry replays its partner in the same user action; the Undo/Redo labels and the notice describe it as one step ("Undo template change"). Unit test: apply template with Custom on, undo once, expect theme AND layout restored; redo restores both.
- "Keep my layout" at the same prompt records only the appearance step (layout untouched).
- Keyboard shortcuts keep the existing gating (`historyShortcut`): ignored in text fields, during keyboard reorder, and outside the Content tab.

## Rendering contract
- `ProfilePage.tsx` gets ONE line before the routing at line ~34: if `profile.pageLayout?.enabled` render `CustomProfilePage`. Do NOT reuse `composition`/`TemplateCompositionId` (it would make `appearanceScope` treat the page as "updated" and break `currentTemplate`). Give Custom its own branch in `src/lib/studio/appearanceScope.ts`.
- New `src/components/profile/custom/` (`CustomProfilePage.tsx`, `CustomSection.tsx`, `custom.css`), every selector scoped `[data-custom="1"]`. Product UI: `ProductDetails.tsx` + `product-card.css` scoped `[data-product]`; `LinkCard` renders it only when `metadata.product` exists. Engine: `engine/product.css` scoped under `[data-engine="2"]`.
- All outbound links go through `ProfileLink.tsx:17` (single place for `rel`). `SmartLinkOptions` in `src/lib/deepLinks.ts` gains `preserveDestination?: boolean`. When true (every product whose relationship is not `own`): `getSmartLinkHref` returns the safe URL unchanged (no `appendUtmParams`) and `handleSmartLinkClick` skips `convertToNativeDeepLink` (no app-URI rewrite, no 400ms fallback redirect), but still sends the `link_click` event. Add a test for each native-link host (Spotify, YouTube, Instagram, Apple Music, WhatsApp, Snapchat, Telegram, X) proving an affiliate/sponsored product navigates to the exact original URL. Non-product links behave exactly as today.
- Disclosure never depends on valid optional data: the label, `rel` and the page-level line are derived from `relationship` only (see validation rules).
- Never edit the six `LEGACY_CSS` files, existing engine CSS, or golden/stage2 fixtures (`tests/engine-legacy-golden.test.cjs`, `engine-stage2-approved.test.cjs`, `studio-preview-s2.test.cjs` hash markup). Attributes appear only when set.

## Delivery slices (one PR each; Codex executes)
| # | Slice | Gate |
|---|---|---|
| 0 | Schema + validators + migration AUTHORED not applied (types files, validation files, `blocks.ts`/`profile.ts`/`blockTypes.ts` edits) with the validation rules above (relationship validated independently, never lost). Also: `STUDIO_WRITER_VERSION` constant, `X-Flought-Writer` header sent by `saveRemoteProfile`, server check for `MIN_WRITER_VERSION` (left at 0) returning 426. No UI writes. | Owner approves SQL before apply |
| 1 | Pure libs: `commerce/price.ts` (Intl 'en', minor-unit digits), `disclosure.ts` (labels and page line from relationship), `affiliateHosts.ts`, `deepLinks.ts` `preserveDestination` (no UTM, no native-app rewrite), `ProfileLink` `sponsored` and `preserveDestination` props | tests incl. every native-link host |
| 2 | Product card rendering (legacy + engine minimal) | Opus design review |
| 3 | Studio product editor (`ProductFields.tsx`, "Product" in `BLOCK_TYPES`, price mirror to `metadata.price`) | 320px check |
| 4 | Smart paste for products (Amazon/Etsy/Shopify, affiliate patterns, no fetch) | tests |
| 5 | Page disclosure line + Settings text | appears only with visible affiliate products |
| 6 | Custom renderer, read-only (`custom/*`, one-line router, section preview target) | Opus design review; goldens green |
| 7 | Layout mode in Studio (`pageLayout.ts` seed/normalize/moveToSection per "Section lifecycle rules", `appearanceScope`, `LayoutControls`, template-apply prompt with the atomic template+layout undo transaction, extended `contentHistory.ts` snapshot and merge) | Owner gate: migration LIVE; **raise `MIN_WRITER_VERSION` to 1 in the same release** |
| 8 | Section editing (SectionRow/SectionSettings, Move to section, section-aware `reorderMachine.ts` and `useBlockReorder.ts` with header drop targets, lifecycle actions and their history steps) | Opus design review; keyboard-only path; `section-lifecycle` and `section-moves` tests |
| 9 | Preview section selection + carousel polish | Opus design review |
| 10 | Product stats on `/analytics` (Pro table from existing click data) | tests |
| 11 | Copy, DRAFT Terms/Privacy text in `docs/legal/DRAFT_commerce_2026-10.md` (not on live pages), PRODUCT.md/DESIGN.md | Owner + legal sign-off |

Compliance: all legal text is a DRAFT for the pending fixed-fee legal review. Privacy already covers per-block click logging; add a sentence on UTM parameters (exists today, undocumented). Terms additions (draft): creators are responsible for listings, disclosures (affiliate commissions AND sponsored or gifted items), affiliate program terms and consumer law; Flought does not sell, fulfil or take a commission; image rights; right to remove deceptive listings. Studio guidance under the "How do you earn from this link?" select names FTC (US) and ASA/CAP (UK) and says the creator is responsible. Disclosure wording must stay accurate to the relationship chosen (commission vs sponsored/gifted); never a commission-only sentence for sponsored items.

## What I do after plan approval (documentation for Codex, no product code)
Models: Opus architecture (already produced) -> Sonnet writes -> Opus independent review of the pack -> Haiku verifies every path/name exists.
1. Write the **Codex pack** in `docs/codex/layout-commerce/`: `README.md` (start here, reading order, glossary), `00-working-agreement.md` (branching `feat/layout-commerce-sN-<slug>`, one PR per slice, commits end with attribution trailer, `git add` explicit paths never `docs` wholesale, never `GOLDEN_UPDATE`, no new dependencies, never apply migrations or touch env/deploy/merge without the owner seeing it, edit `src/styles/globals.css` only and `git checkout -- src/app/globals.css` after builds, stop servers by PID, never delete `.data/`, report format), `01-product-spec.md` (sections A and B above, with UX and exact copy), `02-data-model.md` (types, caps, SQL outline, release order), `03-rendering-contract.md`, `04-slice-NN-*.md` (one file per slice: goal, exact files, behaviour, tests to add by name, acceptance commands, must-not-change list, visual-review matrix, gate), `05-compliance-draft.md`, `06-test-plan.md`, `07-owner-gates-and-risks.md`, `08-rollback.md`, `09-writer-version-gate.md`, `10-section-lifecycle-and-undo.md`. Every item in the Review log below must have its acceptance test named in the relevant slice file.
2. Finish the earlier pending documentation: `docs/HANDOFF_2026-10-27.md`, `docs/STUDIO_CUSTOMIZATION_2026-10-27.md`, `docs/PROJECT_HISTORY.md`, `docs/review/studio-2026-10-27/*` (copy specs and reviews from the scratchpad), a `SESSION.md` entry, and `docs/CONTINUE_PROMPT.md` update (expect origin/main `c5f5149`, baseline 740). Contradictions already found and to record: Vercel Pro timing (memory vs DECISIONS), stale main hash in CONTINUE_PROMPT, "no pinned scroll scenes" vs pinned "How it works", README test count/Quick style stale, PR #11/#12 missing, AGENTS.md `profileDraftStorage` vs code `recovery.ts`.
3. No staging or committing of `docs/` unless the owner asks.

## Verification
- Documentation: Haiku checks every file path, function name, hash and number cited in the pack exists; Opus reviews for ambiguity a Codex run could trip on (missing acceptance checks, unstated must-not-change rules).
- When Codex executes each slice: `npm test` (740 baseline, goldens unchanged), `npm run typecheck`, `npx eslint --ignore-pattern ".claude/**"`, `npm run build` plus the home budget check for rendering slices (load `CustomProfilePage` with `next/dynamic` if the budget is exceeded), real-renderer screenshots at 320/375/1440 light and dark in finished/minimal/long states, Opus design review at gates 2, 6, 8, 9.

## Open owner decisions (recommendation)
1. Push the Studio branch, open a PR, review the preview, merge before Codex starts (yes).
2. Apply the slice-0 SQL (needs your approval after seeing the exact file).
3. Amazon prices hidden by default until legal confirms (yes).
4. Product metadata fetch later, not in v1 (defer).
5. Who reviews the draft Terms/Privacy text and when (before announcing products).
6. When to raise `MIN_WRITER_VERSION` (forces open Studio tabs to reload): in the same release as the first writer (slice 3 or 7), with a short warning in the release notes (yes).
7. Confirm "Paid or gifted (sponsored)" as a third option next to "Affiliate commission" (recommended: yes, it keeps disclosure accurate for the owner's own simple model).

## Risks and rollback
- Risks: homepage JS budget after the Custom renderer; stale Studio tabs stripping new keys (mitigated by the writer-version gate, not by shipping validators early); engine -> Custom loses template art direction (disclosed in UI); container-query edge cases at 480-640px; unverified that no other server path rebuilds the document (Codex greps `jsonb_build_object(` on profile documents before slice 7).
- Rollback (corrected after the Codex review, Review log #2). The earlier claim "reverting to pre-feature code is safe" was wrong once products are published: pre-feature code drops `metadata.product`, so published products would silently lose `rel="sponsored"`, the visible label and the page disclosure, and any save from old code would permanently strip the data. Correct policy:
  - **Before any product or layout has been published:** a full revert to pre-slice-0 is safe (nothing to lose).
  - **After the first product or Custom layout is published:** NEVER revert the readers. Keep deployed: the validators (slice 0), the product rendering and disclosure (slices 1, 2, 5), `ProfileLink` `rel`/`preserveDestination`, the Custom renderer (slice 6) and the writer-version gate. Roll back by switching WRITERS off: a server kill switch `LAYOUT_COMMERCE_WRITES_ENABLED=false` makes the profile write routes reject any save that adds or changes `pageLayout`, `commerce` or `metadata.product/section/span` (reads and publishing of existing data keep working), and the Studio hides the new controls. Raise `MIN_WRITER_VERSION` so older clients cannot write at all.
  - The SQL is additive; do not re-create the old `clean_profile` once data exists (it would let the database drop the new keys). Stored extra keys are harmless to leave.
  - Each slice is its own PR; revert UI-only slices (3, 4, 8, 9, 10) freely; do not revert 0, 1, 2, 5, 6 after data exists.
