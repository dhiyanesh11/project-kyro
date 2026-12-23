"""One 3D poster per department, plus Pod 069, for the home page, the crew page and the boarding pass.

  python blender/posters.py test [name ...]   # small and quick, to /tmp/poster_<name>.jpg
  python blender/posters.py [name ...]        # final, to apps/web/public/img/posters/

Each poster takes the real compartment, adds a crew member at work and a few props, and is
photographed with a shallow lens. Rendered in Cycles.
"""
from __future__ import annotations

import importlib
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import kit  # noqa: E402  (imports bpy first)
import bpy  # noqa: E402
import bmesh  # noqa: E402
import cv2  # noqa: E402
import numpy as np  # noqa: E402
from mathutils import Vector  # noqa: E402

import crew  # noqa: E402
import roomkit  # noqa: E402
import screens  # noqa: E402
import sky  # noqa: E402
from roomkit import E, H, M, SCR, torus, tube  # noqa: E402

OUT = kit.ROOT.parent / "apps/web/public/img/posters"
TEX = kit.OUT / "tex"
SIZE = (960, 1200)


def room(slug):
    return importlib.import_module(f"compartments.{slug}").build()


def key(loc, target, energy, colour="ffe9cf", size=1.2, kind="AREA"):
    o = kit.light("key", kind, loc, energy, H(colour), size=size)
    kit.aim(o, target)
    return o


# ---------------------------------------------------------------- the eight jobs

def cockpit():
    room("bridge")
    crew.figure((-0.05, -0.52, 0), math.pi + 0.42, suit="2c4a7a", trim="1b2540", skin="tan", hair_style="short", hair_colour="2a1c14",
                left=((-0.02, 0.34, 0.76), (0.1, 0.215, 0.66)), right=((0.12, -0.36, 0.98), (0.215, -0.285, 1.2)), extra=lambda: crew.cap("22304e"))
    key((-2.2, -1.9, 2.3), (0, -0.5, 1.1), 60, "ffe2c0", 0.9)
    key((-1.6, 1.8, 2.6), (0, -0.5, 1.2), 34, "9fd0ff", 0.9)
    return {"cam": (-2.42, -0.98, 1.1), "at": (0.2, -0.32, 1.33), "lens": 31, "focus": (-0.3, -0.6, 1.2), "f": 1.8, "ev": 0.05}


def medbay():
    room("medbay")
    M("med_scope", "20242e", 0.35)

    def props():
        tube("steth", [(0.1, 0.09, 0.99), (0.19, 0.08, 0.86), (0.215, 0.0, 0.76), (0.19, -0.08, 0.86), (0.1, -0.09, 0.99)], 0.011, M("med_scope", "20242e", 0.35), 4)
        kit.cyl("chest", 0.028, 0.012, (0.222, 0, 0.745), M("med_steel", "b8c0cc", 0.3, 0.8), segs=24, rot=(0, math.pi / 2, 0))
        kit.box("tablet", (0.02, 0.26, 0.19), (0.36, 0.03, 0.84), M("tab_case", "f3f5f8", 0.35), rot=(0, -0.5, 0), bevel=0.012)
        kit.box("tabscreen", (0.004, 0.22, 0.15), (0.347, 0.03, 0.846), E("tabscreen", "66e6ff", 2.2), rot=(0, -0.5, 0))
    crew.figure((-0.55, -1.75, 0), 0.75, suit="1fa89c", trim="f3f5f8", skin="brown", hair_style="bun", hair_colour="17131a",
                left=((0.13, 0.27, 0.72), (0.33, 0.15, 0.78)), right=((0.13, -0.27, 0.72), (0.33, -0.1, 0.78)), extra=props)
    # somebody asleep in the bed behind
    pillow = (-3.0, -4.05, 0.93)
    kit.sphere("sleeper", 0.17, (-3.0, -3.95, 0.96), M("skin_light", crew.SKIN["light"], 0.5), segs=32, rings=20)
    kit.sphere("sleephair", 0.18, (-3.0, -4.0, 0.98), M("hair_7a3b1e", "7a3b1e", 0.45), segs=32, rings=20, scale=(1, 0.95, 0.9))
    kit.sphere("lump", 0.3, (-3.0, -3.1, 0.82), M("blanket", "1fb5a8", 0.8), scale=(1.1, 2.6, 0.55))
    key((1.6, 0.6, 2.7), (-0.5, -1.7, 1.1), 60, "fff2df", 1.2)
    key((-3.2, 0.6, 2.2), (-0.6, -1.8, 1.2), 26, "7fe6ff", 0.8)
    return {"cam": (0.98, 0.35, 1.2), "at": (-1.05, -2.3, 1.06), "lens": 37, "focus": (-0.35, -1.55, 1.2), "f": 1.8, "ev": -0.95}


