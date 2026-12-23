"""Compartment: corridor. Geometry and lights only; page text lives in apps/web/src/compartments/corridor.ts."""
import math

import kit
from mathutils import Vector
from roomkit import *  # noqa: F403
import detail


def pod(x, side, y, number):
    """An upright berth behind a sliding glass door: quilted shell, pillow, folded blanket, straps, reading light."""
    shell, trim_m = M("pod_shell", "cdd3dc", 0.35, 0.2), M("pod_trim", "3a4763", 0.4, 0.6)
    pad, pad2 = M("pod_pad", "e6dcc8", 0.9), M("pod_pad2", "d9cbb0", 0.9)
    f = lambda d: y - side * d  # metres out from the wall
    for s in (-1, 1):
        kit.box("podside", (0.12, 0.36, 2.16), (x + s * 0.52, f(0.13), 1.3), shell, bevel=0.045)
        kit.box("podlight", (0.025, 0.02, 1.7), (x + s * 0.435, f(0.24), 1.3), E("pod_light", "ffd9a0", 3.2))
        kit.box("strap", (0.05, 0.012, 0.62), (x + s * 0.15, f(0.128), 1.38), M("pod_strap", "2f6f86", 0.8), rot=(0, s * 0.22, 0))
    kit.box("podtop", (1.16, 0.36, 0.14), (x, f(0.13), 2.36), shell, bevel=0.05)
    kit.box("podbase", (1.16, 0.42, 0.22), (x, f(0.15), 0.2), shell, bevel=0.05)
    kit.box("podback", (0.96, 0.05, 2.06), (x, f(0.0), 1.32), pad2)
    for i in range(9):  # channel quilting, like a sleeping bag
        kit.cyl("quilt", 0.112, 0.9, (x, f(0.05), 0.42 + i * 0.205), pad, segs=20, rot=(0, math.pi / 2, 0)).scale = (1, 0.62, 1)
    kit.box("pillow", (0.52, 0.12, 0.28), (x, f(0.15), 2.02), M("pod_pillow", "f1eee6", 0.9), bevel=0.055)
    for i in range(3):
        kit.box("blanket", (0.62, 0.17 - i * 0.02, 0.055), (x, f(0.16), 0.345 + i * 0.056), M("pod_blanket", "8c4a34" if number % 3 else "3f6478", 0.95) if number % 3 else M("pod_blanket_b", "3f6478", 0.95), bevel=0.022)
    kit.box("podglass", (0.92, 0.012, 2.0), (x, f(0.33), 1.32), M("pod_glass", "bfe3ee", 0.05, transmission=0.9))
    kit.box("doorbar", (0.03, 0.03, 0.5), (x + 0.4, f(0.35), 1.3), M("rail", "c9d2e2", 0.25, 1.0), bevel=0.008)
    kit.box("podpad", (0.15, 0.02, 0.22), (x + 0.7, y - side * 0.03, 1.35), trim_m, bevel=0.008)
    kit.box("podlcd", (0.11, 0.01, 0.07), (x + 0.7, y - side * 0.045, 1.4), E("podlcd", "7fe6ff", 1.8))
    plate_text(f"plate{number}", SCR[f"plate_{number}"], 0.62, 0.155, (x, f(0.315), 2.37), FACE["+y" if side > 0 else "-y"], 0.9)
    kit.light("podlight", "POINT", (x, f(0.42), 1.4), 9, H("ffd3a0"), size=0.3)


