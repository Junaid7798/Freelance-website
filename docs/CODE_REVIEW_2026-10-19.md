# Code review — 19 October 2026

Historical review. Implementation is now recorded in [the issue-by-issue status](IMPLEMENTATION_STATUS_2026-10-19.md); the findings and failed verification results below describe the original code.

Reviewed all application source, project configuration, README, and the three project documents. Three independent reviews covered API/deep-link behavior, Studio/storage/themes, and public profiles/archetypes. No application fixes or dependencies were added.

Follow-up: [frontend, UI, layout, and Linktree-style customization improvement plan](<E:/17-10 something/docs/FRONTEND_UI_CUSTOMIZATION_PLAN_2026-10-19.md>) adds source-grounded editor changes, a customization matrix, accessibility/performance priorities, and an implementation order.

The current implementation is a browser-local prototype. The documentation describes shared publishing, edge storage, telemetry aggregation, and billing that the application does not implement. If a local demo is the intended scope, treat shared publishing and lead delivery below as launch requirements rather than regressions.

Priorities: P1 = core workflow/data-loss blocker; P2 = functional defect; P3 = smaller compatibility defect. Findings are based on inspected execution paths and the reproductions described below; no remote vulnerability is claimed.

## Core workflow blockers

**1. [P1] Publish does not publish to other visitors.** [Profile persistence](<E:/17-10 something/src/lib/storage.ts:75>) and [public lookup](<E:/17-10 something/src/app/[username]/ProfileClientView.tsx:21>) use different browsers' localStorage. A new handle works for its author but is Not Found in another browser; flagship edits remain the original demo for other visitors. [Server metadata](<E:/17-10 something/src/app/[username]/page.tsx:24>) also reads only flagship fixtures, so saved SEO settings cannot produce the advertised social unfurls. Persist published profiles in shared storage and use the same authoritative profile for page content and metadata.

**2. [P1] Newsletter submissions never reach the creator.** [Lead persistence](<E:/17-10 something/src/lib/leads.ts:58>) writes only to the visitor's localStorage. An isolated-browser reproduction returned success and one lead for the visitor, while the creator still saw zero. Store submissions through a server endpoint associated with the creator; keep CSV export connected to that shared data.

**3. [P1] Publishing reports success after saving fails.** [Publish handler](<E:/17-10 something/src/app/studio/page.tsx:173>) always sets Published, while [saveProfile](<E:/17-10 something/src/lib/storage.ts:65>) returns void after rejected handles or caught quota errors. Reproduced QuotaExceededError with no saved profile and a changed active username. Return an explicit save result and only update success state after persistence succeeds; the importer also ignores the save result.

## Import and outbound-link defects

**4. [P2] Failed imports silently manufacture a successful profile.** [Scrape failure handling](<E:/17-10 something/src/app/api/import/route.ts:80>) falls through to synthesized destinations instead of returning an error. A mocked upstream 404 returned HTTP 200/success with invented Substack and Cal.com links, which the importer immediately saves and can overwrite an existing profile. Make demo generation explicit and fail ordinary imports without replacing prior data.

**5. [P2] The advertised scheme-less URL imports the wrong handle.** [Handle extraction](<E:/17-10 something/src/app/api/import/route.ts:17>) strips the hostname only when the input begins with http(s). `linktr.ee/alexrivera` requests `https://linktr.ee/linktr.ee` and saves username `linktr.ee`; leading whitespace on a complete URL also breaks parsing. Trim before parsing and normalize supported URL forms explicitly.

**6. [P2] Three layouts replace successfully scraped avatars with stock photos.** [Avatar selection](<E:/17-10 something/src/app/api/import/route.ts:98>) first accepts the real avatar, then overwrites it for Editorial, Sonic, and Local. A valid fixture retained its avatar only for Bento. Apply stock defaults only when the scraped avatar is absent.

**7. [P2] Import and audit failures have no visible error state.** [Importer response handling](<E:/17-10 something/src/components/LinktreeImporter.tsx:56>) and [audit response handling](<E:/17-10 something/src/app/audit/page.tsx:43>) ignore unsuccessful JSON responses; network exceptions only reach the console. Import progress disappears, and the audit can leave a previous report visible after a failed new request. Check HTTP/application success, display a recoverable error, and avoid presenting stale results as the latest request.

**8. [P2] The importer timeout does not cover response-body reading.** [Timeout cleanup](<E:/17-10 something/src/app/api/import/route.ts:46>) occurs before `response.text()`. A mocked response with resolved headers and a stalled body left the route pending with no abort timer. Keep the timeout active until body consumption completes, clear it in finally, and bound the response size. This demonstrates a resource-limit defect, not attacker control of the upstream host.

