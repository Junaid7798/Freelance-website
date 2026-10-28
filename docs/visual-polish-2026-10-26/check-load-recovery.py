import json
import time
from pathlib import Path

from playwright.sync_api import sync_playwright, expect


ROOT = Path(__file__).parent
BASE = 'http://localhost:3100'


def main():
    report = {'abortedRendererScripts': 0, 'pageErrors': [], 'forcedColors': []}
    blocked = True
    handle = f'recovery-review-{int(time.time())}'
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        page = browser.new_page(viewport={'width': 1440, 'height': 1000})
        page.on('pageerror', lambda error: report['pageErrors'].append(str(error)))
        def intercept(route):
            response = route.fetch()
            if blocked and 'visual-signal-header' in response.text():
                report['abortedRendererScripts'] += 1
                route.abort()
            else:
                route.fulfill(response=response)
        page.route('**/_next/static/**/*.js', intercept)
        try:
            page.goto(BASE + '/studio?design=signal%3Av1&purpose=persona&layout=grid&new=1', wait_until='networkidle')
            page.get_by_label('Display name', exact=True).fill('Recovery Review')
            page.get_by_label('Handle', exact=False).fill(handle)
            page.get_by_role('button', name='Continue to essentials', exact=True).click()
            page.get_by_label('Your latest project', exact=True).fill('https://example.com/recovery-work')
            with page.expect_response(lambda response: '/api/profiles?handle=' + handle in response.url):
                page.get_by_role('button', name='Save draft & open Studio', exact=True).click()
            page.wait_for_load_state('networkidle')
            expect(page.get_by_role('button', name='Retry profile style', exact=True)).to_be_visible()
            assert report['abortedRendererScripts'] > 0
            page.get_by_role('button', name='Appearance', exact=True).click()
            page.locator('button[data-visual-design-id="lens:v1"]').filter(has_text='Try stack').click()
            expect(page.get_by_role('button', name='Apply Lens', exact=True)).to_be_enabled()
            expect(page.get_by_role('button', name='Save draft', exact=True)).to_be_disabled()
            page.get_by_role('button', name='Content', exact=True).click()
            identity = page.locator('details.studio-identity')
            if identity.get_attribute('open') is None:
                identity.locator(':scope > summary').click()
            page.get_by_role('textbox', name='Bio', exact=True).fill('Updated while the style was unavailable.')
            blocked = False
            retry = page.get_by_role('button', name='Retry profile style', exact=True)
            assert retry.bounding_box()['height'] >= 44
            retry.click()
            page.locator('[data-visual-design="lens:v1"]').wait_for()
            expect(page.locator('.visual-bio')).to_have_text('Updated while the style was unavailable.')
            page.get_by_role('button', name='Cancel', exact=True).click()
            page.locator('[data-visual-design="signal:v1"]').wait_for()
            report['editorRetained'] = True
            report['retryUsesLatestContent'] = True
            report['cancelRestoresCurrentDesign'] = True
            for revision, name in (('signal:v1', 'Signal'), ('relief:v1', 'Relief'), ('mallow:v1', 'Mallow'), ('lens:v1', 'Lens')):
                page.get_by_role('button', name='Appearance', exact=True).click()
                page.locator(f'button[data-visual-design-id="{revision}"]').first.click()
                expect(page.get_by_role('button', name='Apply ' + name, exact=True)).to_be_enabled()
                page.locator(f'[data-visual-design="{revision}"]').wait_for()
                page.emulate_media(forced_colors='active', reduced_motion='reduce')
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                colors = page.locator('.profile-card').first.evaluate('(node) => ({color:getComputedStyle(node).color,background:getComputedStyle(node).backgroundColor,shadow:getComputedStyle(node).boxShadow})')
                assert colors['color'] != colors['background'] and colors['shadow'] == 'none', colors
                page.locator('.studio-preview-viewport').screenshot(path=str(ROOT / 'captures' / f'forced-{name.lower()}.jpg'))
                report['forcedColors'].append({'revision': revision, **colors})
                page.emulate_media(forced_colors='none', reduced_motion='no-preference')
                page.get_by_role('button', name='Cancel', exact=True).click()
            assert page.request.get(BASE + '/' + handle).status == 404
            report['draftStillPrivate'] = True
        finally:
            browser.close()
            (ROOT / 'load-recovery-browser-checks.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
    assert not report['pageErrors'], report['pageErrors']
    print(json.dumps(report))


if __name__ == '__main__':
    main()
