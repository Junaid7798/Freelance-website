# Execution checkpoint — 28 October 2026

| Slice | Scope | State |
|---|---|---|
| 0 | Schema, read validation, compatibility gate, authored SQL | Implemented; independent specification and quality reviews passed |
| 1 | Price, disclosure, affiliate host and exact-destination helpers | Implemented; specification and independent quality review passed |
| 2 | Product rendering for legacy and engine pages | Implemented; independent review and real-render browser review passed |
| 3 | Studio product editor and mirrored display price | Implemented; pending details/uploads guard saves and structural actions |
| 4 | Smart paste without remote fetching | Implemented; opt-in detection and ordinary-link escape tested |
| 5 | Page disclosure and editable disclosure text | Implemented; schedule/visibility/default/clearing and frozen legacy tests passed |
| 6 | Custom read-only renderer | Implemented; mobile carousel sizing and inverse controls corrected after browser review |
| 7 | Layout controls, template choice and atomic undo | Implemented; chronological atomic history, paused-writer template choice and stale-callback guards reviewed |
| 8 | Section lifecycle, section-aware drag and keyboard moves | Implemented; empty-section keyboard move exercised in actual Studio |
| 9 | Preview selection and carousel refinement | Implemented; native reduced-motion scrolling, keyboard and image-error checks passed |
| 10 | Pro product click statistics | Implemented; independent review, authorization tests and mocked browser presentation review passed |
| 11 | Product/design documentation and draft legal guidance | Authored; owner/legal sign-off remains external |

## Decisions

- Optional product metadata stays on existing link/bento blocks. Own, affiliate and sponsored relationships remain distinct.
- Invalid optional product detail never removes a valid relationship. Malformed present product data defaults to affiliate protection.
- Old tabs must be refused by the server once writers activate; waiting for an earlier validator release is insufficient.
- A reload-required response is page-wide even if a profile changes while the request is in flight. It must not replace the newer profile or its recovery.
- The approved plan's section lifecycle and structural undo rules remain the implementation contract for later slices.
- A shared chronological timeline implements the atomic history contract. Retaining separate independently undoable stacks could restore only half a template/layout operation. Limits remain 20 content and five appearance actions, with chronological prefix eviction.
- Product editor, layout/history and section interactions share page-level guards and hooks. Their coupled integration will be reviewed together; isolated helpers, readers and analytics remain focused commits. Remote slice PRs depend on the still-unpublished Studio prerequisite and are not represented as delivered PRs.

## Integration and release gates

- Studio prerequisite has no open PR as of this read-only GitHub check; main integration is still separate.
- Authentication is on another branch and must be reconciled before any deployment.
- The new migration has not been applied to Supabase. No environment flags were changed.
- Writer controls and legal copy must not be announced before the recorded release gates are met.

## Review corrections

- Preserved valid product relationship independently of its version/detail fields.
- Overlong optional product and disclosure text drops individually on reads, rather than truncating meaning or throwing a page into 404.
- Added the named CommerceSettings type.
- Fixed stale-generation 426 handling and the in-flight Reload Latest race.
- Fixed fresh-draft reload recovery, canceled/Strict Mode handoff acknowledgment, advanced-server revision conflicts and optional storage denial.
- Corrected an existing gift-code test to split CRLF and LF equally while retaining its permission assertions.
- Utility review tightened tracking URL patterns to avoid company homepages and hid compare-at prices whenever the actual product price is hidden.
- Fixed two simultaneous image uploads overwriting one another, including intervening alt/price edits and late completions after profile changes.
- Fixed imported section ordering targeting the wrong editor block, loss of focus after cross-section moves and stale drags after membership changes.
- Paused writers no longer normalize protected section metadata during ordinary content edits. History and ordinary update callbacks reject prior profile, ownership, recovery and capability generations.
- Same-profile navigation cannot replace intervening local edits. Retained unsaved drafts keep their original revision and show a conflict if the server advanced; reopening never silently upgrades that revision.
- Browser review caught shrink-to-fit carousels and invisible inverse arrow controls. Carousels now overflow at the configured column count; controls retain readable theme ink. Transparent outline cards adapt to inverse surfaces without changing stored themes.
- Mobile analytics tables now have readable minimum column widths inside a labelled, keyboard-focusable horizontal scroll region.

## Browser evidence

- `visual-review/report.json`: 108 actual public-render cases across legacy/engine/custom, light/dark, finished/minimal/long and six widths. No document overflow, undersized gallery targets, non-scrolling overflowing carousels or invisible controls. Tracking/vitals were mocked; this is rendering evidence, not field performance or ingestion verification.
- `visual-review/custom-interactions-report.json`: reduced-motion native carousel keyboard scrolling, 44px controls, computed contrast, gallery selection without navigation/tracking, and all-image-failure fallback. All five products remained visible without empty media boxes.
- `visual-review/analytics-report.json`: 18 mocked ready/loading/error presentation checks, long titles, capped unknown counts, contained keyboard scrolling. Authorization is tested separately; this browser run does not establish live Pro access or Supabase behavior.
- `visual-review/studio-report.json`: actual isolated SQLite setup, product entry, custom sections, move into an empty section, trial/edit/cancel/apply/undo and private saving. Timings are scripted automation, not human usability measurements.

Final verification: **947/947 tests**, typecheck, lint and production build pass. Both initial shell and served homepage JavaScript are **201,428 gzip bytes**, leaving **8,219 bytes** under the hard cap. CSS is 17,235 gzip bytes; 11 CSS-referenced font assets total 146,464 raw bytes, inventoried separately. The pre-existing admin/funnel prerender diagnostic remains documented.

The final production Studio run reached a useful private draft in **5.092 seconds** and completed the full publication/failure/retry script in **9.029 seconds**. These are automated timings. The 108-case public-render matrix was repeated against the production build. Raw PNGs remain local; compressed WebP review copies and reports are saved with this delivery.

Read [the final handoff](HANDOFF_2026-10-28.md) for saved commits, reproduction, reviewed corrections and external release gates. The optimized isolated preview is left running on port 3102. No real creator content or generated demonstration imagery entered a publishable starter.
