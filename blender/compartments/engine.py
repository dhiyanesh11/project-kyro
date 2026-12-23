"""Compartment: engine. Geometry and lights only; page text lives in apps/web/src/compartments/engine.ts."""
import math

import kit
from roomkit import *  # noqa: F403
import detail

R, HH = 9.0, 9.0


def at(r, a, z=0.0):
    return (r * math.cos(a), r * math.sin(a), z)


def reactor():
    """Plasma column held between two magnet crowns: base, glass vessel, coils, struts, feeds."""
    steel = M("rx_steel", "8a95a8", 0.28, 0.95)
    dark = M("rx_dark", "252d3d", 0.4, 0.7)
    white = M("rx_white", "d9dfe8", 0.35, 0.1)
    copper = M("rx_copper", "c4713a", 0.25, 1.0)
    brass = M("brass", "c9a14a", 0.3, 0.9)
    # stepped, machined base and its mirror image at the ceiling
    prof = [(1.95, 0.0), (1.95, 0.22), (1.82, 0.3), (1.82, 0.52), (1.62, 0.6), (1.62, 0.86), (1.3, 1.0), (1.12, 1.24), (1.12, 1.4), (0.2, 1.4)]
    kit.lathe("rx_base", prof, 72, dark)
    kit.lathe("rx_crown", [(r, HH - z) for r, z in reversed(prof)], 72, dark)
    for z, r in ((0.41, 1.84), (0.73, 1.64), (HH - 0.41, 1.84), (HH - 0.73, 1.64)):
        torus("rx_trim", r, 0.035, (0, 0, z), brass, segs=72)
    for k in range(36):
        a = k * math.tau / 36
        for z in (0.23, HH - 0.23):
            kit.cyl("rx_bolt", 0.035, 0.05, at(1.89, a, z + (0.02 if z < 1 else -0.02)), steel, segs=6)
    for k in range(18):
        kit.box("rx_fin", (0.3, 0.03, 0.2), at(1.72, k * math.tau / 18, 0.72), steel, rot=(0, 0, k * math.tau / 18))
        kit.box("rx_lamp", (0.02, 0.12, 0.05), at(1.832, (k + 0.5) * math.tau / 18, 0.41), E("rx_lamp", "7fe6ff", 3), rot=(0, 0, (k + 0.5) * math.tau / 18))
    # plasma: pinched in the middle by the magnets. The website animates this material.
    n = 40
    prof = [(0.62 - 0.30 * math.sin(math.pi * t) ** 1.5 + 0.03 * math.sin(t * 40), 1.4 + t * (HH - 2.8)) for t in (i / n for i in range(n + 1))]
    kit.lathe("plasma", prof, 40, E("plasma_core", "38d4ff", 1.5))
    kit.lathe("rx_glass", [(0.98, 1.4), (0.98, HH - 1.4)], 64, M("coreglass", "9fe9ff", 0.05, transmission=0.9))
    # magnet coils: copper windings in white housings, on four legs
    for z in (2.35, 3.35, 5.65, 6.65):
        for dz in (-0.1, -0.034, 0.034, 0.1):
            torus("coil", 1.2, 0.034, (0, 0, z + dz), copper, segs=72, sides=8)
        kit.lathe("housing", [(1.14, z - 0.2), (1.38, z - 0.2), (1.38, z - 0.145), (1.14, z - 0.145)], 72, white)
        kit.lathe("housing", [(1.14, z + 0.145), (1.38, z + 0.145), (1.38, z + 0.2), (1.14, z + 0.2)], 72, white)
        for k in range(8):
            a = k * math.tau / 8 + 0.2
            kit.box("clampblock", (0.16, 0.2, 0.46), at(1.33, a, z), dark, rot=(0, 0, a), bevel=0.02)
            kit.box("clampled", (0.01, 0.08, 0.03), at(1.415, a, z + 0.12), E("led_59ff8c", "59ff8c", 5), rot=(0, 0, a))
    # inspection ring at eye level, open so the plasma is visible
    torus("eye_ring", 1.08, 0.05, (0, 0, 4.5), steel, segs=72)
    for k in range(4):
        a = k * math.tau / 4 + math.pi / 4
        tube("strut", [at(1.75, a, 0.6), at(1.62, a, 2.4), at(1.52, a, 4.5), at(1.62, a, 6.6), at(1.75, a, HH - 0.6)], 0.085, steel, 5)
        for z in (2.35, 3.35, 5.65, 6.65):
            kit.box("bracket", (0.3, 0.1, 0.1), at(1.5, a, z), dark, rot=(0, 0, a), bevel=0.015)
        # coolant feeds arc from the floor trench into the base
        b = a + 0.35
        for j, r in enumerate((0.09, 0.06)):
            c = b + j * 0.16
            tube("feed", [at(3.3, c, 0.1), at(2.55, c, 0.16), at(2.2, c, 0.55), at(1.75, c, 0.9)], r, M("pipe_blue", "2f78a8", 0.3, 0.6) if j else steel, 5)
            torus("flange", r + 0.03, 0.03, at(2.62, c, 0.15), brass, rot=(0, math.pi / 2, c), segs=20, sides=6)
        tube("power", [at(1.45, a + 0.75, 6.65), at(1.9, a + 0.75, 6.2), at(2.1, a + 0.72, 3.0), at(2.0, a + 0.7, 0.3)], 0.04, M("cable", "101218", 0.7), 3)


