"""Capture actual-render gallery thumbnails from the dev-only visual-check harness.

usage: python capture-thumbnails-stage4.py <outDir> canvas,learn,...
The harness (docs/.../visual-check-page-stage3.tsx.txt, restored to src/app/studio/visual-check/page.tsx) renders
buildTemplatePreview(id) through the same engine as the gallery preview and the published page. Each PNG is the
top 390x650 CSS pixels of the finished state at 2x. produce-stage4-thumbnails.mjs then encodes the WebP files.
"""
import os, sys
from playwright.sync_api import sync_playwright

out = sys.argv[1]
ids = sys.argv[2].split(',')
os.makedirs(out, exist_ok=True)
with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", args=["--hide-scrollbars"])
    for id_ in ids:
        ctx = browser.new_context(viewport={"width": 390, "height": 650}, device_scale_factor=2)
        page = ctx.new_page()
        page.goto(f"http://localhost:3099/studio/visual-check?template={id_}&state=finished", wait_until="networkidle")
        page.evaluate("document.fonts.ready")
        page.evaluate("async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=300){scrollTo(0,y);await new Promise(r=>setTimeout(r,100))}scrollTo(0,0)}")
        page.wait_for_timeout(600)
        page.screenshot(path=os.path.join(out, f"{id_}.png"), full_page=True, clip={"x": 0, "y": 0, "width": 390, "height": 650})
        ctx.close()
        print("captured", id_)
    browser.close()
