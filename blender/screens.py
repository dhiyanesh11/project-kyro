"""Images for in-room displays, signs and decals (drawn once, used as emissive textures)."""
from __future__ import annotations

import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent
FONTS = ROOT.parent / "node_modules/@fontsource"
OUT = ROOT / ".work" / "screens"
CYAN, GOLD, RED, GREEN, INK = (102, 230, 255), (255, 209, 64), (255, 77, 82), (89, 255, 140), (6, 9, 18)


def font(size, family="b612", weight=700):
    size = int(size * (0.72 if family == "b612" else 1.12))
    f = FONTS / family / "files" / f"{family}-latin-{weight}-normal.woff"
    return ImageFont.truetype(str(f), size)


def _canvas(w, h, bg=(7, 14, 30)):
    im = Image.new("RGB", (w, h), bg)
    return im, ImageDraw.Draw(im)


def _save(im, name):
    OUT.mkdir(parents=True, exist_ok=True)
    p = OUT / f"{name}.png"
    im.save(p)
    return p


def _grid(d, w, h, step, col=(18, 40, 70)):
    for x in range(0, w, step):
        d.line([(x, 0), (x, h)], fill=col, width=1)
    for y in range(0, h, step):
        d.line([(0, y), (w, y)], fill=col, width=1)


def vitals(seed=1):
    r = random.Random(seed)
    im, d = _canvas(640, 400, (4, 10, 20))
    _grid(d, 640, 400, 40, (12, 30, 40))
    rows = [("HR", GREEN, 72 + r.randint(-6, 8)), ("SpO2", CYAN, 97 + r.randint(0, 2)), ("RESP", GOLD, 14 + r.randint(-2, 3))]
    for i, (lab, col, val) in enumerate(rows):
        y0 = 30 + i * 120
        pts = []
        for x in range(20, 470, 3):
            t = (x + seed * 37) / 60
            if lab == "HR":
                ph = t % 1.0
                y = 50 - (60 if 0.42 < ph < 0.46 else -18 if 0.46 < ph < 0.5 else 8 * math.sin(ph * 6))
            else:
                y = 50 + 28 * math.sin(t * (2 if lab == "SpO2" else 0.8))
            pts.append((x, y0 + y))
        d.line(pts, fill=col, width=4)
        d.text((490, y0 + 6), lab, font=font(30), fill=col)
        d.text((490, y0 + 36), str(val), font=font(64), fill=col)
    return _save(im, f"vitals_{seed}")


def console(kind: str, seed=0):
    r = random.Random(seed)
    im, d = _canvas(800, 480)
    _grid(d, 800, 480, 32)
    d.rectangle([0, 0, 800, 44], fill=(10, 30, 56))
    d.text((18, 6), kind.upper(), font=font(30), fill=CYAN)
    d.text((620, 6), "Day 2", font=font(30), fill=GOLD)
    if kind == "nav":
        cx, cy = 400, 270
        for rr in (60, 120, 180):
            d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=CYAN, width=2)
        d.line([(cx - 200, cy), (cx + 200, cy)], fill=(40, 90, 120), width=2)
        d.line([(cx, cy - 200), (cx, cy + 200)], fill=(40, 90, 120), width=2)
        d.line([(cx, cy), (cx + 150, cy - 110)], fill=GOLD, width=4)
        d.ellipse([cx + 140, cy - 120, cx + 160, cy - 100], fill=GOLD)
        d.text((cx + 168, cy - 130), "KEPLER-452b", font=font(26), fill=GOLD)
    elif kind == "systems":
        for i, (lab, v) in enumerate((("REACTOR", 0.92), ("LIFE SUPPORT", 0.99), ("HULL", 1.0), ("FUEL", 0.74), ("PODS", 0.05))):
            y = 80 + i * 76
            d.text((30, y), lab, font=font(30), fill=(180, 200, 230))
            d.rectangle([300, y + 8, 740, y + 34], outline=(40, 80, 120), width=2)
            col = GREEN if v > 0.8 else GOLD if v > 0.3 else RED
            d.rectangle([302, y + 10, 302 + int(436 * v), y + 32], fill=col)
    elif kind == "ship":
        d.polygon([(400, 70), (450, 150), (450, 420), (350, 420), (350, 150)], outline=CYAN, width=3)
        for y in range(170, 410, 12):
            for x in range(360, 440, 10):
                d.rectangle([x, y, x + 6, y + 7], fill=GOLD if r.random() < 0.06 else (30, 50, 80))
        d.rectangle([396, 160, 404, 168], fill=RED)
        d.text((480, 200), "Pods ready", font=font(28), fill=CYAN)
        d.text((480, 236), "100,000", font=font(52), fill=GOLD)
    elif kind == "radar":
        cx, cy = 400, 262
        d.ellipse([cx - 200, cy - 200, cx + 200, cy + 200], fill=(6, 30, 18), outline=GREEN, width=3)
        for rr in (60, 130):
            d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=(30, 120, 60), width=2)
        for a in range(0, 70, 2):
            ang = math.radians(-60 + a)
            d.line([(cx, cy), (cx + 200 * math.cos(ang), cy + 200 * math.sin(ang))], fill=(20, 80 + a * 2, 40), width=3)
        for _ in range(22):
            ang, rr = r.random() * 6.28, r.random() * 180
            d.ellipse([cx + rr * math.cos(ang) - 4, cy + rr * math.sin(ang) - 4, cx + rr * math.cos(ang) + 4, cy + rr * math.sin(ang) + 4], fill=GREEN)
    elif kind == "comms":
        for i in range(9):
            y = 70 + i * 44
            d.rectangle([24, y, 776, y + 34], fill=(12, 26, 48))
            d.text((36, y + 2), f"CH-{i + 1:02d}   {'ONLINE' if r.random() > 0.2 else 'STANDBY'}", font=font(26), fill=CYAN if i % 3 else GOLD)
    elif kind == "weather":
        for i in range(60):
            x = 40 + i * 12
            h = 100 + 70 * math.sin(i / 6 + seed) + r.random() * 20
            d.rectangle([x, 400 - h, x + 8, 400], fill=(40, 120, 200))
        d.text((40, 70), "LAUNCH WINDOW: GO", font=font(40), fill=GREEN)
    return _save(im, f"console_{kind}_{seed}")


