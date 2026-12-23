"""Compartment: storage. Geometry and lights only; page text lives in apps/web/src/compartments/storage.ts."""
import math

import kit
from mathutils import Vector
from roomkit import *  # noqa: F403
import detail


def build():
    W, D, Hh = 20.0, 14.0, 7.0
    wall = kit.grid_mat("st_wall", H("3a4254"), H("1f2430"), cell=(2.0, 1.2), rough=0.6, metal=0.5)
    floor = kit.grid_mat("st_floor", H("4a4f58"), H("33373e"), cell=(2.0, 2.0), rough=0.6, mode="floor")
    shell(W, D, Hh, wall, floor, M("st_ceil", "1c212b"))
    orange = M("rack_orange", "e2742a", 0.45, 0.4)
    blue = M("rack_blue", "2c4a7a", 0.5, 0.4)
    crate_cols = [M("crate_olive", "6b7f3a", 0.7), M("crate_orange", "d8862e", 0.6), M("crate_grey", "8b93a3", 0.6), M("crate_white", "d9dde4", 0.5), M("barrel_blue", "2f6fb3", 0.4, 0.3)]
    items = []
    for row, y in enumerate((-4.5, -1.5, 1.5, 4.5)):
        for bay in range(5):
            x = -6.6 + bay * 2.8
            for side in (-0.55, 0.55):
                items.append({"shape": "box", "size": (0.12, 0.12, 5.2), "loc": (x - 1.3, y + side, 2.6), "mat": 1})
            for level, z in enumerate((0.1, 1.8, 3.5, 5.1)):
                items.append({"shape": "box", "size": (2.8, 0.1, 0.12), "loc": (x, y - 0.55, z), "mat": 0})
                items.append({"shape": "box", "size": (2.8, 0.1, 0.12), "loc": (x, y + 0.55, z), "mat": 0})
                if level < 3:
                    for c in range(3):
                        seed = (bay * 13 + row * 7 + level * 5 + c * 3) % 11
                        if seed in (3, 8):
                            continue
                        sz = 0.7 + (seed % 3) * 0.18
                        mat = 2 + seed % 5
                        if mat == 6:  # barrels
                            for bxo in (-0.22, 0.22):
                                items.append({"shape": "cyl", "r": 0.26, "h": 0.9, "segs": 16, "loc": (x - 0.9 + c * 0.9 + bxo, y, z + 0.06 + 0.45), "mat": 6})
                        else:
                            items.append({"shape": "box", "size": (0.8, sz, sz), "loc": (x - 0.9 + c * 0.9, y, z + 0.06 + sz / 2), "mat": mat, "bevel": 0.02})
    kit.batch("racks", items, [orange, blue] + crate_cols)
    # labelled hero crates near the camera
    for i, code in enumerate(("A-01", "MED-7", "H2O", "SEED")):
        x, y = 9.0, -5.6 + i * 1.5 + (1.6 if i > 1 else 0)
        kit.box(f"hc{i}", (1.0, 1.2, 1.0), (x, y, 0.5), M(f"hcb{i}", "5c6270", 0.6), bevel=0.04)
        kit.plane(f"hcl{i}", 0.9, 0.45, (x - 0.51, y, 0.6), kit.image_mat(f"hcl{i}_m", SCR[f"crate_{code}"], 0.6, emit_strength=0.4), rot=FACE["+x"])
    # yellow aisle lines
    for x in (-9.5, 9.5):
        kit.box("lane", (0.15, D - 1, 0.005), (x * 0.0 + x, 0, 0.003), M("lane", "e8b021", 0.6))
    for y in (-3.0, 0.0, 3.0):
        kit.box("lane2", (W - 2, 0.12, 0.005), (0, y, 0.003), M("lane", "e8b021", 0.6))
    # cargo loader
    # cargo loader parked at the end of the aisle, forks toward the camera
    ly = -3.0
    kit.box("loader", (2.0, 1.2, 1.2), (8.6, ly, 0.75), M("loader", "e8b021", 0.5), bevel=0.06)
    kit.box("loadercab", (0.9, 1.1, 1.1), (9.1, ly, 1.9), M("loadercab", "1c2b45", 0.1, transmission=0.6))
    kit.box("mast", (0.15, 0.9, 2.6), (7.5, ly, 1.3), M("mastc", "2a2d33", 0.5, 0.6))
    kit.box("forks", (1.2, 0.8, 0.06), (6.9, ly, 0.25), M("mastc", "2a2d33", 0.5, 0.6))
    kit.box("beacon", (0.15, 0.15, 0.12), (9.1, ly, 2.52), E("amber", "ffa020", 8))
    for wx in (8.0, 9.3):
        for wy in (ly - 0.6, ly + 0.6):
            kit.cyl("wheel", 0.3, 0.2, (wx, wy, 0.3), M("tyre", "151515", 0.9), segs=16, rot=(math.pi / 2, 0, 0))
    # high bay lights
    for x in (-6, 0, 6):
        for y in (-3, 3):
            kit.cyl("bay", 0.45, 0.3, (x, y, Hh - 0.4), M("bayhood", "2a2d33", 0.5, 0.6), segs=20, r2=0.2)
            kit.cyl("baylens", 0.4, 0.02, (x, y, Hh - 0.56), E("baylens", "fff3d6", 10), segs=20)
            kit.light("bayl", "SPOT", (x, y, Hh - 0.6), 4500, H("fff0d0"), size=0.3, spot=math.radians(120), blend=0.7)
    for y in (-3.0, 0.0, 3.0):
        kit.light("aisle", "AREA", (0, y, Hh - 1.0), 900, H("fff4e0"), size=4.0)
    plate_text("st_sign", SCR["sign_cargo"], 3.2, 0.5, (0, D / 2 - 0.12, 5.6), FACE["+y"], 2.0)
    strap = M("strap", "1b1d24", 0.8)
    wood = M("pallet", "8a6438", 0.8)
    for row, y in enumerate((-4.5, -1.5, 1.5, 4.5)):
        for bay in range(5):
            x = -6.6 + bay * 2.8
            for side in (-0.55, 0.55):
                for k in range(8):
                    kit.box("hzpost", (0.135, 0.135, 0.09), (x - 1.3, y + side, 0.1 + k * 0.18), M("hz_y" if k % 2 else "hz_k", "e8b021" if k % 2 else "17181c", 0.5))
            for level, z in enumerate((0.1, 1.8, 3.5)):
                for c in range(3):
                    seed = (bay * 13 + row * 7 + level * 5 + c * 3) % 11
                    if seed in (3, 8):
                        continue
                    sz, cx = 0.7 + (seed % 3) * 0.18, x - 0.9 + c * 0.9
                    for k in (-0.3, 0, 0.3):
                        kit.box("slat", (0.24, sz + 0.06, 0.035), (cx + k, y, z + 0.075), wood)
                    if 2 + seed % 5 != 6:
                        kit.box("strap", (0.07, sz + 0.02, sz + 0.02), (cx, y, z + 0.06 + sz / 2), strap)
                        for s in (1, -1):
                            kit.box("label", (0.3, 0.008, 0.18), (cx + 0.18, y + s * (sz / 2 + 0.006), z + 0.06 + sz * 0.62), M("label", "e9ecf2", 0.6))
                            kit.box("barcode", (0.22, 0.004, 0.05), (cx + 0.18, y + s * (sz / 2 + 0.012), z + 0.06 + sz * 0.57), strap)
    for side, wall_id in ((1, "+y"), (-1, "-y")):
        detail.conduits(wall_id, (0, side * D / 2), 6.4, W - 1)
        for x in (-7.5, -2.5, 2.5, 7.5):
            detail.vent(wall_id, (x, side * D / 2), 4.6, 1.4, 0.7)
            detail.panel(wall_id, (x + 1.4, side * D / 2), 1.4, 0.7, 0.9)
    detail.door("-x", (-W / 2, -6.0))
    detail.door("+x", (W / 2, 5.0))
    detail.extinguisher("-x", (-W / 2, -3.0))
    detail.extinguisher("+x", (W / 2, 0.0))

    kit.world((0.4, 0.45, 0.55), 0.08)
    return {
        "exposure": 0.2,
        "camera": (-9.2, -3.0, EYE), "start": (1, 0.0, 0),
        "title": "Cargo Hold B", "subtitle": "Everything a new world needs",
        "hotspots": [
            ("Seed vault crates", "Ten thousand seed varieties for Kepler-452b soil.", (9.0, 1.9, 1.0)),
            ("Racking", "Four aisles, five levels, strapped for 3g.", (-4.0, -1.5, 3.0)),
            ("Cargo loader", "Moves two tonnes. Max speed: walking pace.", (8.6, -3.0, 1.4)),
        ],
        "doors": [("garden", (-9.8, -6.0, 1.2)), ("engine", (9.8, 5.0, 1.2))],
    }