def build():
    L, W, Hh = 30.0, 3.6, 3.1
    wall = kit.grid_mat("cor_wall", H("1a2744"), H("0b1224"), cell=(1.1, 0.75), rough=0.45, metal=0.3)
    floor = kit.grid_mat("cor_floor", H("16203a"), H("0a0f1e"), cell=(1.2, 1.2), rough=0.35, metal=0.2, mode="floor")
    ceil = M("cor_ceil", "121a30", 0.6)
    shell(L, W, Hh, wall, floor, ceil)
    steel = M("steel_dark", "2b3550", 0.4, 0.7)
    frame = M("pod_frame", "c3cad6", 0.35, 0.5)
    items = []
    k = 0
    for i, x in enumerate([-13 + j * 2.4 for j in range(12)]):
        for side in (1, -1):
            y = side * (W / 2 - 0.05)
            items.append({"shape": "box", "size": (0.28, 0.3, Hh), "loc": (x - 1.2, y, Hh / 2), "mat": 0})
            pod(x, side, y, 109 + k)
            k += 1
    kit.batch("frames", items, [steel, frame])
    # ceiling light bars + cyan floor guide + end portal
    for x in range(-14, 15, 3):
        kit.box("cbar", (1.6, 0.6, 0.04), (x, 0, Hh - 0.03), E("cor_light", "e8f6ff", 3))
        kit.light("cbl", "AREA", (x, 0, Hh - 0.08), 80, H("dff2ff"), size=1.0)
    strip("guide", (-15, 0, 0.012), (15, 0, 0.012), "66e6ff", 2.5, thick=0.06)
    kit.cyl("portal", 1.2, 0.05, (L / 2 - 0.1, 0, 1.5), E("portal", "7fe6ff", 12), segs=48, rot=(0, math.pi / 2, 0))
    kit.light("portal_l", "AREA", (L / 2 - 0.6, 0, 1.5), 300, H("7fe6ff"), size=2.0, rot=(0, -math.pi / 2, 0))
    plate_text("deck_sign", SCR["sign_deck"], 2.8, 0.44, (-L / 2 + 0.12, 0, 2.5), FACE["-x"], 2.0)
    for side, wall_id in ((1, "+y"), (-1, "-y")):
        y = side * W / 2
        detail.conduits(wall_id, (0, y), 2.98, L - 0.6)
        for i in range(12):
            x = -13 + i * 2.4
            detail.vent(wall_id, (x - 1.2, y - side * 0.16), 0.42, 0.22, 0.34)
            detail.panel(wall_id, (x + 0.86, y - side * 0.02), 0.78, 0.2, 0.3)
    for i in range(56):
        kit.box("grate", (0.08, 1.1, 0.012), (-13.8 + i * 0.5, 0, 0.008), M("grate_slat", "3a4560", 0.35, 0.85))
    for x in range(-12, 13, 6):
        kit.box("arch_top", (0.22, W, 0.16), (x + 1.5, 0, Hh - 0.1), M("steel_dark", "2b3550", 0.4, 0.7), bevel=0.03)
        for side in (1, -1):
            kit.box("arch_leg", (0.22, 0.14, Hh), (x + 1.5, side * (W / 2 - 0.07), Hh / 2), M("steel_dark", "2b3550", 0.4, 0.7), bevel=0.03)
            kit.box("arch_led", (0.03, 0.01, 1.6), (x + 1.5, side * (W / 2 - 0.145), 1.5), E("arch_led", "bfe9f7", 2))
    detail.door("-x", (-L / 2, 0))
    detail.extinguisher("-y", (-11.8, -W / 2 + 0.05))

    kit.world((0.0, 0.0, 0.0), 0)
    return {
        "exposure": -0.2,
        "camera": (-9.7, -0.75, EYE), "start": (1, 0.05, 0),
        "title": "Crew Deck 04", "subtitle": "Sleep pods 109–116",
        "hotspots": [
            ("Your pod could be here", "Every passenger gets a sleep pod with a nameplate. Claim yours on the X-ray hull.", (-8.2, -1.7, 1.35)),
            ("Nameplates", "Crew who show their name get it lit above their pod.", (-5.8, 1.7, 2.55)),
            ("Lift to the shaft", "The corridor ends at the pod-shaft lift.", (14.9, 0, 1.5)),
        ],
        "doors": [("medbay", (-10.5, -1.75, 1.2)), ("galley", (-10.5, 1.75, 1.2))],
    }
