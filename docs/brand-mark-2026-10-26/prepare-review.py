from pathlib import Path
from PIL import Image, ImageDraw

directory = Path('docs/brand-mark-2026-10-26')
master = Image.open(directory / 'master.png')
master.save('src/app/favicon.ico', sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64)])
sheet = Image.new('RGB', (960, 560), '#FCFCF9')
draw = ImageDraw.Draw(sheet)
draw.text((32, 20), 'Previous browser icon', fill='#171B24')
draw.text((352, 20), 'Flought folded-page mark', fill='#171B24')
previous = Image.open(directory / 'previous-mark.png').convert('RGBA')
large = master.resize((256, 256)).convert('RGBA')
sheet.paste(previous, (32, 60), previous)
sheet.paste(large, (352, 60), large)
draw.rectangle((640, 0, 960, 560), fill='#171B24')
draw.text((672, 20), 'Dark tab background', fill='#FCFCF9')
for row, background in ((350, '#FCFCF9'), (450, '#171B24')):
    draw.rectangle((20, row - 12, 620, row + 78), fill=background)
    for column, size in enumerate((16, 24, 32, 48, 64)):
        icon = Image.open(directory / 'sizes' / f'{size}.png').convert('RGBA')
        x = 40 + column * 112
        sheet.paste(icon, (x, row), icon)
        draw.text((x + size + 6, row), str(size), fill='#171B24' if row == 350 else '#FCFCF9')
dark = master.resize((192, 192)).convert('RGBA')
sheet.paste(dark, (704, 110), dark)
sheet.save(directory / 'review.png')
print('ICO sizes:', sorted(Image.open('src/app/favicon.ico').info['sizes']))
