# Shelf and Ledger thumbnail capture

The gallery thumbnails are screenshots of the original template renderer, not hand-built mockups.

- Opened `/?template=shelf` and `/?template=ledger` on the local Next.js preview server.
- Opened each template's Original Templates gallery dialog, which renders `buildTemplatePreview` through `ArchetypeView` in `GalleryPreview`.
- Waited for the preview text, web fonts and images to finish loading, then captured the renderer at 390×650 CSS pixels and 1× device scale. The dialog chrome was hidden and the preview canvas sized to the thumbnail viewport; template content and renderer styles were left intact.
- Converted the PNG captures to WebP at quality 90 with Sharp. The source captures are [shelf-actual.png](captures/shelf-actual.png) and [ledger-actual.png](captures/ledger-actual.png).

The two dialogs were checked at 320, 375, 430, 768, 1024 and 1440px. Neither preview nor the document overflowed at those widths. At 320px, Escape closed the dialog and restored focus to the opener.
