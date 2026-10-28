import json
from pathlib import Path
from urllib.parse import urlencode

from playwright.sync_api import sync_playwright


BASE = 'http://localhost:3101/studio/visual-system-check?'
OUTPUT = Path('docs/visual-polish-2026-10-26/layout-browser-checks.json')
DESIGNS = {'signal:v1': ('grid', 'stack'), 'relief:v1': ('stack', 'directory'),
           'mallow:v1': ('grid', 'stack'), 'lens:v1': ('stack', 'grid')}


def open_page(page, design, **query):
    page.goto(BASE + urlencode({'design': design, 'mode': 'public', **query}), wait_until='networkidle')
    page.mouse.move(1, 1)
    page.wait_for_timeout(230)
    page.locator('[data-visual-design]').wait_for()
    page.evaluate('() => document.fonts.ready')
    page.wait_for_function('() => Array.from(document.images).every(image => image.complete)')


def metrics(page):
    return page.evaluate('''() => {
      const box = node => { const r = node.getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}; };
      return {width:innerWidth, scroll:document.documentElement.scrollWidth,
        blocks:Array.from(document.querySelectorAll('.visual-content-item')).map(node => ({
          id:node.dataset.blockId, full:node.hasAttribute('data-full-width'), ...box(node),
          child:node.firstElementChild ? box(node.firstElementChild) : null,
          copy:node.querySelector('.visual-card-copy') ? box(node.querySelector('.visual-card-copy')) : null,
          hasArt:!!node.querySelector('.visual-card-art')})),
        clipped:Array.from(document.querySelectorAll('.visual-name,.visual-bio,.visual-card-copy,.visual-card-price'))
          .filter(node => node.scrollWidth > node.clientWidth + 1).map(node => node.className)};
    }''')


def check_structure(page, design, layout):
    cases = []
    for width in (320, 375, 430, 768, 1024, 1440):
        page.set_viewport_size({'width': width, 'height': 900})
        open_page(page, design, layout=layout, state='stress')
        result = metrics(page)
        assert result['scroll'] <= width and not result['clipped'], (design, layout, width, result)
        for item in result['blocks']:
            assert not item['child'] or abs(item['w'] - item['child']['w']) < 1, (design, layout, width, item)
            if layout == 'directory' and not item['hasArt']:
                assert item['copy']['w'] >= item['w'] - 5, (design, layout, width, item)
        if layout == 'grid' and width > 520:
            pair = result['blocks'][1:3]
            assert abs(pair[0]['y'] - pair[1]['y']) < 1, (design, pair)
            assert abs(pair[0]['child']['h'] - pair[1]['child']['h']) < 1, (design, pair)
            assert result['blocks'][-1]['full'], (design, 'solitary final card')
        cases.append({'width': width, 'blocks': len(result['blocks']), 'clipped': result['clipped']})
    open_page(page, design, layout=layout)
    result = metrics(page)
    assert all(abs(item['w'] - item['child']['w']) < 1 for item in result['blocks']), (design, 'form width', result)
    return {'design': design, 'layout': layout, 'viewports': cases}


def check_fonts_and_feedback(page, design):
    for font in ('instrument-serif', 'dm-serif'):
        open_page(page, design, titleFontFamily=font)
        weights = page.locator('.visual-name,.visual-card-heading h2,.visual-section-copy h2').evaluate_all(
            '(nodes) => nodes.map(node => getComputedStyle(node).fontWeight)')
        assert all(weight == '400' for weight in weights), (design, font, weights)
    open_page(page, design)
    card = page.locator('a.profile-card').first
    card.hover()
    page.wait_for_timeout(230)
    normal = card.evaluate('(node) => ({transform:getComputedStyle(node).transform,opacity:getComputedStyle(node).opacity})')
    assert normal['transform'] != 'none' or normal['opacity'] != '1', (design, normal)
    page.emulate_media(reduced_motion='reduce')
    page.wait_for_timeout(230)
    duration = card.evaluate('(node) => getComputedStyle(node).transitionDuration')
    assert all(float(value.strip().removesuffix('s')) <= 0.00002 for value in duration.split(',')), (design, duration)
    assert card.evaluate('(node) => getComputedStyle(node).transform') == 'none', design
    page.emulate_media(reduced_motion='no-preference')
    open_page(page, design, state='reduced')
    card = page.locator('a.profile-card').first
    card.hover()
    assert card.evaluate('(node) => getComputedStyle(node).transform') == 'none', design
    open_page(page, design, mode='preview')
    assert page.locator('.profile-card').first.evaluate('(node) => getComputedStyle(node).transitionDuration') == '0s', design
    return {'design': design, 'serifWeight': 400, 'feedback': 'public only, motion/effects preferences respected'}


def main():
    report = {'layouts': [], 'feedback': [], 'pageErrors': []}
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        page = browser.new_page()
        page.on('pageerror', lambda error: report['pageErrors'].append(str(error)))
        try:
            for design, layouts in DESIGNS.items():
                for layout in layouts:
                    report['layouts'].append(check_structure(page, design, layout))
                report['feedback'].append(check_fonts_and_feedback(page, design))
        finally:
            browser.close()
            OUTPUT.write_text(json.dumps(report, indent=2), encoding='utf-8')
    assert not report['pageErrors'], report['pageErrors']
    print(json.dumps({'layouts': len(report['layouts']), 'feedbackCases': len(report['feedback']), 'pageErrors': report['pageErrors']}))


if __name__ == '__main__':
    main()