def sign(text: str, name: str, color=CYAN, w=1400, h=220, sub: str | None = None):
    im, d = _canvas(w, h, (8, 14, 28))
    d.rectangle([6, 6, w - 7, h - 7], outline=color, width=6)
    f = font(int(h * (0.5 if sub else 0.66)), "sofia-sans-extra-condensed", 800)
    bb = d.textbbox((0, 0), text, font=f)
    d.text(((w - bb[2]) / 2, (h * (0.38 if sub else 0.5)) - (bb[3] + bb[1]) / 2), text, font=f, fill=color)
    if sub:
        f2 = font(int(h * 0.22))
        bb = d.textbbox((0, 0), sub, font=f2)
        d.text(((w - bb[2]) / 2, h * 0.68), sub, font=f2, fill=(200, 215, 240))
    return _save(im, name)


def nameplate(pod: int):
    im, d = _canvas(512, 128, (226, 230, 236))
    d.rectangle([0, 0, 511, 127], outline=(120, 130, 146), width=5)
    d.text((28, 22), str(pod), font=font(110, "sofia-sans-extra-condensed", 800), fill=(18, 26, 42))
    d.ellipse([214, 52, 238, 76], fill=(40, 170, 96))
    d.text((254, 40), "Ready", font=font(60, weight=400), fill=(50, 60, 78))
    return _save(im, f"plate_{pod}")


def star_chart():
    r = random.Random(4)
    im, d = _canvas(2048, 2048, (4, 8, 22))
    c = 1024
    for rr in range(160, 1024, 160):
        d.ellipse([c - rr, c - rr, c + rr, c + rr], outline=(30, 70, 120), width=3)
    for a in range(0, 360, 15):
        ang = math.radians(a)
        d.line([(c, c), (c + 1020 * math.cos(ang), c + 1020 * math.sin(ang))], fill=(22, 50, 90), width=2)
    pts = []
    for _ in range(900):
        x, y = r.randint(0, 2047), r.randint(0, 2047)
        s = r.choice((2, 2, 3, 4, 6))
        d.ellipse([x - s, y - s, x + s, y + s], fill=(220, 235, 255))
        pts.append((x, y))
    for _ in range(12):  # compact constellations, not lines across the room
        cx0, cy0 = r.randint(200, 1848), r.randint(200, 1848)
        group = [(cx0 + r.randint(-170, 170), cy0 + r.randint(-170, 170)) for _ in range(5)]
        d.line(group, fill=CYAN, width=3)
        for gx, gy in group:
            d.ellipse([gx - 6, gy - 6, gx + 6, gy + 6], fill=(230, 245, 255))
    d.ellipse([c + 520, c - 300, c + 560, c - 260], fill=GOLD)
    d.text((c + 575, c - 318), "KEPLER-452b", font=font(64), fill=GOLD)
    return _save(im, "star_chart")


