"""Compartment: garden. Geometry and lights only; page text lives in apps/web/src/compartments/garden.ts."""
import math

import bpy  # noqa: F401  (must load before bmesh)
import bmesh

import kit
from mathutils import Vector
from roomkit import *  # noqa: F403
import detail


class Foliage:
    """Leaves as curved, tapered blades in one mesh: light to draw, never blocky."""

    def __init__(self):
        self.bm = bmesh.new()

    def blade(self, base, az, lean, length, width, droop=0.9, segs=4, fold=0.25):
        ca, sa = math.cos(az), math.sin(az)
        p, ang, rows = Vector(base), lean, []
        for i in range(segs + 1):
            t = i / segs
            w = width * math.sin(math.pi * (0.12 + 0.88 * t)) ** 0.8 * 0.5 + 0.002
            up = w * fold
            rows.append([self.bm.verts.new((p.x - sa * w, p.y + ca * w, p.z + up)), self.bm.verts.new(p), self.bm.verts.new((p.x + sa * w, p.y - ca * w, p.z + up))])
            d = length / segs
            p = p + Vector((ca * math.sin(ang) * d, sa * math.sin(ang) * d, math.cos(ang) * d))
            ang += droop / segs
        for r0, r1 in zip(rows, rows[1:]):
            for k in (0, 1):
                self.bm.faces.new((r0[k], r0[k + 1], r1[k + 1], r1[k]))

    def done(self, name, material):
        return kit.mesh_obj(name, self.bm, material, smooth=True)


def crops(W, soil_z, mats):
    """Four crops in drifts, every plant a little different."""
    r = kit.rng(77)
    dark, light = Foliage(), Foliage()
    parts = []
    for row, y in enumerate((-2.6, 0, 2.6)):
        x = -W / 2 + 1.75
        block = 0
        while x < W / 2 - 1.75:
            crop = (block + row) % 4
            gap = (0.3, 0.5, 0.3, 0.34)[crop]
            for _ in range((8, 5, 8, 7)[crop]):
                if x > W / 2 - 1.75:
                    break
                for side in (-0.29, 0.29):
                    px, py, z = x + r.uniform(-0.03, 0.03), y + side + r.uniform(-0.03, 0.03), soil_z
                    k = r.uniform(0.82, 1.15)
                    if crop == 0:  # lettuce: tight rosette, frilly outer leaves
                        for i in range(15):
                            f = light if i % 3 else dark
                            f.blade((px, py, z), i * 2.4 + r.random(), 0.25 + i * 0.075, 0.2 * k, 0.15 * k, droop=0.7, segs=3, fold=0.55)
                    elif crop == 1:  # tomato: staked vine, leaves and fruit up the stem
                        h = 0.95 * k
                        parts.append({"shape": "cyl", "r": 0.009, "h": h + 0.15, "segs": 6, "loc": (px, py, z + h / 2), "mat": 2})
                        for i in range(20):
                            lz = z + 0.08 + h * i / 20
                            dark.blade((px, py, lz), i * 2.4 + r.random(), 1.0, (0.27 - 0.13 * i / 20) * k, 0.1 * k, droop=1.1, segs=3)
                        for i in range(r.randint(4, 8)):
                            a, lz = r.uniform(0, 6.28), z + r.uniform(0.2, 0.75) * h
                            parts.append({"shape": "ico", "r": r.uniform(0.03, 0.044), "subd": 2, "loc": (px + 0.07 * math.cos(a), py + 0.07 * math.sin(a), lz), "mat": 0})
                    elif crop == 2:  # corn: long arching leaves, tassel, one or two cobs
                        h = 1.35 * k
                        parts.append({"shape": "cyl", "r": 0.017, "r2": 0.008, "h": h, "segs": 8, "loc": (px, py, z + h / 2), "mat": 3})
                        base = r.uniform(0, 6.28)
                        for i in range(8):
                            light.blade((px, py, z + 0.12 + h * 0.78 * i / 8), base + (i % 2) * math.pi + r.uniform(-0.3, 0.3), 0.45, 0.62 * k, 0.062, droop=1.7, segs=6)
                        for i in range(5):
                            light.blade((px, py, z + h), i * 1.25, 0.2, 0.16, 0.012, droop=0.5, segs=2)
                        for i in range(r.randint(1, 2)):
                            a = base + 1.57 + i * 3.1
                            parts.append({"shape": "cyl", "r": 0.03, "r2": 0.016, "h": 0.19, "segs": 12, "loc": (px + 0.045 * math.cos(a), py + 0.045 * math.sin(a), z + h * (0.42 + 0.12 * i)), "rot": (0, 0.3, a), "mat": 1})
                            for s in (-0.6, 0.6):
                                light.blade((px + 0.03 * math.cos(a), py + 0.03 * math.sin(a), z + h * (0.42 + 0.12 * i) - 0.1), a + s, 0.12, 0.2, 0.05, droop=0.35, segs=3)
                    else:  # beans: bushy, round leaves
                        for i in range(20):
                            (dark if i % 2 else light).blade((px + r.uniform(-0.05, 0.05), py + r.uniform(-0.05, 0.05), z + r.uniform(0.02, 0.2)), i * 2.4, r.uniform(0.3, 1.1), 0.19 * k, 0.1 * k, droop=0.9, segs=3)
                x += gap
            x += 0.12
            block += 1
    dark.done("crops_dark", mats["leaf"])
    light.done("crops_light", mats["leaf2"])
    kit.batch("crop_parts", parts, [mats["tomato"], mats["corn"], mats["stake"], mats["leaf2"]])


