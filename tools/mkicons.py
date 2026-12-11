#!/usr/bin/env python3
"""Home-screen icons and the link-preview image.

The icons redraw the inline SVG favicon in index.html: a 64-unit green tile
with five senna-yellow petals around a milkweed-orange center. Phones won't
take an SVG for the home screen, so this draws it as PNGs at the sizes they
ask for.

The preview image (og-image.jpg, 1200x630) draws the actual bed plan from
data.js in July bloom, so re-run this after the design changes a lot.

usage: python tools/mkicons.py
"""
import json
import math
import os

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "icons")

GREEN, PETAL, CENTER = (60, 102, 56), (242, 192, 24), (232, 98, 31)
CREAM, INK, MUTED = (244, 239, 227), (42, 40, 35), (119, 111, 97)
SOIL, WOOD, PATH, STONE, FOLIAGE = (220, 197, 156), (160, 119, 80), (214, 200, 168), (179, 173, 162), (111, 154, 91)
SS = 8  # icons: draw this many times too big, then scale down, for smooth edges

# Keep in step with the favicon <svg> in index.html.
PETAL_DIST, PETAL_RX, PETAL_RY, CENTER_R = 13, 7, 11, 7.5


def ellipse_poly(cx, cy, rx, ry, rot=0.0, n=96):
    c, s = math.cos(rot), math.sin(rot)
    return [(cx + rx * math.cos(t) * c - ry * math.sin(t) * s, cy + rx * math.cos(t) * s + ry * math.sin(t) * c)
            for t in (2 * math.pi * i / n for i in range(n))]


def draw_mark(d, cx, cy, u):
    """The flower, centered at (cx, cy); u = one favicon unit in pixels."""
    for k in range(5):
        a = 2 * math.pi * k / 5
        px, py = cx + PETAL_DIST * u * math.sin(a), cy - PETAL_DIST * u * math.cos(a)
        d.polygon(ellipse_poly(px, py, PETAL_RX * u, PETAL_RY * u, a), fill=PETAL)
    d.ellipse((cx - CENTER_R * u, cy - CENTER_R * u, cx + CENTER_R * u, cy + CENTER_R * u), fill=CENTER)


def mark(size, scale=1.0):
    """The flower on a full-bleed green square. scale shrinks the art about the center."""
    n = size * SS
    im = Image.new("RGB", (n, n), GREEN)
    draw_mark(ImageDraw.Draw(im), n / 2, n / 2, n / 64 * scale)
    return im.resize((size, size), Image.LANCZOS)


def rounded(im, radius):
    """The plain ("any") icon: the favicon's rounded tile, transparent outside."""
    size = im.size[0]
    m = Image.new("L", (size * SS, size * SS), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, size * SS - 1, size * SS - 1), radius * SS, fill=255)
    out = im.convert("RGBA")
    out.putalpha(m.resize((size, size), Image.LANCZOS))
    return out


# ───────────────────────────────────────────── preview image
def load_data():
    with open(os.path.join(ROOT, "data.js"), encoding="utf-8") as f:
        src = f.read()
    body = src[src.index("const GARDEN_DATA =") + len("const GARDEN_DATA ="):].strip().rstrip(";")
    return json.loads(body)


def font(names, size):
    for n in names:
        for p in (n, os.path.join("C:/Windows/Fonts", n), os.path.join("/usr/share/fonts/truetype/dejavu", n)):
            if os.path.exists(p):
                return ImageFont.truetype(p, size)
    return ImageFont.load_default(size)


def hexrgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def og_image(data, month=7):
    K = 2  # supersample
    W, H = 1200 * K, 630 * K
    im = Image.new("RGB", (W, H), CREAM)
    d = ImageDraw.Draw(im, "RGBA")

    # header band with the mark and title
    d.rectangle((0, 0, W, 168 * K), fill=GREEN)
    tile = rounded(mark(112), 24)
    im.paste(tile.resize((112 * K, 112 * K), Image.LANCZOS), (56 * K, 28 * K), tile.resize((112 * K, 112 * K), Image.LANCZOS))
    serif_b = font(["georgiab.ttf", "DejaVuSerif-Bold.ttf"], 66 * K)
    sans = font(["segoeui.ttf", "DejaVuSans.ttf"], 27 * K)
    d.text((196 * K, 30 * K), "Pollinator Garden", font=serif_b, fill=(255, 251, 232))
    d.text((199 * K, 112 * K), "Native pollinator bed designer & tracker · zone 9a Florida", font=sans, fill=(223, 233, 211))

    # the bed plan, to scale
    bed, plants = data["bed"], {p["id"]: p for p in data["plants"]}
    L = bed["lengthIn"]
    st = sorted(bed["stations"], key=lambda s: s["x"])

    def depth(x):
        if x <= st[0]["x"]:
            return st[0]["d"]
        for a, b in zip(st, st[1:]):
            if x <= b["x"]:
                t = (x - a["x"]) / ((b["x"] - a["x"]) or 1)
                return a["d"] + (b["d"] - a["d"]) * (1 - math.cos(math.pi * t)) / 2
        return st[-1]["d"]

    s = 1100 * K / L
    ox, oy = 50 * K, 232 * K
    X, Y = (lambda x: ox + x * s), (lambda y: oy + y * s)
    d.polygon([(X(0), Y(0)), (X(L), Y(0))] + [(X(x), Y(depth(x))) for x in range(L, -1, -6)], fill=SOIL)
    paths = bed.get("paths") or {}
    f0 = paths.get("fenceIn", 0)
    if f0:
        d.rectangle((X(0), Y(0), X(L), Y(f0)), fill=PATH)
        for x in range(11, L, 22):
            d.ellipse((X(x - 8), Y(f0 / 2 - 6), X(x + 8), Y(f0 / 2 + 6)), fill=STONE)
    for c in paths.get("crossings", []):
        d.rectangle((X(c["x"] - c["w"] / 2), Y(0), X(c["x"] + c["w"] / 2), Y(depth(c["x"]))), fill=PATH)
        for y in range(int(f0) + 11, int(depth(c["x"])) - 4, 22):
            d.ellipse((X(c["x"] - 7), Y(y - 7), X(c["x"] + 7), Y(y + 7)), fill=STONE)
    d.rectangle((X(0), Y(-7), X(L), Y(0)), fill=WOOD)
    for x in range(0, L + 1, 96):
        d.rectangle((X(x - 2), Y(-9), X(x + 2), Y(0)), fill=(125, 90, 58))

    live = [p for p in data["placements"] if p["status"] not in ("dead", "removed") and p["plantId"] in plants]
    live.sort(key=lambda p: (plants[p["plantId"]]["tier"] == "vine", -plants[p["plantId"]]["spreadIn"]))
    for p in live:
        pl = plants[p["plantId"]]
        r = pl["spreadIn"] / 2
        bloom = month in pl["bloom"]
        col = hexrgb(pl["color"]) if bloom else FOLIAGE
        fill = col + ((225,) if bloom else (150,))
        if pl["tier"] == "vine":
            d.ellipse((X(p["x"] - r), Y(p["y"] - 5), X(p["x"] + r), Y(p["y"] + 5)), fill=fill)
        else:
            d.ellipse((X(p["x"] - r), Y(p["y"] - r), X(p["x"] + r), Y(p["y"] + r)), fill=fill, outline=(0, 0, 0, 40), width=K)
            if not bloom:
                q = min(3.2, r * .3)
                d.ellipse((X(p["x"] - q), Y(p["y"] - q), X(p["x"] + q), Y(p["y"] + q)), fill=hexrgb(pl["color"]))

    # caption
    species = {p["plantId"] for p in live}
    milk = sum(1 for p in live if plants[p["plantId"]]["botanical"].startswith("Asclepias"))
    native = sum(1 for sp in species if plants[sp]["native"])
    cap = f"{len(live)} plants · {len(species)} species · {milk} milkweeds · {round(100 * native / max(1, len(species)))}% native"
    serif = font(["georgia.ttf", "DejaVuSerif.ttf"], 34 * K)
    small = font(["segoeui.ttf", "DejaVuSans.ttf"], 23 * K)
    yb = Y(max(s_["d"] for s_ in st)) + 44 * K
    d.text((50 * K, yb), cap, font=serif, fill=INK)
    d.text((52 * K, yb + 52 * K), "Plan · yard map with sun & shade · bloom calendar · plant tracker · habitat checklists",
           font=small, fill=MUTED)
    return im.resize((1200, 630), Image.LANCZOS)


def main():
    os.makedirs(OUT, exist_ok=True)
    rounded(mark(192), 42).save(os.path.join(OUT, "icon-192.png"))
    rounded(mark(512), 112).save(os.path.join(OUT, "icon-512.png"))
    # maskable: full bleed, art inside the 80% safe zone
    mark(512, scale=0.78).save(os.path.join(OUT, "maskable-512.png"))
    # iOS rounds the corners itself and doesn't want transparency
    mark(180, scale=0.92).save(os.path.join(OUT, "apple-touch-icon.png"))
    og_image(load_data()).save(os.path.join(ROOT, "og-image.jpg"), quality=88, optimize=True, progressive=True)
    for f in ("icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png", "og-image.jpg"):
        print(f, os.path.getsize(os.path.join(ROOT, f)), "bytes")


if __name__ == "__main__":
    main()
