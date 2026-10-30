import json
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(headless=True)
    page = browser.new_page()
    page.goto('http://localhost:3100/', wait_until='networkidle')
    page.evaluate('() => document.fonts.ready')
    fonts = page.evaluate('''() => performance.getEntriesByType('resource')
      .filter(entry => entry.name.includes('.woff2'))
      .map(entry => ({url:new URL(entry.name).pathname, transferBytes:entry.transferSize,
        encodedBodyBytes:entry.encodedBodySize, decodedBodyBytes:entry.decodedBodySize}))''')
    report = {'fonts': fonts, 'transferBytes': sum(font['transferBytes'] for font in fonts),
      'encodedBodyBytes': sum(font['encodedBodyBytes'] for font in fonts),
      'note': 'One fresh Chromium-context homepage visit at localhost; observed browser transfer including headers, not the full CSS asset inventory or field data.'}
    Path('docs/visual-systems-2026-10-25/font-transfer.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
    print(json.dumps(report))
    browser.close()
