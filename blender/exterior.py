"""ARK-100K launch complex: model → light → bake lightmaps → export GLB + textures + markers.

  python blender/exterior.py preview   # quick Cycles render to check composition/lighting
  python blender/exterior.py bake      # bake lightmaps, export ship/exterior.glb and textures

Runtime contract (apps/web/src/three/exterior): mesh names hull, rocket, mount, ground,
tower, props, glow; textures ship/tex/*.webp; markers ship/exterior.json (three.js coords).
"""
from __future__ import annotations

import json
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

import sky  # noqa: E402
import textures as tx  # noqa: E402

S = tx.S
MOUNT_H = 2.2
Z_TIP = MOUNT_H + 0.15 + 5.74 * S  # nozzles clear the mount deck
WORK = kit.WORK
OUT = kit.OUT
TEX = OUT / "tex"

C = {
    "steel": kit.hexc("3a4458"), "steel_dark": kit.hexc("232a38"), "orange": kit.hexc("e2742a"),
    "concrete": kit.hexc("9a9a96"), "concrete_dark": kit.hexc("5e5f60"), "yellow": kit.hexc("e8b021"),
    "black": kit.hexc("17181c"), "white": kit.hexc("e9ecf2"), "gold": kit.hexc("f0b43c"),
    "metal": kit.hexc("b9c0cc"), "metal_dark": kit.hexc("4f5666"), "tank": kit.hexc("dfe3ea"),
    "roof": kit.hexc("3b4150"), "wall": kit.hexc("8b93a3"), "glass": kit.hexc("1c2b45"),
    "hose": kit.hexc("2a2f3a"), "red": kit.hexc("c0392b"), "blue": kit.hexc("2c4a7a"),
}


def zs(y):
    return Z_TIP - y * S


def m(name):
    return kit.mat(name, C[name], rough=0.6)


# ------------------------------------------------------------------ rocket

def build_hull():
    prof = [(r * S, zs(y)) for r, y in tx.hull_profile()]
    prof.sort(key=lambda p: p[1])
    img = WORK / "hull_albedo.png"
    hull = kit.lathe("hull", prof, segs=96, material=kit.mat("hull_paint", (1, 1, 1), rough=0.35, image=str(img)))
    return hull


