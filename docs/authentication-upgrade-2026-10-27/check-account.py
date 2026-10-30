"""Mocked browser QA for the account experience; never contacts an auth provider."""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, quote, urlsplit

from playwright.sync_api import BrowserContext, Page, Route, sync_playwright

BASE = "http://localhost:3100"
OUT = Path(__file__).parent / "account-captures"
EMAIL = "a.long.creator.address+account-preview@example.test"
USER: dict[str, Any] | None = None
FAIL_SIGNUP = True
CALLS: list[dict[str, Any]] = []

def fixture(route: Route) -> None:
    global USER
    request = route.request
    path = request.url.removeprefix(BASE)
    body = request.post_data_json if request.post_data else {}
    CALLS.append({"path": path, "method": request.method, "body": body})
    status, response = 200, {"success": True}
    if path == "/api/account":
        response = {"enabled": True, "signupEnabled": True, "googleEnabled": True, "user": USER}
    elif path == "/api/account/claim":
        response = {"profiles": [], "assetCount": 0, "alreadyClaimed": False}
    elif path == "/api/auth/sign-in":
        USER = None
    elif path == "/api/auth/sign-up":
        status = 503 if FAIL_SIGNUP else 202
        response = {"success": not FAIL_SIGNUP, "message": "Check your email for the next step."}
        if FAIL_SIGNUP:
            response["error"] = "We could not send the confirmation email. Please retry."
    elif path in ("/api/auth/resend", "/api/auth/reset"):
        status, response = (202, {"success": True, "message": "Check your email for the next step."}) if path.endswith("resend") else (200, {"success": True, "message": "If that email has an account, a reset link is on its way."})
    elif path == "/api/auth/reset/status":
        response = {"enabled": True, "ready": True, "email": EMAIL}
    elif path == "/api/auth/reset/confirm":
        response = {"success": True}
    elif path == "/api/auth/password/change":
        response = {"success": True}
    elif path == "/api/auth/sign-out":
        USER = None
    elif path == "/api/auth/confirm-email":
        response = {"success": True, "next": "/account/reset" if body.get("type") == "recovery" else "/account"}
    route.fulfill(status=status, content_type="application/json", body=json.dumps(response))

def install_mocks(context: BrowserContext) -> None:
    context.route("**/api/**", fixture)

def goto_account(page: Page, next_path: str = "/studio?template=persona&new=1") -> None:
    page.goto(f"{BASE}/account?next={quote(next_path, safe='')}", wait_until="networkidle")
    page.locator(".account-access h1, .account-settings h1").first.wait_for()

def check_viewports(page: Page) -> list[str]:
    issues: list[str] = []
    for width in (320, 375, 430, 768, 1024, 1440):
        page.set_viewport_size({"width": width, "height": 900})
        page.wait_for_timeout(150)
        overflow = page.evaluate("document.documentElement.scrollWidth > innerWidth")
        if overflow:
            issues.append(f"horizontal overflow at {width}px")
        too_small = page.locator("button:visible, input:visible, a.account-google:visible").evaluate_all(
            "els => els.filter(el => { const r=el.getBoundingClientRect(); return r.width < 44 || r.height < 44 }).map(el => el.innerText || el.id || el.getAttribute('aria-label'))"
        )
        if too_small:
            issues.append(f"targets under 44px at {width}px: {too_small[:4]}")
    return issues

