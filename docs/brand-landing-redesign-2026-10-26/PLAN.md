# Flought identity, landing and offer redesign

## Direction

The owner requests a complete Flought logo and landing redesign, purposeful premium animation, and an audit of every public claim. Custom domains are no longer part of the offer. Work on `codex/brand-landing-redesign` from `ec39141`, preserving saved work, creator themes and frozen render fixtures.

Build an expressive creator brand in porcelain, ink and cobalt. Replace the current folded-page icon and plain punctuation wordmark together with an original compact symbol and a consistent wordmark. The landing becomes an asymmetric product composition, with a clear template-first action, actual finished previews, a more compact collection and a single choose/personalize/publish product narrative. Use existing typefaces and actual product assets; original logo exploration may use image generation, then an authored scalable master.

The owner selected **02 - Open portal** from `identity-exploration.png`: a strong ink arch with a cobalt inner destination, paired with a lowercase wordmark. Use that direction throughout. The exploration was produced with the built-in image-generation tool; deployed assets must be clean, scalable vectors and correctly encoded icons, with prompts/provenance recorded.

## Audit findings

- Custom-domain upsells remain in the pricing catalog, landing FAQ, audience pages and terms. There is no current Studio connection UI; backend/domain records must be preserved for compatibility.
- Current copy hardcodes five free links, while checkout-off runtime allows fifteen; subscriber limits likewise vary. The trial is advertised unconditionally but starts only when checkout is enabled.
- Four styles occupy a three-column gallery, leaving an orphan row. Mobile stacks long repetitive previews and separate storytelling sections. The current logo is not consistently present across application chrome.

## Focused execution

1. Correct the public offer. Centralize truthful checkout-dependent limits/availability copy; remove custom-domain promotions across landing, pricing, audience copy and terms. Show paid features as available only when the relevant service is ready. Preserve billing entitlements and legacy domain storage/APIs; no schema work.
2. Establish the new logo/wordmark system. Evaluate two genuinely different original concepts, select the clearer small-scale silhouette and apply one shared app-brand component to navigation/footer/Studio/loading/status. Update matching favicon/touch/OG assets. Preserve creator-uploaded logos and render goldens.
3. Recompose the hero and collection. Use one main product visual, clear action and manual style selection. Make all four styles a balanced desktop composition and shorter mobile browsing experience. Keep accessible cards, shared selections, `#templates`, `#examples`, the eighteen purpose templates and lazy full previews.
4. Combine the product story and customization into an intentional interactive sequence. Add one 500-650ms entrance and brief controlled transitions; use native scrolling, visible defaults, reduced-motion/static fallbacks and no perpetual decorative animation.
5. Review actual desktop/mobile screens together and correct once coherently. Recheck creation, selector/modal focus, trials/undo, all claims, image failures and loading. Run tests, typecheck, lint, build and homepage JS measurements on shell and served HTML. Save current handoff, provenance and SESSION; leave the local preview running.

Final verification corrections: size the 320px Studio brand column to its lockup. Allow only the three exact versioned Studio capture image URLs in Next's optimizer; this version otherwise rejects their cache-busting query during production SSR. Retain the current no-query local-image policy and rerun production checks after the correction.

## Acceptance and boundaries

- Maintain 669 passing tests plus meaningful claim/selection regressions. Never regenerate legacy hashes.
- Check 320/375/430/768/1024/1440px; at 375x667 the primary action and an example identity remain visible. Keyboard controls/focus, contrast, long copy and reduced motion must work.
- Homepage JS stays below 209,647 gzip bytes (fresh prior baseline 207,604). Keep full examples/renderers deferred. Report CSS/font/image cost separately.
- No dependencies, new font families, migrations, checkout activation, external live-service changes, deployment or new creator templates. The other twenty visual systems remain outside this redesign.
- Record scripted timing honestly; no physical-device/screen-reader/human-usability or legal logo-clearance claims.
