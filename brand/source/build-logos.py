# Builds the TAV logo files as SVG with the wordmark turned into outlines (no font needed to view them).
import io, uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

SRC = '/home/claude/tav-site/node_modules/@fontsource-variable/urbanist/files/urbanist-latin-wght-normal.woff2'
font = TTFont(SRC)
font = instancer.instantiateVariableFont(font, {'wght': 800})
font.flavor = None
buf = io.BytesIO(); font.save(buf); data = buf.getvalue()
font = TTFont(io.BytesIO(data))
upem = font['head'].unitsPerEm
gs = font.getGlyphSet()
hbfont = hb.Font(hb.Face(data))
hhea = font['hhea']
ASC, DESC = hhea.ascent, -hhea.descent  # font units

def line_path(text, size, x0, baseline, tracking_em=-0.015):
    buf = hb.Buffer(); buf.add_str(text); buf.guess_segment_properties()
    hb.shape(hbfont, buf, {})
    scale = size / upem
    pen = SVGPathPen(gs)
    x = 0
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        name = font.getGlyphName(info.codepoint)
        tp = TransformPen(pen, (scale, 0, 0, -scale, x0 + (x + pos.x_offset) * scale, baseline - pos.y_offset * scale))
        gs[name].draw(tp)
        x += pos.x_advance + tracking_em * upem
    width = (x - tracking_em * upem) * scale
    return pen.getCommands(), width

# Mark geometry (src/components/Mark.astro): viewBox -26 -26 610 424.
MARK_W, MARK_H = 610, 424
def mark_group(x, y, w, line, seed, stroke=40):
    s = w / MARK_W
    return (f'<g transform="translate({x:.2f} {y:.2f}) scale({s:.5f}) translate(26 26)" fill="none">'
            f'<g stroke="{line}" stroke-width="{stroke}" stroke-linejoin="round">'
            '<path d="M186 366 A180 180 0 1 1 366 186 L366 366 Z"/>'
            '<path d="M195.03 129.72 A180 180 0 1 1 195.03 242.28"/></g>'
            f'<circle cx="186" cy="186" r="62" fill="{seed}"/></g>')

def lockup(word_color, line_color, seed='#EA5B31', bg=None, pad=0):
    # Proportions from src/components/Logo.astro: mark 3.5rem wide, gap .75rem, two lines at 1.05rem, line-height 1.
    fs = 100.0
    mark_w = fs * 3.5 / 1.05
    mark_h = mark_w * MARK_H / MARK_W
    gap = fs * 0.75 / 1.05
    # CSS line-height 1: each line box is fs tall; baseline sits at half-leading + ascent.
    content = (ASC + DESC) / upem * fs
    base_in_box = (fs - content) / 2 + ASC / upem * fs
    text_h = fs * 2
    H = max(mark_h, text_h)
    tx = mark_w + gap
    ty = (H - text_h) / 2
    p1, w1 = line_path('Team Africa', fs, tx, ty + base_in_box)
    p2, w2 = line_path('Ventures', fs, tx, ty + fs + base_in_box)
    W = tx + max(w1, w2)
    mark = mark_group(0, (H - mark_h) / 2, mark_w, line_color, seed)
    body = f'{mark}<path fill="{word_color}" d="{p1} {p2}"/>'
    VW, VH = W + 2 * pad, H + 2 * pad
    bgrect = f'<rect width="{VW:.1f}" height="{VH:.1f}" fill="{bg}"/>' if bg else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {VW:.1f} {VH:.1f}" width="{VW:.0f}" height="{VH:.0f}" role="img" aria-label="Team Africa Ventures">'
            f'{bgrect}<g transform="translate({pad} {pad})">{body}</g></svg>')

def mark_only(line_color, seed='#EA5B31', bg=None, stroke=40, pad=0, square=False):
    w = MARK_W
    if square:
        S = 1080; inner = 760
        g = mark_group((S - inner) / 2, (S - inner * MARK_H / MARK_W) / 2, inner, line_color, seed, stroke)
        return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {S} {S}" width="{S}" height="{S}" role="img" aria-label="Team Africa Ventures"><rect width="{S}" height="{S}" fill="{bg}"/>{g}</svg>'
    g = mark_group(pad, pad, w, line_color, seed, stroke)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w + 2*pad} {MARK_H + 2*pad}" width="{w + 2*pad}" height="{MARK_H + 2*pad}" role="img" aria-label="Team Africa Ventures mark">{g}</svg>'

NAVY, WHITE, NIGHT = '#282557', '#FFFFFF', '#17163A'
import os
os.makedirs('kit/logo', exist_ok=True)
files = {
  'kit/logo/tav-logo-navy.svg': lockup(NAVY, NAVY),
  'kit/logo/tav-logo-white.svg': lockup(WHITE, WHITE),
  'kit/logo/tav-logo-black.svg': lockup('#000000', '#000000', seed='#000000'),
  'kit/logo/tav-mark-navy.svg': mark_only(NAVY),
  'kit/logo/tav-mark-white.svg': mark_only(WHITE),
  'kit/logo/tav-app-icon.svg': mark_only(WHITE, bg=NAVY, square=True),
}
for p, s in files.items():
    open(p, 'w').write(s)
    print(p, len(s))
