from pathlib import Path
from time import time, perf_counter
import json
import os
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

BASE = os.environ.get('FLOUGHT_QA_BASE_URL', 'http://localhost:3103')
origin = urlparse(BASE)
if origin.scheme != 'http' or origin.hostname not in ('localhost', '127.0.0.1') or origin.port not in (3102, 3103):
    raise ValueError('This publishing check only runs against the isolated local preview on port 3102 or 3103.')

def wait_for_saved(page):
    try:
        page.get_by_text('Draft saved', exact=True).wait_for()
    except Exception:
        print('SAVE WAIT FAILURE BODY', page.locator('body').inner_text(), flush=True)
        page.screenshot(path=str(Path(__file__).parent/'visual-review/studio-save-timeout.png'), full_page=True)
        raise

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page(viewport={'width': 1440, 'height': 1000})
    page.set_default_timeout(8000)
    started = perf_counter()
    handle = f'local-commerce-flow-{int(time())}'
    page.route('**/api/vitals', lambda r: r.fulfill(status=202))
    page.goto(f'{BASE}/studio?new=1')
    page.wait_for_load_state('networkidle')
    page.get_by_role('button', name='Start with a blank page').click()
    page.wait_for_timeout(600)
    page.get_by_label('Display name', exact=True).fill('Objects by Mira')
    page.get_by_placeholder('yourname', exact=True).fill(handle)
    page.get_by_role('button', name='Continue to essentials').click()
    page.wait_for_load_state('networkidle')
    page.get_by_role('button', name='Save draft & open Studio').click()
    page.get_by_role('button', name='Content', exact=True).wait_for()
    page.wait_for_timeout(1200)
    page.get_by_role('button', name='Product', exact=True).click()
    page.wait_for_timeout(300)
    page.get_by_label('Title', exact=True).fill('A considered object')
    page.get_by_label('Destination URL', exact=True).fill('https://example.com/item?tag=mira')
    page.get_by_role('textbox', name='Description', exact=True).fill('A useful object, selected by Mira.')
    page.get_by_label('How do you earn from this link?').select_option('affiliate')
    page.get_by_text('Optional product details', exact=True).click()
    page.get_by_label('Price amount', exact=True).fill('24.00')
    page.get_by_role('button', name='Apply details', exact=True).click()
    page.get_by_label('Visible on your page', exact=True).check()
    page.get_by_role('button', name='Save draft', exact=True).click()
    page.get_by_role('button', name='Appearance', exact=True).click()
    if page.get_by_role('button', name='Back to styles', exact=True).count():
        page.get_by_role('button', name='Back to styles', exact=True).click()
    page.get_by_text('Layout', exact=True).click()
    page.get_by_role('button', name='Custom layout', exact=True).click()
    page.get_by_role('button', name='Content', exact=True).click()
    page.get_by_role('button', name='Add section', exact=True).click()
    page.get_by_label('Section name').last.fill('Small editions')
    page.get_by_label('Arrangement').last.select_option('carousel')
    page.get_by_label('Section name').last.blur()
    page.get_by_role('button', name='Reorder A considered object', exact=True).focus()
    page.keyboard.press('Space')
    page.keyboard.press('ArrowDown')
    page.keyboard.press('Space')
    assert page.locator('.studio-custom-section').last.evaluate('e=>Boolean(e.nextElementSibling?.dataset.blockId)')
    page.get_by_role('button', name='Save draft', exact=True).click()
    wait_for_saved(page)
    elapsed = round(perf_counter() - started, 3)
    private = page.request.get(f'{BASE}/{handle}')
    assert private.status == 404
    report = {'baseUrl': BASE, 'handle': handle, 'usefulPrivateDraftSeconds': elapsed, 'publicBeforePublish': private.status, 'widths': []}
    for width in (320, 375, 430, 768, 1024, 1440):
        page.set_viewport_size({'width': width, 'height': 900})
        page.evaluate('window.scrollTo(0,0)')
        page.wait_for_timeout(100)
        overflow = page.evaluate('document.documentElement.scrollWidth > innerWidth')
        assert not overflow, width
        page.screenshot(path=str(Path(__file__).parent/f'visual-review/studio-sections-{width}.png'), full_page=True)
        report['widths'].append({'width': width, 'overflow': overflow})
    page.get_by_role('button', name='Appearance', exact=True).click()
    page.get_by_role('button', name='Browse templates', exact=True).click()
    page.locator('[data-template-id="sound"]').click()
    assert page.get_by_role('button', name='Save draft', exact=True).is_disabled()
    page.get_by_label('Keep my layout', exact=True).check()
    page.get_by_label('Show current design', exact=True).check()
    page.get_by_label('Show current design', exact=True).uncheck()
    page.get_by_role('button', name='Content', exact=True).click()
    if not page.get_by_label('Title', exact=True).count():
        page.locator('[data-block-select]').click()
    page.get_by_label('Title', exact=True).fill('A considered object — edited during a trial')
    page.get_by_role('button', name='Cancel', exact=True).click()
    page.get_by_role('button', name='Content', exact=True).click()
    if not page.get_by_label('Title', exact=True).count():
        page.locator('[data-block-select]').click()
    assert page.get_by_label('Title', exact=True).input_value().endswith('edited during a trial')
    page.get_by_role('button', name='Appearance', exact=True).click()
    page.locator('[data-template-id="sound"]').click()
    page.get_by_label('Use template layout', exact=True).check()
    page.get_by_role('button', name='Apply Sound', exact=True).click()
    assert page.locator('[data-custom="1"]').count() == 0
    page.get_by_role('button', name='Undo template change', exact=True).first.click()
    assert page.locator('[data-custom="1"]').count() == 1
    page.get_by_role('button', name='Save draft', exact=True).click()
    wait_for_saved(page)
    saved = page.request.get(f'{BASE}/api/profiles?handle={handle}').json()['profile']
    assert saved['pageLayout']['enabled']
    assert saved['blocks'][0]['title'].endswith('edited during a trial')
    assert saved['blocks'][0]['metadata']['product']['price']['amount'] == 2400
    assert page.request.get(f'{BASE}/{handle}').status == 404
    assert page.request.get(f'{BASE}/api/analytics?handle={handle}&days=7').status == 403
    report['freeAnalyticsDeniedBeforePublish'] = 403
    report['trialEditCancelApplyUndoAndPrivateSave'] = 'passed'
    page.get_by_role('button', name='Publish', exact=True).click()
    page.get_by_text('Published', exact=True).first.wait_for()
    public = page.request.get(f'{BASE}/{handle}')
    assert public.status == 200
    assert 'edited during a trial' in public.text()
    page.get_by_role('button', name='Content', exact=True).click()
    if not page.get_by_label('Title', exact=True).count():
        page.locator('[data-block-select]').click()
    page.get_by_label('Title', exact=True).fill('Private revision stays in Studio')
    page.get_by_role('button', name='Save draft', exact=True).click()
    wait_for_saved(page)
    assert 'Private revision stays in Studio' not in page.request.get(f'{BASE}/{handle}').text()
    old = page.request.post(f'{BASE}/api/profiles', data={}, headers={'X-Flought-Writer': '0', 'Origin': BASE})
    assert old.status == 426
    page.route('**/api/profiles', lambda route: route.fulfill(status=503, json={'error':'Scripted save failure'}) if route.request.method == 'POST' else route.continue_())
    page.get_by_role('textbox', name='Description', exact=True).fill('This edit survives a failed save.')
    page.get_by_role('button', name='Save draft', exact=True).click()
    page.get_by_text('Scripted save failure', exact=True).wait_for()
    assert page.get_by_role('textbox', name='Description', exact=True).input_value() == 'This edit survives a failed save.'
    unchanged = page.request.get(f'{BASE}/api/profiles?handle={handle}').json()['profile']
    assert unchanged['blocks'][0]['subtitle'] == 'A useful object, selected by Mira.'
    page.unroute('**/api/profiles')
    page.get_by_role('button', name='Save draft', exact=True).click()
    wait_for_saved(page)
    retried = page.request.get(f'{BASE}/api/profiles?handle={handle}').json()['profile']
    assert retried['blocks'][0]['subtitle'] == 'This edit survives a failed save.'
    assert 'This edit survives a failed save.' not in page.request.get(f'{BASE}/{handle}').text()
    report['explicitPublishThenPrivateRevision'] = 'passed'
    report['failedSaveRetainsDraftAndRetry'] = 'passed (injected 503 then real save)'
    report['staleWriterDenied'] = 426
    report['fullScriptSeconds'] = round(perf_counter() - started, 3)
    report['timingMethod'] = 'Automated Chromium run from Studio navigation through saved private product and section setup; includes explicit scripted waits. Not a human completion-time measurement.'
    (Path(__file__).parent/'visual-review/studio-report.json').write_text(json.dumps(report, indent=2))
    print(json.dumps(report, indent=2))
    browser.close()
