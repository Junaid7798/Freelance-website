# Frontend, UI, and profile customization plan — 19 October 2026

Historical proposal. See [implementation status and remaining product work](IMPLEMENTATION_STATUS_2026-10-19.md) for what is now delivered and verified.

This extends the [code review](<E:/17-10 something/docs/CODE_REVIEW_2026-10-19.md>). It is a proposed improvement plan, not implemented functionality. Assumption: keep Flought's dark editor identity and four existing profile layouts, while making the creator's public profile fully personalizable. Editor chrome and public profile colors should be independent.

Method: independent source reviews of editor UX and public layouts, plus a separate deterministic/accessibility evidence pass. No live visual or mobile-device validation was available; the preceding review's production build/local HTTP issues remain unresolved. Recommendations below distinguish current defects, missing capabilities, and proposed design choices.

## 1. The product direction

Make the core journey: **Add content → customize appearance → preview → publish → share**. A creator should be able to build a recognizable personal profile without pasting image-host URLs, learning block-type names, or hunting across nested customization menus.

Linktree's current theme flow separates curated themes from customizable themes, with editable text, colors, buttons, headers, and wallpaper. That is a useful organizational reference for Flought. [Official theme guide](https://linktr.ee/help/en/articles/5434137-choose-linktree-theme).

The first priority is reliable control behavior: every enabled appearance control must affect the draft preview and the public renderer. The existing broken theme controls, dropped newsletter blocks, browser-local publication, and false-success states must be repaired before expanding the option count.

## 2. Improve the editor layout

| Area | Current issue | Proposed improvement |
|---|---|---|
| Main navigation | Page / Links / Brand split identity, content, and advanced settings awkwardly | Use Content / Appearance / Settings; start new creators in Content |
| Content | Every block expands into a long form; no reordering actions | Compact rows showing thumbnail, title, type and visibility; expand the selected row; add Move up/down, duplicate, and delete with undo |
| Appearance | BrandKit's simple controls (BrandKit removed on 2026-10-20) and nested ThemeCustomizer duplicate settings | One panel with groups: Layout, Themes, Header, Background, Typography, Links, Social icons; advanced options stay inside their group |
| Desktop | Existing sticky two-column structure is useful | Keep a readable editor column and a right preview; cap form width and fit preview to viewport height; make profile switcher, draft status and Publish persistently available |
| Mobile | A fixed 720px phone appears before the editor | Start in Edit; provide an Edit / Preview switch; use a compact sticky action bar and safe-area spacing; show the actual profile canvas in Preview without oversized device decoration |
| Save states | Published appears without verified persistence; preview/live actions are ambiguous | Distinguish Unsaved changes, Saving draft, Draft saved, Publishing, Published, and Could not save; call the public URL action View live |
| Empty states | New work can inherit unrelated demo identity/content | Offer Start blank or Import; show useful Add your first link, Upload a photo, and Add social icons actions |

Source anchors: [Studio navigation](<E:/17-10 something/src/app/studio/page.tsx:260>), [mobile preview ordering](<E:/17-10 something/src/app/studio/page.tsx:928>), [phone sizing](<E:/17-10 something/src/components/PhoneFrame.tsx:25>), nested appearance controls (formerly `src/components/BrandKit.tsx:223`, removed on 2026-10-20; appearance controls now live in [`AppearancePanel.tsx`](<E:/17-10 something/src/components/studio/AppearancePanel.tsx>)), [publish handler](<E:/17-10 something/src/app/studio/page.tsx:173>).

Desktop composition: persistent profile/status/action toolbar across the top; compact section navigation beside focused controls; sticky preview on the right. Use the existing two-column shell first rather than adding another large sidebar to narrow screens.

Mobile composition: compact profile/status header; Content / Appearance / Settings navigation; focused controls; persistent Edit / Preview and primary action. Switching to Preview should preserve editor scroll position and the selected block.

**Preview correctness is a functional requirement.** [PhoneFrame](<E:/17-10 something/src/components/PhoneFrame.tsx:48>) renders profile components inside the desktop document. Their `sm:` rules use the outer browser width, not the phone's width, so desktop preview can differ from real mobile output. Convert profile-responsive rules to container queries, or use a dedicated same-origin iframe preview route with controlled draft updates. Prefer shared container-aware rendering for the first pass; test actual mobile viewports separately.

## 3. Give creators useful customization

