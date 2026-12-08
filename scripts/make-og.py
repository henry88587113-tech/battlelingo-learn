#!/usr/bin/env python3
"""Draw public/og.png — the 1200x630 social card for BattleLingo Learn.

No network, no external assets: everything is drawn with Pillow.
Run: python3 scripts/make-og.py
"""
from __future__ import annotations

import math
import os

from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 1200, 630
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public", "og.png")

LATIN_BOLD = "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"
LATIN_REG = "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"
KO_REG = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf"

INK = (10, 11, 15)
BRAND = (43, 75, 255)
ACCENT = (255, 59, 92)
WHITE = (255, 255, 255)


def font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size)


def radial_glow(size, center, radius, color, strength=1.0) -> Image.Image:
    """A soft radial glow as an RGBA layer."""
    layer = Image.new("RGBA", size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    steps = 26
    for i in range(steps, 0, -1):
        r = radius * i / steps
        alpha = int(255 * strength * (1 - i / steps) ** 1.6)
        draw.ellipse(
            [center[0] - r, center[1] - r * 0.72, center[0] + r, center[1] + r * 0.72],
            fill=color + (alpha,),
        )
    return layer.filter(ImageFilter.GaussianBlur(38))


def main() -> None:
    img = Image.new("RGB", (W, H), INK)

    # glows
    img = Image.alpha_composite(img.convert("RGBA"), radial_glow((W, H), (150, -40), 620, BRAND, 0.95)).convert("RGB")
    img = Image.alpha_composite(img.convert("RGBA"), radial_glow((W, H), (1080, 90), 520, ACCENT, 0.72)).convert("RGB")

    # faint grid
    grid = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(grid)
    for x in range(0, W, 56):
        gd.line([(x, 0), (x, H)], fill=(255, 255, 255, 12))
    for y in range(0, H, 56):
        gd.line([(0, y), (W, y)], fill=(255, 255, 255, 12))
    img = Image.alpha_composite(img.convert("RGBA"), grid).convert("RGB")

    d = ImageDraw.Draw(img)

    # logo mark — rounded square with gradient
    mx, my, ms, mr = 84, 78, 74, 20
    mark = Image.new("RGBA", (ms, ms), (0, 0, 0, 0))
    for i in range(ms):
        t = i / (ms - 1)
        col = tuple(int(BRAND[c] + (ACCENT[c] - BRAND[c]) * t) for c in range(3))
        ImageDraw.Draw(mark).line([(0, i), (ms, i)], fill=col + (255,))
    mask = Image.new("L", (ms * 4, ms * 4), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, ms * 4 - 1, ms * 4 - 1], radius=mr * 4, fill=255)
    mask = mask.resize((ms, ms), Image.LANCZOS)
    img.paste(mark, (mx, my), mask)
    d = ImageDraw.Draw(img)
    d.text((mx + ms / 2, my + ms / 2 + 1), "B", font=font(LATIN_BOLD, 46), fill=WHITE, anchor="mm")

    # wordmark
    d.text((mx + ms + 22, my + 6), "BattleLingo", font=font(LATIN_BOLD, 38), fill=WHITE)
    wm_w = d.textlength("BattleLingo", font=font(LATIN_BOLD, 38))
    d.text((mx + ms + 34 + wm_w, my + 12), "Learn", font=font(LATIN_REG, 32), fill=(170, 178, 205))

    # headline
    d.text((84, 196), "Korean grammar,", font=font(LATIN_BOLD, 70), fill=WHITE)
    d.text((84, 274), "one confusing pair", font=font(LATIN_BOLD, 70), fill=(190, 201, 255))
    d.text((84, 352), "at a time.", font=font(LATIN_BOLD, 70), fill=WHITE)

    # Korean sample chip (drawn on an overlay so the translucent fill works)
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    chip_text = "은/는  ·  이/가  ·  에/에서"
    f_ko = font(KO_REG, 34)
    tw = od.textlength(chip_text, font=f_ko)
    od.rounded_rectangle(
        [84, 466, 84 + tw + 56, 466 + 64],
        radius=32,
        outline=(255, 255, 255, 80),
        width=2,
        fill=(255, 255, 255, 18),
    )
    od.text((84 + 28, 466 + 32), chip_text, font=f_ko, fill=(255, 255, 255, 240), anchor="lm")
    img = Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")
    d = ImageDraw.Draw(img)

    # footer line
    d.text((84, 578), "10 lessons  ·  1 quiz each  ·  battlelingo.com", font=font(LATIN_REG, 24), fill=(150, 158, 182))
    d.text((W - 84, 578), "Free  ·  no sign-up", font=font(LATIN_BOLD, 24), fill=(140, 245, 190), anchor="ra")

    img.convert("RGB").save(OUT, "PNG", optimize=True)
    print("wrote", OUT, os.path.getsize(OUT), "bytes")


if __name__ == "__main__":
    main()
