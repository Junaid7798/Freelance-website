import json
import re
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
OUTPUT = ROOT / 'visual-review'
BASE = 'http://localhost:3103/commerce-visual-custom-light-finished'
OUTPUT.mkdir(exist_ok=True)
events = []
report = {'profile': BASE.rsplit('/', 1)[-1], 'mockedEndpoints': ['/api/track'], 'results': {}}


def contrast_ratio(foreground, background):
    def luminance(value):
        channels = [int(part) / 255 for part in re.findall(r'\d+', value)[:3]]
        linear = [channel / 12.92 if channel <= 0.04045 else ((channel + 0.055) / 1.055) ** 2.4 for channel in channels]
        return sum(channel * weight for channel, weight in zip(linear, (0.2126, 0.7152, 0.0722)))

    values = sorted((luminance(foreground), luminance(background)))
    return round((values[1] + 0.05) / (values[0] + 0.05), 2)


def record_track(route):
    try:
        events.append(json.loads(route.request.post_data or '{}'))
    except json.JSONDecodeError:
        events.append({'unparsed': route.request.post_data})
    route.fulfill(status=204)


def load_broken_images(page):
    page.evaluate("document.querySelectorAll('img').forEach(image => image.loading = 'eager')")
    page.wait_for_function('Array.from(document.images).every(image => image.complete)')
    page.wait_for_function("document.querySelectorAll('.product-media').length === 0")
    return page.evaluate("""() => ({
      products: document.querySelectorAll('[data-product="true"]').length,
      productMedia: [...document.querySelectorAll('.product-media')].map(node => ({
        width: node.getBoundingClientRect().width, height: node.getBoundingClientRect().height,
        hasImage: Boolean(node.querySelector('img')),
      })),
      brokenImages: [...document.images].filter(image => image.complete && image.naturalWidth === 0).length,
      emptyMedia: [...document.querySelectorAll('.product-media')].filter(node =>
        !node.querySelector('img') && !node.querySelector('[aria-hidden]')).length,
    })""")


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(headless=True)

    reduced = browser.new_page(viewport={'width': 375, 'height': 812}, reduced_motion='reduce')
    reduced.route('**/api/track', record_track)
    response = reduced.goto(BASE)
    reduced.wait_for_load_state('networkidle')
    assert response and response.status == 200, 'published fixture did not load'
    initial_events = list(events)
    track = reduced.locator('.custom-carousel-track').first
    track.scroll_into_view_if_needed()
    reduced.evaluate("document.querySelector('.custom-carousel-track').scrollLeft = 0")
    before = track.evaluate('(node) => node.scrollLeft')
    track.focus()
    focused = track.evaluate('(node) => node === document.activeElement')
    reduced.keyboard.press('ArrowRight')
    reduced.wait_for_timeout(120)
    after = track.evaluate('(node) => node.scrollLeft')
    reduced_motion = track.evaluate('(node) => getComputedStyle(node).scrollBehavior')
    assert focused and after > before, f'reduced-motion keyboard scroll failed: {before} -> {after}'
    assert reduced_motion == 'auto', f'reduced motion should use auto scrolling, got {reduced_motion}'
    reduced.screenshot(path=str(OUTPUT / 'commerce-custom-reduced-motion-375.png'), full_page=True)

    alternate_gallery = reduced.locator('.product-gallery-choice').nth(1)
    href_before = reduced.locator('[data-product="true"] .product-content').first.get_attribute('href')
    src_before = reduced.locator('.product-image').first.get_attribute('src')
    alternate_gallery.click()
    reduced.wait_for_timeout(100)
    selection_events = events[len(initial_events):]
    assert alternate_gallery.get_attribute('aria-pressed') == 'true'
    assert reduced.locator('.product-image').first.get_attribute('src') != src_before
    assert reduced.locator('[data-product="true"] .product-content').first.get_attribute('href') == href_before
    assert not any(event.get('kind') == 'link_click' for event in selection_events), selection_events
    report['results']['reducedMotion375'] = {
        'focusedCarousel': focused, 'scrollLeftBefore': before, 'scrollLeftAfterArrowRight': after,
        'scrollBehavior': reduced_motion, 'initialTrackEvents': initial_events,
        'eventsAfterGallerySelection': selection_events, 'galleryHrefPreserved': True,
    }

    desktop = browser.new_page(viewport={'width': 1440, 'height': 900})
    desktop.route('**/api/track', record_track)
    desktop.goto(BASE)
    desktop.wait_for_load_state('networkidle')
    controls = desktop.locator('.custom-carousel-controls button')
    control_metrics = controls.evaluate_all("""nodes => nodes.map(node => {
      const style = getComputedStyle(node), rect = node.getBoundingClientRect();
      return { label: node.getAttribute('aria-label'), width: rect.width, height: rect.height,
        color: style.color, background: style.backgroundColor };
    })""")
    for control in control_metrics:
        control['contrast'] = contrast_ratio(control['color'], control['background'])
    assert control_metrics and all(control['width'] >= 44 and control['height'] >= 44 for control in control_metrics), control_metrics
    assert all(control['contrast'] >= 3 for control in control_metrics), control_metrics
    report['results']['desktop1440'] = {'carouselControls': control_metrics}

    missing = browser.new_page(viewport={'width': 375, 'height': 812}, reduced_motion='reduce')
    missing.route('**/api/track', record_track)
    missing.route('**/showcase/**', lambda route: route.abort())
    missing.goto(BASE)
    missing.wait_for_load_state('networkidle')
    first_failure = load_broken_images(missing)
    assert first_failure['products'] == 5 and first_failure['emptyMedia'] == 0, first_failure
    missing.reload()
    missing.wait_for_load_state('networkidle')
    image_state = load_broken_images(missing)
    missing.screenshot(path=str(OUTPUT / 'commerce-custom-missing-images-375.png'), full_page=True)
    assert image_state['products'] == 5, image_state
    assert image_state['emptyMedia'] == 0, image_state
    report['results']['missingImages375'] = {'beforeReload': first_failure, 'afterReload': image_state}

    browser.close()

(OUTPUT / 'custom-interactions-report.json').write_text(json.dumps(report, indent=2))
print(json.dumps(report, indent=2))