| Group | Current foundation | What users should be able to customize | Order |
|---|---|---|---|
| Identity | Name, bio, handle, avatar URL | Upload/crop/replace avatar; logo; editable name/bio; deliberate handle changes with URL preview | Core |
| Layout | Stack, Story, Player, Shop choices | Preserve all content while switching; expose compatible header/alignment settings; clearly identify template replacement | Repair first |
| Themes | Presets and partial theme tokens | Choose a preset; personalize it; see Customized; reset one group or the entire theme; undo preview changes | Core |
| Header | Inconsistently applied avatar/header settings | Classic avatar, cover/hero, or banner; avatar shape/size; left/center alignment; visible title/bio controls | Core, then expand |
| Background | Solid, gradient, stock photos, image URL | Personal uploads, custom colors/hex, gradient choices, image focal point, overlay strength, clear remove/reset | Core |
| Typography | Font catalog and title/body fields | Independent heading/body font and color, a few readable size presets, real font previews | Repair, then expand |
| Links | Global style fields currently unwired | Pill/soft/square corners, fill/outline/glass, background/text/border colors, thumbnail/icon, compact or featured presentation | Repair first |
| Social icons | Add/remove links; limited style support | Edit/reorder icons; placement above/below content; shape/color with consistent behavior across layouts | Core |
| Content order | Array append; sections and visibility already modeled | Reorder with pointer and keyboard; duplicate; hide; section groups; one primary featured action; readable scheduling with timezone | Core |
| Specialized content | Newsletter, hours, maps, events, audio types exist | Type-specific editors and working renderers for existing models; retain block data through layout switches | Next |