**9. [P2] Enabled UTMs do not reach ordinary web destinations.** [Smart-link early return](<E:/17-10 something/src/lib/deepLinks.ts:191>) leaves the original anchor href intact when no native URI exists. A shop-link reproduction recorded a tagged beacon but navigated the untagged href. Separately, [the checkbox](<E:/17-10 something/src/app/studio/page.tsx:844>) defaults to enabled while the link handler treats an undefined option as disabled. Share one default and generate the final tagged href before rendering while preserving anchor semantics.

**10. [P2] Native conversion loses the requested post.** [X conversion](<E:/17-10 something/src/lib/deepLinks.ts:104>) maps `/alice/status/123456789` to Alice's profile; Telegram conversion similarly drops `/42` from `/channel/42`. A successful native launch therefore lands on different content. Preserve supported content paths and leave unsupported paths as web links.

**11. [P2] Ctrl/Cmd-click is intercepted as current-window navigation.** [Native interception](<E:/17-10 something/src/lib/deepLinks.ts:196>) prevents default even for modified clicks and assigns window.location.href. A synthetic Ctrl-click reproduced the behavior. Skip native interception for modified/non-primary clicks and preserve the requested target behavior.

**12. [P2] Identical pixel settings can double-count one visit.** [Effect dependency](<E:/17-10 something/src/components/PixelTracker.tsx:115>) uses the entire config object's identity. Public hydration replaces a flagship with its parsed stored copy, rerunning Meta PageView/GA config and inserting another TikTok script for the same visit. A fake-DOM reproduction with equal config objects confirmed all three repeat. Depend on normalized IDs, deduplicate initialization, and deliver page views separately with explicit route lifecycle handling.

**13. [P2] Attribution prefers the current Flought page over the inbound source.** [Referrer selection](<E:/17-10 something/src/app/api/track/route.ts:20>) prioritizes the beacon HTTP Referer over payload document.referrer. With a normal Flought Referer and an Instagram payload source, the endpoint logged Flought. Preserve the current-page URL separately and use the validated inbound source for acquisition attribution. Telemetry is currently only logged, so correct this before connecting aggregates.

## Profiles, schedules, and business logic

**14. [P2] Inherited object properties are accepted as profiles.** [Flagship lookup](<E:/17-10 something/src/app/[username]/page.tsx:9>) directly indexes an ordinary object. `/constructor` resolves to a function and `/__proto__` to an object without profile fields, leading to serialization/render failures. The actual resolver reproduced both invalid results. Use an own-property check or Map and share the handle validator with public routing.

**15. [P2] Already-decoded route parameters are decoded again.** [Metadata normalization](<E:/17-10 something/src/app/[username]/page.tsx:22>) and line 68 call decodeURIComponent although the installed Next matcher already decodes route captures. For a valid encoded percent path, the parameter `%` throws URIError; calling the actual metadata export reproduced the rejection. Remove redundant decoding and validate the resulting handle without throwing.

**16. [P2] A scheduled release has different activation instants across timezones.** [Date inputs](<E:/17-10 something/src/app/studio/page.tsx:541>) save offset-free datetime-local strings, which [the filter](<E:/17-10 something/src/lib/types.ts:66>) parses in every visitor's timezone. `2026-10-20T10:00` became 04:30Z in Kolkata and 14:00Z in New York. Store a UTC ISO instant and convert only when displaying/editing it.

**17. [P2] Open Now uses the visitor's timezone instead of the shop's.** [Local status calculation](<E:/17-10 something/src/components/archetypes/LocalArchetype.tsx:48>) uses local device hours/day for Bloom's SoHo business hours. Visitors in different zones see different answers at the same instant. Add a business timezone and calculate both the displayed clock and status in it.

**18. [P2] Overnight operating hours use the wrong day.** [Day check](<E:/17-10 something/src/lib/hours.ts:61>) happens before the overnight branch. With Friday 22:00–02:00, executable checks reported open Friday 01:00 and closed Saturday 01:00. Test late hours against the opening day and early hours against the previous day, including week boundaries.

