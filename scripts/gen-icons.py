# Gera os ícones PNG do PWA (assets/icons/) com o mesmo trevo de assets/ssena.svg.
# Uso: python scripts/gen-icons.py   (precisa do Pillow: pip install pillow)
import math
import os
from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "assets", "icons")
BG = (15, 17, 23, 255)
LINE = (20, 83, 45, 255)
YELLOW = (250, 204, 21, 255)
GREEN = (34, 197, 94, 255)


def bezier(p0, p1, p2, p3, n=40):
    pts = []
    for i in range(n + 1):
        t = i / n
        a = (1 - t) ** 3
        b = 3 * (1 - t) ** 2 * t
        c = 3 * (1 - t) * t ** 2
        d = t ** 3
        pts.append((a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]))
    return pts


# Mesma folha (coração) do SVG, com a ponta no centro do trevo.
LEAF = (
    bezier((0, 0), (-3, -4), (-21, -14), (-21, -28))
    + bezier((-21, -28), (-21, -40), (-6, -43), (0, -32))
    + bezier((0, -32), (6, -43), (21, -40), (21, -28))
    + bezier((21, -28), (21, -14), (3, -4), (0, 0))
)


def leaf(angle, scale, cx, cy):
    r = math.radians(angle)
    cos, sin = math.cos(r), math.sin(r)
    return [(cx + (x * cos - y * sin) * scale, cy + (x * sin + y * cos) * scale) for x, y in LEAF]


def draw_icon(size, content=0.82, rounded=True, background=True):
    ss = 4  # supersampling para bordas suaves
    S = size * ss
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if background:
        if rounded:
            d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=BG)
        else:
            d.rectangle([0, 0, S, S], fill=BG)
    scale = S * content / 100
    cx = cy = S / 2
    lw = max(1, int(3.2 * scale))
    # Cabinho
    stem = bezier((4, 4), (10, 13), (22, 30), (30, 44))
    d.line([(cx + x * scale, cy + y * scale) for x, y in stem], fill=LINE, width=int(5 * scale), joint="curve")
    for ang, col in ((-45, YELLOW), (45, GREEN), (135, YELLOW), (-135, GREEN)):
        pts = leaf(ang, scale, cx, cy)
        d.polygon(pts, fill=col)
        d.line(pts + [pts[0]], fill=LINE, width=lw, joint="curve")
    return img.resize((size, size), Image.LANCZOS)


os.makedirs(OUT, exist_ok=True)
draw_icon(192).save(os.path.join(OUT, "icon-192.png"))
draw_icon(512).save(os.path.join(OUT, "icon-512.png"))
draw_icon(512, content=0.6, rounded=False).save(os.path.join(OUT, "icon-maskable-512.png"))
draw_icon(180, rounded=False).save(os.path.join(OUT, "apple-touch-icon.png"))
print("Ícones gerados em", OUT)
