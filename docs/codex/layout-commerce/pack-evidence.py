import json
from pathlib import Path
from PIL import Image, ImageDraw

DIRECTORY = Path(__file__).parent / 'visual-review'
assets = []
for source in sorted(DIRECTORY.glob('*.png')):
    if source.stem in ('studio-initial-1440', 'studio-save-timeout'):
        continue
    target = source.with_suffix('.webp')
    with Image.open(source) as capture:
        capture.save(target, 'WEBP', quality=82, method=6)
        assets.append({'source': source.name, 'reviewCopy': target.name, 'dimensions': capture.size,
                       'rawBytes': source.stat().st_size, 'reviewBytes': target.stat().st_size})

for mode in ('legacy', 'engine', 'custom'):
    sheet = Image.new('RGB', (1125, 2400), '#e8e8e8')
    draw = ImageDraw.Draw(sheet)
    for index, (theme, state) in enumerate((t, s) for t in ('light', 'dark') for s in ('finished', 'minimal', 'long')):
        source = DIRECTORY / f'commerce-visual-{mode}-{theme}-{state}-375.png'
        with Image.open(source) as capture:
            capture = capture.crop((0, 0, 375, min(capture.height, 1160)))
            x, y = (index % 3) * 375, (index // 3) * 1200
            sheet.paste(capture.convert('RGB'), (x, y + 24))
            draw.text((x + 8, y + 6), f'{mode} / {theme} / {state} (top crop)', fill='#171b24')
    sheet.save(DIRECTORY / f'{mode}-overview.webp', 'WEBP', quality=85, method=6)

(DIRECTORY / 'assets.json').write_text(json.dumps({
    'date': '2026-10-28', 'note': 'WebP review copies of actual browser PNG captures. Original PNGs remain local and ignored; no source images or creator assets are modified.',
    'assets': assets,
}, indent=2))
print(json.dumps({'copies': len(assets), 'reviewBytes': sum(a['reviewBytes'] for a in assets)}))