Linktree provides image cropping and multiple header compositions, making upload/crop and a few meaningful header choices sensible reference capabilities. Flought does not need to implement all of its AI/media integrations to provide useful customization. [Official profile/header guide](https://linktr.ee/help/en/articles/9036585-add-or-change-your-linktree-profile-image).

Linktree also separates page text, title styling, and button text styling. Flought already models much of this; the priority is consistent rendering and clear ownership of each setting. [Official text guide](https://linktr.ee/help/en/articles/5549899-how-to-change-your-font-and-font-color).

For content presentation, Linktree's featured links, collections, thumbnails, prioritization, and scheduling are useful comparison points. For Flought, implement ordering, grouping and a featured card first, then expand only where creator needs justify it. [Official link organization guide](https://linktr.ee/help/en/articles/8614124-organize-links-keep-visitors-engaged).

Use presets as a fast start plus real custom colors, images and type choices. Keep spacing/font-size controls bounded to a few useful presets so customization stays readable on small screens. Keep layout choice separate from theme choice and content editing.

## 4. Make each public layout useful

- **Stack:** fast, scannable links with a clear primary destination; optional featured image/card and newsletter section. A genuine grid can be a later separate option; the current Bento ID is intentionally labelled Stack in Studio.
- **Story / Editorial:** use a creator-selected cover/hero and a deliberate editorial header, then readable content sections. Retain forms and supported content instead of converting every block to a plain anchor.
- **Player / Music:** show genuine playable media with real loading/progress/error states, release artwork, streaming destinations and events. Keep decorative waveform movement subordinate to playback state.
- **Shop / Local:** editable business timezone/hours/address, maps and booking/contact action; make the primary action easy to reach; preserve additional locations/contact blocks.

Across all layouts, give title, bio, social icons, primary action and remaining content a clear order. Start with a comfortable mobile reading size, consistent card spacing and a controlled desktop page width. Avoid styling every link as the primary action; keep creator content prominent and application branding subordinate.

## 5. Reuse one rendering and theme system

Keep the existing CreatorProfile as the starting point; do not build a parallel profile model just for the editor. Introduce runtime validation/versioned migration for saved profiles, and make block metadata type-specific so editors cannot accidentally edit the wrong fields.

Share ProfileHeader, SocialLinks, LinkCard, LeadCapture and block-type rendering across layouts. Layouts should compose and position these capabilities; switching layout must not remove their behavior. Reuse or consolidate the existing [theme helpers](<E:/17-10 something/src/lib/themePresets.ts:424>) into one authoritative token application path, with variables for link background/text/border/radius as well as page colors.

Resolve preset defaults and user overrides into one effective theme. A preset change must explicitly clear incompatible image/background bindings. Show which settings are customized, support reset per group, and preserve the draft when trying another theme.

Keep draft and published revisions separate. Local recovery can protect unsaved edits, but public publishing, social metadata and visitor lead delivery require the shared storage fixes from the code review. Upload assets once to durable storage, store their URLs/metadata in the profile, and handle upload progress/crop/replace/remove before publishing.

## 6. Accessibility and interaction fixes

- Increase primary editor input text to a comfortable reading size; use small text for secondary metadata only. Make icon actions comfortably tappable, aiming around 44px where the layout allows. WCAG 2.2's AA minimum target criterion is generally 24×24 CSS pixels with defined exceptions, not a blanket 44px rule. [W3C target-size guidance](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html).
- Associate labels with inputs; give icon-only actions clear accessible names; expose selected appearance choices with state. Preserve visible keyboard focus and match DOM order to visual order.
- Provide keyboard Move up/down alongside drag reordering, deletion undo, and announced save/error feedback. Dialogs need focus handling, Escape dismissal and focus restoration.
- Fix light-theme forms: [link-field background](<E:/17-10 something/src/app/globals.css:201>) mixes with a fixed dark color while its text follows dark light-theme ink. Source-based calculation for Cream Editorial estimated only about 1.1:1 contrast; confirm computed browser colors after repair. Target normal-text contrast of at least 4.5:1 and distinguish focus/selection without color alone. [W3C contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).
- Respect reduced-motion preferences; keep spotlight/hover motion optional and short. A creator's photo/background should have contrast assistance or a clear warning when its text becomes unreadable.
- Separate preview editing from Test interactions. Selecting a preview block can focus its editor; visitor-mode links should work normally without recording real audience events from editing activity.

## 7. Frontend performance priorities

| Priority | Change | Verify |
|---|---|---|
| Immediate | Remove the importer's artificial 400ms + 300ms waits | Result appears when the actual request/save finishes |
| Immediate | Stop preloading the full font catalog globally; load selected profile fonts deliberately | Compare font requests/bytes and first-render typography |
| Immediate | Give images dimensions/responsive sizes; lazy-load below-fold content; prioritize visible avatar/hero | Check layout shifts, image bytes and loading on slow mobile |
| Next | Lazy-load closed advanced editor panels and expensive optional media | Compare Studio initial JS and panel-open latency |
| Next | Isolate editor state and changed sections; defer only expensive preview work after profiling | Typing/dragging remains responsive with many content blocks |
| Next | Debounce draft persistence, not typing; show actual save status and recover failures | Rapid edits are retained across navigation/reload and failed saves |
| Next | Start schedule clocks only when needed; update at relevant transitions | Scheduled content changes correctly without idle full-page work |

Use a successful production build and measured pages to set payload budgets; the README's 85kB and 25ms claims are not verified measurements. Target LCP ≤2.5s, INP ≤200ms, and CLS ≤0.1 at the 75th percentile, segmented by mobile and desktop. These are release goals, not current results. [Core Web Vitals guidance](https://web.dev/articles/vitals).

## 8. Delivery order and acceptance

1. **Repair trust:** wire existing controls, fix light-theme contrast and preview breakpoints, correct save states, and establish shared publication/lead delivery. Every supported control must survive reload and appear in a separate visitor browser after publish.
2. **Improve everyday editing:** Content / Appearance / Settings, mobile Edit / Preview, compact reorderable links, undo, inline validation and active-profile recovery. A keyboard user and a mobile user should both complete Add link → reorder → publish.
3. **Deliver personal branding:** durable uploads/crop, header choices, custom palette/type/link styling and theme reset. Switching themes/layouts must preserve content and clear only intentionally replaced presentation settings.
4. **Complete specialized content:** newsletter, hours/map, events and audio editors backed by working shared components. Display a clear unavailable state for capabilities that are not implemented yet.
5. **Measure and polish:** production performance baseline, light/dark/custom-photo accessibility pass, mobile-width checks at 320/375/430px, keyboard checks, and separate-device publication/share metadata checks.

Keep a regression matrix covering every enabled appearance control across all four layouts, light/dark/photo backgrounds, mobile/desktop preview and public rendering, save failure and reload. Include schedule timezone/overnight boundaries and layout changes with newsletter/media blocks.

Defer a freeform canvas, arbitrary custom CSS, AI generation integrations, theme marketplaces and autoplay video backgrounds until this core workflow is reliable. These are scope recommendations, not permanent restrictions on creator customization.

Evidence notes: the deterministic source scan ran once and returned five warnings (one side-tab and four color-pattern warnings), with no errors. The four color-pattern warnings were reviewed as false positives; source analysis found the light-theme form issue separately. The scan is not a substitute for computed browser contrast, screen-reader or mobile testing. No application code or dependencies changed for this plan.