def slide_survival():
    im, d = _canvas(1600, 900, (10, 24, 44))
    d.text((80, 70), "SURVIVAL 101", font=font(150), fill=GOLD)
    for i, t in enumerate(("1  WATER FIRST", "2  SHELTER BEFORE DARK", "3  FIRE = WARMTH + LIGHT", "4  SIGNAL, DON'T WANDER")):
        d.text((100, 300 + i * 120), t, font=font(76), fill=(225, 235, 255))
    return _save(im, "slide_survival")


def recipe_board():
    im, d = _canvas(1200, 700, (20, 22, 26))
    d.text((60, 40), "Today", font=font(96), fill=GOLD)
    for i, t in enumerate(("07:00  Oat porridge, dates", "12:30  Garden salad, lentils", "19:00  Spiced rice and dal", "All day  Roasted chickpeas")):
        d.text((70, 200 + i * 110), t, font=font(60), fill=(230, 235, 240))
    return _save(im, "recipe_board")


def reactor_panel():
    im, d = _canvas(900, 500, (4, 14, 24))
    d.text((40, 30), "Reactor core", font=font(70), fill=CYAN)
    d.text((40, 120), "Output 92%", font=font(60), fill=GREEN)
    d.text((40, 200), "Plasma 4,210 K", font=font(60), fill=GOLD)
    d.text((40, 280), "Coolant steady", font=font(60), fill=GREEN)
    d.rectangle([40, 380, 860, 440], outline=CYAN, width=4)
    d.rectangle([44, 384, 44 + int(812 * 0.92), 436], fill=CYAN)
    return _save(im, "reactor_panel")


def crate_label(code: str, color=(240, 180, 60)):
    im = Image.new("RGB", (512, 256), color)
    d = ImageDraw.Draw(im)
    d.rectangle([10, 10, 501, 245], outline=INK, width=8)
    d.text((40, 40), code, font=font(110), fill=INK)
    d.text((40, 170), "ARK-100K cargo", font=font(48), fill=INK)
    return _save(im, f"crate_{code}")


def book_spines(seed=2):
    """1024x512 strip of book spines (for library shelves)."""
    r = random.Random(seed)
    im = Image.new("RGB", (1024, 512), (40, 24, 16))
    d = ImageDraw.Draw(im)
    x = 0
    pal = [(120, 30, 30), (30, 60, 110), (30, 90, 60), (140, 100, 40), (90, 40, 90), (180, 150, 110), (60, 60, 70), (160, 70, 30)]
    while x < 1024:
        w = r.randint(14, 34)
        h = r.randint(380, 500)
        c = r.choice(pal)
        c = tuple(min(255, int(v * r.uniform(0.8, 1.25))) for v in c)
        d.rectangle([x, 512 - h, x + w - 2, 512], fill=c)
        for yb in (512 - h + 30, 512 - 60):
            d.rectangle([x + 2, yb, x + w - 4, yb + 6], fill=(210, 170, 80))
        x += w
    return _save(im.filter(ImageFilter.SMOOTH), f"books_{seed}")


def build_all():
    out = {}
    for s in (1, 2, 3, 4):
        out[f"vitals_{s}"] = vitals(s)
    for i, k in enumerate(("nav", "systems", "ship", "radar", "comms", "weather")):
        out[f"console_{k}"] = console(k, i)
    out["star_chart"] = star_chart()
    out["slide"] = slide_survival()
    out["recipe"] = recipe_board()
    out["reactor"] = reactor_panel()
    out["books"] = book_spines()
    for code, col in (("A-01", (240, 180, 60)), ("MED-7", (230, 230, 235)), ("H2O", (90, 170, 230)), ("SEED", (120, 200, 110))):
        out[f"crate_{code}"] = crate_label(code, col)
    out["sign_deck"] = sign("Crew deck 4", "sign_deck", sub="Pods 109 to 132")
    out["sign_med"] = sign("Med bay", "sign_med", (255, 90, 90))
    out["sign_galley"] = sign("Galley and pantry", "sign_galley", (255, 209, 64))
    out["sign_cargo"] = sign("Cargo hold B", "sign_cargo", (255, 209, 64))
    out["sign_lib"] = sign("Library", "sign_lib", (255, 209, 64))
    out["sign_garden"] = sign("Garden", "sign_garden", (89, 255, 140))
    out["sign_engine"] = sign("Engine bay", "sign_engine", (102, 230, 255), sub="Engineering crew only")
    out["sign_obs"] = sign("Observation deck", "sign_obs")
    for pod in range(109, 133):
        out[f"plate_{pod}"] = nameplate(pod)
    return out


if __name__ == "__main__":
    print(len(build_all()), "images")
