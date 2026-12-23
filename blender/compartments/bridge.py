"""Compartment: bridge. Geometry and lights only; page text lives in apps/web/src/compartments/bridge.ts."""
import math

import kit
from mathutils import Vector
from roomkit import *  # noqa: F403
import detail


def build():
    W, D, Hh = 12.0, 12.0, 4.0
    wall = kit.grid_mat("br_wall", H("1c2a4a"), H("0b1224"), cell=(1.4, 0.9), rough=0.4, metal=0.4)
    floor = kit.grid_mat("br_floor", H("202a40"), H("0c1222"), cell=(1.0, 1.0), rough=0.3, metal=0.3, mode="floor")
    shell(W, D, Hh, wall, floor, M("br_ceil", "141c30"), skip=("+x", "ceil"))
    steel = M("br_steel", "2b3550", 0.35, 0.7)
    # glass canopy: mullions only (open to the sky), curved roof ribs
    for k in range(-5, 6):
        y = k * 1.1
        kit.box("mullion", (0.12, 0.12, Hh + 1.5), (W / 2, y, (Hh + 1.5) / 2), steel)
    for z in (0.9, 2.6):
        kit.box("transom", (0.12, D, 0.12), (W / 2, 0, z), steel)
    for j in range(7):
        x = -W / 2 + j * 2.0
        kit.box("roofrib", (0.14, D, 0.18), (x, 0, Hh + 0.6 + 0.08 * j), steel)
    kit.box("sill", (0.8, D, 0.9), (W / 2 - 0.3, 0, 0.45), M("br_sill", "1a2338", 0.4, 0.5))
    # nine consoles in an arc facing +x
    desk = M("console", "26314c", 0.3, 0.6)
    kinds = ["nav", "systems", "ship", "radar", "comms", "weather", "nav", "systems", "radar"]
    for i in range(9):
        a = math.radians(-60 + i * 15)
        r = 4.3
        x, y = math.cos(a) * r - 1.0, math.sin(a) * r
        kit.box("desk", (0.8, 1.2, 0.85), (x, y, 0.425), desk, rot=(0, 0, a), bevel=0.04)
        kit.box("deskTop", (0.95, 1.3, 0.06), (x + 0.05 * math.cos(a), y + 0.05 * math.sin(a), 0.88), M("deskTop", "38466a", 0.25, 0.6), rot=(0, 0, a))
        sx, sy = x + 0.25 * math.cos(a), y + 0.25 * math.sin(a)
        kit.plane(f"scr{i}", 1.05, 0.63, (sx, sy, 1.32), kit.image_mat(f"scr{i}_m", SCR[f"console_{kinds[i]}"], 0.2, emit_strength=3.0), rot=(math.radians(80), 0, a - math.pi / 2))
    # captain's chair
    chair = M("chair", "2a2f3a", 0.6)
    gold = M("chair_gold", "f0b43c", 0.3, 0.8)
    kit.cyl("cbase", 0.35, 0.5, (-2.5, 0, 0.25), steel, segs=24)
    kit.box("cseat", (0.7, 0.7, 0.18), (-2.5, 0, 0.6), chair, bevel=0.05)
    kit.box("cback", (0.18, 0.7, 0.95), (-2.85, 0, 1.12), chair, bevel=0.06)
    for s in (1, -1):
        kit.box("carm", (0.6, 0.1, 0.1), (-2.5, s * 0.4, 0.85), gold)
    # Kepler-452b hologram on a pedestal
    kit.cyl("holo_ped", 0.5, 0.9, (1.2, 0, 0.45), steel, segs=32)
    kit.cyl("holo_lens", 0.42, 0.04, (1.2, 0, 0.92), E("holo_lens", "66e6ff", 8), segs=32)
    planet = kit.sphere("holo_planet", 0.45, (1.2, 0, 1.75), E("holo_planet", "ff9a5c", 2.5), segs=40, rings=20)
    kit.cyl("holo_ring", 0.72, 0.015, (1.2, 0, 1.75), E("holo_ring", "66e6ff", 6), segs=64, rot=(0.35, 0.2, 0))
    kit.light("holo_l", "POINT", (1.2, 0, 1.75), 120, H("ff9a5c"), size=0.4)
    kit.light("holo_c", "POINT", (1.2, 0, 1.0), 60, H("66e6ff"), size=0.2)
    for x in (-4, 0, 4):
        kit.light("brf", "AREA", (x - 1, 0, Hh - 0.1), 160, H("bfe6ff"), size=2.0)
    strip("br_edge1", (-W / 2, -D / 2 + 0.1, 0.05), (W / 2, -D / 2 + 0.1, 0.05), "66e6ff", 5)
    strip("br_edge2", (-W / 2, D / 2 - 0.1, 0.05), (W / 2, D / 2 - 0.1, 0.05), "66e6ff", 5)
    for i in range(9):
        a = math.radians(-60 + i * 15)
        x, y = math.cos(a) * 4.3 - 1.0, math.sin(a) * 4.3
        detail.buttons((x - 0.2 * math.cos(a), y - 0.2 * math.sin(a), 0.92), 10, 4, 0.085, a)
        kit.box("deskledge", (0.06, 1.3, 0.05), (x - 0.45 * math.cos(a), y - 0.45 * math.sin(a), 0.88), E("desk_edge", "66e6ff", 3), rot=(0, 0, a))
        for k in (-0.35, 0.35):
            kit.box("deskvent", (0.02, 0.28, 0.3), (x - 0.41 * math.cos(a) - k * math.sin(a), y - 0.41 * math.sin(a) + k * math.cos(a), 0.4), M("vent_slat", "1b2133", 0.5, 0.6), rot=(0, 0, a))
    for y in (-0.42, 0.42):
        detail.buttons((-2.35, y, 0.915), 2, 6, 0.06, 0)
    for k in range(-4, 5):
        kit.box("overhead", (0.5, 0.7, 0.18), (W / 2 - 1.3, k * 1.1, 3.55), M("br_over", "232d48", 0.35, 0.7), bevel=0.04)
        kit.box("overscr", (0.01, 0.5, 0.1), (W / 2 - 1.56, k * 1.1, 3.55), E("overscr", "66e6ff" if k % 2 else "ffb238", 2.5))
    for side, wall_id in ((1, "+y"), (-1, "-y")):
        for x in (-4.6, -2.8, -1.0, 0.8, 2.6):
            detail.panel(wall_id, (x, side * D / 2), 1.3, 0.9, 1.0)
        detail.vent(wall_id, (-3.7, side * D / 2), 2.6, 1.2, 0.5)
        detail.conduits(wall_id, (-1.0, side * D / 2), 3.6, 9.0)
    detail.door("-x", (-W / 2, 0))
    detail.extinguisher("-x", (-W / 2, 2.2))

    kit.world(image=kit.WORK / "sky.hdr", strength=1.4)
    return {
        "camera": (-4.4, -2.0, EYE), "start": (1, 0.3, 0),
        "title": "Bridge", "subtitle": "Nine consoles, one captain’s chair",
        "hotspots": [
            ("Captain’s chair", "Whoever sits here flies 100,000 sleepers.", (-2.5, 0, 1.0)),
            ("Kepler-452b", "Our destination, holo-projected over the nav pedestal.", (1.2, 0, 1.75)),
            ("Nav console", "Course plotted. Waiting on the passenger count.", (2.0, -2.0, 1.3)),
            ("Ship status", "Reactor, life support, hull, fuel and pods at a glance.", (2.9, 1.1, 1.3)),
        ],
        "doors": [("observation", (-W / 2 + 0.2, 0, 1.2))],
    }