def build():
    W, D, Hh = 22.0, 9.0, 4.2
    wall = kit.grid_mat("gd_wall", H("e8ecef"), H("c5ccd4"), cell=(1.6, 1.2), rough=0.5)
    floor = kit.grid_mat("gd_floor", H("8a8f96"), H("6c7178"), cell=(0.9, 0.9), rough=0.6, mode="floor")
    shell(W, D, Hh, wall, floor, M("gd_ceil", "dfe4ea"))
    soil = M("soil", "3b2a1c", 0.95)
    bed = M("bed", "c8ced6", 0.4, 0.3)
    leaf = M("leaf_g", "1f8a2a", 0.55)
    leaf2 = M("leaf2_g", "4fbf2a", 0.55)
    tomato = M("tomato", "d63b2a", 0.3)
    corn = M("corn", "e8c547", 0.5)
    items = []
    for row, y in enumerate((-2.6, 0, 2.6)):
        items.append({"shape": "box", "size": (W - 3, 1.3, 0.6), "loc": (0, y, 0.3), "mat": 0})
        items.append({"shape": "box", "size": (W - 3.2, 1.15, 0.05), "loc": (0, y, 0.61), "mat": 1})
    kit.batch("beds", items, [bed, soil])
    crops(W, soil_z=0.635, mats=dict(leaf=leaf, leaf2=leaf2, tomato=tomato, corn=corn, stake=M("nozzle", "c9d2e2", 0.25, 1.0)))
    # aeroponic towers at the far end
    for k in range(5):
        x = W / 2 - 1.2
        y = -3.2 + k * 1.6
        kit.cyl("tower", 0.18, 2.6, (x, y, 1.3), M("towerwhite", "eef2f6", 0.3), segs=20)
        tl = Foliage()
        for j in range(8):
            for a in (0.0, 1.57, 3.14, 4.71):
                b = a + j * 0.6
                for s in range(6):
                    tl.blade((x + 0.17 * math.cos(b), y + 0.17 * math.sin(b), 0.35 + j * 0.28), b + (s - 2.5) * 0.42, 0.75 + (s % 2) * 0.35, 0.17, 0.075, droop=0.8, segs=3, fold=0.4)
        tl.done("towerleaf", leaf2 if k % 2 else leaf)
    # violet-pink grow light bars + stone path
    for y in (-2.6, 0, 2.6):
        for x in range(-9, 10, 3):
            kit.box("grow", (2.6, 0.3, 0.05), (x, y, 2.6), E("grow", "d45cff", 5))
            kit.light("growl", "AREA", (x, y, 2.55), 45, H("e070ff"), size=1.4)
    for i in range(30):
        x = -W / 2 + 1.5 + i * 0.68
        for y in (-1.3, 1.3):
            kit.cyl("stone", 0.25, 0.03, (x, y, 0.015), M("stone", "8c8b82", 0.85), segs=22)
    for x in (-7, 0, 7):
        kit.light("gd_fill", "AREA", (x, 0, Hh - 0.1), 260, H("fff6e8"), size=4.0)
    trim(W, D, 0.06, 0.12, M("base", "2b3550", 0.4))
    plate_text("gd_sign", SCR["sign_garden"], 2.6, 0.4, (-W / 2 + 0.12, 0, 3.2), FACE["-x"], 2.0)
    pipe = M("irrig", "2b3550", 0.4, 0.6)
    nozzle = M("nozzle", "c9d2e2", 0.25, 1.0)
    for y in (-2.6, 0, 2.6):
        for s in (-0.72, 0.72):
            kit.cyl("drip", 0.022, W - 3.2, (0, y + s, 0.66), pipe, segs=8, rot=(0, math.pi / 2, 0))
        for i in range(12):
            x = -W / 2 + 2.0 + i * 1.6
            kit.box("edgeled", (0.5, 0.012, 0.02), (x, y - 0.66, 0.5), E("bed_led", "66e6ff", 3))
            kit.box("edgeled", (0.5, 0.012, 0.02), (x, y + 0.66, 0.5), E("bed_led", "66e6ff", 3))
            kit.cyl("stake", 0.012, 0.6, (x + 0.6, y + 0.5, 0.9), nozzle, segs=6)
            kit.box("sensor", (0.07, 0.05, 0.1), (x + 0.6, y + 0.5, 1.22), M("sensor", "f3f5f8", 0.35), bevel=0.012)
            kit.box("sensled", (0.02, 0.055, 0.02), (x + 0.6, y + 0.5, 1.24), E("led_59ff8c", "59ff8c", 7))
        for x in range(-9, 10, 3):
            for s in (-1.1, 1.1):
                kit.cyl("growhang", 0.008, Hh - 2.63, (x + s, y, (Hh + 2.63) / 2), pipe, segs=6)
    for k in range(3):
        x, y = -W / 2 + 0.6, -3.4 + k * 0.75
        kit.box("harvest", (0.55, 0.65, 0.3), (x, y, 0.15), M("harv_crate", "8a6438", 0.8), bevel=0.02)
        for j in range(14):
            kit.sphere("fruit", 0.07, (x - 0.18 + (j % 4) * 0.12, y - 0.22 + (j // 4) * 0.14, 0.33), M(f"veg{k}", ["d63b2a", "4fbf2a", "e8b021"][k], 0.35), segs=10, rings=6)
    for side, wall_id in ((1, "+y"), (-1, "-y")):
        detail.conduits(wall_id, (0, side * D / 2), 3.85, W - 1)
        for x in (-6.0, 0.0, 6.0):
            detail.panel(wall_id, (x, side * D / 2), 1.5, 0.8, 0.9, "66e6ff")
    detail.door("-x", (-W / 2, 3.2))
    detail.door("+x", (W / 2, 3.6))
    detail.extinguisher("-x", (-W / 2, 1.6))

    kit.world((0.6, 0.6, 0.65), 0.04)
    return {
        "exposure": -0.4,
        "camera": (-8.0, -1.3, EYE), "start": (1, 0.15, 0),
        "title": "Hydro Garden", "subtitle": "Every meal grows under violet light",
        "hotspots": [
            ("Raised beds", "Lettuce, tomatoes, corn and beans on rotation.", (-4.0, 0, 0.9)),
            ("Aeroponic towers", "Roots in mist, no soil, twice the yield.", (9.8, 0, 1.6)),
            ("Grow lights", "Tuned pink-violet: the wavelengths plants actually use.", (-3.0, -2.6, 2.6)),
        ],
        "doors": [("galley", (-10.8, 3.2, 1.2)), ("storage", (10.8, 3.6, 1.2))],
    }
