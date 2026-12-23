"""Compartment: observation. Geometry and lights only; the sky itself is drawn by three/interior/SpaceView.tsx."""
import math

import bpy
import kit
from mathutils import Vector
from roomkit import *  # noqa: F403
import detail

R = 8.0


def at(r, a, z=0.0):
    return (r * math.cos(a), r * math.sin(a), z)


def telescope(a, tilt):
    white, dark, brass = M("scope", "e2e6ec", 0.3, 0.2), M("scope_dark", "1c2330", 0.4, 0.5), M("brass", "c9a14a", 0.3, 0.9)
    x, y, _ = at(6.15, a)
    for l in range(3):
        b = a + l * math.tau / 3
        tube("tleg", [(x, y, 1.12), (x + 0.42 * math.cos(b), y + 0.42 * math.sin(b), 0.02)], 0.028, M("tripod", "7a5130", 0.5), 3)
        kit.cyl("tfoot", 0.04, 0.03, (x + 0.42 * math.cos(b), y + 0.42 * math.sin(b), 0.015), dark, segs=10)
    kit.cyl("thead", 0.09, 0.14, (x, y, 1.17), brass, segs=20)
    d = Vector((math.cos(a) * math.cos(tilt), math.sin(a) * math.cos(tilt), math.sin(tilt)))
    rot = Vector((0, 0, 1)).rotation_difference(d).to_euler()
    c = Vector((x, y, 1.36))
    for off, r, l, m in ((0.05, 0.1, 1.0, white), (0.62, 0.125, 0.26, dark), (0.5, 0.108, 0.04, brass), (-0.4, 0.108, 0.04, brass), (-0.55, 0.045, 0.22, dark), (-0.68, 0.06, 0.05, brass)):
        kit.cyl("tube", r, l, tuple(c + d * off), m, segs=28, rot=tuple(rot))
    up = Vector((0, 0, 0.14))
    kit.cyl("finder", 0.028, 0.34, tuple(c + up - d * 0.15), dark, segs=14, rot=tuple(rot))


def plant(x, y, seed):
    r = kit.rng(seed)
    kit.lathe("pot", [(0.0, 0.0), (0.26, 0.0), (0.36, 0.44), (0.36, 0.48), (0.32, 0.48), (0.31, 0.42), (0.0, 0.42)], 28, M("planter", "d3d8df", 0.45)).location = (x, y, 0)
    leaves = []
    for i in range(26):
        a, lean, ln = r.uniform(0, 6.28), r.uniform(0.25, 1.05), r.uniform(0.5, 0.95)
        for s in range(3):
            t = (s + 0.5) / 3
            bend = lean * (0.5 + t)
            leaves.append({"shape": "box", "size": (0.085 * (1.15 - t), 0.008, ln / 3 * 1.1), "mat": i % 3,
                           "loc": (x + math.cos(a) * ln * t * math.sin(bend) * 0.8, y + math.sin(a) * ln * t * math.sin(bend) * 0.8, 0.44 + ln * t * math.cos(bend * 0.8)),
                           "rot": (0, bend, a)})
    kit.batch("leaves", leaves, [M("leaf_a", "2f7d3b", 0.55), M("leaf_b", "4d9a45", 0.55), M("leaf_c", "256b46", 0.55)])


