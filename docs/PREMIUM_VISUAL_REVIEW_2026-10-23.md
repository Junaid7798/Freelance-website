# Independent template visual review — 2026-10-23

## Evidence and method

An independent implementation agent inspected all 54 individual actual-render JPG captures in `docs/screenshots/premium-visual/`: `{template}-finished.jpg`, `{template}-minimum.jpg`, and `{template}-creator.jpg` for all 18 templates. These are rendered pages, not generated website mockups. The finished and creator states use a 390px page canvas. Minimum-state files also include the surrounding development canvas; white space outside the 650px preview is not part of the creator page.

The minimum fixture contains one useful destination, no avatar and no cover. The creator fixture uses the same deliberately long identity, introduction, project description, mixed content and form across all templates. Its repeated test imagery is intentional compatibility input, separate from each template's authored demonstration imagery.

This review checked readable text, heading wrapping, content order, image roles, sparse composition, prominent actions, card alignment and visual distinction. It is AI-assisted screenshot review, not a human usability study or physical-device test.

## Collection assessment

All three states were individually inspected for every row below. Accepted means no unresolved visual defect was found in these captures after the corrections described below; it does not claim every possible creator input has been tested.

| Template | Finished composition | Minimum and creator-owned content | Result |
| --- | --- | --- | --- |
| Canvas | Graphic project imagery, crisp typography and offset card borders | Single destination stays intentional; text projects remain readable full-width rows | Accepted |
| Persona | Warm portrait, arched place imagery and overlapping identity surface | Image-free identity compacts cleanly; long name and bio stay inside the surface | Accepted |
| Journal | Literary heading, writing thumbnail and ruled reading list | Editorial rhythm remains usable with one link and longer mixed content | Accepted |
| Frame | Large architectural photographs, restrained captions and dark editorial identity | Missing imagery becomes text rows; long content remains readable after orphan-grid correction | Accepted |
| Sound | Distinct release artwork, studio photography and dark release-first sequence | Single link and mixed creator content retain readable contrast and clear actions | Accepted |
| Motion | Cinematic cover and film imagery, explicit media preview | Image-free state stays compact; long project and form remain composed | Accepted |
| Corner | Place-led cover, café mark, welcome, hours and directions | One destination works without imagery; priced creator item has corrected horizontal inset | Accepted after correction |
| Practice | Professional portrait, clear enquiry action and green service cards | Long copy wraps without clipping; sparse primary action remains clear | Accepted |
| Market | Product photography, featured print, prices and supporting grid | Single item is full-width; mixed creator content keeps paired cards and reading order | Accepted |
| Relay | Episode artwork, podcast photography and listening hierarchy | Minimum destination and long creator content stay readable without empty media boxes | Accepted |
| Gather | Event cover, poster typography, RSVP and ordered agenda | One action and long content retain the agenda rail without clipping | Accepted |
| Learn | Academic hierarchy, enrolment action, modules and workshop preview | Long text remains readable inside compact image rows; sparse action remains useful | Accepted |
| Index | Selective monospace masthead, grouped compact resource rows | Single resource and mixed creator content retain directory clarity | Accepted |
| Press | Editorial cover, biography, press-kit action and coverage | Long identity and content wrap naturally; single primary destination remains clear | Accepted |
| Table | Hospitality cover, restaurant mark, reservation action and menu rows | Short prices no longer wrap character by character; mixed content retains menu rhythm | Accepted after correction |
| Club | Community imagery, expressive centered identity and join action | One action retains character; mixed content and paired supporting cards remain readable | Accepted |
| Resume | Restrained professional portrait, positioning, experience and document action | Long name, experience-style content and form remain contained | Accepted |
| Launch | Product cover, focused primary action, email updates and supporting image | Image-free single action remains clear; long creator content fits the visual treatment | Accepted |

## Consolidated corrections and verification

1. Frame exposed an incomplete grid rule: only a globally solitary card spanned both columns. Shared presentation logic now makes an unpaired card span its interrupted grid row, preserves pairs of image cards and keeps portfolio text destinations full-width. Reading order, IDs and legacy rendering are preserved. Two regression tests first failed against the previous implementation and passed after the correction.
2. Table's short menu prices were shrinking to one-character lines. Menu price flex shrinking is now disabled while the existing 30% maximum and long-value wrapping remain.
3. Corner's priced creator item touched the rounded card edges. Shared hospitality menu rows now have 12px horizontal inset.

The updated Frame captures and refreshed Table/Corner finished, minimum and creator captures were inspected. Table's `$18` and `$8` prices are intact, and Corner's priced row has visible inset. No additional correction was identified in the 54-state review.

After the grid correction, the full suite passed 413/413 tests. After the hospitality CSS correction, 15 focused presentation/safety tests, full typecheck and full lint passed. CSS layout acceptance comes from the refreshed actual captures, rather than tests that merely assert CSS text.

## Additional responsive samples

The reviewer inspected `{template}-320.jpg` and `{template}-1440.jpg` for Persona, Frame, Sound, Table, Gather, Press, Market and Resume, covering all eight presentation families. Corner's refreshed narrow sample was also inspected.

Desktop samples retain a centered, readable content column, natural image proportions and clear hierarchy. Narrow samples show readable long headings and copy, image cards adapt to one column, and newsletter controls stack.

The first narrow captures had a capture-service defect: the native screenshot omitted the Windows scrollbar while temporarily expanding layout, cropping the right edge. The root agent verified the DOM geometry and recaptured all 18 narrow pages with a temporary QA-only stable scrollbar gutter. The saved images are approximately 304px wide because the requested 320px browser viewport includes its native scrollbar. Application CSS did not change for this workaround, and the development harness was removed before production build. The reviewer re-inspected the refreshed Persona, Frame, Sound, Table, Gather, Press, Market and Resume narrow captures: right card borders, inset and arrows are intact. These eight-family narrow samples are accepted. Full-collection geometry evidence is recorded separately in `screenshots/premium-visual/narrow-checks.json`.

## Limits

- This reviewer inspected saved renders; root verification covers keyboard behavior, intermediate viewport widths, Studio interactions, loading/errors and reduced motion separately.
- No physical iOS/Android device, screen reader, browser zoom or human first-run study was performed by this reviewer.
- Visual contrast was assessed for legibility here; the automated palette checks provide separate numeric contrast evidence.
- Preview forms and media are intentionally inactive and labeled in these example captures. This review does not validate live external media providers.
- Generated images and illustrative identities belong to demonstrations. Starter isolation and publication privacy are verified by functional tests, not inferred from screenshots.

## Final built landing preview

The reviewer inspected `final-landing-desktop.jpg`, `final-landing-768.jpg` and `final-landing-1024.jpg` from the final production preview after the hero spacing correction. All three retain clear separation between the complete headline, explanation/actions and three actual creator-page previews. The tilted Frame preview no longer crowds the headline; navigation, primary action and supporting caption remain readable and contained. These three built landing captures are accepted. Interactive Studio-demo selection, gallery loading and keyboard focus restoration were checked separately by the root agent; they are not inferred from these still images.