def gallery(z):
    """A real walkway round the wall: grating deck, brackets, posts, rails, toe board."""
    grate = kit.grid_mat("gal_grate", H("38425a"), H("10151f"), cell=(0.12, 0.12), line=0.018, rough=0.5, metal=0.7, mode="floor")
    yel, dark = M("en_yellow", "e0a21c", 0.45), M("rx_dark", "252d3d", 0.4, 0.7)
    r0, r1 = R - 1.5, R
    disc("gdeck", r0, r1, z, grate)
    disc("gdeck_u", r0, r1, z - 0.06, dark, up=False)
    torus("gedge", r0, 0.05, (0, 0, z - 0.03), dark, segs=96, sides=8)
    for h in (0.55, 1.05):
        torus("grail", r0 + 0.05, 0.024, (0, 0, z + h), yel, segs=96, sides=8)
    for k in range(32):
        kit.cyl("gpost", 0.022, 1.05, at(r0 + 0.05, k * math.tau / 32, z + 0.52), yel, segs=8)
    for k in range(16):
        a = k * math.tau / 16
        kit.box("gbeam", (1.5, 0.1, 0.12), at(R - 0.75, a, z - 0.14), dark, rot=(0, 0, a))
        kit.box("gbrace", (1.15, 0.07, 0.07), at(R - 0.55, a, z - 0.5), dark, rot=(0, 0.72, a))
        kit.box("glight", (0.5, 0.07, 0.03), at(R - 0.8, a + math.tau / 32, z - 0.09), E("glight", "ffe2b8", 5), rot=(0, 0, a + math.tau / 32))
        if k % 2:
            kit.light("gl", "AREA", at(R - 0.9, a + math.tau / 32, z - 0.16), 55, H("ffd9a8"), size=0.6)


def wheel(r, a, z, red, brass):
    """Valve on a pipe: body, stem, spoked handwheel."""
    n = (0, math.pi / 2, a)
    kit.cyl("vbody", 0.16, 0.34, at(r, a, z), brass, segs=20)
    kit.cyl("vstem", 0.025, 0.34, at(r - 0.25, a, z), brass, segs=10, rot=n)
    torus("vwheel", 0.2, 0.022, at(r - 0.4, a, z), red, rot=n, segs=28, sides=8)
    for s in range(3):
        kit.cyl("vspoke", 0.012, 0.4, at(r - 0.4, a, z), red, segs=6, rot=(s * math.pi / 3, 0, a))