def extrude_poly(name, pts2d, thickness, y0=0.0, material=None):
    """pts2d: [(x, z)] polygon in the XZ plane, extruded along Y."""
    bm = bmesh.new()
    front = [bm.verts.new((x, y0 - thickness / 2, z)) for x, z in pts2d]
    back = [bm.verts.new((x, y0 + thickness / 2, z)) for x, z in pts2d]
    bm.faces.new(front[::-1])
    bm.faces.new(back)
    n = len(pts2d)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((front[i], front[j], back[j], back[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return kit.mesh_obj(name, bm, material)


def wing_outline(steps=20):
    pts = []
    p0, p1, p2, p3 = (0.92, 2.55), (1.35, 3.1), (1.85, 3.85), (2.05, 4.55)
    for i in range(steps + 1):
        t = i / steps
        u = 1 - t
        x = u**3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0]
        y = u**3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1]
        pts.append((x, y))
    return pts + [(2.05, 5.13), (0.92, 5.13)]


def build_rocket():
    parts = []
    white = kit.mat("wing_white", (0.93, 0.94, 0.96), rough=0.4)
    gold = kit.mat("gold", C["gold"], rough=0.3, metal=0.6)
    for side in (1, -1):
        outline = [(side * x * S, zs(y)) for x, y in wing_outline()]
        if side < 0:
            outline = outline[::-1]
        parts.append(extrude_poly(f"wing{side}", outline, 0.12 * S, material=white))
        # gold stripe inset along the leading edge
        lead = wing_outline()[:-2]
        strip = [(side * (x - 0.03) * S, zs(y + 0.18)) for x, y in lead[3:-2]]
        strip2 = [(side * (x - 0.03) * S, zs(y + 0.26)) for x, y in lead[3:-2]][::-1]
        poly = strip + strip2
        if side < 0:
            poly = poly[::-1]
        parts.append(extrude_poly(f"wstripe{side}", poly, 0.12 * S + 0.012, material=gold))
        canard = [(side * x * S, zs(y)) for x, y in ((0.95, 2.0), (1.5, 2.5), (1.5, 2.6), (0.95, 2.48))]
        if side < 0:
            canard = canard[::-1]
        parts.append(extrude_poly(f"canard{side}", canard, 0.07 * S, material=white))

    metal = kit.mat("metal", C["metal"], rough=0.35, metal=0.8)
    dark = kit.mat("metal_dark", C["metal_dark"], rough=0.5, metal=0.6)
    parts.append(kit.cyl("plate", 0.95 * S, 0.12 * S, (0, 0, zs(5.21)), dark, segs=48, r2=0.88 * S))
    bell = [(0.16, 0.02), (0.15, -0.05), (0.17, -0.12), (0.22, -0.22), (0.29, -0.34), (0.36, -0.44), (0.38, -0.47)]
    for x, y, s in ((0, 0, 1.0), (-0.46, 0.22, 0.78), (0.46, 0.22, 0.78), (-0.8, -0.08, 0.6), (0.8, -0.08, 0.6)):
        top = zs(5.27)
        outer = [(r * s * S, top + z * s * S) for r, z in bell]
        outer.sort(key=lambda p: p[1])
        b = kit.lathe("bell", outer, segs=40, material=metal, uv=False)
        inner = [(max(r - 0.025, 0.01) * s * S, top + z * s * S) for r, z in bell]
        inner.sort(key=lambda p: p[1])
        bi = kit.lathe("bell_in", inner, segs=40, material=kit.mat("soot", (0.06, 0.06, 0.07), rough=0.9), uv=False)
        bpy.context.view_layer.objects.active = bi
        bi.select_set(True)
        for o in (b, bi):
            o.location = (x * S, -y * S, 0)
        parts += [b, bi]
        parts.append(kit.cyl("feed", 0.05 * s * S, 0.12, (x * S + 0.12, -y * S, top + 0.06), dark, segs=10))
    # hold-down clamps
    for k in range(4):
        a = math.radians(45 + 90 * k)
        r0, r1 = 0.95 * S, 1.35 * S
        cx, cy = math.cos(a) * (r0 + r1) / 2, math.sin(a) * (r0 + r1) / 2
        parts.append(kit.box("clamp", (r1 - r0, 0.35, 0.5), (cx, cy, MOUNT_H + 0.25), dark, rot=(0, 0, a), bevel=0.03))
        parts.append(kit.box("clamp_post", (0.3, 0.3, zs(5.15) - MOUNT_H), (math.cos(a) * r0 * 1.05, math.sin(a) * r0 * 1.05, (zs(5.15) + MOUNT_H) / 2), dark, bevel=0.02))
    return kit.join("rocket", parts)


# ------------------------------------------------------------------ site

def build_mount():
    conc = kit.mat("concrete", C["concrete"], rough=0.85)
    darkc = kit.mat("concrete_dark", C["concrete_dark"], rough=0.9)
    yel = kit.mat("yellow", C["yellow"], rough=0.6)
    blk = kit.mat("black", C["black"], rough=0.7)
    steel = kit.mat("steel", C["steel"], rough=0.6, metal=0.4)
    parts = []
    hole, half, h = 2.9, 8.0, MOUNT_H
    parts.append(kit.box("m_n", (2 * half, half - hole, h), (0, (half + hole) / 2, h / 2), conc, bevel=0.06))
    parts.append(kit.box("m_s", (2 * half, half - hole, h), (0, -(half + hole) / 2, h / 2), conc, bevel=0.06))
    parts.append(kit.box("m_e", (half - hole, 2 * hole, h), ((half + hole) / 2, 0, h / 2), conc, bevel=0.06))
    parts.append(kit.box("m_w", (half - hole, 2 * hole, h), (-(half + hole) / 2, 0, h / 2), conc, bevel=0.06))
    # flame deflector wedge in the trench
    bm = bmesh.new()
    vs = [bm.verts.new(v) for v in ((-hole, -hole, 0), (hole, -hole, 0), (hole, hole, 0), (-hole, hole, 0), (-hole, 0, 1.1), (hole, 0, 1.1))]
    bm.faces.new((vs[0], vs[1], vs[5], vs[4]))
    bm.faces.new((vs[3], vs[4], vs[5], vs[2]))
    bm.faces.new((vs[0], vs[4], vs[3]))
    bm.faces.new((vs[1], vs[2], vs[5]))
    bm.faces.new((vs[0], vs[3], vs[2], vs[1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    parts.append(kit.mesh_obj("deflector", bm, kit.mat("soot", (0.06, 0.06, 0.07), rough=0.9)))
    # hazard edge stripes on the deck rim
    for k in range(28):
        t = -half + (k + 0.5) * (2 * half / 28)
        mat_ = yel if k % 2 == 0 else blk
        parts.append(kit.box("hz", (2 * half / 28, 0.25, 0.02), (t, -half + 0.2, h + 0.005), mat_))
        parts.append(kit.box("hz", (2 * half / 28, 0.25, 0.02), (t, half - 0.2, h + 0.005), mat_))
    for x in (-hole - 0.15, hole + 0.15):
        parts.append(kit.box("hz2", (0.12, 2 * hole + 0.3, 0.02), (x, 0, h + 0.005), yel))
    for y in (-hole - 0.15, hole + 0.15):
        parts.append(kit.box("hz2", (2 * hole + 0.3, 0.12, 0.02), (0, y, h + 0.005), yel))
    # railings on three sides
    for side, (ax, ay) in enumerate(((1, 0), (-1, 0), (0, 1))):
        for k in range(12):
            t = -half + 0.3 + k * (2 * half - 0.6) / 11
            px, py = (ax * (half - 0.08), t) if ax else (t, ay * (half - 0.08))
            parts.append(kit.cyl("post", 0.035, 1.05, (px, py, h + 0.52), yel, segs=8))
        for zz in (h + 0.55, h + 1.05):
            if ax:
                parts.append(kit.cyl("rail", 0.03, 2 * half - 0.6, (ax * (half - 0.08), 0, zz), yel, segs=8, rot=(math.pi / 2, 0, 0)))
            else:
                parts.append(kit.cyl("rail", 0.03, 2 * half - 0.6, (0, ay * (half - 0.08), zz), yel, segs=8, rot=(0, math.pi / 2, 0)))
    # stairs down the south (front) side
    for k in range(8):
        parts.append(kit.box("step", (2.6, 0.34, (k + 1) * h / 8), (5.2, -half - 0.17 - (7 - k) * 0.34, (k + 1) * h / 16), darkc))
    # umbilical service box + cable trays
    parts.append(kit.box("svc", (1.6, 1.2, 1.2), (-6.0, 5.6, h + 0.6), steel, bevel=0.05))
    parts.append(kit.box("tray", (4.0, 0.5, 0.15), (-6.0, 3.6, h + 0.08), steel))
    return kit.join("mount", parts)


def lattice_tower(x0, y0, height=31.0, w=2.8):
    steel = kit.mat("steel", C["steel"], rough=0.6, metal=0.4)
    orange = kit.mat("orange", C["orange"], rough=0.5)
    grate = kit.mat("steel_dark", C["steel_dark"], rough=0.7, metal=0.3)
    white = kit.mat("tower_white", (0.88, 0.9, 0.93), rough=0.5)
    parts = []
    hw = w / 2
    corners = [(-hw, -hw), (hw, -hw), (hw, hw), (-hw, hw)]
    for cx, cy in corners:
        parts.append(kit.box("leg", (0.2, 0.2, height), (x0 + cx, y0 + cy, height / 2), steel))
    step = 2.0
    z = 0.0
    while z < height - 0.1:
        for i in range(4):
            a, b = corners[i], corners[(i + 1) % 4]
            mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
            horiz = abs(a[0] - b[0]) > 0.1
            rot_z = 0 if horiz else math.pi / 2
            parts.append(kit.box("ring", (w, 0.1, 0.1), (x0 + mx, y0 + my, z), steel, rot=(0, 0, rot_z)))
            diag = math.hypot(w, step)
            tilt = math.atan2(step, w)
            for sgn in (1, -1):
                parts.append(kit.box("brace", (diag, 0.07, 0.07), (x0 + mx, y0 + my, z + step / 2), steel, rot=(sgn * tilt if not horiz else 0, sgn * -tilt if horiz else 0, rot_z) if False else (0, 0, 0)))
                o = parts[-1]
                o.rotation_euler = (0, -sgn * tilt, rot_z)
        z += step
    for pz in (8.0, 16.0, 24.0, height):
        parts.append(kit.box("platform", (w + 1.6, w + 1.6, 0.12), (x0, y0, pz), grate, bevel=0.02))
        for k in range(4):
            a = k * math.pi / 2
            parts.append(kit.box("guard", (w + 1.6, 0.05, 0.05), (x0 + math.cos(a) * (hw + 0.8), y0 + math.sin(a) * (hw + 0.8), pz + 1.0), orange, rot=(0, 0, a + math.pi / 2)))
    # crew access arm to the hatch level + white room
    arm_z = zs(3.86) - 0.9
    arm_len = abs(x0) - hw - 1.75 * S + 0.6
    parts.append(kit.box("arm", (arm_len, 1.3, 0.25), (x0 + hw + arm_len / 2, y0 - 0.9, arm_z), grate))
    for zz in (arm_z + 0.55, arm_z + 1.05):
        for yy in (y0 - 0.25, y0 - 1.55):
            parts.append(kit.box("armrail", (arm_len, 0.05, 0.05), (x0 + hw + arm_len / 2, yy, zz), orange))
    parts.append(kit.box("whiteroom", (1.3, 1.6, 2.2), (x0 + hw + arm_len - 0.4, y0 - 0.9, arm_z + 1.2), white, bevel=0.08))
    # umbilical swing arm near the nose with hoses
    uz = zs(1.75)
    ulen = abs(x0) - hw - radius_world(1.75) + 0.1
    parts.append(kit.box("uarm", (ulen, 0.6, 0.5), (x0 + hw + ulen / 2, y0, uz), steel))
    hose = kit.mat("hose", C["hose"], rough=0.8)
    for k in range(3):
        parts.append(kit.cyl("hose", 0.07, 1.5, (x0 + hw + ulen - 0.3 - k * 0.5, y0 + 0.15, uz - 0.8), hose, segs=8))
    # lightning rod
    parts.append(kit.cyl("rod", 0.06, 6.0, (x0, y0, height + 3.0), steel, segs=8, r2=0.02))
    return kit.join("tower", parts), {
        "beacons": [(x0, y0, height + 6.1), (x0 + hw + 0.8, y0 + hw + 0.8, 16.3), (x0 - hw - 0.8, y0 - hw - 0.8, 24.3)],
    }


def radius_world(y):
    return tx.radius_at(y) * S


def floodlight_tower(x, y, target, height=10.0):
    steel = kit.mat("steel", C["steel"], rough=0.6, metal=0.4)
    parts = [kit.box("fpole", (0.35, 0.35, height), (x, y, height / 2), steel)]
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        parts.append(kit.box("fbrace", (0.12, 0.12, 2.4), (x + math.cos(a) * 0.6, y + math.sin(a) * 0.6, 1.1), steel, rot=(math.sin(a) * 0.45, -math.cos(a) * 0.45, 0)))
    head_c = Vector((x, y, height + 0.9))
    d = (Vector(target) - head_c).normalized()
    yaw = math.atan2(d.y, d.x)
    parts.append(kit.box("fframe", (0.25, 2.4, 1.5), tuple(head_c), steel, rot=(0, 0, yaw)))
    glows = []
    for i in range(3):
        for j in range(2):
            off = Vector((-math.sin(yaw) * (i - 1) * 0.85, math.cos(yaw) * (i - 1) * 0.85, (j - 0.5) * 0.8))
            p = head_c + off + d * 0.15
            glows.append(kit.box("flamp", (0.12, 0.7, 0.6), tuple(p), kit.emissive("lampface", (1.0, 0.95, 0.85), 12), rot=(0, 0, yaw)))
            lamp = kit.light("flood", "SPOT", tuple(p + d * 0.2), energy=5200, color=(1.0, 0.92, 0.8), size=0.35, spot=math.radians(42), blend=0.6)
            kit.aim(lamp, target)
    return parts, glows, tuple(head_c)


def street_lamp(x, y, facing):
    steel = kit.mat("steel_dark", C["steel_dark"], rough=0.6, metal=0.3)
    h = 6.0
    parts = [kit.cyl("lpole", 0.09, h, (x, y, h / 2), steel, segs=10, r2=0.07)]
    hx, hy = x + math.cos(facing) * 1.2, y + math.sin(facing) * 1.2
    parts.append(kit.box("larm", (1.3, 0.08, 0.08), ((x + hx) / 2, (y + hy) / 2, h - 0.1), steel, rot=(0, 0, facing)))
    parts.append(kit.box("lhead", (0.7, 0.32, 0.14), (hx, hy, h - 0.15), steel, rot=(0, 0, facing), bevel=0.03))
    glow = kit.box("lglass", (0.6, 0.24, 0.03), (hx, hy, h - 0.23), kit.emissive("lampwarm", (1.0, 0.78, 0.45), 14), rot=(0, 0, facing))
    lt = kit.light("street", "SPOT", (hx, hy, h - 0.3), energy=900, color=(1.0, 0.75, 0.45), size=0.25, spot=math.radians(125), blend=0.8)
    lt.rotation_euler = (0, 0, 0)
    return parts, [glow], (hx, hy, h - 0.25)


def build_props():
    parts, glows, markers = [], [], {"lamps": [], "floods": [], "windows": [], "beacons": []}
    tank = kit.mat("tank", C["tank"], rough=0.35, metal=0.2)
    steel = kit.mat("steel", C["steel"], rough=0.6, metal=0.4)
    darks = kit.mat("steel_dark", C["steel_dark"], rough=0.7, metal=0.3)
    # floodlight towers on the diagonals, aimed at the rocket's mid-body
    for a in (45, 135, 225, 315):
        r = 21.0
        x, y = math.cos(math.radians(a)) * r, math.sin(math.radians(a)) * r
        p, g, head = floodlight_tower(x, y, (0, 0, MOUNT_H + 8.0), height=13.0)
        parts += p
        glows += g
        markers["floods"].append(head)
        markers["beacons"].append((x, y, 14.6))
    # street lamps along the east access road and the loop road
    for k, x in enumerate(range(12, 41, 7)):
        for side in (1, -1):
            p, g, head = street_lamp(x, side * 4.4, math.pi / 2 if side < 0 else -math.pi / 2)
            parts += p
            glows += g
            markers["lamps"].append(head)
    for k in range(10):
        a = math.radians(18 + k * 36)
        if abs(math.degrees(a) % 360 - 0) < 12:
            continue
        p, g, head = street_lamp(math.cos(a) * 34.4, math.sin(a) * 34.4, a + math.pi)
        parts += p
        glows += g
        markers["lamps"].append(head)
    # cryogenic fuel farm (LOX / LH2 spheres) with legs and pipes to the mount
    for (x, y, r) in ((23.0, 13.0, 2.8), (23.5, 20.5, 2.5)):
        parts.append(kit.sphere("tank", r, (x, y, r + 2.2), tank, segs=32, rings=16))
        for k in range(6):
            a = k * math.pi / 3
            parts.append(kit.cyl("tleg", 0.12, r + 2.2, (x + math.cos(a) * r * 0.8, y + math.sin(a) * r * 0.8, (r + 2.2) / 2), steel, segs=8))
        parts.append(kit.cyl("tring", r * 0.82, 0.15, (x, y, r + 1.0), steel, segs=32, cap=False))
    parts.append(kit.cyl("pipe", 0.22, 14.0, (13.5, 13.0, 0.4), steel, segs=12, rot=(0, math.pi / 2, 0)))
    parts.append(kit.cyl("pipe2", 0.22, 5.0, (6.6, 10.5, 0.4), steel, segs=12, rot=(math.pi / 2, 0, 0)))
    parts.append(kit.cyl("htank", 1.6, 9.0, (-22.0, 21.0, 1.9), tank, segs=24, rot=(0, math.pi / 2, 0.4)))
    for k in (-2.5, 0, 2.5):
        parts.append(kit.box("saddle", (0.5, 2.7, 1.0), (-22.0 + k * 1.3 * math.cos(0.4), 21.0 + k * 1.3 * math.sin(0.4), 0.5), darks, rot=(0, 0, 0.4)))
    # sound-suppression water tower
    wx, wy = -25.0, -18.0
    parts.append(kit.cyl("wtank", 2.6, 4.0, (wx, wy, 14.0), tank, segs=32))
    parts.append(kit.cyl("wcap", 2.7, 1.0, (wx, wy, 16.4), steel, segs=32, r2=0.4))
    for k in range(4):
        a = k * math.pi / 2 + math.pi / 4
        parts.append(kit.cyl("wleg", 0.18, 12.0, (wx + math.cos(a) * 2.0, wy + math.sin(a) * 2.0, 6.0), steel, segs=8))
    for zz in (4.0, 8.0):
        parts.append(kit.cyl("wband", 2.05, 0.12, (wx, wy, zz), steel, segs=24, cap=False))
    markers["beacons"].append((wx, wy, 17.2))
    # service building with lit windows, roof units, vehicles
    bx, by = 24.0, -21.0
    wall = kit.mat("wall", C["wall"], rough=0.8)
    roof = kit.mat("roof", C["roof"], rough=0.7)
    parts.append(kit.box("bldg", (10.0, 6.0, 4.0), (bx, by, 2.0), wall, bevel=0.05))
    parts.append(kit.box("broof", (10.4, 6.4, 0.3), (bx, by, 4.15), roof))
    for k in range(3):
        parts.append(kit.box("hvac", (1.2, 1.0, 0.8), (bx - 3 + k * 3, by + 1.2, 4.7), darks, bevel=0.04))
    winmat = kit.emissive("window", (1.0, 0.82, 0.55), 6)
    for k in range(6):
        g = kit.box("win", (1.1, 0.05, 0.9), (bx - 3.8 + k * 1.5, by + 3.02, 2.4), winmat)
        glows.append(g)
        markers["windows"].append((bx - 3.8 + k * 1.5, by + 3.05, 2.4))
    glows.append(kit.box("door", (1.4, 0.05, 2.2), (bx + 4.0, by + 3.02, 1.1), kit.emissive("doorlight", (0.8, 0.95, 1.0), 4)))
    body = kit.mat("truck", (0.85, 0.87, 0.9), rough=0.4, metal=0.3)
    cab = kit.mat("cab", C["blue"], rough=0.4, metal=0.3)
    tyre = kit.mat("tyre", (0.05, 0.05, 0.05), rough=0.9)
    for (vx, vy, rot, length) in ((16.0, -14.5, 0.0, 6.5), (28.0, -14.0, 0.2, 4.6)):
        parts.append(kit.box("vbody", (length * 0.7, 2.2, 2.4), (vx - length * 0.15, vy, 1.6), body, rot=(0, 0, rot), bevel=0.08))
        parts.append(kit.box("vcab", (length * 0.28, 2.1, 1.9), (vx + length * 0.36, vy, 1.35), cab, rot=(0, 0, rot), bevel=0.1))
        for wxo in (-length * 0.35, length * 0.05, length * 0.36):
            for side in (1.05, -1.05):
                parts.append(kit.cyl("tyre", 0.45, 0.35, (vx + wxo, vy + side, 0.45), tyre, segs=16, rot=(math.pi / 2, 0, rot)))
    # lightning-protection masts
    for (x, y) in ((15.0, -15.0), (-15.5, 15.5)):
        parts.append(kit.cyl("mast", 0.35, 30.0, (x, y, 15.0), steel, segs=12, r2=0.12))
        markers["beacons"].append((x, y, 30.3))
    # perimeter fence (posts + rails) on a 31 m circle, gap for the road
    for k in range(64):
        a = 2 * math.pi * k / 64
        x, y = math.cos(a) * 40.0, math.sin(a) * 40.0
        if x > 30 and abs(y) < 4.8:
            continue
        parts.append(kit.cyl("fpost", 0.05, 2.4, (x, y, 1.2), darks, segs=6))
        a2 = 2 * math.pi * (k + 0.5) / 64
        for zz in (0.5, 1.4, 2.3):
            parts.append(kit.cyl("frail", 0.025, 40.0 * 2 * math.pi / 64, (math.cos(a2) * 40.0, math.sin(a2) * 40.0, zz), darks, segs=5, rot=(math.pi / 2, 0, a2)))
    return parts, glows, markers


def build_ground():
    g = kit.plane("ground", tx.GROUND_SIZE, tx.GROUND_SIZE, (0, 0, 0), kit.mat("ground_mat", (1, 1, 1), rough=0.9, image=str(WORK / "ground_albedo.png")))
    return g


def lights_and_world():
    kit.world(image=WORK / "sky.hdr", strength=1.0)
    md = sky.moon_dir_three()  # three coords → Blender (x, -z, y)
    mb = Vector((md[0], -md[2], md[1])).normalized()
    sun = kit.light("moon", "SUN", tuple(mb * 50), energy=0.22, color=(0.72, 0.8, 1.0), size=math.radians(0.6))
    kit.aim(sun, (0, 0, 0))
    return mb


def build_scene():
    sky.build(WORK / "sky.png")
    tx.hull_textures(WORK / "hull_albedo.png", WORK / "hull_emissive.png")
    tx.ground_texture(WORK / "ground_albedo.png")
    hull = build_hull()
    rocket = build_rocket()
    mount = build_mount()
    tower, tmarks = lattice_tower(-12.0, 0.0, height=31.0, w=2.8)
    props, glows, markers = build_props()
    props = kit.join("props", props)
    glow = kit.join("glow", glows)
    ground = build_ground()
    markers["beacons"] += tmarks["beacons"]
    mb = lights_and_world()
    return {"hull": hull, "rocket": rocket, "mount": mount, "tower": tower, "props": props, "glow": glow, "ground": ground}, markers, mb


# ------------------------------------------------------------------ bake + export

def to_vertex_colors(obj):
    """Material base colours → a linear per-corner colour attribute (runtime albedo, no textures)."""
    me = obj.data
    attr = me.color_attributes.new("Col", "FLOAT_COLOR", "CORNER")
    cols = []
    for mslot in obj.material_slots:
        mt = mslot.material
        bsdf = mt.node_tree.nodes.get("Principled BSDF") if mt and mt.use_nodes else None
        if bsdf:
            cols.append(tuple(bsdf.inputs["Base Color"].default_value))
        else:
            em = mt.node_tree.nodes.get("Emission") if mt else None
            cols.append(tuple(em.inputs["Color"].default_value) if em else (1, 1, 1, 1))
    for poly in me.polygons:
        c = cols[poly.material_index] if cols else (1, 1, 1, 1)
        for li in poly.loop_indices:
            attr.data[li].color = c
    me.color_attributes.active_color = attr


def lightmap_uv(obj, margin=0.004):
    me = obj.data
    for uv in list(me.uv_layers):
        me.uv_layers.remove(uv)
    me.uv_layers.new(name="UVMap")
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=margin)
    bpy.ops.object.mode_set(mode="OBJECT")


def bake_lightmap(obj, size, samples):
    img = bpy.data.images.new(f"lm_{obj.name}", size, size, float_buffer=True)
    for slot in obj.material_slots:
        nt = slot.material.node_tree
        node = nt.nodes.get("BAKE") or nt.nodes.new("ShaderNodeTexImage")
        node.name = "BAKE"
        node.image = img
        nt.nodes.active = node
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    sc = bpy.context.scene
    sc.cycles.samples = samples
    sc.render.bake.margin = 6
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, margin=6, use_clear=True)
    px = np.empty(size * size * 4, np.float32)
    img.pixels.foreach_get(px)
    return px.reshape(size, size, 4)[::-1, :, :3]  # top row first


LM_MAX = 8.0  # lightmap range; runtime decodes texel * LM_MAX


def save_lightmap(arr, name):
    arr = cv2.GaussianBlur(arr, (0, 0), 1.2)  # lighting is low-frequency: blur away bake noise
    enc = np.clip(arr / LM_MAX, 0, 1) ** (1 / 2.2)
    TEX.mkdir(parents=True, exist_ok=True)
    full = (enc[..., ::-1] * 255).astype(np.uint8)
    cv2.imwrite(str(TEX / f"{name}_lm.webp"), full, [cv2.IMWRITE_WEBP_QUALITY, 88])
    half = cv2.resize(full, (full.shape[1] // 2, full.shape[0] // 2), interpolation=cv2.INTER_AREA)
    cv2.imwrite(str(TEX / f"{name}_lm_lite.webp"), half, [cv2.IMWRITE_WEBP_QUALITY, 85])


def save_albedo(src: Path, name: str, size: int):
    im = cv2.imread(str(src), cv2.IMREAD_COLOR)
    TEX.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(TEX / f"{name}.webp"), cv2.resize(im, (size, size), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 86])
    cv2.imwrite(str(TEX / f"{name}_lite.webp"), cv2.resize(im, (size // 2, size // 2), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 82])


def save_sky():
    img = cv2.imread(str(sky.build(WORK / "sky_soft.png", stars_on=False)))
    cv2.imwrite(str(TEX / "sky.webp"), img, [cv2.IMWRITE_WEBP_QUALITY, 88])
    cv2.imwrite(str(TEX / "sky_lite.webp"), cv2.resize(img, (2048, 1024), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 85])


def three(p):
    x, y, z = p
    return [round(x, 3), round(z, 3), round(-y, 3)]


def bake_and_export(objs, markers, quick=False):
    # (size, samples): lighting is low-frequency, so modest samples + blur beat brute force
    plan = {"hull": (1024, 96), "rocket": (1024, 96), "mount": (1024, 96), "tower": (1024, 64), "props": (2048, 48), "ground": (1536, 96)}
    if quick:
        plan = {k: (v[0] // 4, 16) for k, v in plan.items()}
    for name, obj in objs.items():
        if name == "glow":
            continue
        if name not in ("hull", "ground"):
            lightmap_uv(obj)
        size, samples = plan[name]
        arr = bake_lightmap(obj, size, samples)
        save_lightmap(arr, name)
        print("baked", name, float(arr.mean()), float(arr.max()))
    for name, obj in objs.items():
        if name not in ("hull", "ground"):
            to_vertex_colors(obj)
    save_albedo(WORK / "hull_albedo.png", "hull_albedo", 2048)
    save_albedo(WORK / "ground_albedo.png", "ground_albedo", 2048)
    em = cv2.imread(str(WORK / "hull_emissive.png"), cv2.IMREAD_GRAYSCALE)
    cv2.imwrite(str(TEX / "hull_emissive.webp"), em, [cv2.IMWRITE_WEBP_QUALITY, 80])
    save_sky()

    # export only our meshes (lights/cameras excluded), geometry + UV + vertex colours
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs.values():
        o.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=str(OUT / "exterior.glb"),
        export_format="GLB",
        use_selection=True,
        export_materials="NONE",
        export_vertex_color="ACTIVE",
        export_active_vertex_color_when_no_material=True,
        export_normals=True,
        export_yup=True,
        export_apply=True,
    )
    meta = {
        "scale": S,
        "shipBaseY": round(Z_TIP, 4),
        "mountTop": MOUNT_H,
        "lightmapMax": LM_MAX,
        "groundSize": tx.GROUND_SIZE,
        "navLights": {"green": three((2.05 * S + 0.05, 0, zs(4.62))), "red": three((-2.05 * S - 0.05, 0, zs(4.62)))},
        "noseBeacon": three((0, 0, Z_TIP + 0.05)),
        "beacons": [three(p) for p in markers["beacons"]],
        "lamps": [three(p) for p in markers["lamps"]],
        "floods": [three(p) for p in markers["floods"]],
        "windows": [three(p) for p in markers["windows"]],
        "fogOrigin": three((0, 0, 0.3)),
    }
    (OUT / "exterior.json").write_text(json.dumps(meta, indent=1))
    # meshopt + quantization (Blender's pip build has no Draco bridge); three decodes it with MeshoptDecoder
    import subprocess
    raw = OUT / "exterior.glb"
    tmp = WORK / "exterior_mo.glb"
    subprocess.run(["npx", "-y", "@gltf-transform/cli@4", "meshopt", str(raw), str(tmp), "--level", "medium"], check=True, cwd=kit.ROOT.parent)
    tmp.replace(raw)
    print("exported", raw, raw.stat().st_size)


def preview(objs, path, samples=48, cam=((10, -34, 11), (0, 0, 9)), size=(960, 600)):
    kit.persp_camera(cam[0], cam[1], lens=30)
    sc = bpy.context.scene
    sc.view_settings.exposure = 0.0
    kit.render(path, *size, samples)


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "preview"
    if mode == "sky":  # only the web sky texture
        save_sky()
        sys.exit()
    kit.reset(48)
    objs, markers, _ = build_scene()
    if mode == "preview":
        preview(objs, "/tmp/ext_preview.png")
    elif mode == "preview2":
        preview(objs, "/tmp/ext_preview2.png", cam=((-30, 18, 9), (0, 0, 10)))
    elif mode in ("bake", "quick"):
        bake_and_export(objs, markers, quick=mode == "quick")
