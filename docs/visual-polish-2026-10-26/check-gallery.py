import argparse
import json
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from playwright.sync_api import sync_playwright, expect


ROOT = Path(__file__).parent


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--base-url', default='http://localhost:3101')
    base = parser.parse_args().base_url.rstrip('/')
    report = {'checks': [], 'pageErrors': []}
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        page = browser.new_page(viewport={'width': 375, 'height': 900}, reduced_motion='reduce')
        page.on('pageerror', lambda error: report['pageErrors'].append(str(error)))
        try:
            page.goto(base + '/?design=lens%3Av1&purpose=resume&layout=grid#templates', wait_until='networkidle')
            dialog = page.locator('dialog[open]')
            expect(dialog).to_be_visible()
            expect(dialog.locator('select')).to_have_value('resume')
            expect(dialog.locator('input[value="grid"]')).to_be_checked()
            expect(dialog.locator('[data-visual-design="lens:v1"]')).to_have_count(1)
            href = dialog.get_by_role('link', name='Set up your page').get_attribute('href')
            query = parse_qs(urlparse(href).query)
            assert query == {'design': ['lens:v1'], 'purpose': ['resume'], 'layout': ['grid'], 'new': ['1']}, query
            region = dialog.get_by_role('region', name='Illustrative visual system preview')
            if region.count() == 0:
                region = dialog.locator('.visual-design-preview')
            assert region.get_attribute('role') == 'region' and int(region.get_attribute('tabindex')) >= 0
            dialog.locator('select').select_option('index')
            dialog.locator('input[value="stack"]').check()
            assert 'purpose=index' in page.url and 'layout=stack' in page.url
            for width in (375, 1440):
                page.set_viewport_size({'width': width, 'height': 900})
                page.evaluate('() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
                page.add_style_tag(content='nextjs-portal {display:none}')
                close = dialog.get_by_role('button', name='Close style setup', exact=True).bounding_box()
                assert close['width'] >= 44 and close['height'] >= 44, close
                dialog.screenshot(path=str(ROOT / 'captures' / f'gallery-dialog-{width}.jpg'))
            page.keyboard.press('Escape')
            expect(page.locator('dialog[open]')).to_have_count(0)
            report['checks'].append('shared style/purpose/layout restored, native full preview and setup handoff')
            page.goto(base + '/#templates', wait_until='networkidle')
            opener = page.get_by_role('button', name='Preview Signal style', exact=True)
            opener.click()
            expect(page.locator('dialog[open]')).to_be_visible()
            assert 'design=signal%3Av1' in page.url and 'purpose=canvas' in page.url
            page.keyboard.press('Escape')
            expect(opener).to_be_focused()
            report['checks'].append('selection URL updates immediately; Escape restores clicked opener focus')
            for width in (320, 375, 430, 768, 1024, 1440):
                page.set_viewport_size({'width': width, 'height': 900})
                page.evaluate('() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
                metrics = page.evaluate('''() => ({width:innerWidth,scroll:document.documentElement.scrollWidth,
                  outside:Array.from(document.querySelectorAll('body *')).filter(node => {
                    const box=node.getBoundingClientRect();return box.width && box.right>innerWidth+1;
                  }).slice(0,12).map(node => ({tag:node.tagName,cls:String(node.className),right:node.getBoundingClientRect().right}))})''')
                assert metrics['scroll'] <= metrics['width'], metrics
                if width in (375, 1440):
                    page.locator('#templates').screenshot(path=str(ROOT / 'captures' / f'gallery-{width}.jpg'))
            page.get_by_role('button', name='Explore original templates', exact=True).click()
            original = page.locator('#original-template-browser')
            expect(original.locator('article.template-card')).to_have_count(8)
            page.get_by_role('button', name='Browse all 18 templates', exact=True).click()
            expect(original.locator('article.template-card')).to_have_count(18)
            assert page.locator('#examples').count() == 1
            search = original.locator('input[type="search"]')
            search.fill('zz-no-template-matches-zz')
            expect(original.get_by_text('A different combination?', exact=True)).to_be_visible()
            original.get_by_role('button', name='Clear filters', exact=True).first.click()
            expect(original.locator('article.template-card')).to_have_count(18)
            original.locator('.template-thumbnail').first.click()
            expect(page.locator('dialog[open]')).to_be_visible()
            assert 'template=' in page.url
            assert not any(key in page.url for key in ('design=', 'purpose=', 'layout='))
            page.keyboard.press('Escape')
            page.goto(base + '/?template=index#templates', wait_until='networkidle')
            selected = page.locator('#original-template-browser article[data-selected="true"]')
            expect(selected).to_have_count(1)
            expect(selected.locator('h3')).to_have_text('Index')
            report['checks'].append('Original eight/all18, filters, legacy deep link, unique anchor and exclusive selection')
            report['checks'].append('six viewport widths without overflow; reduced-motion preference active')
            assert page.evaluate('matchMedia("(prefers-reduced-motion: reduce)").matches')
        finally:
            browser.close()
            (ROOT / 'gallery-browser-checks.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
    assert not report['pageErrors'], report['pageErrors']
    print(json.dumps(report))


if __name__ == '__main__':
    main()
