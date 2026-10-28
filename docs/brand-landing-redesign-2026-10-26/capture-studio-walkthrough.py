import argparse
import os
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright


ROOT = Path("docs/brand-landing-redesign-2026-10-26")
CAPTURE_DIR = ROOT / "studio-captures"
WEBP_DIR = Path("public/showcase/premium")
BIO = "Photographer and writer collecting quiet moments, color, and the places in between."
AVATAR = "/showcase/original-v2/persona-portrait-v2-480.webp"
LINKS = {
    "your-latest-project": "https://example.com/portfolio",
    "your-recommendations": "https://example.com/field-notes",
    "your-community": "https://example.com/places",
}


def wait_for_capture_ready(page):
    page.evaluate("() => window.scrollTo(0, 0)")
    page.evaluate("() => document.fonts.ready")
    page.wait_for_function(
        "() => [...document.images].filter(image => image.getBoundingClientRect().height > 0)"
        ".every(image => image.complete && image.naturalWidth > 0)",
        timeout=30000,
    )
    page.mouse.move(1438, 998)
    page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")


def capture_state(page, name):
    wait_for_capture_ready(page)
    png_path = CAPTURE_DIR / f"studio-{name}.png"
    webp_path = WEBP_DIR / f"studio-{name}.webp"
    temp_webp_path = webp_path.with_name(f"{webp_path.stem}.tmp.webp")
    page.screenshot(path=str(png_path), full_page=False, animations="disabled")
    with Image.open(png_path) as image:
        if image.size != (1440, 1000):
            raise RuntimeError(f"Unexpected screenshot dimensions for {name}: {image.size}")
        image.save(temp_webp_path, "WEBP", quality=94, method=6)
    os.replace(temp_webp_path, webp_path)


def create_private_creator(page, base_url, handle):
    page.goto(f"{base_url}/studio?purpose=persona&new=1", wait_until="domcontentloaded", timeout=120000)
    page.get_by_role("button", name="Persona").click()
    page.get_by_role("button", name="Make it yours", exact=True).click()
    page.get_by_label("Display name", exact=True).fill("Asha Nair")
    page.get_by_label("Handle", exact=False).fill(handle)
    page.locator("details.studio-setup-optional > summary").click()
    page.locator("textarea").first.fill(BIO)
    page.locator("details.studio-setup-optional details > summary").click()
    page.locator("#studio-field-profile-photo-url").fill(AVATAR)
    page.wait_for_function("() => [...document.querySelectorAll('.studio-image-thumb img')].some(image => image.currentSrc.endsWith('/persona-portrait-v2-480.webp') && image.complete && image.naturalWidth > 0)")
    page.get_by_role("button", name="Continue to essentials", exact=True).click()
    for field, url in LINKS.items():
        page.locator(f"#studio-field-{field}").fill(url)
    with page.expect_response(lambda response: f"/api/profiles?handle={handle}" in response.url) as response:
        page.get_by_role("button", name="Save draft & open Studio", exact=True).click()
    if response.value.status != 200:
        raise RuntimeError(f"Private draft save failed with HTTP {response.value.status}")
    page.wait_for_load_state("networkidle")
    page.locator(".studio-shell").wait_for()
    portrait = page.locator('.studio-preview-viewport img[alt="Asha Nair"]')
    if portrait.count() != 1:
        raise RuntimeError("The saved private draft does not render Asha's portrait in the page preview")
    if not portrait.evaluate("image => image.currentSrc.endsWith('/persona-portrait-v2-480.webp') && image.complete && image.naturalWidth > 0"):
        raise RuntimeError("The saved private draft portrait did not finish loading in Studio")
    if page.get_by_role("button", name="Publish", exact=True).count() != 1:
        raise RuntimeError("Studio shell did not open; no captures written")
    public_page = page.request.get(f"{base_url}/{handle}")
    if public_page.status != 404 or "Asha Nair" in public_page.text():
        raise RuntimeError("The illustrative draft is public; refusing to capture it")


def main():
    parser = argparse.ArgumentParser(description="Capture three real private Studio walkthrough states.")
    parser.add_argument("--base-url", default="http://localhost:3101")
    parser.add_argument("--handle", default="asha-nair")
    args = parser.parse_args()
    base_url = args.base_url.rstrip("/")
    CAPTURE_DIR.mkdir(parents=True, exist_ok=True)
    WEBP_DIR.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1440, "height": 1000}, device_scale_factor=1)
        page.set_default_timeout(30000)
        page_errors = []
        page.on("pageerror", lambda error: page_errors.append(str(error)))
        try:
            create_private_creator(page, base_url, args.handle)
            page.add_style_tag(content="nextjs-portal { display:none !important; }")

            page.get_by_role("button", name="Appearance", exact=True).click()
            page.get_by_role("button", name="Templates", exact=True).click()
            capture_state(page, "choose")

            page.get_by_role("button", name="Content", exact=True).click()
            page.get_by_role("heading", name="Content editor", exact=True).wait_for()
            capture_state(page, "personalize")

            page.get_by_role("button", name="Test links", exact=True).click()
            capture_state(page, "preview")

            if page_errors:
                raise RuntimeError(f"Studio raised page errors: {page_errors}")
            print(f"Captured private creator @{args.handle} without publishing.")
            for name in ("choose", "personalize", "preview"):
                png = CAPTURE_DIR / f"studio-{name}.png"
                webp = WEBP_DIR / f"studio-{name}.webp"
                with Image.open(png) as image:
                    print(f"{name}: {image.width}x{image.height} PNG {png.stat().st_size} bytes; WebP {webp.stat().st_size} bytes")
        finally:
            browser.close()


if __name__ == "__main__":
    main()
