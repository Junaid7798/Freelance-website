import argparse
import json
from pathlib import Path
from urllib.parse import urlencode

from playwright.sync_api import sync_playwright


DESIGNS = {
    "signal:v1": ("grid", "stack"),
    "relief:v1": ("stack", "directory"),
    "mallow:v1": ("grid", "stack"),
    "lens:v1": ("stack", "grid"),
}
VIEWPORTS = {320: 667, 375: 812, 430: 932, 768: 1024, 1024: 900, 1440: 1000}
PRIMARY_WIDTHS = (375, 1440)
PRIMARY_STATES = ("finished", "minimum", "creator", "stress")


def scenarios():
    for design, layouts in DESIGNS.items():
        for layout in layouts:
            for state in PRIMARY_STATES:
                for width in PRIMARY_WIDTHS:
                    yield design, layout, state, width
        for layout in layouts:
            for width in (320, 430, 768, 1024):
                yield design, layout, "finished", width
        for state in ("no-images", "broken", "reduced"):
            for width in PRIMARY_WIDTHS:
                yield design, layouts[0], state, width


def inspect_page(page):
    return page.evaluate("""() => ({
        width: innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        height: document.documentElement.scrollHeight,
        revision: document.querySelector('[data-visual-design]')?.getAttribute('data-visual-design'),
        layout: document.querySelector('[data-visual-design]')?.getAttribute('data-content-layout'),
        blocks: Array.from(document.querySelectorAll('[data-block-id]')).map(element => element.getAttribute('data-block-id')),
        failedImages: Array.from(document.images).filter(image => image.complete && !image.naturalWidth).map(image => image.currentSrc),
        text: document.querySelector('main')?.textContent?.slice(0, 160)
    })""")


def capture(page, base_url, output, scenario):
    design, layout, state, width = scenario
    page.set_viewport_size({"width": width, "height": VIEWPORTS[width]})
    query = urlencode({"design": design, "layout": layout, "state": state, "mode": "public"})
    page.goto(f"{base_url}/studio/visual-system-check?{query}", wait_until="networkidle")
    page.mouse.move(1, 1)
    page.locator("[data-visual-design]").wait_for(state="visible")
    if state == 'reduced':
        page.wait_for_load_state('networkidle')
    else:
        page.get_by_role('button', name='Reduce visual effects', exact=True).click()
        page.locator('[data-reduce-effects]').wait_for()
        page.get_by_role('button', name='Standard effects', exact=True).click()
        page.wait_for_function("() => !document.querySelector('[data-reduce-effects]')")
    page.evaluate("() => document.fonts.ready")
    page.wait_for_function("() => Array.from(document.images).every(image => image.complete)")
    page.evaluate("() => Promise.all(Array.from(document.images).map(image => image.decode().catch(() => undefined)))")
    if state == 'broken':
        page.wait_for_function("() => Array.from(document.images).every(image => !image.currentSrc.includes('/api/assets/'))")
    page.evaluate('window.scrollTo(0,0)')
    page.wait_for_timeout(230)
    page.add_style_tag(content="nextjs-portal { display: none; }")
    filename = f"{design.replace(':', '-')}-{layout}-{state}-{width}.jpg"
    page.screenshot(path=str(output / filename), full_page=True, type="jpeg", quality=88)
    result = {"design": design, "requestedLayout": layout, "state": state, "capture": filename, **inspect_page(page)}
    if result["scrollWidth"] > width:
        raise AssertionError(f"Horizontal overflow in {filename}: {result['scrollWidth']}")
    if result["revision"] != design or result["layout"] != layout:
        raise AssertionError(f"Unexpected resolved appearance in {filename}")
    if result["failedImages"] and state != "broken":
        raise AssertionError(f"Failed image in {filename}: {result['failedImages']}")
    return result


def main():
    parser = argparse.ArgumentParser(description="Capture actual pilot renders using installed Playwright; no live services.")
    parser.add_argument("--base-url", default="http://localhost:3101")
    parser.add_argument("--output", default="docs/visual-polish-2026-10-26/captures")
    parser.add_argument("--design", choices=tuple(DESIGNS))
    args = parser.parse_args()
    output = Path(args.output)
    output.mkdir(parents=True, exist_ok=True)
    selected = [scenario for scenario in scenarios() if not args.design or scenario[0] == args.design]
    results = []
    errors = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        page = browser.new_page(device_scale_factor=1)
        page.on("pageerror", lambda error: errors.append(str(error)))
        try:
            for scenario in selected:
                result = capture(page, args.base_url.rstrip("/"), output, scenario)
                results.append(result)
                (output / f"results-{args.design or 'all'}.json".replace(":", "-")).write_text(json.dumps(results, indent=2), encoding="utf-8")
                print(f"Captured {len(results)}/{len(selected)} {result['capture']}", flush=True)
        finally:
            browser.close()
    if errors:
        raise AssertionError(f"Browser page errors: {errors}")
    print(json.dumps({"captures": len(results), "pageErrors": errors}))


if __name__ == "__main__":
    main()
