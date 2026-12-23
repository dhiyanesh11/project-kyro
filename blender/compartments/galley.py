"""Compartment: galley. Geometry and lights only; page text lives in apps/web/src/compartments/galley.ts."""
import math

import kit
from mathutils import Vector
from roomkit import *  # noqa: F403
import detail


def pot(x, y, z, r, h, metal, lid=False):
    """Saucepan with a rolled rim, two riveted handles and, if big enough, a lid."""
    o = kit.lathe("pot", [(0.0, 0.0), (r * 0.94, 0.0), (r, 0.02), (r, h), (r + 0.012, h), (r + 0.012, h + 0.008), (r - 0.008, h + 0.008), (r - 0.008, 0.02), (0.0, 0.018)], 36, metal)
    o.location = (x, y, z)
    for s in (1, -1):
        torus("pothandle", 0.045, 0.009, (x + s * (r + 0.02), y, z + h * 0.78), metal, segs=18, sides=6)
    if lid:
        kit.lathe("lid", [(r + 0.006, h + 0.01), (r * 0.7, h + 0.035), (0.0, h + 0.045)], 36, metal).location = (x, y, z)
        kit.sphere("lidknob", 0.022, (x, y, z + h + 0.062), M("knob", "1a1c22", 0.3, 0.5), segs=14, rings=8)