def sign_up_checks(page: Page) -> None:
    page.get_by_role("button", name="Create an account").click()
    page.get_by_label("Email").fill(EMAIL)
    page.get_by_label("Password", exact=True).fill("mock-password-123")
    page.get_by_role("button", name="Show password").click()
    assert page.get_by_label("Password", exact=True).get_attribute("type") == "text"
    page.get_by_role("button", name="Hide password").click()
    page.get_by_role("button", name="Create account").click()
    page.get_by_role("alert").wait_for()
    page.get_by_label("Password", exact=True).fill("mock-password-123")
    global FAIL_SIGNUP
    FAIL_SIGNUP = False
    page.get_by_role("button", name="Create account").click()
    page.get_by_role("heading", name="Check your email").wait_for()
    signup = next(call for call in reversed(CALLS) if call["path"] == "/api/auth/sign-up")
    assert parse_qs(urlsplit(signup["body"]["next"]).query) == {"new": ["1"], "template": ["persona"]}
    assert page.locator("#account-password").count() == 0
    page.get_by_role("button", name="Resend email").click()
    assert any(call["path"] == "/api/auth/resend" for call in CALLS)
def confirmation_check(page: Page) -> None:
    start = len(CALLS)
    page.goto(f"{BASE}/account/confirm?token_hash=synthetic-token&type=signup&next=%2Fstudio%3Ftemplate%3Dpersona%26new%3D1", wait_until="networkidle")
    page.get_by_role("button", name="Confirm email").wait_for()
    assert not any(call["path"] == "/api/auth/confirm-email" for call in CALLS[start:])
    page.get_by_role("button", name="Confirm email").click()
    confirmed = next(call for call in CALLS[start:] if call["path"] == "/api/auth/confirm-email")
    assert confirmed["method"] == "POST" and parse_qs(urlsplit(confirmed["body"]["next"]).query) == {"new": ["1"], "template": ["persona"]}
    page.wait_for_url("**/account", timeout=8000)

def legacy_check(page: Page) -> None:
    global USER
    USER = {"id": "synthetic-legacy", "email": EMAIL, "confirmed": False, "accessAllowed": True, "needsReverification": True}
    goto_account(page)
    page.get_by_role("button", name="Secure this account").click()
    email = page.get_by_label("Email")
    assert email.input_value() == EMAIL and email.get_attribute("readonly") is not None
    page.get_by_role("button", name="Email secure-account link").click()
    call = next(call for call in reversed(CALLS) if call["path"] == "/api/auth/reset")
    assert call["body"].get("secureAccount") is True
    assert "Your pages and current subscription stay available." in page.locator(".account-hint").all_text_contents()[0]

def settings_checks(page: Page) -> None:
    global USER
    USER = {"id": "synthetic-user", "email": EMAIL, "confirmed": True, "accessAllowed": True, "needsReverification": False}
    goto_account(page)
    page.get_by_role("heading", name="Change password").wait_for()
    page.locator("#current-password").fill("mock-password-old")
    page.locator("#new-password").fill("mock-password-new")
    page.locator("#confirm-password").fill("mock-password-new")
    page.get_by_role("button", name="Update password").click()
    assert any(call["path"] == "/api/auth/password/change" for call in CALLS)
    page.get_by_role("button", name="Sign out on this device").click()
    assert next(call for call in reversed(CALLS) if call["path"] == "/api/auth/sign-out")["body"]["scope"] == "local"
    USER = {"id": "synthetic-user", "email": EMAIL, "confirmed": True, "accessAllowed": True, "needsReverification": False}
    goto_account(page)
    page.get_by_role("button", name="Sign out on all devices").click()
    assert next(call for call in reversed(CALLS) if call["path"] == "/api/auth/sign-out")["body"]["scope"] == "global"

def capture(page: Page) -> None:
    OUT.mkdir(exist_ok=True)
    for width in (375, 1440):
        page.set_viewport_size({"width": width, "height": 980})
        page.goto(f"{BASE}/account?next=%2Fstudio%3Ftemplate%3Dpersona%26new%3D1", wait_until="networkidle")
        page.get_by_role("heading", name="Welcome back").wait_for()
        page.screenshot(path=str(OUT / f"account-{width}-viewport.png"), full_page=False)
        page.screenshot(path=str(OUT / f"account-{width}-full.png"), full_page=True)
