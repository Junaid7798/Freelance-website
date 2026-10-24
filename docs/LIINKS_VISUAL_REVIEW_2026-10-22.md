# Flought visual review against Liinks

22 October 2026. Research and proposed corrective direction; not a new implementation approval. No application source changed in this review.

## Finding

The user is right about the visible quality gap. The previous pass improved capability, setup, safe switching and catalog breadth. It did not establish sufficiently distinct art direction across the templates. Passing functional checks and producing eighteen options do not establish the premium visual standard requested.

The strongest Flought examples in the current contact sheet are those with purpose-specific artwork and hierarchy. Many others repeat the same avatar, wallpaper-like graphic, clothing photograph or coffee image. Their page silhouettes remain similar even when their colors and font families differ.

## References checked

- [Liinks homepage](https://www.liinks.co/): inspected in the live browser and compared with the user's supplied full-page screenshot. The hero combines assertive type, soft ambient color, overlapping finished creator pages, recognizable imagery and strong product depth. Later sections show the product at a useful scale rather than relying on feature labels alone.
- [Liinks Customers](https://www.liinks.co/customers): inspected live, including multiple rows of creator pages. This is a customer inspiration gallery. I did not establish its exact total count. It is not evidence of hundreds of selectable starter templates.
- [Liinks theme announcement](https://www.liinks.co/help/updates/themes), dated 8 October 2026: documents thirty coordinated themes and content-preserving theme switching.
- [Liinks design options](https://www.liinks.co/help/article/design-options), updated 8 October 2026: documents four header treatments, photo/gradient/split backgrounds, tactile block surfaces, block borders/shadows/spacing and font pairings. These features support the observed variety, but the quality of each page also depends on its creator's imagery and content.
- Flought's actual-render contact sheet, current template fixtures and shared profile renderer. A lower-model subagent independently reviewed the same local visual/architecture evidence.

Public competitor pages are visual references only. Do not copy their customer identities, photos, layouts verbatim, reviews, customer counts or marketing claims into Flought.

## Concrete differences

| Area | Current Flought weakness | Corrective direction |
|---|---|---|
| Identity and imagery | Eighteen previews draw their main artwork from seven files; avatars recur across unrelated identities. Frame and Motion share a clothing photograph, while many other purposes reuse the same abstract image. | Begin with four coherent, distinct identity asset sets. Separate avatar, header, project/product imagery and media artwork. Crop each for its role. |
| Composition | The same avatar → name → handle → bio → socials → list sequence dominates the collection. | Distinct opening compositions: portrait-led, image-first portfolio, editorial masthead, media/release stage and hospitality/menu. |
| Blocks | Generic thumbnail/text/arrow rows carry too many different purposes. | A small reusable set of presentation variants: image cover, poster, product tile, editorial row, compact utility and featured action. Retain each block's semantics. |
| Hierarchy | Similar title scales, modest featured regions and uniform rhythm make the pages look interchangeable. | Design a clear first action, stronger primary/secondary hierarchy, considered text measures and deliberate section spacing. |
| Background and surfaces | The previews underuse existing background, overlay, blur, glass and shadow controls. | Coordinate those existing tools, image treatment, borders and restrained depth as one design. More background controls are unnecessary. |
| Gallery | Repeated content and colorful outer mats sometimes provide more variety than the pages themselves. | Make the actual page the subject. Use legible larger previews with consistent capture framing and visibly different compositions. |
| Minimal-content state | Sparse profiles can expose oversized gaps or a lone narrow product tile. | Author and inspect a useful minimal state for every template, including one-item grid behavior and missing imagery. |
| Landing | Presentation cannot overcome weak example pages; the same repeated artwork appears across hero/gallery/showcase. | Recompose the hero and product demonstrations around the improved, actual rendered templates after their visual direction is proven. |

## Source evidence and reuse opportunities

- `src/components/profile/ProfilePage.tsx` composes the shared header and blocks; `ProfileHeader.tsx` fixes most identity order. Header styles vary but do not create many distinct page silhouettes.
- `src/components/profile/LinkCard.tsx` renders most destinations through one row structure, with a wide-image special case. Variants should share its URL, tracking, accessibility and edit-target behavior.
- `src/components/profile/compositions.css` provides five content arrangements, but most remain vertical and the grid changes to two columns only above a 360px container. Card and header art direction still needs work.
- `src/lib/templates/previewContent.ts` repeatedly assigns `stack-work`, `story-work` and `shop-work`; `model.ts` also uses the main artwork for covers and block thumbnails. A fixture needs distinct images by role and block, not a single artwork field applied everywhere.
- `src/lib/themeTypes.ts` already supports image/gradient/blur backgrounds, overlay/blur, glass, soft/hard shadows, font pairings and different alignments. Use these intentionally before adding new configuration.

## Approaches considered

1. **Recommended: improve shared presentation primitives and four flagship designs.** Gives the collection a reusable visual foundation, allows meaningful comparison before rolling out to all eighteen, and keeps existing setup/switching behavior. Requires some renderer work and new assets.
2. **Re-art-direct all eighteen using current primitives only.** Faster asset/type/color improvements, but retains the repeated structural ceiling. Useful for immediate cleanup, insufficient as the whole solution.
3. **Build a separate renderer for every template.** Maximum freedom, but duplicates accessibility, responsiveness and editing behavior. High maintenance cost; not recommended.

## Proposed flagship directions

These refine existing templates rather than introduce more names. They are creative directions to approve through actual visual examples.

| Existing template | Design direction | Signature elements | Useful sparse state |
|---|---|---|---|
| Persona | Portrait-led creator page | Strong cropped portrait, warm translucent surfaces, intentional display type, one prominent destination and quieter secondary links | Name, optional portrait, one destination |
| Frame | Art-directed visual portfolio | Distinct photographic projects, large first image, asymmetric but ordered composition, restrained captions and typography | Introduction and one project; missing images remain composed |
| Sound | Release and listening room | Original album identity, deep coordinated background, focal release/player artwork, compact listening destinations and show information | Artist and one valid release or listening link |
| Table | Editorial hospitality | Food and place imagery, a recognizable wordmark treatment, warm paper surfaces, precise menu/price hierarchy and reservation action | Business name and a valid menu/reservation link or first menu item |

Following these, Journal/Press/Index can adopt a publication family; Market a distinct merchandising family; the remaining templates receive purpose-specific compositions, assets and typography. Sharing a primitive must not force repeated visual identity.

Flought chrome remains light, porcelain/ink/cobalt. Creator pages can be expressive, including dark and photographic themes. The landing can gain restrained ambient color and more depth while retaining Flought's own brand, native scrolling and reduced-motion behavior.

## Proposed flagship sequence and later rollout

1. Establish four concrete visual reference compositions using original/licensed assets and believable illustrative content. Review both 390px mobile and desktop before broad rollout. A text description or renamed palette is insufficient proof.
2. Introduce only the reusable presentation options those designs demonstrate are needed. Version or opt into changed rendering so already-saved creator pages retain their appearance until explicit template application.
3. Implement the four through the actual shared renderers, including click-to-edit, forms, media, focus and small-screen behavior. Reuse validated setup, trial, undo and publication contracts.
4. Test each with three content sets: finished demonstration, minimum user input, and an existing page with different content. Content remains ordered and intact during switching. Preview artwork never enters user drafts.
5. After flagship visual review, refine the remaining fourteen templates against the same bar, generate new thumbnails from actual renders and update the landing hero/showcase as a later rollout. Add more templates only after new designs demonstrate meaningful variety.
6. Inspect at 320/375/430/768/1024/1440px and verify long text, missing images, contrast, keyboard focus and reduced motion. Retain the 209,647-byte homepage JS ceiling and existing regression coverage.

Before a template is accepted, its first screen must communicate a distinct identity and primary visitor action. Its imagery must match its purpose; the cover must not be a stretched avatar or unrelated reused stock. It must look intentional with one valid content item, and its polish must survive replacement with the creator's own content. Motion supports selection or hierarchy; decorative motion does not compensate for a weak composition.

No new dependency, additional font family, migration, checkout activation, deployment or unrelated feature expansion is proposed. Any necessary new presentation settings should be typed, validated, backward compatible and exposed through curated choices rather than more advanced controls.

## Evidence and limits

The current Flought contact sheet is `screenshots/purposeful/template-contact-sheet.png`. Browser reference captures are under `screenshots/liinks-review/`; the supplied Liinks full-page screenshot also informed the landing comparison. The customer gallery loads progressively, so partial blank regions in a capture are loading states, not evidence about a creator's design.

This pass is research and a proposed corrective direction. No application code or production configuration changed, and tests/build were not rerun. The prior 382-test/typecheck/lint/build result remains historical verification of the preceding implementation. The previous delivery's functional completion does not establish visual acceptance of this new quality review.
