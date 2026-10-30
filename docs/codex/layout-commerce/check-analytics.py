"""Presentation-only analytics review: all owner, lead, and traffic APIs are fixtures."""
import copy
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT / 'visual-review'
BASE = os.environ.get('FLOUGHT_QA_BASE_URL', 'http://localhost:3103')
WIDTHS = (320, 375, 430, 768, 1024, 1440)
fixtures = json.loads((ROOT / 'visual-fixtures.json').read_text(encoding='utf-8'))
profile = copy.deepcopy(next(item['profile'] for item in fixtures
                            if item['mode'] == 'custom' and item['state'] == 'finished' and not item['dark']))
handle = profile['username']
products = [block for block in profile['blocks'] if block.get('metadata', {}).get('product')]
long_title = 'A considered edition for your everyday spaces — hand-finished objects and carefully selected materials'
rows = [{'blockId': block['id'], 'title': long_title if index == 0 else block['title'],
         'sectionId': block.get('metadata', {}).get('section', 'first'),
         'clicks': 18 if index == 0 else None, 'share': None,
         'clicksPer100Views': 18 if index == 0 else None}
        for index, block in enumerate(products)]
report_fixture = {'capped': True, 'products': rows,
                  'sections': [{'id': section['id'], 'name': section.get('name', 'Section'),
                                'clicks': None, 'share': None, 'clicksPer100Views': None}
                               for section in profile['pageLayout']['sections']]}
summary = {'handle': handle, 'days': 7, 'asOf': '2026-10-28T00:00:00Z',
           'views': 100, 'clicks': 27, 'ctr': 27, 'daily': [], 'links': [],
           'browsers': [], 'devices': [], 'countries': []}
payload = {'summary': summary, 'products': report_fixture}
state = {'mode': 'ready'}
pending = []
results = []
errors = []


def fulfill(route, data, status=200):
    route.fulfill(status=status, content_type='application/json', body=json.dumps(data))


def analytics(route):
    if state['mode'] == 'loading':
        pending.append(route)
        return
    if state['mode'] == 'error':
        fulfill(route, {'error': 'Traffic analytics are included with Pro.'}, 403)
        return
    fulfill(route, payload)


def geometry(page, width, mode):
    result = page.evaluate('''() => ({
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth: innerWidth,
        overflow: document.documentElement.scrollWidth > innerWidth,
        productTitleWidth: document.querySelector('#products-heading')
            ? document.querySelector('table tbody th').getBoundingClientRect().width : null,
        tables: [...document.querySelectorAll('table')].map(e => ({
            width:e.getBoundingClientRect().width,
            containerWidth:e.parentElement.clientWidth,
            containerScrollWidth:e.parentElement.scrollWidth,
            overflowX:getComputedStyle(e.parentElement).overflowX
        }))
    })''')
    result.update(width=width, state=mode)
    results.append(result)
    assert not result['overflow'], result
    if mode == 'ready':
        assert result['productTitleWidth'] >= 150, result
    return result


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(headless=True)
    page = browser.new_page()
    page.set_default_timeout(15000)
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route('**/api/profiles**', lambda route: fulfill(route, {
        'profile': profile, 'canEdit': True, 'revision': 1,
        'published': True, 'isPublishedVersion': False, 'layoutCommerceWritesEnabled': False}))
    page.route('**/api/leads**', lambda route: fulfill(route, {'leads': []}))
    page.route('**/api/analytics**', analytics)
    page.route('**/api/track', lambda route: route.fulfill(status=204))
    page.route('**/api/vitals', lambda route: route.fulfill(status=202))
    for mode in ('ready', 'loading', 'error'):
        state['mode'] = mode
        for width in WIDTHS:
            page.set_viewport_size({'width': width, 'height': 900})
            page.goto(BASE + '/analytics', wait_until='domcontentloaded')
            if mode == 'ready':
                page.get_by_role('heading', name='Product clicks', exact=True).wait_for()
                page.wait_for_load_state('networkidle')
                assert page.get_by_text(long_title, exact=True).is_visible()
                assert page.get_by_text('We count clicks, not purchases.', exact=False).is_visible()
                assert page.get_by_text('—', exact=True).count() > 0
                assert page.get_by_text('Missing product counts are unknown', exact=False).is_visible()
            elif mode == 'loading':
                page.get_by_text('Loading traffic…', exact=True).wait_for()
                assert page.get_by_role('heading', name='Product clicks', exact=True).count() == 0
            else:
                page.get_by_text('Traffic analytics are included with Pro.', exact=True).wait_for()
                page.wait_for_load_state('networkidle')
                assert page.get_by_role('heading', name='Product clicks', exact=True).count() == 0
            page.evaluate('document.fonts.ready')
            measured = geometry(page, width, mode)
            if mode == 'ready' and any(table['containerScrollWidth'] > table['containerWidth'] for table in measured['tables']):
                region = page.get_by_role('region', name='Product click statistics', exact=True)
                region.focus()
                page.keyboard.press('ArrowRight')
                page.wait_for_function("document.querySelector('[aria-label=\"Product click statistics\"]').scrollLeft > 0")
                measured['keyboardScroll'] = True
                region.evaluate('element => element.scrollLeft = 0')
            if width in (375, 1440):
                page.screenshot(path=str(OUTPUT / f'analytics-{mode}-{width}.png'), full_page=True)
            if mode == 'loading':
                page.wait_for_timeout(100)
                assert pending
                while pending:
                    fulfill(pending.pop(), payload)
                page.get_by_role('heading', name='Product clicks', exact=True).wait_for()
    browser.close()

evidence = {'baseUrl': BASE, 'mockedApis': ['/api/profiles', '/api/leads', '/api/analytics'],
            'scope': 'Real /analytics UI with controlled API fixtures; no backend authorization claim.',
            'fixtureSource': 'visual-fixtures.json custom light finished profile',
            'checks': results, 'pageErrors': errors,
            'screenshotsInspected': False}
(OUTPUT / 'analytics-report.json').write_text(json.dumps(evidence, indent=2), encoding='utf-8')
assert not errors, errors
print(json.dumps({'checks': len(results), 'overflows': sum(item['overflow'] for item in results),
                  'pageErrors': errors}, indent=2))
