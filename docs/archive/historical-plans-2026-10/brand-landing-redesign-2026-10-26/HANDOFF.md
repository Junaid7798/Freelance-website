# Brand, landing and offer redesign checkpoint

Work is local on `codex/brand-landing-redesign`, from `ec39141`. The owner selected concept **02 - Open Portal** from `identity-exploration.png` and authorized the full logo/landing redesign and removal of custom domains from the offer.

## Complete implementation

- Shared outlined lowercase wordmark and Open Portal symbol throughout app navigation/footer, Studio shells, loading/status screens, social image and matching SVG/ICO/touch icons. Creator-uploaded logos, templates and frozen renderer fixtures remain unchanged. The favicon includes a porcelain backing so the ink mark remains visible in dark browser chrome.
- Public offer helper reads the existing trial/link/subscriber limits and analytics readiness. Landing, pricing, terms and all three audience pages use current availability, rather than unconditionally promising Pro trials or the wrong Free cap. Custom-domain promotions are removed. Existing domain records/APIs remain for compatibility; this is offer correction, not backend decommissioning.
- New asymmetric manual hero, balanced desktop style collection/mobile scroll rail, visible featured-purpose shortcuts, combined Studio/customization walkthrough and compact native importer disclosure. A one-time hero entrance, viewport reveals and an optional finite walkthrough respect reduced motion and native scrolling. No animation dependency, new font family or new creator template.

## Verification checkpoint

Fresh baseline: 669 tests, typecheck/build pass, homepage JS 207,604 gzip bytes. Current focused checks, 675-test integrated run, typecheck and lint pass; final suite/build/budget and production browser verification are pending. The interim build measured 208,888 gzip script bytes against the hard 209,647 cap. Further source changes require a fresh final measurement.

Development server: root-owned exec session 49598 at **http://localhost:3101/**, started with `local-preview.ps1 -TaskAction dev`. Its persistent data is `.data/brand-landing-verification`; live checkout, Pro readiness, analytics and Supabase are explicitly off. The earlier audit server on 3100 was stopped by its owning subagent.

`capture-landing.py` records the six viewport widths and 375x667 first-fold geometry. `verify-landing.py` covers manual selection/modal focus, playback/manual stop, native importer, full public claims, reduced motion, capture failures/retry and OG output. Copied Studio/gallery/recovery scripts write only to this dated folder. `after/` captures are provisional until final production rerun. `identity/` contains the selected vector construction, generation prompt, provenance and review samples.

## Remaining delivery

1. Review the final 430px hero/body preview and all key sections after the coherent correction pass. Run final production build, shell/served budget, icon and font measurement.
2. Replay Studio/private save, gallery/shared selection and download recovery at the production preview. Verify the new Studio wordmark at 320px.
3. Update final verification, SESSION and the prior handoffs, commit delivery evidence, leave production3100 running and show the result.

No push, merge, deployment, migrations, dependency additions or live-service changes. Preserve `.data`; never reset another checkout or regenerate frozen golden hashes. Offer flags on static audience pages are build configuration and need a rebuild when changed. Physical devices, Safari/Firefox, screen readers and human usability remain unverified; do not equate scripted checks with those. The other twenty visual systems and inaccessible SonarCloud gate remain outside this task.