def garden():
    room("garden")
    crate, tomato = M("harv_crate", "8a6438", 0.8), M("tomato", "d63b2a", 0.3, coat=0.5)

    def props():
        for dx in (-0.12, 0.12):
            kit.box("slat", (0.018, 0.42, 0.055), (0.37 + dx, 0, 0.7), crate, bevel=0.004)
            kit.box("slat", (0.018, 0.42, 0.055), (0.37 + dx, 0, 0.78), crate, bevel=0.004)
        for dy in (-0.2, 0.2):
            kit.box("slat", (0.25, 0.018, 0.055), (0.37, dy, 0.7), crate, bevel=0.004)
            kit.box("slat", (0.25, 0.018, 0.055), (0.37, dy, 0.78), crate, bevel=0.004)
        kit.box("bottom", (0.24, 0.4, 0.015), (0.37, 0, 0.675), crate)
        r = kit.rng(5)
        for i in range(24):
            p = (0.29 + (i % 3) * 0.08 + r.uniform(-0.01, 0.01), -0.155 + (i // 3 % 5) * 0.078, 0.725 + (i // 15) * 0.065)
            kit.sphere("tom", r.uniform(0.04, 0.047), p, tomato, segs=24, rings=14, scale=(1, 1, 0.88))
            kit.cyl("stem", 0.02, 0.008, (p[0], p[1], p[2] + 0.038), M("leaf_g", "1f8a2a", 0.55), segs=5, r2=0.004)
        kit.lathe("straw", [(0.46, 1.335), (0.45, 1.35), (0.29, 1.37), (0.275, 1.47), (0.2, 1.53), (0, 1.545)], 56, M("straw", "e2c27a", 0.8))
        kit.lathe("strawband", [(0.294, 1.375), (0.297, 1.39), (0.29, 1.425)], 56, M("strawband", "b8322a", 0.6))
    crew.figure((-1.45, -1.3, 0), 0.12, suit="3f8f4c", trim="8a5f3a", skin="light", hair_style="braids", hair_colour="b5562a",
                left=((0.16, 0.27, 0.68), (0.35, 0.215, 0.735)), right=((0.16, -0.27, 0.68), (0.35, -0.215, 0.735)), extra=props)
    key((0.3, -1.6, 2.3), (-1.4, -1.3, 1.1), 26, "fff0dc", 0.7)
    key((-3.0, -0.8, 2.5), (-1.4, -1.3, 1.2), 60, "e070ff", 0.8)
    return {"cam": (0.72, -1.62, 1.06), "at": (-1.45, -1.27, 1.03), "lens": 38, "focus": (-1.2, -1.3, 1.1), "f": 1.6, "ev": -0.85}


def engineering():
    room("engine")
    steel = M("rx_steel", "8a95a8", 0.28, 0.95)

    def props():
        d = Vector((0.1, -0.1, 0.35)).normalized()
        kit.cyl("wrench", 0.021, 0.46, (0.27, -0.33, 1.0), steel, segs=16, rot=tuple(Vector((0, 0, 1)).rotation_difference(d).to_euler()))
        for s in (-1, 1):
            c = Vector((0.27, -0.33, 1.0)) + d * 0.25
            kit.box("jaw", (0.03, 0.03, 0.1), (c.x, c.y + s * 0.042, c.z + 0.03), steel, rot=(s * 0.12, 0, 0), bevel=0.006)
        kit.box("jawbase", (0.034, 0.12, 0.05), tuple(Vector((0.27, -0.33, 1.0)) + d * 0.225), steel, bevel=0.01)
        crew.hard_hat()
    crew.figure((-2.3, -4.35, 0), 1.05 - math.pi / 2 - 0.35, suit="d9772b", trim="2a3040", skin="deep", hair_style="short", hair_colour="131116",
                left=((0.0, 0.31, 0.7), (0.16, 0.22, 0.6)), right=((0.08, -0.31, 0.76), (0.25, -0.31, 0.92)), extra=props)
    kit.light("core", "POINT", (0, 0, 3.0), 900, H("4fd4f5"), size=1.0)
    kit.light("core2", "POINT", (0, 0, 5.6), 700, H("4fd4f5"), size=1.0)
    key((-3.4, -7.4, 2.7), (-2.3, -4.4, 1.1), 120, "ffdcb0", 1.0)
    return {"cam": (-1.95, -6.75, 0.95), "at": (-1.42, -3.4, 1.95), "lens": 26, "focus": (-2.3, -4.6, 1.1), "f": 2.0, "ev": 0.35}


def library():
    room("lab_library")
    leather, paper = M("book_red", "8b1e24", 0.55), M("paper", "efe6cf", 0.8)

    def props():
        for s in (1, -1):
            kit.box("cover", (0.27, 0.19, 0.012), (0.37, s * 0.095, 0.8), leather, rot=(s * -0.2, 0.45, 0), bevel=0.003)
            kit.box("pages", (0.25, 0.175, 0.028), (0.366, s * 0.092, 0.82), paper, rot=(s * -0.2, 0.45, 0), bevel=0.003)
        for s in (1, -1):
            torus("glass", 0.075, 0.007, (0.292, s * 0.095, crew.HC.z + 0.004), M("brass", "c9a14a", 0.3, 0.9), rot=(0, math.pi / 2, s * 0.32), segs=40, sides=6)
        tube("bridge", [(0.3, 0.026, crew.HC.z + 0.015), (0.31, 0, crew.HC.z + 0.024), (0.3, -0.026, crew.HC.z + 0.015)], 0.006, M("brass", "c9a14a", 0.3, 0.9), 3)
    crew.figure((-0.12, 0.55, 0), -math.pi / 2 + 0.1, suit="6e2430", trim="2a1b14", skin="tan", hair_style="bob", hair_colour="18131a",
                left=((0.16, 0.27, 0.7), (0.34, 0.17, 0.765)), right=((0.16, -0.27, 0.7), (0.34, -0.17, 0.765)), extra=props)
    key((-1.3, -1.3, 2.2), (-0.1, 0.5, 1.1), 42, "ffdfb0", 0.8)
    key((1.5, 1.9, 2.6), (-0.1, 0.6, 1.3), 40, "ffb870", 0.7)
    return {"cam": (0.12, -1.72, 1.12), "at": (0.02, 1.2, 1.16), "lens": 34, "focus": (-0.1, 0.3, 1.2), "f": 1.8, "ev": 0.45}


def observation():
    room("observation")
    kit.world(image=space_world(), strength=0.75)
    planet("obs_planet", (-0.34, -1.0, 0.36), 420, 150)
    crew.figure((2.25, -4.5, 0.0), -0.02, suit="4a3f86", trim="1b2540", skin="light", hair_style="pony", hair_colour="d8a24a",
                left=((0.05, 0.29, 0.72), (0.16, 0.24, 0.56)), right=((0.14, -0.3, 0.82), (0.36, -0.36, 1.0)))
    key((0.9, -2.4, 2.4), (2.3, -4.5, 1.1), 34, "ffd9b0", 0.7)
    return {"cam": (3.55, -2.3, 1.12), "at": (1.35, -6.0, 1.75), "lens": 27, "focus": (2.35, -4.4, 1.2), "f": 2.0, "ev": 0.75}


def kitchen():
    room("galley")

    def props():
        crew.chef_hat()
        torus("scarf", 0.105, 0.022, (0, 0, 0.965), M("scarf", "d63b2a", 0.7), segs=32)
        d = Vector((0.12, 0.1, -0.4)).normalized()
        kit.cyl("ladle", 0.011, 0.44, (0.33, 0.2, 1.13), M("stainless", "c9ced6", 0.22, 1.0), segs=12, rot=tuple(Vector((0, 0, 1)).rotation_difference(d).to_euler()))
    # stands on a step behind the island, facing the cooking line's camera
    kit.box("step", (0.7, 0.6, 0.24), (0.1, 1.28, 0.12), M("shelf", "7a5634", 0.55), bevel=0.02)
    crew.figure((0.1, 1.2, 0.24), -math.pi / 2, suit="f3f1ea", trim="2b3550", skin="deep", hair_style="", hair_colour="15131a",
                left=((0.13, 0.28, 0.78), (0.3, 0.22, 1.0)), right=((0.14, -0.27, 0.74), (0.34, -0.2, 0.76)), extra=props)
    galley = importlib.import_module("compartments.galley")
    galley.pot(0.36, 0.62, 0.965, 0.2, 0.2, M("copper", "b8683a", 0.25, 1.0))
    kit.cyl("soup", 0.188, 0.01, (0.36, 0.62, 1.12), M("soup", "d8752a", 0.25, coat=0.8), segs=40)
    r = kit.rng(9)
    for i in range(16):
        a, q = r.uniform(0, 6.28), r.uniform(0, 0.15)
        kit.box("carrot", (0.035, 0.035, 0.02), (0.36 + q * math.cos(a), 0.62 + q * math.sin(a), 1.128), M(f"veg{i % 3}", ["d63b2a", "4fbf2a", "e8b021"][i % 3], 0.35), rot=(r.uniform(-0.4, 0.4), 0, a), bevel=0.005)
    key((-1.6, -1.2, 2.6), (0.1, 1.1, 1.3), 80, "ffe6c4", 1.0)
    key((1.8, 2.6, 2.6), (0.1, 1.2, 1.4), 50, "ffc98a", 0.8)
    return {"cam": (-0.2, -1.42, 1.5), "at": (0.08, 1.4, 1.24), "lens": 37, "focus": (0.12, 1.0, 1.4), "f": 1.8, "ev": -0.7}


def academy():
    """No compartment for this one yet: a training hall with a practice camp under a star window."""
    W, D, Hh = 12.0, 9.0, 4.4
    wall = kit.grid_mat("ac_wall", H("34435f"), H("1a2437"), cell=(1.5, 1.1), rough=0.45, metal=0.3)
    roomkit.shell(W, D, Hh, wall, M("ac_floor", "4a4338", 0.9), M("ac_ceil", "1c2434"), skip=("+y",))
    kit.world(image=space_world(), strength=1.1)
    steel = M("br_steel", "2b3550", 0.35, 0.7)
    for k in range(7):
        kit.box("mullion", (0.1, 0.14, Hh), (-6 + k * 2.0, D / 2, Hh / 2), steel)
    for z in (0.0, 1.0, 3.2, Hh):
        kit.box("transom", (W, 0.14, 0.12), (0, D / 2, z), steel)
    planet("ac_planet", (0.5, 1.0, 0.42), 420, 74)
    r = kit.rng(12)
    for i in range(420):  # practice ground: gravel and dust
        a, q = r.uniform(0, 6.28), 3.4 * math.sqrt(r.random())
        kit.sphere("grit", r.uniform(0.01, 0.045), (q * math.cos(a), 0.6 + q * math.sin(a), 0.0), M(f"grit{i % 3}", ["6d5f4c", "57493a", "83745c"][i % 3], 0.95), segs=7, rings=5, scale=(1, 1.2, 0.6))
    # tent: a dome of eight panels, one open as the door, lit from inside
    tent, seam = M("tent", "e8702a", 0.7), M("tentseam", "f6c65a", 0.6)
    bm = bmesh.new()
    n, m = 8, 8
    rows = [[bm.verts.new((1.25 * math.cos(t) * math.cos(a), 1.25 * math.cos(t) * math.sin(a), 1.5 * math.sin(t))) for a in (k * math.tau / n for k in range(n))] for t in (j * math.pi / 2 / m for j in range(m))]
    top = bm.verts.new((0, 0, 1.5))
    for j in range(m - 1):
        for k in range(n):
            if k == 5 and j < m - 3:
                continue
            bm.faces.new((rows[j][k], rows[j][(k + 1) % n], rows[j + 1][(k + 1) % n], rows[j + 1][k]))
    for k in range(n):
        bm.faces.new((rows[m - 1][k], rows[m - 1][(k + 1) % n], top))
    t = kit.mesh_obj("tent", bm, tent)
    t.location, t.rotation_euler = (1.35, 2.2, 0), (0, 0, 0.32)
    t.modifiers.new("t", "SOLIDIFY").thickness = 0.02
    for k in range(n):
        a = k * math.tau / n + 0.32
        tube("pole", [(1.35 + 1.27 * math.cos(q) * math.cos(a), 2.2 + 1.27 * math.cos(q) * math.sin(a), 1.52 * math.sin(q)) for q in (i * math.pi / 2 / 5 for i in range(6))], 0.02, seam, 3)
    kit.light("intent", "POINT", (1.35, 2.2, 0.6), 22, H("ffb45a"), size=0.2)
    # campfire
    fx, fy = 0.75, -0.35
    for i in range(11):
        a = i * math.tau / 11
        kit.sphere("ring", 0.085, (fx + 0.32 * math.cos(a), fy + 0.32 * math.sin(a), 0.03), M(f"stone{i % 2}", ["7c7a74", "615f5a"][i % 2], 0.9), segs=10, rings=7, scale=(1, 1.15, 0.8))
    for i in range(5):
        a = i * 1.26
        kit.cyl("log", 0.04, 0.46, (fx + 0.09 * math.cos(a), fy + 0.09 * math.sin(a), 0.16), M("log", "4a2f1c", 0.9), segs=10, rot=(0.95 * math.sin(a), -0.95 * math.cos(a), 0))
    tongues = [(0.0, 0.0, 0.44, 0.075, 2)] + [(0.085, i * math.tau / 5, 0.3 + 0.05 * (i % 2), 0.075, 1) for i in range(5)] + [(0.14, i * math.tau / 7 + 0.3, 0.19 + 0.03 * (i % 3), 0.06, 0) for i in range(7)]
    for q, a, h, rad, tone in tongues:
        o = kit.lathe("flame", [(0, 0), (rad, h * 0.2), (rad * 0.9, h * 0.42), (rad * 0.4, h * 0.75), (0, h)], 20, E(f"flame{tone}", ("ff4a08", "ff7a10", "ffc23a")[tone], (0.75, 1.1, 2.4)[tone]))
        o.location, o.rotation_euler = (fx + q * math.cos(a), fy + q * math.sin(a), 0.1), (0.25 * q * 6 * math.sin(a) * 0.5, -0.25 * q * 6 * math.cos(a) * 0.5, a)
    kit.light("fire", "POINT", (fx, fy, 0.5), 46, H("ff9a45"), size=0.12)
    # kit: crate, rolled mat, lantern
    kit.box("crate", (0.75, 0.55, 0.45), (-1.75, 1.5, 0.225), M("carton", "6f7f4a", 0.6), rot=(0, 0, 0.3), bevel=0.02)
    kit.box("cratelid", (0.79, 0.59, 0.06), (-1.75, 1.5, 0.47), M("cratelid", "55643a", 0.6), rot=(0, 0, 0.3), bevel=0.015)
    kit.cyl("mat", 0.11, 0.7, (-1.72, 1.5, 0.61), M("matroll", "2c4a7a", 0.9), segs=28, rot=(math.pi / 2, 0, 0.3 + math.pi / 2))
    kit.cyl("lantern", 0.06, 0.15, (-1.12, 1.05, 0.12), E("lantern", "ffe0a0", 6), segs=20)
    for z in (0.03, 0.21):
        kit.cyl("lcap", 0.075, 0.03, (-1.12, 1.05, z), M("lampbody", "22252e", 0.4), segs=20)

    def props():
        pack = M("pack", "b8322a", 0.75)
        kit.box("pack", (0.2, 0.34, 0.42), (-0.25, 0, 0.78), pack, bevel=0.06)
        kit.box("pocket", (0.08, 0.26, 0.17), (-0.37, 0, 0.68), M("pack2", "8f2620", 0.75), bevel=0.03)
        kit.cyl("roll", 0.075, 0.42, (-0.25, 0, 1.03), M("matroll", "2c4a7a", 0.9), segs=24, rot=(math.pi / 2, 0, 0))
        for s in (1, -1):
            tube("strap", [(-0.16, s * 0.11, 0.95), (0.06, s * 0.125, 0.95), (0.16, s * 0.12, 0.82), (0.05, s * 0.18, 0.66)], 0.016, M("pack2", "8f2620", 0.75), 3)
        kit.box("map", (0.012, 0.36, 0.26), (0.36, 0, 0.84), M("map", "efe6cf", 0.85), rot=(0, 0.55, 0), bevel=0.002)
        for i in range(4):
            tube("route", [(0.352 - 0.02 * i, -0.13 + i * 0.05, 0.9 - 0.035 * i), (0.35 - 0.02 * i, -0.1 + i * 0.06, 0.88 - 0.03 * i), (0.345 - 0.02 * i, -0.05 + i * 0.05, 0.87 - 0.035 * i)], 0.004, M("route", "b8322a", 0.6), 2)
    crew.figure((-0.62, 0.3, 0), -1.12, suit="7d8a4a", trim="3a3324", skin="brown", hair_style="afro", hair_colour="17131a",
                left=((0.15, 0.27, 0.7), (0.34, 0.17, 0.775)), right=((0.15, -0.27, 0.7), (0.34, -0.17, 0.775)), extra=props)
    # festoon lights strung across the hall
    for row, (y, z0) in enumerate(((1.3, 3.05), (3.3, 3.2))):
        line = [(-5 + i * 0.5, y, z0 - 0.34 * math.sin(math.pi * ((i % 7) / 7)) ** 1.0) for i in range(21)]
        tube("wire", line, 0.008, M("wire", "14161d", 0.6), 2)
        for i, p in enumerate(line):
            kit.sphere("bulb", 0.042, (p[0], p[1], p[2] - 0.06), E("bulb", "ffcf87", 7), segs=16, rings=10)
        for x in (-3, -0.6, 1.8):
            kit.light("fest", "POINT", (x, y, z0 - 0.35), 26, H("ffc98a"), size=0.3)
    key((-2.6, -2.4, 2.8), (-0.6, 0.3, 1.0), 110, "a9caff", 1.4)
    key((0.9, -2.2, 1.7), (-0.6, 0.3, 1.0), 26, "ffd2a0", 0.8)
    return {"cam": (0.32, -2.35, 1.0), "at": (0.02, 0.9, 1.2), "lens": 27, "focus": (-0.62, 0.2, 1.1), "f": 2.0, "ev": 0.4}


# ---------------------------------------------------------------- the sealed one

def pod069():
    """Welded shut, red from the inside, and somebody is standing up in there."""
    kit.world((0.10, 0.12, 0.2), 0.35)
    wall = kit.grid_mat("p_wall", H("2a2f3d"), H("0e1119"), cell=(1.1, 0.8), rough=0.4, metal=0.5)
    roomkit.quad("back", [(4, 1.1, 0), (4, 1.1, 5), (-4, 1.1, 5), (-4, 1.1, 0)], wall)
    roomkit.quad("floor", [(-4, -5, 0), (4, -5, 0), (4, 1.1, 0), (-4, 1.1, 0)], kit.grid_mat("p_floor", H("1d212c"), H("0a0c12"), cell=(0.8, 0.8), rough=0.18, metal=0.6, mode="floor"))
    frame, dark, weld = M("p_frame", "59637a", 0.32, 0.9), M("p_dark", "151923", 0.4, 0.7), M("p_weld", "c9a582", 0.35, 1.0)
    yel, blk = M("hz_y", "e8b021", 0.45), M("hz_k", "17181c", 0.6)
    # capsule: open lathe half, glowing back, thick frame ring
    red = E("p_red", "ff1410", 1.5)
    kit.box("glowback", (1.24, 0.04, 2.55), (0, 0.55, 1.62), red, bevel=0.0)

    def arch(w, h, z0, n=22):
        r = w / 2
        pts = [(-r, z0), (-r, h - r)] + [(-r * math.cos(t), h - r + r * math.sin(t)) for t in (i * math.pi / n for i in range(1, n))] + [(r, h - r), (r, z0)]
        return pts
    for w, h, rad, m, y in ((1.42, 3.05, 0.11, frame, -0.18), (1.72, 3.2, 0.07, dark, 0.02), (1.24, 2.95, 0.035, M("p_seal", "0d0f15", 0.5), -0.24)):
        tube("frame", [(x, y, z) for x, z in arch(w, h, 0.3)], rad, m, 5)
    kit.box("plinth", (1.95, 1.1, 0.3), (0, 0.1, 0.15), dark, bevel=0.03)
    kit.box("plinthtop", (1.8, 1.0, 0.05), (0, 0.08, 0.32), frame, bevel=0.015)
    for i in range(16):
        kit.box("hz", (0.118, 0.02, 0.17), (-0.9 + i * 0.12, -0.461, 0.15), yel if i % 2 else blk, rot=(0, 0.5, 0))
    # the figure: cloth over a head, two eyes that caught the light
    cloth = M("p_cloth", "070205", 1.0)
    kit.lathe("robe", [(0.0, 0.34), (0.46, 0.34), (0.43, 0.9), (0.37, 1.45), (0.35, 1.72), (0.24, 1.9), (0.2, 1.98)], 56, cloth).location = (0, 0.18, 0)
    kit.lathe("hood", [(0.2, 1.92), (0.27, 2.02), (0.285, 2.16), (0.25, 2.34), (0.15, 2.48), (0.0, 2.56)], 56, cloth).location = (0, 0.18, 0)
    for s in (-1, 1):
        kit.sphere("glowEye", 0.026, (s * 0.085, -0.1, 2.17), E("p_eye", "ffd24a", 30), scale=(1.35, 0.5, 0.62)).rotation_euler = (0, s * 0.2, 0)
    # a hand on the glass
    hx, hz = 0.36, 1.55
    kit.sphere("palm", 0.062, (hx, -0.2, hz), cloth, scale=(1, 0.3, 1.1))
    for i in range(4):
        kit.cyl("finger", 0.0145, 0.12, (hx - 0.045 + i * 0.03, -0.205, hz + 0.1 + 0.012 * (i in (1, 2))), cloth, segs=10, rot=(0, -0.18 + i * 0.12, 0))
    kit.cyl("thumb", 0.0155, 0.09, (hx - 0.075, -0.205, hz + 0.01), cloth, segs=10, rot=(0, -0.9, 0))
    kit.box("glass", (1.3, 0.012, 2.6), (0, -0.235, 1.6), M("p_glass", "ffb3b0", 0.12, transmission=0.96), bevel=0.0)
    # welded straps with bead and bolts
    for z, rot in ((0.95, 0.05), (2.55, -0.06)):
        kit.box("strap", (1.95, 0.05, 0.17), (0, -0.34, z), frame, rot=(0, rot, 0), bevel=0.012)
        for i in range(34):
            x = -0.95 + i * 0.0576
            for s in (1, -1):
                kit.sphere("bead", 0.016, (x, -0.345, z - x * math.tan(rot) + s * 0.09), weld, segs=8, rings=6)
        for x in (-0.86, -0.72, 0.72, 0.86):
            kit.cyl("bolt", 0.034, 0.04, (x, -0.375, z - x * math.tan(rot)), dark, segs=6, rot=(math.pi / 2, 0, 0))
    # number plate and warning lamp
    kit.box("plate", (0.66, 0.05, 0.27), (0, -0.33, 3.32), blk, bevel=0.012)
    text("069", 0.24, (0, -0.36, 3.325), E("p_num", "ff3b30", 7))
    for s in (-1, 1):
        kit.cyl("lampb", 0.09, 0.05, (s * 0.62, -0.1, 3.33), dark, segs=28)
        kit.sphere("beacon", 0.075, (s * 0.62, -0.1, 3.36), E("p_beacon", "ff2a1f", 12), scale=(1, 1, 1.1))
        kit.light("bl", "POINT", (s * 0.62, -0.32, 3.42), 26, H("ff2a1f"), size=0.08)
    # cables across the floor, vapour near the plinth
    for i in range(6):
        tube("cable", [(-0.6 + i * 0.22, -0.4, 0.05), (-0.8 + i * 0.3, -1.1, 0.03), (-1.6 + i * 0.7, -2.0, 0.03), (-1.4 + i * 0.9, -3.4, 0.03)], 0.026 - 0.002 * i, M(f"cable{i % 2}", ["14161d", "5a1512"][i % 2], 0.5), 4)
    kit.light("spill", "AREA", (0, -0.6, 1.7), 60, H("ff2a22"), size=1.4, rot=(-math.pi / 2, 0, 0))
    key((-2.9, -3.0, 3.4), (0, 0, 1.7), 420, "8fb2f0", 0.9)
    key((2.6, -2.2, 3.6), (0.2, 0, 2.0), 130, "ffb59a", 0.7)
    return {"cam": (0.62, -4.2, 1.2), "at": (0.0, 0, 1.82), "lens": 35, "focus": (0, -0.2, 2.0), "f": 2.8, "ev": 0.25, "size": (1200, 1200)}


def text(s, size, loc, material):
    from PIL import ImageFont  # noqa: F401  (font files come from node_modules, like the screens)
    cu = bpy.data.curves.new("t", "FONT")
    cu.body, cu.size, cu.align_x, cu.align_y, cu.extrude = s, size, "CENTER", "CENTER", 0.006
    o = bpy.data.objects.new("t", cu)
    o.location, o.rotation_euler = loc, (math.pi / 2, 0, 0)
    o.data.materials.append(material)
    bpy.context.scene.collection.objects.link(o)
    return o


# ---------------------------------------------------------------- sky

def space_world():
    """The observation deck's Milky Way with stars drawn on top, as an HDR world."""
    out = kit.WORK / "space_poster.hdr"
    if not out.exists():
        im = cv2.imread(str(TEX / "space.webp"))
        im = cv2.resize(im, (4096, 2048), interpolation=cv2.INTER_CUBIC).astype(np.float32) / 255
        lin = im ** 2.2 * 0.9
        rs = np.random.RandomState(5)
        for _ in range(5200):
            x, y = rs.randint(2, 4093), int(2048 * math.acos(rs.uniform(-0.3, 1)) / math.pi)
            b = min(0.25 + rs.pareto(1.6) * 0.35, 6)
            lin[min(y, 2045), x] += b * np.array([1.0, 0.95, 0.85] if rs.rand() < 0.7 else [0.8, 0.9, 1.0])
        cv2.imwrite(str(out), lin)
    return out


def planet(name, direction, dist, radius):
    """Kepler-452b outside the window, lit from one side."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(str(TEX / "planet.webp"), check_existing=True)
    nt.links.new(tex.outputs[0], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.8
    d = Vector(direction).normalized() * dist
    o = kit.lathe(name, [(radius * math.sin(t), -radius * math.cos(t)) for t in (i * math.pi / 48 for i in range(49))], 96, m)
    o.location, o.rotation_euler = d, (0.3, -0.2, 1.4)
    # an atmosphere rim: slightly larger, only visible at the edge
    a = bpy.data.materials.new(name + "_air")
    a.use_nodes = True
    n = a.node_tree
    n.nodes.clear()
    out, mix, tr, em, lw = (n.nodes.new(t) for t in ("ShaderNodeOutputMaterial", "ShaderNodeMixShader", "ShaderNodeBsdfTransparent", "ShaderNodeEmission", "ShaderNodeLayerWeight"))
    em.inputs[0].default_value, em.inputs[1].default_value = (0.25, 0.6, 1.0, 1), 1.6
    lw.inputs[0].default_value = 0.35
    ramp = n.nodes.new("ShaderNodeMath")
    ramp.operation, ramp.inputs[1].default_value = "POWER", 3.0
    n.links.new(lw.outputs["Facing"], ramp.inputs[0])
    n.links.new(ramp.outputs[0], mix.inputs[0])
    n.links.new(tr.outputs[0], mix.inputs[1])
    n.links.new(em.outputs[0], mix.inputs[2])
    n.links.new(mix.outputs[0], out.inputs[0])
    air = kit.sphere(name + "_air", radius * 1.018, tuple(d), a, segs=96, rings=48)
    air.visible_shadow = False
    sun = kit.light(name + "_sun", "SUN", tuple(d * 0.5 + Vector((260, 80, 200))), 3.4, (1, 0.96, 0.9), size=0.01)
    kit.aim(sun, tuple(d))
    # the sun should only light the planet, not pour through the roof
    coll = bpy.data.collections.new(name + "_lit")
    coll.objects.link(o)
    sun.light_linking.receiver_collection = coll
    return o


# ---------------------------------------------------------------- photography

POSTERS = {f.__name__: f for f in (cockpit, medbay, garden, engineering, library, observation, kitchen, academy, pod069)}


# where the face is: centre x, centre y, width (share of the picture)
FACE = {"cockpit": (0.585, 0.505, 0.46), "medbay": (0.468, 0.43, 0.46), "garden": (0.482, 0.385, 0.6), "engineering": (0.215, 0.605, 0.42),
        "library": (0.42, 0.485, 0.46), "observation": (0.56, 0.6, 0.5), "kitchen": (0.555, 0.385, 0.5), "academy": (0.275, 0.475, 0.4)}


def cuts(name):
    """Smaller copies for the website: half size for grids, and the face for picking a job."""
    im = cv2.imread(str(OUT / f"{name}.webp"))
    h, w = im.shape[:2]
    for d in ("small", "face"):
        (OUT / d).mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(OUT / f"small/{name}.webp"), cv2.resize(im, (480, 480 * h // w), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 84])
    if name in FACE:
        x, y, fw = FACE[name]
        fh = fw * w * 5 / 6 / h
        x0, y0 = int(max(x - fw / 2, 0) * w), int(max(y - fh / 2, 0) * h)
        cv2.imwrite(str(OUT / f"face/{name}.webp"), cv2.resize(im[y0:y0 + int(fh * h), x0:x0 + int(fw * w)], (240, 200), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 84])


def shoot(name, test):
    kit.reset(26 if test else 56)
    kit._MATS.clear()
    kit.GRIDS.clear()
    sc = bpy.context.scene
    sc.cycles.max_bounces, sc.cycles.diffuse_bounces, sc.cycles.glossy_bounces, sc.cycles.transparent_max_bounces = 6, 3, 3, 12
    sc.cycles.adaptive_threshold = 0.05 if test else 0.03
    s = POSTERS[name]()
    w, h = s.get("size", SIZE)
    cam = kit.persp_camera(s["cam"], s["at"], lens=s["lens"])
    cam.data.clip_end = 2000
    cam.data.dof.use_dof = True
    cam.data.dof.focus_distance = (Vector(s["focus"]) - Vector(s["cam"])).length
    cam.data.dof.aperture_fstop = s["f"]
    cam.data.dof.aperture_blades = 7
    sc.view_settings.exposure = s["ev"]
    png = kit.WORK / f"poster_{name}{'_t' if test else ''}.png"
    kit.render(png, *((w * 2 // 5, h * 2 // 5) if test else (w, h)))
    im = cv2.imread(str(png)).astype(np.float32) / 255
    # lens glow round lamps and a gentle vignette
    hot = np.clip(im - 0.82, 0, 1)
    glow = sum(cv2.GaussianBlur(hot, (0, 0), im.shape[1] * q) * k for q, k in ((0.008, 0.5), (0.035, 0.6)))
    im = 1 - (1 - im) * (1 - np.clip(glow, 0, 0.8))
    yy, xx = np.mgrid[-1:1:im.shape[0] * 1j, -1:1:im.shape[1] * 1j]
    im *= (1 - 0.2 * np.clip((xx**2 + yy**2) / 2, 0, 1) ** 1.4)[..., None]
    im = (np.clip(im, 0, 1) * 255).astype(np.uint8)
    if test:
        cv2.imwrite(f"/tmp/poster_{name}.jpg", im)
    else:
        OUT.mkdir(parents=True, exist_ok=True)
        cv2.imwrite(str(OUT / f"{name}.webp"), im, [cv2.IMWRITE_WEBP_QUALITY, 86])
        cuts(name)
    print("poster", name, flush=True)


if __name__ == "__main__":
    args = sys.argv[1:]
    if args == ["cuts"]:
        for n in POSTERS:
            cuts(n)
        sys.exit()
    test = bool(args) and args[0] == "test"
    names = (args[1:] if test else args) or list(POSTERS)
    roomkit.SCR.update(screens.build_all())
    if not (kit.WORK / "sky.hdr").exists():
        sky.build(kit.WORK / "sky.png")
    for n in names:
        shoot(n, test)
