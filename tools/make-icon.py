#!/usr/bin/env python3
"""Render desktop/app.ico and the web favicon mark (256px PNG) from one drawing."""
import os

from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT_ICO = os.path.join(ROOT, "desktop", "app.ico")

BG = (11, 18, 32)
GREEN = (91, 211, 90)
GREEN_DARK = (63, 182, 63)
DARK = (6, 33, 10)


def draw(size: int) -> Image.Image:
    scale = 8
    s = size * scale
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = int(s * 0.22)
    d.rounded_rectangle([0, 0, s - 1, s - 1], radius=r, fill=BG)
    # leaf body
    cx, cy = s * 0.5, s * 0.52
    w, h = s * 0.42, s * 0.50
    d.ellipse([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], fill=GREEN)
    # notch + stem
    d.ellipse([cx - w * 0.20, cy - h * 0.16, cx + w * 0.20, cy + h * 0.20], fill=BG)
    d.line([(cx, cy + h * 0.05), (cx, cy + h * 0.52)], fill=GREEN_DARK, width=int(s * 0.035))
    # highlight
    d.arc([cx - w * 0.42, cy - h * 0.46, cx + w * 0.10, cy + h * 0.02], 200, 320, fill=(180, 245, 180), width=int(s * 0.028))
    return img.resize((size, size), Image.LANCZOS)


def main() -> None:
    sizes = [16, 24, 32, 48, 64, 128, 256]
    images = [draw(n) for n in sizes]
    images[-1].save(OUT_ICO, format="ICO", sizes=[(n, n) for n in sizes])
    print(f"wrote {OUT_ICO}")


if __name__ == "__main__":
    main()
