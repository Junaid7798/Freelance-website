from pathlib import Path
import glob

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[3]
INK = '#171B24'
COBALT = '#3155E7'
PORCELAIN = '#FCFCF9'
ARCH = 'M10 56V31C10 16.088 22.088 4 37 4h16c3.866 0 7 3.134 7 7v8c0 3.866-3.134 7-7 7H37c-2.761 0-5 2.239-5 5v25Z'
DESTINATION = 'M38 31c4.971 0 9 4.029 9 9v16H34V40c0-4.971 1.791-9 4-9Z'


def geist_font() -> TTFont:
    for filename in glob.glob(str(ROOT / '.next/static/media/*.woff2')):
        font = TTFont(filename)
        family_names = [record.toUnicode() for record in font['name'].names if record.nameID == 1]
        cmap = font.getBestCmap()
        if any('Geist' == family for family in family_names) and all(ord(char) in cmap for char in 'flought'):
            return instantiateVariableFont(font, {'wght': 650}, inplace=False)
    raise FileNotFoundError('Build output is missing a Geist font with the required glyphs.')


def wordmark_path(font: TTFont, left: float, top: float) -> tuple[str, float]:
    cmap = font.getBestCmap()
    glyph_set = font.getGlyphSet()
    glyph_names = [cmap[ord(char)] for char in 'flought']
    glyph_bounds = []
    for glyph_name in glyph_names:
        pen = BoundsPen(glyph_set)
        glyph_set[glyph_name].draw(pen)
        if pen.bounds:
            glyph_bounds.append(pen.bounds)
    if not glyph_bounds:
        raise ValueError('Geist wordmark glyphs have no outline bounds.')
    scale = 46 / (max(bounds[3] for bounds in glyph_bounds) - min(bounds[1] for bounds in glyph_bounds))
    baseline = top + max(bounds[3] for bounds in glyph_bounds) * scale
    cursor = left
    paths = []
    for glyph_name in glyph_names:
        pen = SVGPathPen(glyph_set)
        glyph_set[glyph_name].draw(TransformPen(pen, (scale, 0, 0, -scale, cursor, baseline)))
        paths.append(pen.getCommands())
        cursor += font['hmtx'][glyph_name][0] * scale
    return ''.join(paths), cursor - left


def main() -> None:
    assets = ROOT / 'public/assets/brand'
    assets.mkdir(parents=True, exist_ok=True)
    (ROOT / 'public/flought-mark.svg').write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><title>Flought</title><rect width="64" height="64" rx="14" fill="{PORCELAIN}"/><path fill="{INK}" d="{ARCH}"/><path fill="{COBALT}" d="{DESTINATION}"/></svg>\n',
        encoding='utf-8',
    )
    path, wordmark_width = wordmark_path(geist_font(), 80, 9)
    width = round(80 + wordmark_width + 3)
    for name, wordmark_fill in [('flought-lockup.svg', INK), ('flought-lockup-reverse.svg', PORCELAIN)]:
        (assets / name).write_text(
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} 64"><path fill="{INK if name == "flought-lockup.svg" else PORCELAIN}" d="{ARCH}"/><path fill="{COBALT}" d="{DESTINATION}"/><path fill="{wordmark_fill}" d="{path}"/></svg>\n',
            encoding='utf-8',
        )


if __name__ == '__main__':
    main()
