"""Shared helpers for compartment scenes (materials, shell, lights, signs)."""
from __future__ import annotations

import math
from pathlib import Path

import kit  # imports bpy first
import bpy
import bmesh
from mathutils import Vector

H = kit.hexc
EYE = 1.65
OUT = kit.OUT / "rooms"
SCR: dict[str, Path] = {}  # filled by build_rooms.py from screens.build_all()

# Rotation for a sign/screen mounted on the given wall so it faces into the room (and reads left-to-right).
FACE = {"+x": (math.pi / 2, 0, -math.pi / 2), "-x": (math.pi / 2, 0, math.pi / 2), "+y": (math.pi / 2, 0, 0), "-y": (math.pi / 2, 0, math.pi)}

__all__ = ["H", "EYE", "OUT", "SCR", "FACE", "M", "E", "shell", "trim", "ceiling_panels", "strip", "plate_text", "quad", "inward", "disc", "torus", "tube"]


def M(name, color, rough=0.5, metal=0.0, **kw):
    return kit.mat(name, H(color) if isinstance(color, str) else color, rough=rough, metal=metal, **kw)


def E(name, color, strength):
    return kit.emissive(name, H(color) if isinstance(color, str) else color, strength)


def inward(obj):
    """Cylinder walls seen from inside must face inward, or they bake black."""
    obj.data.flip_normals()
    return obj


def quad(name, pts, material):
    """A flat wall, evenly gridded so baked light has no smears; winding decides which side is lit."""
    a, b, c, d = (Vector(p) for p in pts)
    nu, nv = max(1, math.ceil((b - a).length / 0.34)), max(1, math.ceil((d - a).length / 0.34))
    bm = bmesh.new()
    grid = [[bm.verts.new(a.lerp(b, i / nu).lerp(d.lerp(c, i / nu), j / nv)) for j in range(nv + 1)] for i in range(nu + 1)]
    for i in range(nu):
        for j in range(nv):
            bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
    bm.normal_update()
    return kit.mesh_obj(name, bm, material)


def shell(w, d, h, wall, floor, ceil, skip=()):
    """Box room centred on the origin, inward-facing single faces (nothing hidden gets baked).
    `skip` omits walls ('+x','-x','+y','-y','ceil')."""
    x, y = w / 2, d / 2
    if "+x" not in skip:
        quad("wall+x", [(x, -y, 0), (x, -y, h), (x, y, h), (x, y, 0)], wall)
    if "-x" not in skip:
        quad("wall-x", [(-x, y, 0), (-x, y, h), (-x, -y, h), (-x, -y, 0)], wall)
    if "+y" not in skip:
        quad("wall+y", [(x, y, 0), (x, y, h), (-x, y, h), (-x, y, 0)], wall)
    if "-y" not in skip:
        quad("wall-y", [(-x, -y, 0), (-x, -y, h), (x, -y, h), (x, -y, 0)], wall)
    quad("floor", [(-x, -y, 0), (x, -y, 0), (x, y, 0), (-x, y, 0)], floor)
    if "ceil" not in skip:
        quad("ceil", [(-x, -y, h), (-x, y, h), (x, y, h), (x, -y, h)], ceil)


def disc(name, r0, r1, z, material, up=True, segs=72):
    """Flat ring (r0 = 0 for a full disc) on a polar grid."""
    n = max(1, math.ceil((r1 - r0) / 0.34))
    bm = bmesh.new()
    rings = [[bm.verts.new((r * math.cos(k * math.tau / segs), r * math.sin(k * math.tau / segs), z)) for k in range(segs)]
             for r in (max(r0, 0.001) + (r1 - max(r0, 0.001)) * i / n for i in range(n + 1))]
    for i in range(n):
        for k in range(segs):
            f = (rings[i][k], rings[i + 1][k], rings[i + 1][(k + 1) % segs], rings[i][(k + 1) % segs])
            bm.faces.new(f if up else f[::-1])
    return kit.mesh_obj(name, bm, material)


def torus(name, R, r, loc, material, rot=(0, 0, 0), segs=48, sides=10):
    bm = bmesh.new()
    v = [[bm.verts.new(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b)))
          for b in (j * math.tau / sides for j in range(sides))] for a in (i * math.tau / segs for i in range(segs))]
    for i in range(segs):
        for j in range(sides):
            bm.faces.new((v[i][j], v[(i + 1) % segs][j], v[(i + 1) % segs][(j + 1) % sides], v[i][(j + 1) % sides]))
    o = kit.mesh_obj(name, bm, material, smooth=True)
    o.location, o.rotation_euler = loc, rot
    return o


def tube(name, pts, r, material, sides=4):
    """A pipe or cable bent smoothly through the given points."""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.resolution_u = "3D", r, sides, 6
    sp = cu.splines.new("BEZIER")
    sp.bezier_points.add(len(pts) - 1)
    for bp, p in zip(sp.bezier_points, pts):
        bp.co, bp.handle_left_type, bp.handle_right_type = p, "AUTO", "AUTO"
    tmp = bpy.data.objects.new(name, cu)
    bpy.context.scene.collection.objects.link(tmp)
    me = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(tmp)
    me.materials.clear()
    me.materials.append(material)
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    return o


def trim(w, d, z, h, mat, inset=0.0):
    """A band around all four walls (baseboard, accent stripe, rail)."""
    t = 0.04
    kit.box("trim", (w, t, h), (0, d / 2 - inset - t / 2, z), mat)
    kit.box("trim", (w, t, h), (0, -d / 2 + inset + t / 2, z), mat)
    kit.box("trim", (t, d, h), (w / 2 - inset - t / 2, 0, z), mat)
    kit.box("trim", (t, d, h), (-w / 2 + inset + t / 2, 0, z), mat)


def ceiling_panels(w, d, h, nx, ny, color="eef6ff", strength=6.0, energy=180.0, size=(1.2, 0.5)):
    mat = E(f"panel_{color}", color, strength)
    frame = M("panel_frame", "8a93a6", 0.4, 0.8)
    for i in range(nx):
        for j in range(ny):
            x = -w / 2 + (i + 0.5) * w / nx
            y = -d / 2 + (j + 0.5) * d / ny
            kit.box("cpanel", (size[0], size[1], 0.03), (x, y, h - 0.02), mat)
            for s in (1, -1):
                kit.box("cpf", (size[0] + 0.08, 0.04, 0.05), (x, y + s * (size[1] / 2 + 0.02), h - 0.025), frame)
                kit.box("cpf", (0.04, size[1], 0.05), (x + s * (size[0] / 2 + 0.02), y, h - 0.025), frame)
            kit.light("cl", "AREA", (x, y, h - 0.07), energy, H(color), size=max(size))


def strip(name, a, b, color, strength, thick=0.05):
    a, b = Vector(a), Vector(b)
    mid = (a + b) / 2
    o = kit.box(name, ((b - a).length, thick, thick), tuple(mid), E(f"strip_{color}_{strength}", color, strength))
    d = (b - a).normalized()
    o.rotation_euler = (0, -math.asin(max(-1, min(1, d.z))), math.atan2(d.y, d.x))
    return o


def plate_text(name, img, w, h, loc, rot, strength=2.5):
    return kit.plane(name, w, h, loc, kit.image_mat(f"tex_{Path(img).stem}", img, rough=0.3, emit_strength=strength), rot=rot)