**19. [P2] Switching layouts removes newsletter collection.** [Editorial's generic renderer](<E:/17-10 something/src/components/archetypes/EditorialArchetype.tsx:128>) treats lead_capture as a normal link; Sonic and Local do the same. Rendering Alex in each layout reduced email inputs from one to zero outside Bento while keeping the newsletter title. Share the lead-capture component or clearly restrict incompatible layout changes.

**20. [P2] Extra WhatsApp blocks disappear in Local.** [Special-block selection](<E:/17-10 something/src/components/archetypes/LocalArchetype.tsx:40>) selects one chat with find, but excludes every chat from the remaining block list. A second active WhatsApp block added through Studio was absent from rendered markup. Render all matching blocks or exclude only the selected primary block; the same pattern affects multiple maps/hours blocks.

**21. [P2] The Sonic Audio Preview does not play audio.** [Play handler](<E:/17-10 something/src/components/archetypes/SonicArchetype.tsx:54>) only toggles an animation timer. A configured metadata.audioUrl is never consumed by a media element or playback call. Connect the control/progress to real audio events, handle loading/playback failure, or disable the control when no playable source exists.

**22. [P2] Failed newsletter saves still display subscription success.** [Submit handler](<E:/17-10 something/src/components/archetypes/BentoArchetype.tsx:57>) ignores saveLead's boolean result and always switches to the subscribed state. Validation or unavailable/quota-limited storage can lose the address and prevent retrying. Show success only after confirmed persistence and retain the input on failure.

## Editor and data integrity

**23. [P2] Button customization controls have no effect.** [Shape/material/color controls](<E:/17-10 something/src/components/ThemeCustomizer.tsx:393>) save settings that no archetype consumes. All links use hardcoded [link-card styling](<E:/17-10 something/src/app/globals.css:125>); linkRadius/getButtonClasses/getButtonInlineStyle are unused. Changing all five button settings produced byte-identical Bento markup (8,262 bytes). Apply settings through shared presentation helpers or CSS variables. Other header controls, including verified-badge visibility, are also inconsistently implemented outside Bento.

**24. [P2] A preset retains the old brand-background binding.** [Preset application](<E:/17-10 something/src/components/ThemeCustomizer.tsx:167>) merges partial preset fields into the old theme. Brand Photo → Midnight Pro retains bgFromBrand='photo'; the next accent change restores the old photo unexpectedly. The actual theme helpers reproduced this transition. Clear incompatible background fields/bindings when changing presets or background modes.

**25. [P2] Normal Studio navigation opens Alex instead of the active profile.** [Default handle](<E:/17-10 something/src/app/studio/page.tsx:34>) is always alexrivera without a query parameter. Navbar/footer/pricing link to `/studio`, and getActiveUsername is never read. After importing/publishing another handle, normal return navigation switches the editing context. Give an explicit query precedence, otherwise restore the active saved profile on the client.

**26. [P2] Reserved routes and dot segments are accepted as usernames.** [Handle validation](<E:/17-10 something/src/lib/storage.ts:11>) accepts studio, analytics, audit, pricing, api, `.` and `..`. Reproductions saved those names; dot URLs normalized to `/`, and static app routes take precedence over profile routes. Reject reserved names and dot segments consistently in Studio, importer, storage, and routing.

**27. [P2] Reading leads creates fabricated subscribers in real storage.** [Lead initialization](<E:/17-10 something/src/lib/leads.ts:17>) writes four sample email addresses whenever the storage key is absent. A fresh-browser read returned four Alex leads without any signup, and first real saves also merge with the seed data. Keep demos in a separate explicit mode; real lead lists should initialize empty.

**28. [P2] Analytics always counts and exports Alex's leads.** [Lead count/export](<E:/17-10 something/src/app/analytics/page.tsx:25>) hardcodes alexrivera in all three calls. Even the same-browser leads for another active creator cannot be exported here. Bind export to an explicit selected/current profile, independently of the clearly labelled sample traffic charts.

**29. [P3] Valid image URLs are rejected by a CSS-only restriction.** [SafeImage](<E:/17-10 something/src/components/SafeImage.tsx:10>), BrandMark, and ProductThumb pass img src through safeCssImageUrl. A valid image URL containing parentheses or an apostrophe is rejected although the URL protocol is safe. Use protocol/source validation for React img attributes and reserve CSS escaping restrictions for CSS contexts.

**30. [P3] Copy controls claim success before the clipboard operation succeeds.** [Studio copy](<E:/17-10 something/src/app/studio/page.tsx:85>) and [Bento sharing](<E:/17-10 something/src/components/archetypes/BentoArchetype.tsx:48>) do not await/catch writeText before showing Copied. Denied clipboard access or an unavailable API leaves a false success or uncaught failure. Await the write, report errors, and provide a selectable-link fallback.

## Additional issues and incomplete capabilities

- **Saved data has no runtime shape validation.** [Object cast](<E:/17-10 something/src/lib/storage.ts:35>) and [direct public lookup](<E:/17-10 something/src/lib/localProfile.ts:28>) accept `{}` as CreatorProfile. A corrupted/legacy `{"broken":{}}` entry makes Studio's username search throw. Validate required fields and collection members with small dependency-free guards before accepting storage values.
- **Audit-to-import handoff ignores its handle.** [Audit CTA](<E:/17-10 something/src/app/audit/page.tsx:200>) passes a handle to `/`, but the homepage/importer never reads it. The claim/referral links have the same unconsumed-query pattern. Consume and validate the prefill, and keep it tied to the report actually shown.
- **Business details lack editor controls.** Local renders metadata.operatingHours and metadata.address, but Studio only edits generic fields for those blocks. Editing the map subtitle leaves the displayed address unchanged. Add the corresponding typed metadata inputs before calling those blocks editable.
- **The proposed SQL cannot store its documented pageviews.** [Schema](<E:/17-10 something/docs/LINK-IN-BIO-RESEARCH.md:367>) uses NULL link_id for pageviews, but includes link_id in a primary key at line 373, which makes it non-null. This is a documentation/design defect, not an executed migration. Model pageviews separately or choose a key/uniqueness strategy that supports the intended event types before implementing the schema.
- **Production features remain unimplemented.** `/api/track` logs without storage; analytics and audit are explicitly labelled samples. Pricing actions all open Studio and do not buy a plan. Shared persistence/authentication, edge publication, billing, entitlement/trial enforcement, and custom-domain handling are absent. Keep these separate from the defects above and correct documentation that marks them completed.

## Practical optimization order

1. **Remove 700ms of artificial importer delay.** [Importer waits](<E:/17-10 something/src/components/LinktreeImporter.tsx:43>) add 400ms before the request and 300ms after success. Progress messages can follow actual request state without delaying the result.
2. **Stop globally preloading every font.** [Root layout](<E:/17-10 something/src/app/layout.tsx:2>) and [font module](<E:/17-10 something/src/lib/fonts.ts:1>) mount nine font families, with extra weights for some. Installed Next font documentation confirms root-layout fonts preload on every route by default. Preload the selected/default typography and load optional families when needed; measure request/byte changes after a successful build.
3. **Size and defer images deliberately.** [Image components](<E:/17-10 something/src/components/SafeImage.tsx:14>) emit eager img elements without intrinsic dimensions or responsive variants. Provide dimensions/aspect ratios, lazy-load below-fold media, and use responsive optimized sources for thumbnails/avatars; prioritize only the visible hero/avatar. Confirm LCP/CLS/bandwidth changes in browser measurements.
4. **Limit client state updates to the affected UI.** [Studio](<E:/17-10 something/src/app/studio/page.tsx:32>) is 1,044 lines and the customizer is 720. Separate editor state/validation/persistence from form sections, and profile the live preview while typing before adding memoization or deferred updates. A shared block renderer also prevents the layout-specific behavior drift found above.
5. **Avoid unnecessary schedule timers.** [Clock hook](<E:/17-10 something/src/lib/schedule.ts:10>) starts a minute interval even for profiles with no scheduled blocks. Enable it only when needed and schedule updates around the next transition if exact activation matters; pause irrelevant work in hidden tabs where practical.
6. **Remove duplicate data and dead helpers after behavior is unified.** Centralize handle validation/normalization and rendered theme tokens, then remove unused button helpers/imports. Current files exceed the requested 200-line limit in 13 places, making inconsistent changes easier. Do not split files mechanically before fixing shared behavior.
7. **Add focused regression coverage using the existing toolchain first.** Prioritize save failures, two-browser publication/lead delivery, import errors/URL forms, UTM navigation, reserved handles, timezone/overnight boundaries, and cross-layout block behavior. No test runner or test script is currently configured; ask before adding dependencies.

## Verification and limits

- TypeScript: `rtk proxy node node_modules/typescript/bin/tsc --noEmit --incremental false` passed.
- ESLint: full npm lint and focused source/config lint both reported **47 errors and 27 warnings**. Findings include explicit any, pixel-snippet syntax rules, synchronous effect state updates, unused imports, and unoptimized images. Machine-readable details: [review-eslint-results.json](<E:/17-10 something/docs/review-eslint-results.json>).
- Build: `npm run build` failed in Turbopack CSS worker startup (`globals.css.css`, child process exited before connection, exit code 0). The same failure occurred in an approved unsandboxed retry and direct Next CLI invocation. No source-level cause was established; production build success and generated bundle sizes remain unverified.
- Runtime reproduction: existing TypeScript/React/Node dependencies were used for isolated in-memory module execution, mocked storage/upstreams/DOM, actual metadata export calls, and static archetype rendering. Confirmed the triggers described above without remote attacks or dependency installation.
- A dev server reached Ready, but local HTTP probes were blocked/failed in this execution environment. No successful live-browser/mobile end-to-end pass or native-app handoff test was performed. The review does not claim measured TTFB, payload size, or real ad-vendor delivery.
- Safe-protocol and hostname negative controls passed in the reviewed deep-link paths. No concrete SSRF or DOM-XSS exploit was established; that is not a complete security certification.
- Code Review Graph reported no existing graph. With a small codebase and no usable Git baseline in this task, source-by-source review and executable checks supplied the review evidence instead.

Recommended execution order: resolve shared publication/lead storage and honest save results; fix import correctness and handle validation; fix timing/navigation/theme behavior; then optimize with measurements and add regressions around those workflows.
