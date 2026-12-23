"""Compartment: medbay. Geometry and lights only; page text lives in apps/web/src/compartments/medbay.ts."""
import math

import kit
from mathutils import Vector
from roomkit import *  # noqa: F403
import detail


def build():
    W, D, Hh = 14.0, 9.0, 3.2
    wall = kit.grid_mat("med_wall", H("d5dce6"), H("b3bdcb"), cell=(1.2, 1.0), rough=0.5)
    floor = kit.grid_mat("med_floor", H("8fa0b4"), H("7a8a9e"), cell=(0.6, 0.6), line=0.006, rough=0.3, mode="floor")
    shell(W, D, Hh, wall, floor, M("med_ceil", "e3e8ee"))
    ceiling_panels(W, D, Hh, 4, 2, "f4fbff", 8, 55, (1.4, 0.7))
    trim(W, D, 0.06, 0.12, M("base", "2b3550", 0.4))
    trim(W, D, 1.05, 0.14, M("teal", "1fb5a8", 0.4))
    trim(W, D, 1.13, 0.03, E("tealglow", "66e6ff", 3))
    white = M("med_white", "f3f5f8", 0.35)
    steel = M("med_steel", "b8c0cc", 0.3, 0.8)
    mattress = M("mattress", "9fc8ea", 0.7)
    curtain = M("curtain", "a9d6f2", 0.8)
    for i in range(5):
        x = -5.6 + i * 2.6
        y = -D / 2 + 1.3
        kit.box("bedframe", (1.0, 2.1, 0.5), (x, y, 0.35), white, bevel=0.04)
        kit.box("mattress", (0.95, 2.0, 0.16), (x, y, 0.68), mattress, bevel=0.06)
        kit.box("pillow", (0.6, 0.35, 0.12), (x, y - 0.8, 0.8), white, bevel=0.05)
        kit.cyl("iv", 0.02, 1.9, (x + 0.65, y - 0.7, 0.95), steel, segs=8)
        kit.box("ivbag", (0.12, 0.05, 0.22), (x + 0.65, y - 0.7, 1.8), M("ivbag", "dff1ff", 0.2, transmission=0.6))
        kit.screen(f"vit{i}", SCR[f"vitals_{i % 4 + 1}"], 0.64, 0.4, (x, -D / 2 + 0.06, 1.75), FACE["-y"], 2.5, M("bezel", "2b3140", 0.4))
        fold = [(x + 1.3 + 0.05 * (-1) ** k, y - 1.05 + k * 0.11) for k in range(21)]
        for (ax, ay), (bx, by) in zip(fold, fold[1:]):
            quad("curt", [(ax, ay, 0.12), (bx, by, 0.12), (bx, by, 2.36), (ax, ay, 2.36)], curtain)
        kit.cyl("rail", 0.02, 2.4, (x + 1.3, y, 2.4), steel, segs=6, rot=(math.pi / 2, 0, 0))
    # cabinets with glass doors along +y
    for i in range(6):
        x = -6 + i * 2.0
        kit.box("cab", (1.9, 0.6, 2.2), (x, D / 2 - 0.3, 1.1), white, bevel=0.02)
        kit.box("cabglass", (1.7, 0.02, 1.0), (x, D / 2 - 0.61, 1.6), M("cabglass", "bfe6ff", 0.05, transmission=0.8))
        for j in range(3):
            kit.box("bottle", (0.08, 0.08, 0.2), (x - 0.5 + j * 0.45, D / 2 - 0.4, 1.25), M("bottle", "f29b38", 0.2))
    # red crash cart + care robot
    kit.box("cart", (0.7, 0.5, 1.0), (4.2, 0.8, 0.55), M("cart_red", "d6383c", 0.35), bevel=0.04)
    for z in (0.3, 0.6, 0.9):
        kit.box("drawer", (0.72, 0.02, 0.2), (4.2, 0.54, z), M("drawer", "b02a2e", 0.4))
    kit.cyl("bot_body", 0.32, 1.0, (2.5, 1.6, 0.6), white, segs=32)
    kit.sphere("bot_head", 0.28, (2.5, 1.6, 1.35), white)
    kit.box("bot_visor", (0.1, 0.36, 0.12), (2.25, 1.6, 1.38), E("visor", "66e6ff", 6))
    kit.box("bot_tablet", (0.04, 0.35, 0.25), (2.15, 1.85, 0.95), E("tablet", "66e6ff", 2))
    # red cross sign
    kit.box("cross_v", (0.05, 0.3, 0.9), (W / 2 - 0.05, 0, 2.0), E("cross", "ff4d52", 6))
    kit.box("cross_h", (0.05, 0.9, 0.3), (W / 2 - 0.05, 0, 2.0), E("cross", "ff4d52", 6))
    plate_text("med_sign", SCR["sign_med"], 2.0, 0.32, (-W / 2 + 0.12, 0, 2.6), FACE["-x"], 2.0)
    for i in range(5):
        x, y = -5.6 + i * 2.6, -D / 2 + 1.3
        for s in (1, -1):
            kit.cyl("bedrail", 0.018, 1.3, (x + s * 0.53, y + 0.1, 0.92), steel, segs=8, rot=(math.pi / 2, 0, 0))
            for k in (-0.5, 0.1, 0.7):
                kit.cyl("railpost", 0.012, 0.3, (x + s * 0.53, y + k, 0.77), steel, segs=6)
            for k in (-0.85, 0.85):
                kit.cyl("castor", 0.07, 0.06, (x + s * 0.4, y + k, 0.07), M("tyre", "151515", 0.9), segs=12, rot=(0, math.pi / 2, 0))
        kit.box("blanket", (0.99, 1.15, 0.05), (x, y + 0.4, 0.78), M("blanket", "1fb5a8", 0.8), bevel=0.02)
        kit.box("headboard", (1.04, 0.06, 0.55), (x, y - 1.07, 0.78), white, bevel=0.03)
        detail.buttons((x + 0.3, y + 1.04, 0.62), 4, 1, 0.07, math.pi / 2)
        kit.cyl("lamparm", 0.015, 0.7, (x, y - 0.55, Hh - 0.35), steel, segs=6)
        kit.cyl("lamphead", 0.22, 0.09, (x, y - 0.55, Hh - 0.72), white, segs=20, r2=0.12)
        kit.cyl("lamplens", 0.17, 0.01, (x, y - 0.55, Hh - 0.771), E("oplamp", "fff6e0", 5), segs=20)
    kit.box("counter", (0.65, 2.4, 0.9), (-W / 2 + 0.34, 2.6, 0.45), white, bevel=0.02)
    kit.box("countertop", (0.7, 2.5, 0.05), (-W / 2 + 0.36, 2.6, 0.93), steel, bevel=0.01)
    kit.cyl("basin", 0.22, 0.02, (-W / 2 + 0.38, 2.0, 0.965), M("basin", "6d7788", 0.15, 1.0), segs=24)
    kit.cyl("tap", 0.02, 0.3, (-W / 2 + 0.14, 2.0, 1.1), steel, segs=8)
    kit.box("spout", (0.2, 0.035, 0.035), (-W / 2 + 0.23, 2.0, 1.25), steel)
    for k in range(7):
        kit.cyl("vial", 0.035, 0.14, (-W / 2 + 0.3, 2.6 + k * 0.16, 1.03), M(f"vial{k % 3}", ["7fe6ff", "f29b38", "9bef8a"][k % 3], 0.1, transmission=0.6), segs=10)
    for x in (-5.5, -2.0, 1.5, 5.0):
        detail.vent("-y", (x + 1.3, -D / 2), 2.7, 0.6, 0.25)
    detail.door("-x", (-W / 2, 0))
    detail.door("+x", (W / 2, -2.5))
    detail.extinguisher("+x", (W / 2, 2.6))
    for k in range(3):
        detail.panel("+x", (W / 2, -0.4 + k * 0.8), 1.2, 0.6, 0.8)

    kit.world((0.6, 0.65, 0.7), 0.05)
    return {
        "exposure": -0.5,
        "camera": (-1.0, 0.6, EYE), "start": (0, -1, 0),
        "title": "Med Bay", "subtitle": "Keeping 100,000 sleepers alive",
        "hotspots": [
            ("Recovery beds", "Five beds with vitals monitors. Nobody’s in them. Yet.", (-3.0, -3.2, 0.9)),
            ("Crash cart", "Defibrillator, oxygen and the good bandages.", (4.2, 0.8, 1.1)),
            ("Care robot", "MED-7 runs night shifts. It never blinks.", (2.5, 1.6, 1.3)),
            ("Supply cabinets", "Five years of medicine, sealed for launch.", (0, 4.2, 1.6)),
        ],
        "doors": [("corridor", (-W / 2 + 0.2, 0, 1.2)), ("lab_library", (W / 2 - 0.2, -2.5, 1.2))],
    }