def build():
    disc("obs_floor_base", R - 0.02, R + 0.3, 0.0, M("obs_base", "1a2438", 0.4))
    kit.plane("obs_floor", 2 * R, 2 * R, (0, 0, 0.0), kit.image_mat("starchart", SCR["star_chart"], rough=0.25))
    wall, dark = M("obs_wall", "3b4a68", 0.45, 0.3), M("obs_dark", "1c2434", 0.45, 0.5)
    brass, steel = M("brass", "c9a14a", 0.3, 0.9), M("obs_steel", "6f7b91", 0.35, 0.85)
    inward(kit.cyl("obs_wall", R, 0.95, (0, 0, 0.475), wall, segs=96, cap=False))
    disc("sill", R - 0.32, R, 0.95, M("sill", "55637f", 0.3, 0.4), segs=96)
    inward(kit.cyl("sillface", R - 0.32, 0.08, (0, 0, 0.91), dark, segs=96, cap=False))
    disc("sillglow", R - 0.31, R - 0.05, 0.868, E("sillglow", "ffd9a0", 2.2), up=False, segs=96)
    for k in range(48):
        a = (k + 0.5) * math.tau / 48
        kit.box("wallpanel", (0.04, 0.9, 0.62), at(R - 0.04, a, 0.45), M("obs_panel", "46587c", 0.4, 0.3), rot=(0, 0, a), bevel=0.012)
    # dome: slim ribs and three hoops, thin enough to forget
    for k in range(12):
        a = (k + 0.5) * math.tau / 12
        tube("rib", [at(R * math.cos(t), a, 0.95 + R * 0.82 * math.sin(t)) for t in (i * math.pi / 2 / 9 for i in range(10))], 0.045, steel, 3)
    for t in (0.42, 0.85, 1.22):
        torus("hoop", R * math.cos(t), 0.035, (0, 0, 0.95 + R * 0.82 * math.sin(t)), steel, segs=96, sides=8)
    torus("oculus", 0.55, 0.09, (0, 0, 0.95 + R * 0.82), brass, segs=40)
    torus("handrail", R - 0.55, 0.026, (0, 0, 1.12), brass, segs=120, sides=8)
    for k in range(24):
        a = (k + 0.5) * math.tau / 24
        tube("railarm", [at(R - 0.32, a, 0.92), at(R - 0.48, a, 0.96), at(R - 0.55, a, 1.1)], 0.014, brass, 3)
    # orrery of the Kepler-452 system: one star, one known planet
    kit.lathe("orrery_base", [(0.62, 0.0), (0.62, 0.08), (0.5, 0.14), (0.2, 0.22), (0.13, 0.5), (0.13, 0.8), (0.2, 0.92), (0.0, 0.94)], 40, dark)
    kit.sphere("orrery_star", 0.15, (0, 0, 1.18), E("orrery_star", "ffcf7a", 3.0), segs=32, rings=16)
    kit.cyl("orrery_pin", 0.014, 0.2, (0, 0, 1.0), brass, segs=8)
    for r0, tl in ((0.34, 0.12), (0.52, -0.1), (0.74, 0.06)):
        torus("orbit", r0, 0.008, (0, 0, 1.18), brass, rot=(tl, tl * 0.6, 0), segs=72, sides=6)
    kit.sphere("orrery_kepler", 0.07, (0.70, 0.24, 1.2), M("orrery_kepler", "2f86a0", 0.35), segs=24, rings=12)
    for r0, a, m in ((0.34, 2.3, "b0744a"), (0.52, 4.4, "9aa3b0")):
        kit.sphere("orrery_body", 0.035, at(r0, a, 1.18), M(f"orb_{m}", m, 0.5), segs=16, rings=8)
    for a, tilt in ((-1.05, 0.5), (1.0, 0.75), (2.75, 0.4)):
        telescope(a, tilt)
    for i, a in enumerate((-2.2, -0.35, 0.42, 1.95, 2.72 - 5.0, 3.5)):
        x, y, _ = at(6.85, a)
        plant(x, y, 20 + i)
    # curved benches that follow the wall
    wood, fabric = M("benchwood", "8a5f3a", 0.5), M("cushion", "7c3a2c", 0.9)
    for mid in (-1.7, 1.55, 4.0 - math.tau):
        for j in range(5):
            tube("slat", [at(5.45 + j * 0.105, mid - 0.32 + i * 0.16, 0.44) for i in range(5)], 0.042, wood, 3)
        for s in (-0.26, 0, 0.26):
            kit.box("benchleg", (0.5, 0.06, 0.4), at(5.66, mid + s, 0.2), steel, rot=(0, 0, mid + s), bevel=0.01)
        kit.box("cushion", (0.44, 0.42, 0.12), at(5.66, mid + 0.2, 0.545), fabric, rot=(0, 0, mid + 0.2), bevel=0.045)
    kit.cyl("mug", 0.042, 0.09, at(5.6, -1.78, 0.53), M("cup", "e9ecf2", 0.2), segs=18)
    torus("mughandle", 0.028, 0.008, at(5.6, -1.79 - 0.008, 0.53), M("cup", "e9ecf2", 0.2), rot=(math.pi / 2, 0, 0), segs=14, sides=6)
    detail.door("-x", (-R + 0.12, 0))
    detail.door("+x", (R - 0.12, 0))
    # planet light through the glass, starlight from everywhere, warm sill
    planet = bpy.data.lights.new("planet", "SUN")
    planet.energy, planet.angle, planet.color = 1.6, 0.9, kit.srgb(H("bfe3f2"))
    o = bpy.data.objects.new("planet", planet)
    o.location = (0, -10, 6)
    bpy.context.scene.collection.objects.link(o)
    kit.aim(o, (0.6, 0, 0))
    for k in range(8):
        kit.light("sill_l", "AREA", at(R - 0.7, k * math.tau / 8 + 0.4, 0.8), 26, H("ffd2a0"), size=0.9)
    kit.light("orrery_l", "POINT", (0, 0, 1.45), 26, H("ffcf8a"), size=0.15)
    kit.world((0.30, 0.38, 0.62), 0.32)
    return {"exposure": 0.55}