def capture_sqlite_offstate(browser: Any) -> str:
    context = browser.new_context(viewport={"width": 1440, "height": 980})
    context.route("**/api/auth/**", lambda route: route.fulfill(status=503, content_type="application/json", body='{"error":"Mocked local auth endpoint"}'))
    context.route("**/api/account/claim", lambda route: route.fulfill(status=200, content_type="application/json", body='{"profiles":[],"assetCount":0,"alreadyClaimed":false}'))
    page = context.new_page()
    page.goto(f"{BASE}/account", wait_until="networkidle")
    page.wait_for_timeout(300)
    text = page.locator("main").inner_text()
    page.screenshot(path=str(OUT / "account-sqlite-offstate.png"), full_page=True)
    context.close()
    return text

def main() -> None:
    global USER
    OUT.mkdir(exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        context = browser.new_context(reduced_motion="reduce")
        install_mocks(context)
        page = context.new_page()
        page.set_default_timeout(8000)
        goto_account(page)
        assert page.locator(".account-google img").evaluate("img => img.complete && img.naturalWidth > 0"), "Google G did not load"
        headline_font = page.locator(".account-access h1").evaluate("el => getComputedStyle(el).fontFamily")
        assert "instrument" in headline_font.lower(), f"Account serif did not load: {headline_font}"
        assert page.locator("#account-email").evaluate("el => getComputedStyle(el).fontSize") == "16px"
        motion = page.locator(".account-primary").evaluate("el => getComputedStyle(el).transitionDuration")
        assert all(float(value.strip().removesuffix("s")) <= 0.001 for value in motion.split(",")), f"Reduced motion active with durations {motion}"
        assert page.get_by_role("link", name="Continue with Google").get_attribute("href").startswith("/api/auth/google?next=")
        page.get_by_label("Email").fill(EMAIL)
        page.get_by_label("Password", exact=True).fill("mock-password-123")
        page.get_by_role("button", name="Sign in").click()
        page.get_by_role("heading", name="Check your email").wait_for()
        signin = next(call for call in CALLS if call["path"] == "/api/auth/sign-in")
        assert urlsplit(signin["body"]["next"]).path == "/studio" and parse_qs(urlsplit(signin["body"]["next"]).query) == {"new": ["1"], "template": ["persona"]}
        page.get_by_role("button", name="Back to sign in").click()
        issues = check_viewports(page)
        sign_up_checks(page)
        page.get_by_role("button", name="Back to sign in").click()
        page.get_by_role("button", name="Forgot password?").click()
        page.get_by_label("Email").fill(EMAIL)
        page.get_by_role("button", name="Send reset link").click()
        assert any(call["path"] == "/api/auth/reset" and call["body"].get("secureAccount") is None for call in CALLS)
        confirmation_check(page)
        page.goto(f"{BASE}/account/reset", wait_until="networkidle")
        page.get_by_role("heading", name="Choose a new password").wait_for()
        page.locator("#reset-password").fill("mock-password-234")
        page.locator("#reset-confirm").fill("mock-password-234")
        page.get_by_role("button", name="Save new password").click()
        assert any(call["path"] == "/api/auth/reset/confirm" for call in CALLS)
        page.wait_for_url("**/account", timeout=8000)
        legacy_check(page)
        settings_checks(page)
        capture(page)
        page.keyboard.press("Tab")
        assert page.evaluate("document.activeElement !== document.body")
        offstate_text = capture_sqlite_offstate(browser)
        report = {"result": "mocked UI checks complete", "issues": issues, "authCalls": CALLS, "providerContacted": False}
        report["sqliteOffstate"] = offstate_text[:500]
        (OUT / "report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
        print(json.dumps({"issues": issues, "captures": 5, "apiCalls": len(CALLS), "sqliteOffstate": offstate_text[:180], "providerContacted": False}, indent=2))
        assert not issues, "; ".join(issues)
        browser.close()
if __name__ == "__main__":
    main()
