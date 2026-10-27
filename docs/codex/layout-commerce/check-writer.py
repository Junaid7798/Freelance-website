import json
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
BASE = "http://localhost:3102"
PROFILE = json.loads((ROOT / "writer-fixture.json").read_text(encoding="utf-8"))
MESSAGE = "Flought Studio was updated. Reload this page to keep your changes safe."
REPORT = []

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(headless=True)
    for width in [320, 375, 430, 768, 1024, 1440]:
        context = browser.new_context(viewport={"width": width, "height": 900}, reduced_motion="reduce")
        page = context.new_page()
        errors = []
        saves = []
        page.on("pageerror", lambda error: errors.append(str(error)))

        def profile_api(route):
            request = route.request
            if request.method == "POST":
                saves.append(request.post_data_json)
                assert request.headers.get("x-flought-writer") == "1"
                route.fulfill(status=426, json={"code": "studio_reload_required", "message": MESSAGE, "error": MESSAGE})
            elif "check=" in request.url:
                route.fulfill(json={"available": True})
            else:
                route.fulfill(json={"profile": PROFILE, "revision": 1, "published": False,
                                   "isPublishedVersion": False, "canEdit": True, "recoveryScope": "legacy"})

        page.route("**/api/profiles*", profile_api)
        page.goto(BASE + "/studio?handle=writer-check")
        page.wait_for_load_state("networkidle")
        save = page.get_by_role("button", name="Save draft", exact=True)
        save.wait_for(state="visible")
        save.click()
        reload = page.get_by_role("button", name="Reload page", exact=True)
        reload.wait_for(state="visible")
        reload.focus()
        assert reload.evaluate("node => node === document.activeElement")
        bounds = reload.bounding_box()
        assert bounds and bounds["height"] >= 44 and bounds["width"] >= 44, bounds
        assert save.is_disabled()
        assert page.get_by_role("button", name="Publish", exact=True).is_disabled()
        assert len(saves) == 1
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
        assert page.evaluate("localStorage.getItem('flought_studio_draft:writer-check')")
        if width in [320, 375, 1440]:
            page.screenshot(path=str(ROOT / f"writer-reload-{width}.png"), full_page=True)
        assert not errors, errors
        REPORT.append({"width": width, "saveRequests": len(saves), "reloadTarget": bounds,
                       "noOverflow": True, "keyboardFocus": True, "recoveryRetained": True,
                       "pageErrors": errors, "apiMode": "mocked 426, real production-rendered Studio"})
        context.close()
    browser.close()

(ROOT / "writer-browser-report.json").write_text(json.dumps(REPORT, indent=2) + "\n", encoding="utf-8")
print(json.dumps({"passedWidths": [entry["width"] for entry in REPORT]}))
