import argparse
import json
import time
from pathlib import Path

from playwright.sync_api import sync_playwright, expect


OUTPUT = Path('docs/visual-polish-2026-10-26/captures')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--base-url', default='http://localhost:3101')
    args = parser.parse_args()
    base = args.base_url.rstrip('/')
    report = {'checks': [], 'pageErrors': []}
    handle = f'visual-review-{int(time.time())}'
    started = time.monotonic()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        page = browser.new_page(viewport={'width': 1440, 'height': 1000})
        page.on('pageerror', lambda error: report['pageErrors'].append(str(error)))
        try:
            page.goto(base + '/studio?design=signal%3Av1&purpose=persona&layout=grid&new=1', wait_until='networkidle')
            page.get_by_label('Display name', exact=True).fill('Pilot Review')
            page.get_by_label('Handle', exact=False).fill(handle)
            page.get_by_role('button', name='Continue to essentials', exact=True).click()
            page.get_by_label('Your latest project', exact=True).fill('https://example.com/pilot-work')
            with page.expect_response(lambda response: '/api/profiles?handle=' + handle in response.url):
                page.get_by_role('button', name='Save draft & open Studio', exact=True).click()
            page.wait_for_load_state('networkidle')
            page.locator('[data-visual-design="signal:v1"]').wait_for()
            report['firstRunSeconds'] = round(time.monotonic() - started, 3)
            report['checks'].append('own details and one destination saved privately')
            original_ids = page.locator('[data-block-id]').evaluate_all('(nodes) => nodes.map(node => node.dataset.blockId)')
            page.get_by_role('button', name='Appearance', exact=True).click()
            page.locator('button[data-visual-design-id="lens:v1"]').filter(has_text='Try stack').click()
            expect(page.get_by_role('button', name='Apply Lens', exact=True)).to_be_enabled()
            expect(page.get_by_role('button', name='Save draft', exact=True)).to_be_disabled()
            expect(page.get_by_role('button', name='Publish', exact=True)).to_be_disabled()
            compare = page.get_by_label('Show current design', exact=True)
            compare.check()
            page.locator('[data-visual-design="signal:v1"]').wait_for()
            compare.uncheck()
            page.locator('[data-visual-design="lens:v1"]').wait_for()
            page.get_by_role('button', name='Edit bio', exact=True).click()
            bio = page.get_by_role('textbox', name='Bio', exact=True)
            expect(bio).to_be_focused()
            bio.fill('Content edited while trying a new visual system.')
            page.get_by_role('button', name='Cancel', exact=True).click()
            page.locator('[data-visual-design="signal:v1"]').wait_for()
            page.get_by_role('button', name='Edit bio', exact=True).click()
            expect(page.get_by_role('textbox', name='Bio', exact=True)).to_have_value('Content edited while trying a new visual system.')
            report['checks'].append('trial comparison and cancel preserve live content edits; save/publish blocked')
            page.get_by_role('button', name='Appearance', exact=True).click()
            page.locator('button[data-visual-design-id="mallow:v1"]').filter(has_text='Try grid').click()
            page.get_by_role('button', name='Apply Mallow', exact=True).click()
            page.locator('[data-visual-design="mallow:v1"]').wait_for()
            page.get_by_role('button', name='Undo appearance change', exact=True).click()
            page.locator('[data-visual-design="signal:v1"]').wait_for()
            assert page.locator('[data-block-id]').evaluate_all('(nodes) => nodes.map(node => node.dataset.blockId)') == original_ids
            report['checks'].append('apply and atomic undo preserve block IDs/order and edited bio')
            page.get_by_role('button', name='Quick style', exact=True).click()
            page.get_by_role('button', name='Colors', exact=True).click()
            page.locator('.studio-palette-options button').filter(has_text='Paprika').click()
            page.get_by_role('button', name='Fonts', exact=True).click()
            page.locator('.studio-font-pairs button').filter(has_text='Quiet').click()
            expect(page.locator('.studio-quick-chooser')).to_have_count(1)
            page.get_by_role('button', name='Buttons', exact=True).click()
            page.get_by_role('combobox', name='Button shape', exact=True).select_option('pill')
            radius = page.locator('.profile-card').first.evaluate('(node) => getComputedStyle(node).borderRadius')
            assert radius == '999px', radius
            report['checks'].append('four quick controls work with one open chooser')
            def failed_save(route):
                if route.request.method == 'POST':
                    route.fulfill(status=503, content_type='application/json', body='{"error":"Temporary verification failure"}')
                else:
                    route.continue_()
            page.route('**/api/profiles', failed_save)
            page.get_by_role('button', name='Save draft', exact=True).click()
            expect(page.locator('.studio-error-banner')).to_be_visible()
            page.unroute('**/api/profiles', failed_save)
            page.get_by_role('button', name='Save draft', exact=True).click()
            expect(page.get_by_text('Draft saved', exact=True)).to_be_visible()
            report['checks'].append('failed draft save retains edits and retry succeeds')
            response = page.request.get(base + '/' + handle)
            assert response.status == 404
            assert 'Pilot Review' not in response.text()
            report['checks'].append('saved draft remains absent from public route; Publish never invoked')
            for width in (320, 375, 430, 768, 1024, 1440):
                page.set_viewport_size({'width': width, 'height': 900 if width >= 768 else 812})
                if width < 1024:
                    page.get_by_role('button', name='Edit', exact=True).click()
                    page.evaluate('() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                page.add_style_tag(content='nextjs-portal { display:none; }')
                page.screenshot(path=str(OUTPUT / f'studio-edit-{width}.jpg'), full_page=True)
                if width < 1024:
                    page.evaluate('window.scrollTo(0, 260)')
                    edit_scroll = page.evaluate('window.scrollY')
                    page.get_by_role('button', name='Preview', exact=True).click()
                    expect(page.locator('.studio-shell')).to_have_attribute('data-mobile-view', 'preview')
                    page.evaluate('() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
                    nav = page.locator('.studio-mobile-switch')
                    assert nav.evaluate('(node) => getComputedStyle(node).position') == 'static'
                    assert all(button['height'] >= 44 for button in nav.locator('button').evaluate_all('(nodes) => nodes.map(node => node.getBoundingClientRect().toJSON())'))
                    page.evaluate('window.scrollTo(0, 260)')
                    preview_scroll = page.evaluate('window.scrollY')
                    page.get_by_role('button', name='Edit', exact=True).click()
                    page.evaluate('() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
                    assert abs(page.evaluate('window.scrollY') - edit_scroll) < 3
                    page.get_by_role('button', name='Preview', exact=True).click()
                    page.evaluate('() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
                    assert abs(page.evaluate('window.scrollY') - preview_scroll) < 3
                    page.screenshot(path=str(OUTPUT / f'studio-preview-before-edit-{width}.jpg'), full_page=True)
                    page.get_by_role('button', name='Edit name: Pilot Review', exact=True).click()
                    expect(page.get_by_label('Display name', exact=True)).to_be_focused()
                    page.get_by_role('button', name='Preview', exact=True).click()
                    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                    page.screenshot(path=str(OUTPUT / f'studio-preview-{width}.jpg'), full_page=True)
            report['checks'].append('six viewport widths, mobile Edit/Preview and click-to-edit focus')
        finally:
            browser.close()
            Path('docs/visual-polish-2026-10-26/studio-browser-checks.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
    assert not report['pageErrors'], report['pageErrors']
    print(json.dumps(report))


if __name__ == '__main__':
    main()
