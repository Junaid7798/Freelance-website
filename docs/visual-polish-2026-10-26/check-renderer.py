import argparse
import json
from pathlib import Path
from urllib.parse import urlencode

from playwright.sync_api import sync_playwright


BASE = 'http://localhost:3101/studio/visual-system-check?'
OUTPUT = Path('docs/visual-polish-2026-10-26')
DESIGNS = ('signal:v1', 'relief:v1', 'mallow:v1', 'lens:v1')
PURPOSES = ('canvas', 'persona', 'journal', 'frame', 'sound', 'motion', 'corner', 'practice',
            'market', 'relay', 'gather', 'learn', 'index', 'press', 'table', 'club', 'resume', 'launch')


def open_page(page, design, **query):
    page.goto(BASE + urlencode({'design': design, **query}), wait_until='networkidle')
    page.locator('[data-visual-design]').wait_for()
    page.evaluate('() => document.fonts.ready')
    page.wait_for_function('() => Array.from(document.images).every(image => image.complete)')
    page.add_style_tag(content='nextjs-portal { display: none; }')


def material(page):
    return page.locator('.visual-profile').evaluate('''root => {
      const selectors = ['.profile-card', '.visual-avatar', '.visual-mallow-identity', '.visual-card-arrow'];
      return selectors.flatMap(selector => Array.from(root.querySelectorAll(selector)).map(element => {
        const css = getComputedStyle(element);
        return { selector, shadow: css.boxShadow, blur: css.backdropFilter };
      }));
    }''')


def check_controls(page, design):
    page.set_viewport_size({'width': 1440, 'height': 1000})
    cases = []
    for size, expected in (('compact', 560), ('wide', 1080)):
        open_page(page, design, contentWidth=size)
        actual = page.locator('.visual-content').bounding_box()['width']
        assert abs(actual - expected) < 1, (design, size, actual)
        cases.append({'control': 'contentWidth', 'value': size, 'actual': actual})
    for size, expected in (('small', 64), ('large', 112)):
        open_page(page, design, avatarSize=size)
        actual = page.locator('.visual-avatar').bounding_box()['width']
        assert abs(actual - expected) < 1, (design, size, actual)
        cases.append({'control': 'avatarSize', 'value': size, 'actual': actual})
    open_page(page, design, avatarShape='square', buttonShape='square')
    for selector in ('.visual-avatar', '.profile-card'):
        radius = page.locator(selector).first.evaluate('(node) => getComputedStyle(node).borderRadius')
        assert radius in ('0px', '2px'), (design, selector, radius)
    open_page(page, design, density='comfortable')
    comfortable = page.locator('.visual-blocks').evaluate('(node) => parseFloat(getComputedStyle(node).rowGap)')
    open_page(page, design, density='compact')
    gap = page.locator('.visual-blocks').evaluate('(node) => getComputedStyle(node).rowGap')
    assert 7 <= float(gap.removesuffix('px')) < comfortable, (design, 'compact gap', gap, comfortable)
    for alignment in ('centered', 'left-aligned'):
        open_page(page, design, profileLayout=alignment)
        actual = page.locator('.visual-name').evaluate('(node) => getComputedStyle(node).textAlign')
        assert actual == ('center' if alignment == 'centered' else 'left'), (design, alignment, actual)
    open_page(page, design, buttonStyle='outline')
    background = page.locator('.profile-card').first.evaluate('(node) => getComputedStyle(node).backgroundColor')
    assert background == 'rgba(0, 0, 0, 0)', (design, 'outline fill', background)
    return {'design': design, 'widthAndAvatar': cases, 'shape': 'pass', 'density': gap,
            'alignment': 'pass', 'outline': background}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--controls-only', action='store_true')
    args = parser.parse_args()
    report = {'purposeCases': [], 'preferences': [], 'controls': [], 'pageErrors': []}
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        page = browser.new_page(viewport={'width': 320, 'height': 812})
        page.on('pageerror', lambda error: report['pageErrors'].append(str(error)))
        try:
            for design in DESIGNS:
                for purpose in (() if args.controls_only else PURPOSES):
                    open_page(page, design, purpose=purpose)
                    metrics = page.evaluate('''() => ({width: innerWidth, scroll: document.documentElement.scrollWidth,
                      ids: Array.from(document.querySelectorAll('[data-block-id]')).map(node => node.dataset.blockId)})''')
                    assert metrics['scroll'] <= metrics['width'], (design, purpose, metrics)
                    assert len(metrics['ids']) == len(set(metrics['ids'])), (design, purpose, 'duplicate ids')
                    report['purposeCases'].append({'design': design, 'purpose': purpose, **metrics})
                page.set_viewport_size({'width': 375, 'height': 812})
                open_page(page, design, mode='public')
                avatar = page.locator('.visual-avatar').bounding_box()
                assert not avatar or abs(avatar['width'] - avatar['height']) < 1, (design, avatar)
                page.get_by_role('button', name='Reduce visual effects', exact=True).click()
                reduced = material(page)
                assert all(item['shadow'] == 'none' and item['blur'] == 'none' for item in reduced), (design, reduced)
                report['preferences'].append({'design': design, 'visitorReduced': reduced})
                page.get_by_role('button', name='Standard effects', exact=True).click()
                page.locator('.profile-card').first.focus()
                page.keyboard.press('Tab')
                page.keyboard.press('Shift+Tab')
                focused = page.locator('.profile-card').first.evaluate('(node) => getComputedStyle(node).outlineStyle')
                assert focused != 'none', (design, 'missing focus ring')
                client = page.context.new_cdp_session(page)
                client.send('Emulation.setEmulatedMedia', {'features': [{'name': 'prefers-reduced-transparency', 'value': 'reduce'}]})
                assert all(item['blur'] == 'none' for item in material(page)), (design, 'OS transparency fallback')
                client.send('Emulation.setEmulatedMedia', {'features': []})
                client.detach()
                open_page(page, design, state='photo')
                page.screenshot(path=str(OUTPUT / 'captures' / f"{design.replace(':', '-')}-photo-375.jpg"), full_page=True)
                report['controls'].append(check_controls(page, design))
                page.set_viewport_size({'width': 320, 'height': 812})
        finally:
            browser.close()
            filename = 'renderer-controls-checks.json' if args.controls_only else 'renderer-browser-checks.json'
            (OUTPUT / filename).write_text(json.dumps(report, indent=2), encoding='utf-8')
    assert not report['pageErrors'], report['pageErrors']
    print(json.dumps({'purposeCases': len(report['purposeCases']), 'preferenceCases': len(report['preferences']), 'pageErrors': report['pageErrors']}))


if __name__ == '__main__':
    main()