def build():
    wall = kit.grid_mat("en_wall", H("3a465e"), H("1a2233"), cell=(1.8, 1.5), line=0.018, rough=0.45, metal=0.35)
    floor = kit.grid_mat("en_floor", H("353f52"), H("171d29"), cell=(0.9, 0.9), line=0.014, rough=0.42, metal=0.5, mode="floor")
    inward(kit.cyl("en_wall", R, HH, (0, 0, HH / 2), wall, segs=96, cap=False))
    disc("en_floor", 1.9, R, 0, floor, segs=96)
    disc("en_ceil", 1.9, R, HH, M("en_ceil", "2a3346", 0.7), up=False, segs=96)
    dark = M("rx_dark", "252d3d", 0.4, 0.7)
    steel, brass = M("rx_steel", "8a95a8", 0.28, 0.95), M("brass", "c9a14a", 0.3, 0.9)
    red, yel = M("valve", "b8322a", 0.35), M("en_yellow", "e0a21c", 0.45)
    reactor()
    gallery(3.6)
    gallery(6.4)
    # safety rail round the core with an open trench of light below it
    disc("trench", 1.96, 2.3, 0.006, E("trench", "4fd4f5", 1.2), segs=72)
    for h in (0.55, 1.05):
        torus("crail", 3.05, 0.026, (0, 0, h), yel, segs=72, sides=8)
    for k in range(20):
        a = k * math.tau / 20
        kit.cyl("cpost", 0.026, 1.05, at(3.05, a, 0.52), yel, segs=8)
        kit.cyl("cfoot", 0.07, 0.02, at(3.05, a, 0.01), dark, segs=12)
    for k in range(60):
        a = k * math.tau / 60
        kit.box("hz", (0.16, 0.16, 0.006), at(3.35, a, 0.005), yel if k % 2 else M("hz_k", "17181c", 0.6), rot=(0, 0, a + 0.5))
    # ceiling: radial beams and a ring crane with its hoist
    for k in range(12):
        a = k * math.tau / 12
        kit.box("cbeam", (R - 2, 0.2, 0.34), at((R + 2) / 2, a, HH - 0.17), dark, rot=(0, 0, a))
        kit.box("clamp_l", (1.2, 0.16, 0.05), at(5.2, a + math.tau / 24, HH - 0.05), E("clamp_l", "e4f1ff", 6), rot=(0, 0, a + math.tau / 24))
        kit.light("cl", "AREA", at(5.2, a + math.tau / 24, HH - 0.12), 170, H("dcebff"), size=1.2)
    torus("crane", 4.6, 0.09, (0, 0, HH - 0.5), yel, segs=72, sides=8)
    kit.box("hoist", (0.6, 0.5, 0.4), at(4.6, 1.2, HH - 0.8), yel, rot=(0, 0, 1.2), bevel=0.04)
    kit.cyl("chain", 0.018, 2.2, at(4.6, 1.2, HH - 2.0), steel, segs=6)
    torus("hook", 0.11, 0.028, at(4.6, 1.2, HH - 3.2), steel, rot=(math.pi / 2, 0, 1.2), segs=20, sides=8)
    # wall machinery in ten bays; the bay behind the door stays clear
    for k in range(10):
        a = (k + 0.5) * math.tau / 10
        if abs(math.pi - a) < 0.35:
            continue
        for j in range(3):
            b = a - 0.13 + j * 0.13
            m = (steel, M("pipe_blue", "2f78a8", 0.3, 0.6), M("pipe_cream", "c9c3b2", 0.4, 0.2))[j]
            kit.cyl("riser", 0.1 - j * 0.02, HH, at(R - 0.24, b, HH / 2), m, segs=14)
            for z in (0.5, 2.6, 4.8, 7.4):
                torus("rflange", 0.1 - j * 0.02 + 0.03, 0.028, at(R - 0.24, b, z), brass if j == 0 else dark, segs=16, sides=6)
        wheel(R - 0.36, a - 0.13, 1.3, red, brass)
        # gauge board between the risers
        g = a + 0.27
        kit.box("gboard", (0.06, 1.0, 1.1), at(R - 0.1, g, 1.65), M("gboard", "2f3a50", 0.45, 0.4), rot=(0, 0, g), bevel=0.015)
        for i in range(4):
            y, z = -0.25 + (i % 2) * 0.5, 1.4 + (i // 2) * 0.48
            p = (at(R - 0.16, g, z)[0] - y * math.sin(g), at(R - 0.16, g, z)[1] + y * math.cos(g), z)
            q = (p[0] - 0.045 * math.cos(g), p[1] - 0.045 * math.sin(g), z)
            kit.cyl("gauge", 0.17, 0.08, p, brass, segs=28, rot=(0, math.pi / 2, g))
            kit.cyl("dial", 0.145, 0.006, q, M("dial", "e9e6da", 0.7), segs=28, rot=(0, math.pi / 2, g))
            kit.box("needle", (0.006, 0.012, 0.13), (q[0] - 0.008 * math.cos(g), q[1] - 0.008 * math.sin(g), z + 0.03), red, rot=((k * 1.7 + i) % 2 - 1, 0, g))
    # two coolant tanks and a heat exchanger stand on the floor
    for a in (0.62, 5.65):
        c = at(6.7, a)
        kit.lathe("tank", [(0.0, 0.35), (0.45, 0.4), (0.62, 0.62), (0.62, 2.1), (0.45, 2.32), (0.0, 2.38)], 40, M("tank", "cfd6de", 0.3, 0.3)).location = (c[0], c[1], 0)
        for z in (0.75, 1.95):
            torus("tband", 0.63, 0.022, (c[0], c[1], z), dark, segs=40, sides=6)
        for s in range(4):
            kit.box("tleg", (0.08, 0.08, 0.5), (c[0] + 0.45 * math.cos(s * 1.57 + 0.78), c[1] + 0.45 * math.sin(s * 1.57 + 0.78), 0.25), dark)
        tube("tpipe", [(c[0], c[1], 2.36), (c[0], c[1], 2.75), at(7.5, a, 2.95), at(R - 0.2, a, 2.95)], 0.06, steel, 4)
    for i in range(9):
        c = at(6.6, 1.57)
        kit.box("hx", (1.5, 0.07, 1.0), (c[0], c[1] - 0.45 + i * 0.11, 0.62), steel if i % 2 else dark, bevel=0.01)
    # control desk faces the core, with a stool and a tool chest
    for k in range(3):
        a = 2.35 + k * 0.24
        p = at(5.6, a)
        kit.box("ctl", (0.55, 1.28, 0.86), (p[0], p[1], 0.43), M("console", "2c3750", 0.35, 0.4), rot=(0, 0, a), bevel=0.03)
        q = at(5.52, a)
        kit.box("ctltop", (0.72, 1.32, 0.05), (q[0], q[1], 0.9), M("deskTop", "55637f", 0.3, 0.5), rot=(0, 0, a), bevel=0.012)
        detail.buttons((*at(5.4, a), 0.93), 12, 4, 0.075, a + math.pi)
        s = at(5.78, a, 1.3)
        kit.plane("ctlscr", 1.1, 0.62, s, kit.image_mat("reactor_img", SCR["reactor"], 0.25, emit_strength=2.2), rot=(math.radians(78), 0, a + math.pi / 2))
        t = at(5.83, a, 1.29)
        kit.box("ctlback", (0.04, 1.18, 0.7), t, dark, rot=(0, -0.21, a), bevel=0.01)
    s = at(4.75, 2.6)
    kit.cyl("stoolseat", 0.2, 0.07, (s[0], s[1], 0.62), M("stool", "7a2620", 0.7), segs=24)
    kit.cyl("stoolpost", 0.03, 0.6, (s[0], s[1], 0.3), steel, segs=10)
    kit.cyl("stoolfoot", 0.2, 0.03, (s[0], s[1], 0.015), dark, segs=24)
    c = at(7.0, 3.85)
    kit.box("chest", (0.6, 1.1, 0.95), (c[0], c[1], 0.55), red, rot=(0, 0, 3.85), bevel=0.02)
    for i in range(5):
        d = at(6.69, 3.85, 0.22 + i * 0.17)
        kit.box("chestline", (0.012, 0.98, 0.012), d, dark, rot=(0, 0, 3.85))
        kit.box("chestpull", (0.025, 0.3, 0.02), (d[0], d[1], d[2] + 0.09), steel, rot=(0, 0, 3.85))
    for i in range(6):
        kit.cyl("tool", 0.014, 0.28, (c[0] + 0.12 * math.cos(i), c[1] - 0.35 + i * 0.13, 1.045), steel, segs=6, rot=(math.pi / 2, 0, i * 0.7))
    # ladder to the first gallery
    for s in (-0.22, 0.22):
        a = 4.45
        p = at(R - 1.62, a)
        kit.cyl("lside", 0.028, 4.6, (p[0] - s * math.sin(a), p[1] + s * math.cos(a), 2.3), yel, segs=8)
    for i in range(14):
        kit.cyl("lrung", 0.018, 0.44, at(R - 1.62, 4.45, 0.3 + i * 0.3), yel, segs=8, rot=(math.pi / 2, 0, 4.45))
    detail.door("-x", (-R + 0.12, 0))
    detail.extinguisher("-x", (-R + 0.2, 1.7))
    plate_text("en_sign", SCR["sign_engine"], 2.4, 0.38, (-(R - 0.2), 0, 2.95), FACE["-x"], 1.2)

    for z, e in ((2.0, 480), (4.5, 700), (7.0, 480)):
        for k in range(3):
            kit.light("core_l", "POINT", at(1.65, k * 2.1 + z, z), e / 3, H("66dcff"), size=0.5)
    kit.world((0.3, 0.4, 0.5), 0.06)
    return {"exposure": 0.1}
