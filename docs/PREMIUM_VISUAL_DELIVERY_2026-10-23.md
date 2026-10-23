# Premium templates and landing redesign

23 October 2026. The approved redesign is implemented across all eighteen templates, the landing page and its actual Studio demonstration. Production verification is recorded below; deployment and commercial launch remain separate.

## Delivered experience

- Eight explicit presentation families give the eighteen templates distinct headers, typography, imagery, cards and primary actions. Missing or unrecognized presentation values preserve legacy rendering; applying an updated template is explicit.
- Dedicated demonstration avatars, covers and block images use 42 original generated rasters and eight native SVG marks, converted to fifty local WebP assets. Demonstration identities, destinations, prices, dates and media never enter publishable starters or existing-page restyles.
- Eighteen 390×650 thumbnails now come from actual redesigned template renders. The gallery retains eight featured choices, Browse all, profession/style/search filters, shared selections, both anchors and one deferred full preview.
- The light landing includes three actual flagship previews, the refreshed gallery and customization/plans/FAQ sections, plus a controllable three-step demonstration made from real Studio captures. The demonstration does not publish a page.
- Studio retains Templates / Quick style / More options and content-preserving trial/compare/apply/cancel/undo. Desktop editing and preview sit side by side from 1024px; mobile Edit / Preview preserves the editing flow.
- A final correction pass made unpaired grid cards fill their row, kept image-free portfolio destinations readable, prevented short menu prices from shrinking into individual characters and restored horizontal inset to hospitality menu cards. The landing headline and three-page composition have dedicated breathing room at tablet and desktop sizes.
- Gallery preview content remains available to assistive technology while visitor actions stay inactive. Inactive preview links are removed from keyboard order and preview forms remain disabled.

## Verification

| Check | Evidence |
| --- | --- |
| Eighteen finished, minimal and different-creator states | 54 actual renders; independent review in [visual review](PREMIUM_VISUAL_REVIEW_2026-10-23.md) |
| Long content and missing imagery | All eighteen at 320px; image-free minimal states for all eighteen |
| Desktop creator rendering | All eighteen at 1440px; all eight presentation families independently sampled |
| Intermediate widths | Persona, Frame, Sound and Table at 375, 430, 768 and 1024px |
| Landing and Studio | 320, 375, 430, 768, 1024 and 1440px; no document overflow; Studio Save/Publish targets are 44px high |
| Actual Studio interactions | Compare, content editing during trial, Cancel preserving content, Apply and atomic Undo; mobile bio selection opens Content and focuses the field |
| Accessible gallery | Shared Relay selection reveals a nonfeatured card; Enter opens its readable preview; Escape returns focus to its trigger; closing unmounts the preview; empty search offers clear recovery |
| Legacy page | Published synthetic Market retains no presentation attribute and its previous warm background at mobile/desktop sizes |
| Draft/public separation | Alexis draft saved privately; public URL reports the page is not published; Publish was never used |
| First-run timing | 47.063 seconds from initial details entry to confirmed useful saved draft; three own destinations; scripted, not a human study |
| Automated checks | 413/413 tests, zero skipped; clean full typecheck/lint; production build generates 47 pages with no temporary QA route |
| Homepage JavaScript | 203,993 locally computed gzip bytes against the 209,647-byte cap; 5,654 bytes headroom |

The final production-preview smoke check loaded all three actual Studio images, advanced the demonstration, revealed all eighteen gallery choices and opened the full Table render on demand. Escape restored focus to its gallery trigger. The fresh preview tab reported no browser warnings or errors. Final landing captures at 768, 1024 and 1440px confirm the corrected headline/preview spacing without document overflow; [desktop result](screenshots/premium-visual/final-landing-desktop.jpg), [Table preview](screenshots/premium-visual/final-table-preview.jpg) and [Studio demonstration](screenshots/premium-visual/final-studio-demo.jpg) are saved.

All 54 recommended palette combinations pass the existing numeric contrast checks. Reduced-motion behavior is covered by CSS and regression checks; OS-level emulation was unavailable. Forced save failures, account/profile reset boundaries and authentication return behavior are covered by automated tests; live Supabase/payment/provider configuration was not exercised.

The browser screenshot service briefly failed, then recovered. Its full-page capture hides native scrollbars while clipping their width. The temporary QA harness reserved a stable scrollbar gutter for final narrow captures; a 320px viewport therefore has approximately 305px of content and a 304px raster. This corrected a capture artifact, not an application overflow. The QA route was removed; its exact source is preserved as [reproduction evidence](PREMIUM_VISUAL_HARNESS_2026-10-23.txt).

## Evidence and reproduction

- [Full test output](PREMIUM_TEST_RESULTS_2026-10-23.txt).
- [Production build output](PREMIUM_BUILD_RESULTS_2026-10-23.txt) and [homepage resource measurement](PREMIUM_VISUAL_FINAL_RESOURCES_2026-10-23.json).
- [Screenshot checks and captures](screenshots/premium-visual/), including `template-checks.json`, `narrow-checks.json`, `desktop-checks.json`, `intermediate-checks.json`, `responsive-checks.json`, `legacy-checks.json` and `first-run-check.json`.
- [Capture asset provenance](PREMIUM_CAPTURE_ASSETS_2026-10-23.json): source dimensions, timestamps, hashes and output sizes. Run `rtk proxy node scripts/prepare-premium-captures.mjs` to recreate the thumbnails, Studio WebPs and three labeled contact sheets from the saved JPEGs.
- [Generated-image prompts and source provenance](PREMIUM_GENERATED_ASSETS_2026-10-22.json), [generation jobs](PREMIUM_ASSET_JOBS_2026-10-22.json) and [native marks](PREMIUM_NATIVE_MARKS_2026-10-23.json).

## Local data and operational boundaries

Synthetic verification uses the absolute data directory `E:/17-10 something/.data/premium-verification`. Preserve `.data` and all existing public asset URLs. `premium-alexis-20261023` is private; `purpose-market-20261022` is an earlier locally published synthetic profile.

The completed production preview runs at [localhost:3098](http://localhost:3098/), using the isolated verification data and disabled external account/payment configuration. Restart it with the same absolute `FLOUGHT_DATA_DIR`; an empty relative path is not equivalent. This preview is local and has not been deployed.

An older Robin draft tab reported a server revision conflict. Automatic approval review blocked reloading that draft and closing earlier tabs because unsaved state might be lost. Those actions were left untouched; verification used a fresh synthetic draft instead.

No dependency, font family, migration, checkout activation, deployment or external service change was introduced. Physical devices, screen readers, browser zoom, human first-run usability and field Web Vitals remain unverified. These are verification limits, not completed commercial launch gates.
