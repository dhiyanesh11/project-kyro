"""Compartment: lab_library. Geometry and lights only; page text lives in apps/web/src/compartments/lab_library.ts."""
import math

import kit
from mathutils import Vector
from roomkit import *  # noqa: F403
import detail


def build():
    W, D, Hh = 14.0, 10.0, 4.4
    wood_wall = kit.grid_mat("lib_wall", H("5a3a22"), H("3a2414"), cell=(1.4, 4.4), rough=0.5)
    floor = kit.grid_mat("lib_floor", H("6e4a2c"), H("4f331d"), cell=(0.18, 1.6), line=0.004, rough=0.4, mode="floor")
    shell(W, D, Hh, wood_wall, floor, M("lib_ceil", "3a2616", 0.6))
    oak = M("oak", "7a5130", 0.45)
    books = kit.image_mat("books_m", SCR["books"], rough=0.6)
    # open bookcases along both long walls: back panel, sides, boards, rows of books
    for side in (1, -1):
        face = "+y" if side > 0 else "-y"
        for i in range(6):
            x = -5.5 + i * 2.2
            y = side * (D / 2 - 0.05)
            kit.box("caseback", (2.1, 0.04, 3.9), (x, y, 1.95), oak)
            for sx in (-1.05, 1.05):
                kit.box("caseside", (0.06, 0.5, 3.9), (x + sx, y - side * 0.25, 1.95), oak)
            for z in (0.12, 0.92, 1.72, 2.52, 3.32, 3.88):
                kit.box("board", (2.1, 0.5, 0.05), (x, y - side * 0.25, z), oak)
            for z in (0.12, 0.92, 1.72, 2.52, 3.32):
                kit.plane("bookrow", 2.0, 0.72, (x, y - side * 0.1, z + 0.39), books, rot=FACE[face])
    # coffered ceiling
    items = []
    for i in range(8):
        items.append({"shape": "box", "size": (0.25, D, 0.35), "loc": (-W / 2 + i * 2.0, 0, Hh - 0.17), "mat": 0})
    for j in range(6):
        items.append({"shape": "box", "size": (W, 0.25, 0.35), "loc": (0, -D / 2 + j * 2.0, Hh - 0.17), "mat": 0})
    kit.batch("coffers", items, [M("coffer", "4a2f1a", 0.5)])
    # red carpet + long desks with green banker lamps
    kit.box("carpet", (W - 1, 2.0, 0.01), (0, 0, 0.005), M("carpet", "8b1e24", 0.9))
    lamp_green = E("bankerglass", "3fae6a", 3.0)
    for i, x in enumerate((-4.5, -1.5, 1.5, 4.5)):
        for y in (-2.0, 2.0):
            kit.box("desk", (2.4, 1.0, 0.06), (x, y, 0.76), oak)
            for lx in (-1.0, 1.0):
                kit.box("dleg", (0.08, 0.9, 0.73), (x + lx, y, 0.37), oak)
            kit.cyl("lampbase", 0.08, 0.3, (x, y, 0.92), M("brass", "c9a14a", 0.3, 0.9), segs=12)
            kit.cyl("lampshade", 0.16, 0.12, (x, y, 1.1), lamp_green, segs=16, rot=(math.pi / 2, 0, 0))
            kit.light("lampl", "POINT", (x, y, 1.0), 25, H("ffd59a"), size=0.15)
            for cy in (-0.75, 0.75):
                kit.box("chairseat", (0.45, 0.45, 0.05), (x - 0.6, y + cy, 0.46), M("chairleather", "5a1f1a", 0.6))
                kit.box("chairback", (0.45, 0.05, 0.5), (x - 0.6, y + cy * 1.3, 0.72), M("chairleather", "5a1f1a", 0.6))
    # globe
    kit.cyl("globestand", 0.05, 1.0, (5.8, 0, 0.5), M("brass", "c9a14a", 0.3, 0.9), segs=10)
    kit.sphere("globe", 0.4, (5.8, 0, 1.3), M("globe", "3a6ea5", 0.4))
    for x in (-4, 0, 4):
        kit.light("libf", "AREA", (x, 0, Hh - 0.4), 240, H("ffd59a"), size=1.6)
    for side in (1, -1):
        kit.light("libshelf", "AREA", (0, side * (D / 2 - 1.4), Hh - 0.5), 260, H("ffe2b0"), size=3.0, rot=(side * 0.6, 0, 0))
    plate_text("lib_sign", SCR["sign_lib"], 2.0, 0.32, (W / 2 - 0.12, 0, 3.4), FACE["+x"], 1.8)
    brass = M("brass", "c9a14a", 0.3, 0.9)
    paper = M("paper", "efe6cf", 0.8)
    for i, x in enumerate((-4.5, -1.5, 1.5, 4.5)):
        for y in (-2.0, 2.0):
            kit.box("page", (0.22, 0.3, 0.012), (x + 0.45, y - 0.16, 0.805), paper, rot=(0.0, -0.06, 0.2))
            kit.box("page", (0.22, 0.3, 0.012), (x + 0.67, y - 0.12, 0.805), paper, rot=(0.0, 0.06, 0.2))
            for k in range(3 + (i % 3)):
                kit.box("stack", (0.3 - k * 0.02, 0.22, 0.05), (x - 0.75, y + 0.2, 0.815 + k * 0.052), M(f"book{(k + i) % 4}", ["7a1f24", "1f4f7a", "2f6b3a", "6b4a1f"][(k + i) % 4], 0.6), rot=(0, 0, 0.12 * k), bevel=0.006)
            kit.cyl("cup", 0.04, 0.09, (x - 0.35, y - 0.3, 0.835), M("cup", "e9ecf2", 0.2), segs=14)
    for side in (1, -1):
        kit.cyl("ladrail", 0.025, 11.6, (-0.0, side * (D / 2 - 0.62), 3.34), brass, segs=10, rot=(0, math.pi / 2, 0))
        lx = side * 2.6
        for s in (-0.25, 0.25):
            kit.box("ladside", (0.05, 0.05, 3.4), (lx + s, side * (D / 2 - 0.82), 1.68), M("oak", "7a5130", 0.45), rot=(-side * 0.12, 0, 0), bevel=0.01)
        for k in range(10):
            z = 0.3 + k * 0.32
            kit.box("rung", (0.5, 0.09, 0.03), (lx, side * (D / 2 - 0.82 - (1.68 - z) * 0.12), z), M("oak", "7a5130", 0.45))
    for x in (-4, 0, 4):
        kit.cyl("chain", 0.008, 0.8, (x, 0, Hh - 0.75), brass, segs=6)
        kit.cyl("pendant", 0.34, 0.22, (x, 0, Hh - 1.24), brass, segs=24, r2=0.08)
        kit.cyl("pendlens", 0.3, 0.01, (x, 0, Hh - 1.355), E("pendlamp", "ffd59a", 5), segs=24)
    kit.cyl("clock", 0.45, 0.06, (W / 2 - 0.05, 2.6, 3.2), brass, segs=40, rot=(0, math.pi / 2, 0))
    kit.cyl("face", 0.39, 0.07, (W / 2 - 0.06, 2.6, 3.2), paper, segs=40, rot=(0, math.pi / 2, 0))
    kit.box("hand_h", (0.01, 0.03, 0.22), (W / 2 - 0.1, 2.6, 3.3), M("hand", "17181c", 0.4))
    kit.box("hand_m", (0.01, 0.3, 0.02), (W / 2 - 0.1, 2.73, 3.2), M("hand", "17181c", 0.4))
    detail.door("-x", (-W / 2, -3.0))
    detail.door("+x", (W / 2, -3.0), "ffd140")

    kit.world((0.5, 0.4, 0.3), 0.05)
    return {
        "exposure": 0.35,
        "camera": (-5.0, 0, EYE), "start": (1, 0, 0),
        "title": "Library", "subtitle": "Every book Earth ever printed",
        "hotspots": [
            ("The archive", "Physical copies backed up to the ship’s core.", (-3.3, 4.6, 2.0)),
            ("Reading desks", "Green lamps, leather chairs, no talking.", (-1.5, 2.0, 1.0)),
            ("Earth globe", "The last one on board.", (5.8, 0, 1.3)),
        ],
        "doors": [("medbay", (-6.8, -3.0, 1.2)), ("observation", (6.8, -3.0, 1.2))],
    }
