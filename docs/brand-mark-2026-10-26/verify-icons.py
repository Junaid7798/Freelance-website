import json
from pathlib import Path
from urllib.parse import urljoin
from PIL import Image
from playwright.sync_api import sync_playwright

directory = Path('docs/brand-mark-2026-10-26')
base = 'http://localhost:3100'
report = {'icons': [], 'pageErrors': []}
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(headless=True)
    page = browser.new_page()
    page.on('pageerror', lambda error: report['pageErrors'].append(str(error)))
    page.goto(base, wait_until='networkidle')
    links = page.locator('link[rel="icon"],link[rel="apple-touch-icon"]').evaluate_all(
        '(nodes) => nodes.map(node => ({rel:node.rel,href:node.getAttribute("href"),sizes:node.sizes.value,type:node.type}))')
    assert any(link['href'] == '/flought-mark.svg?v=2' and link['sizes'] == 'any' for link in links), links
    assert any(link['href'] == '/assets/brand/flought-touch.png?v=2' and link['rel'] == 'apple-touch-icon' for link in links), links
    assert any(link['href'].startswith('/favicon.ico') for link in links), links
    for link in links:
        response = page.request.get(urljoin(base, link['href']))
        assert response.status == 200, link
        assert response.headers.get('content-type', '').startswith('image/'), response.headers
        report['icons'].append({**link, 'status': response.status, 'bytes': len(response.body())})
    browser.close()
ico = Image.open('src/app/favicon.ico')
sizes = sorted(ico.info['sizes'])
assert sizes == [(16, 16), (24, 24), (32, 32), (48, 48), (64, 64)], sizes
touch = Image.open('public/assets/brand/flought-touch.png')
assert touch.size == (180, 180) and touch.mode == 'RGB', (touch.size, touch.mode)
report.update({'icoSizes': sizes, 'touch': {'size': touch.size, 'mode': touch.mode}})
assert not report['pageErrors'], report['pageErrors']
(directory / 'browser-verification.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
print(json.dumps(report))