def pantry(W, D):
    """Stocked by hand, not by copy-paste: runs of one product, odd leftovers, gaps where someone cooked."""
    r = kit.rng(452)
    c = {"shelf": M("shelf", "7a5634", 0.55), "tin": M("tin", "b9bfc8", 0.25, 0.9), "sack": M("sack", "c2a983", 0.95), "glass": M("jar", "cfe4ea", 0.08, transmission=0.85),
         "card": M("carton", "b08a5c", 0.85), "white": M("pk_white", "e8e4da", 0.6), "dark": M("knob", "1a1c22", 0.3, 0.5), "wicker": M("wicker", "9a6d3c", 0.9)}
    labels = [M(f"label_{h}", h, 0.5) for h in ("a8342b", "2f6b4a", "d19a2a", "2d5a86", "7a3f63", "c7683a")]
    fill = [M(f"fill_{h}", h, 0.8) for h in ("d8a24a", "8c3b22", "e6dcc0", "5a7a34", "3b2416", "c9612f")]
    mats = list(c.values()) + labels + fill
    ix = {id(m): i for i, m in enumerate(mats)}
    it, y0 = [], D / 2 - 0.3

    def add(shape, loc, m, **k):
        it.append({"shape": shape, "loc": loc, "mat": ix[id(m)], **k})

    def cyl(x, y, z, rad, h, m, segs=16, **k):
        add("cyl", (x, y, z + h / 2), m, r=rad, h=h, segs=segs, **k)

    def tin(x, z, room):
        lab = r.choice(labels)
        rad = r.choice((0.05, 0.062, 0.075))
        h = rad * r.uniform(2.0, 2.9)
        for i in range(2 if room > h * 2.1 and r.random() < 0.55 else 1):
            y = y0 - 0.1 + r.uniform(-0.03, 0.02)
            cyl(x, y, z + i * h, rad, h - 0.004, c["tin"])
            cyl(x, y, z + i * h + h * 0.14, rad + 0.002, h * 0.7, lab)
        return rad * 2 + 0.012

    def jar(x, z, room):
        rad, h, y = r.uniform(0.055, 0.085), r.uniform(0.15, 0.26), y0 - 0.1
        cyl(x, y, z, rad, h, c["glass"], 18)
        cyl(x, y, z + 0.008, rad * 0.93, h * r.uniform(0.35, 0.85), r.choice(fill), 18)
        cyl(x, y, z + h, rad * 0.9, 0.022, r.choice((c["dark"], c["tin"], labels[2])), 18)
        return rad * 2 + 0.02

    def sack(x, z, room):
        w, h = r.uniform(0.13, 0.19), r.uniform(0.2, 0.3)
        add("ico", (x + w / 2 - 0.05, y0 - 0.04, z + h * 0.46), c["sack"], r=0.5, subd=3, scale=(w * 1.3, w * 1.15, h), rot=(0, r.uniform(-0.08, 0.08), r.uniform(0, 3)))
        cyl(x + w / 2 - 0.05, y0 - 0.04, z + h * 0.88, 0.03, 0.07, c["sack"], 10, r2=0.055)
        return w * 1.35 + 0.02

    def carton(x, z, room):
        w, d, h = r.uniform(0.1, 0.2), r.uniform(0.12, 0.26), r.uniform(0.14, min(0.32, room - 0.06))
        m = r.choice((c["card"], c["white"], labels[r.randrange(6)]))
        rot = (0, 0, r.uniform(-0.12, 0.12))
        add("box", (x + w / 2 - 0.05, y0 - 0.06, z + h / 2), m, size=(w, d, h), rot=rot, bevel=0.004)
        add("box", (x + w / 2 - 0.05, y0 - 0.06 - d / 2 - 0.001, z + h * 0.6), c["white"] if m is not c["white"] else labels[r.randrange(6)], size=(w * 0.7, 0.004, h * 0.34), rot=rot)
        return w + 0.02

    def bottle(x, z, room):
        rad, h, y, m = r.uniform(0.032, 0.045), r.uniform(0.17, 0.23), y0 - 0.1, r.choice((c["glass"], fill[3], fill[4]))
        cyl(x, y, z, rad, h, m, 14)
        cyl(x, y, z + h, rad, 0.05, m, 14, r2=rad * 0.35)
        cyl(x, y, z + h + 0.05, rad * 0.4, 0.05, c["dark"], 10)
        cyl(x, y, z + h * 0.25, rad + 0.002, h * 0.42, r.choice((c["white"], labels[1])), 14)
        return rad * 2 + 0.018

    def basket(x, z, room):
        w = 0.36
        for dx, dy, sx, sy in ((0, -0.15, w, 0.02), (0, 0.15, w, 0.02), (-w / 2, 0, 0.02, 0.3), (w / 2, 0, 0.02, 0.3)):
            add("box", (x + w / 2 + dx, y0 - 0.05 + dy, z + 0.08), c["wicker"], size=(sx, sy, 0.16))
        m = r.choice((fill[0], fill[1], fill[3], fill[5]))
        for i in range(15):
            s = r.uniform(0.038, 0.055)
            add("ico", (x + 0.06 + (i % 5) * 0.06 + r.uniform(-0.01, 0.01), y0 - 0.15 + (i // 5) * 0.1, z + 0.12 + r.uniform(0, 0.045)), m, r=s, subd=2)
        return w + 0.05

    kinds = [tin, jar, sack, carton, bottle, basket]
    for row, z in enumerate((0.12, 0.64, 1.12, 1.6, 2.08)):
        room = 0.44
        add("box", (0, y0, z), c["shelf"], size=(W - 1.0, 0.5, 0.036), bevel=0.004)
        add("box", (0, y0 - 0.25, z + 0.06), c["tin"], size=(W - 1.0, 0.008, 0.014))
        x, last = -W / 2 + 0.62, None
        weights = ((1, 1, 5, 3, 0, 4), (3, 3, 2, 3, 1, 2), (5, 5, 0, 2, 3, 1), (4, 6, 0, 3, 5, 0), (2, 2, 1, 6, 2, 1))[row]
        while x < W / 2 - 0.95:
            kind = r.choices(kinds, [0 if k is last else w for k, w in zip(kinds, weights)])[0]
            last = kind
            for _ in range(1 if kind is basket else r.randint(1, 3) if kind is sack else r.randint(2, 7)):
                if x > W / 2 - 0.95:
                    break
                x += kind(x + 0.05, z + 0.018, room)
            x += r.choice((0.03, 0.05, 0.05, 0.14, 0.3))
    for x in (-5.9, -3.0, 0, 3.0, 5.9):
        for dy in (-0.23, 0.22):
            add("box", (x, y0 + dy, 1.2), c["tin"], size=(0.035, 0.035, 2.4))
    kit.batch("pantry", it, mats)


def build():
    W, D, Hh = 13.0, 9.0, 3.0
    tile = kit.grid_mat("gal_wall", H("e7e3da"), H("b9b2a4"), cell=(0.3, 0.15), line=0.01, rough=0.3)
    floor = kit.grid_mat("gal_floor", H("5a5f69"), H("3b3f47"), cell=(0.5, 0.5), rough=0.4, mode="floor")
    shell(W, D, Hh, tile, floor, M("gal_ceil", "e9ecef"))
    ceiling_panels(W, D, Hh, 4, 2, "fff1d6", 7, 70, (1.2, 0.6))
    trim(W, D, 0.06, 0.12, M("base", "2b3550", 0.4))
    ss = M("stainless", "c9ced6", 0.22, 1.0)
    dark = M("range_dark", "2a2d33", 0.4, 0.6)
    # island
    kit.box("island", (5.0, 1.4, 0.92), (0, 0, 0.46), ss, bevel=0.02)
    kit.box("islandTop", (5.2, 1.6, 0.05), (0, 0, 0.94), ss)
    for x, y, r, h, m in ((-2.15, 0.3, 0.2, 0.26, "ss"), (-1.55, 0.42, 0.15, 0.16, "cu"), (-0.75, 0.25, 0.24, 0.2, "ss"), (0.75, 0.4, 0.13, 0.13, "cu"), (1.35, 0.3, 0.19, 0.3, "ss")):
        pot(x, y, 0.965, r, h, ss if m == "ss" else M("copper", "b8683a", 0.25, 1.0), lid=r > 0.18)
    # ranges + hoods on -y wall
    for i in range(4):
        x = -4.5 + i * 2.2
        kit.box("range", (2.0, 0.8, 0.9), (x, -D / 2 + 0.4, 0.45), dark, bevel=0.02)
        for j in range(4):
            kit.cyl("burner", 0.14, 0.03, (x - 0.6 + (j % 2) * 1.2, -D / 2 + 0.25 + (j // 2) * 0.35, 0.92), M("burner", "111111", 0.5, 0.6), segs=20)
        kit.cyl("flame", 0.1, 0.02, (x - 0.6, -D / 2 + 0.25, 0.95), E("flame", "4f9bff", 6), segs=20)
        kit.box("hood", (2.0, 0.9, 0.5), (x, -D / 2 + 0.45, 2.35), ss, bevel=0.03)
    # combi oven stack
    kit.box("oven", (1.0, 0.9, 1.9), (4.8, -D / 2 + 0.45, 0.95), ss, bevel=0.03)
    kit.box("ovenwin", (0.6, 0.02, 0.5), (4.8, -D / 2 + 0.89, 1.4), E("ovenwin", "ffa64d", 3))
    pantry(W, D)
    # walk-in fridge door +x
    kit.box("fridge", (0.15, 2.0, 2.4), (W / 2 - 0.08, -1.2, 1.2), ss, bevel=0.03)
    kit.box("fridgewin", (0.02, 0.6, 0.4), (W / 2 - 0.16, -1.2, 1.7), E("fridgewin", "bfe9ff", 2))
    kit.box("fhandle", (0.08, 0.06, 0.8), (W / 2 - 0.2, -0.5, 1.2), M("handle", "202020", 0.3, 0.8))
    kit.screen("recipe", SCR["recipe"], 1.8, 1.05, (-W / 2 + 0.06, -1.5, 1.8), FACE["-x"], 2.2, M("bezel", "2b3140", 0.4))
    plate_text("gal_sign", SCR["sign_galley"], 2.6, 0.4, (-W / 2 + 0.12, 2.0, 2.55), FACE["-x"], 2.0)
    knob = M("knob", "1a1c22", 0.3, 0.5)
    for i in range(4):
        x = -4.5 + i * 2.2
        for k in range(6):
            kit.cyl("knob", 0.035, 0.05, (x - 0.7 + k * 0.28, -D / 2 + 0.82, 0.8), knob, segs=12, rot=(math.pi / 2, 0, 0))
        kit.box("ovendoor", (1.5, 0.02, 0.45), (x, -D / 2 + 0.81, 0.38), M("oven_glass", "20242c", 0.1, 0.6), bevel=0.01)
        kit.cyl("bar", 0.018, 1.4, (x, -D / 2 + 0.85, 0.65), ss, segs=8, rot=(0, math.pi / 2, 0))
        kit.box("hoodlight", (1.4, 0.3, 0.02), (x, -D / 2 + 0.5, 2.09), E("hoodlight", "ffe0b0", 6))
        kit.cyl("duct", 0.2, 0.7, (x, -D / 2 + 0.3, 2.78), ss, segs=16)
    kit.cyl("utrail", 0.015, 8.4, (-1.2, -D / 2 + 0.08, 1.55), ss, segs=8, rot=(0, math.pi / 2, 0))
    for k in range(30):
        x = -5.2 + k * 0.28
        kit.cyl("handle", 0.012, 0.3, (x, -D / 2 + 0.09, 1.38), knob, segs=6)
        if k % 3 == 0:
            kit.cyl("pan", 0.11, 0.04, (x, -D / 2 + 0.09, 1.16), dark, segs=16, rot=(math.pi / 2, 0, 0))
        else:
            kit.box("spatula", (0.07, 0.015, 0.12), (x, -D / 2 + 0.09, 1.18), ss, bevel=0.005)
    for k, x in enumerate((-1.9, 0.1, 1.9)):
        kit.box("board_c", (0.55, 0.38, 0.03), (x, -0.45, 0.985), M("cboard", "a97a45", 0.6), bevel=0.008)
        for j in range(7):
            kit.sphere("veg", 0.045, (x - 0.18 + j * 0.06, -0.45 + 0.07 * ((-1) ** j), 1.04), M(f"veg{(j + k) % 3}", ["d63b2a", "4fbf2a", "e8b021"][(j + k) % 3], 0.35), segs=10, rings=6)
        kit.box("knife", (0.22, 0.03, 0.008), (x + 0.05, -0.62, 1.005), ss)
    for k in range(10):
        kit.box("drawerline", (0.46, 0.012, 0.012), (-2.25 + k * 0.5, 0.71, 0.72), knob)
        kit.box("drawerline", (0.46, 0.012, 0.012), (-2.25 + k * 0.5, -0.71, 0.72), knob)
        kit.box("pull", (0.16, 0.03, 0.025), (-2.25 + k * 0.5, 0.72, 0.82), ss, bevel=0.006)
    detail.door("-x", (-W / 2, 2.8))
    detail.door("+x", (W / 2, 2.8))
    detail.extinguisher("-x", (-W / 2, 0.6))
    detail.vent("+x", (W / 2, 0.9), 2.5, 0.9, 0.4)

    kit.world((0.6, 0.6, 0.6), 0.04)
    return {
        "exposure": -0.3,
        "camera": (-3.2, -1.6, EYE), "start": (1, 0.2, 0),
        "title": "Galley + Pantry", "subtitle": "Feeding the crew for decades",
        "hotspots": [
            ("Pantry wall", "Cans, grains, jars and water. Every shelf is strapped for lift-off.", (0, 4.2, 1.3)),
            ("Cooking line", "Four ranges with induction backups.", (-2.3, -4.1, 1.0)),
            ("Walk-in fridge", "−2 °C. Seeds and fresh greens from the garden.", (6.4, -1.2, 1.4)),
            ("Today’s menu", "Rotates every DAY on the ARK.", (-6.4, -1.5, 1.8)),
        ],
        "doors": [("corridor", (-6.4, 2.8, 1.2)), ("garden", (6.4, 2.8, 1.2))],
    }
