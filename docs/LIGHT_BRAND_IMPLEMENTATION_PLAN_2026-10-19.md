# Flought light brand and cinematic gallery — implementation plan

Status: reviewed, implemented and verified on 19 October 2026. No deployment or new dependency is included. See [the delivery record](LIGHT_BRAND_DELIVERY_2026-10-19.md) for evidence and measurement limits.

## Direction

Design-gallery identity: warm white #FAFAF6, charcoal #20251F, gold #E6B64A, pale stone and existing Geist typography. Explore examples is the primary landing action. Light applies to marketing, Studio, tools and new blank profiles; existing saved creator themes remain unchanged.

## Delivery

- [x] Establish shared semantic light tokens, navigation, footer and branded fallback surfaces.
- [x] Add a named Flought Light preset, cloned new-page defaults and explicit reset behavior, preserving saved profiles.
- [x] Recolor Studio, importer, pricing, audit and audience UI with readable light states.
- [x] Replace the homepage with server-rendered headline/content and narrow interactive islands.
- [x] Deliver a real four-layout gallery, three theme choices and independent matching example drafts.
- [x] Add authored native-scroll motion: the example collection settles into view; customization layers assemble into a shareable page illustration. Reduced motion and mobile use natural flow.
- [x] Keep one full gallery preview mounted; no preview telemetry, signup, sharing or third-party embeds.
- [x] Verify regressions, keyboard/error states, build and responsive views; compare production asset sizes.
- [x] Record the built design, screenshot evidence, performance limits and session handoff.

## Composition

Opening: “Your world, well linked.” Large typography and authored profile artwork lead to Explore styles and Start blank. The gallery offers Stack, Story, Player and Shop with an actual preview; Flought Light, Midnight Pro and Cream Editorial change the same content. A second product scene demonstrates customization/publication. The start section supports Use this example, Start blank and Linktree import. A compact footer provides essential navigation.

## Reviewed implementation details

- Use this example creates a new draft matching the currently displayed layout/theme, with independent identity and explicit persistence failure handling.
- Full-theme reset selects the named Flought Light preset; section resets follow the current preset. Do not rely on array position.
- Existing imports keep their own current behavior. Query prefills and import error/progress states remain functional.
- Use CSS view timelines where supported and bounded IntersectionObserver/WAAPI fallbacks; no scroll hijacking or React state every frame.
- Keep headings/actions visible before motion initializes. Desktop gets cinematic scenes; mobile and reduced-motion modes retain all controls and content without pinned sequences.
- No changes to publishing, ownership, database schema, commercial entitlements or existing creator theme data.

## Acceptance

Preserve all 43 existing regressions and add meaningful default/theme isolation, cloning/failure and gallery interaction checks. Run lint, typecheck and production build. Check 320/375/430/768/1366px, keyboard navigation, reduced motion and explicit loading/errors. Inspect desktop/mobile together, apply one focused repair batch, then confirm. Compare production JavaScript/CSS/image bytes with the saved baseline; LCP/CLS targets are goals unless actually measured.

## Research

Two GPT-6 Luna agents reviewed the existing application and official references: [Linktree](https://linktr.ee/features/link-in-bio), [animation performance](https://web.dev/articles/animations-guide), [W3C reduced motion](https://www.w3.org/WAI/WCAG22/Techniques/css/C39.html), and [CLS](https://web.dev/articles/optimize-cls). Reuse actual product capabilities; do not invent social proof or performance claims.

## Delivery notes

The approved gallery direction uses native document flow with two authored scroll scenes, rather than long pinned sections. A joint desktop/mobile inspection led to one focused repair batch for the gallery heading, narrow Studio toolbar and canonical preview theme values. The independent final review passed. Initial declared JavaScript remains roughly flat against the baseline; CSS and HTML increased with the new design. Web Vitals were not measured.
