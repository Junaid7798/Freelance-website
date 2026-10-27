# Execution checkpoint — 27 October 2026

| Slice | Scope | State |
|---|---|---|
| 0 | Schema, read validation, compatibility gate, authored SQL | Implemented; independent specification and quality reviews passed |
| 1 | Price, disclosure, affiliate host and exact-destination helpers | Implemented; specification and independent quality review passed |
| 2 | Product rendering for legacy and engine pages | Implemented; visual and independent review pending |
| 3 | Studio product editor and mirrored display price | Pending |
| 4 | Smart paste without remote fetching | Pending |
| 5 | Page disclosure and editable disclosure text | Pending |
| 6 | Custom read-only renderer | Pending |
| 7 | Layout controls, template choice and atomic undo | Pending |
| 8 | Section lifecycle, section-aware drag and keyboard moves | Pending |
| 9 | Preview selection and carousel refinement | Pending |
| 10 | Pro product click statistics | Pending |
| 11 | Product/design documentation and draft legal guidance | Pending |

## Decisions

- Optional product metadata stays on existing link/bento blocks. Own, affiliate and sponsored relationships remain distinct.
- Invalid optional product detail never removes a valid relationship. Malformed present product data defaults to affiliate protection.
- Old tabs must be refused by the server once writers activate; waiting for an earlier validator release is insufficient.
- A reload-required response is page-wide even if a profile changes while the request is in flight. It must not replace the newer profile or its recovery.
- The approved plan's section lifecycle and structural undo rules remain the implementation contract for later slices.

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
