# Studio walkthrough capture provenance

- Captured 2026-10-26 from the local isolated app at `http://localhost:3101`.
- Creator: illustrative private draft `Asha Nair` (`@asha-nair-portrait`). The portrait is the existing local generated asset `/showcase/original-v2/persona-portrait-v2-480.webp`; the bio and three `example.com` destinations were entered for this capture only.
- The browser script verified the portrait loaded in the Studio page preview, verified the public handle returned HTTP 404, and failed if browser page errors occurred. The creator was never published. No external service or network stock image was used.
- `studio-choose.png` shows Appearance → Templates; `studio-personalize.png` shows the Content editor; `studio-preview.png` shows Test links with the saved draft.
- Lossless source PNGs and matching WebP files are 1440 × 1000. WebP output uses Pillow, quality 94, method 6. Rerun with `python docs/brand-landing-redesign-2026-10-26/capture-studio-walkthrough.py --handle <available-handle>` while the isolated app is running.
- The captures show the current Open Portal ink arch and cobalt doorway mark with the outlined lower wordmark, matching `public/assets/brand/flought-lockup.svg`.
