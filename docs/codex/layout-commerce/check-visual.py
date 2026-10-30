import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
WIDTHS = (320, 375, 430, 768, 1024, 1440)
OUTPUT = ROOT / 'visual-review'
OUTPUT.mkdir(exist_ok=True)
fixtures = json.loads((ROOT / 'visual-fixtures.json').read_text())
BASE = os.environ.get('FLOUGHT_QA_BASE_URL', 'http://localhost:3103')
report = []

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page()
    page.route('**/api/track', lambda route: route.fulfill(status=204))
    page.route('**/api/vitals', lambda route: route.fulfill(status=202))
    for fixture in fixtures:
        for width in WIDTHS:
            page.set_viewport_size({'width': width, 'height': 900})
            response = page.goto(BASE + '/' + fixture['handle'])
            page.wait_for_load_state('networkidle')
            page.evaluate('''async () => {
                document.querySelectorAll('img').forEach(i => i.loading = 'eager');
                await document.fonts.ready;
                await Promise.all([...document.images].map(i => i.complete ? null : new Promise(r => { i.onload = r; i.onerror = r; })));
                await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
            }''')
            result = page.evaluate('''() => ({
                overflow: document.documentElement.scrollWidth > innerWidth,
                products: document.querySelectorAll('[data-product="true"]').length,
                disclosure: document.querySelectorAll('[data-product-disclosure="true"]').length,
                invalidTargets: [...document.querySelectorAll('.product-gallery-choice')].filter(e => { const r=e.getBoundingClientRect(); return r.width < 43.9 || r.height < 43.9; }).length,
                invalidCarousels: [...document.querySelectorAll('.custom-carousel-track')].filter(e => {
                    const columns=Number(getComputedStyle(e).getPropertyValue('--custom-columns'));
                    return e.children.length > columns && e.scrollWidth <= e.clientWidth;
                }).length,
                invisibleControls: [...document.querySelectorAll('.custom-carousel-controls button')].filter(e => getComputedStyle(e).color === getComputedStyle(e).backgroundColor).length,
                sections: [...document.querySelectorAll('.custom-section')].map(e => ({ surface:e.dataset.surface, columns:getComputedStyle(e).getPropertyValue('--custom-columns'), width:e.getBoundingClientRect().width })),
                colours: [...document.querySelectorAll('[data-surface="inverse"] [data-product]')].map(e => ({ text:getComputedStyle(e).color, background:getComputedStyle(e).backgroundColor }))
            })''')
            result.update(handle=fixture['handle'], width=width, status=response.status)
            report.append(result)
            if width in (375, 1440):
                page.screenshot(path=str(OUTPUT / f"{fixture['handle']}-{width}.png"), full_page=True)
    page.set_viewport_size({'width': 1440, 'height': 900})
    page.goto(BASE + '/commerce-visual-custom-light-finished')
    page.wait_for_load_state('networkidle')
    first = page.locator('.product-gallery-choice').first
    second = page.locator('.product-gallery-choice').nth(1)
    before = page.locator('.product-image').first.get_attribute('src')
    second.click()
    assert second.get_attribute('aria-pressed') == 'true'
    assert page.locator('.product-image').first.get_attribute('src') != before
    second.focus()
    assert second.evaluate('e => e === document.activeElement')
    browser.close()

(OUTPUT / 'report.json').write_text(json.dumps(report, indent=2))
issues = [r for r in report if r['overflow'] or r['invalidTargets'] or r['invalidCarousels'] or r['invisibleControls'] or r['status'] != 200]
print(json.dumps({'captures': len(report), 'issues': issues, 'gallerySelection': 'passed', 'tracking': 'mocked'}, indent=2))
if issues:
    raise SystemExit(1)
