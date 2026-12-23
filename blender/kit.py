"""Shared Blender helpers for ARK-100K scenes (bpy 5.x, Cycles CPU, headless).

Units are metres, Z up. Scripts build scenes procedurally so every asset can be
re-rendered after a design change:  python blender/build.py <target>
"""
from __future__ import annotations

import math
import random
from pathlib import Path

import bpy  # must be imported before bmesh/mathutils
import bmesh
from mathutils import Euler, Vector

ROOT = Path(__file__).resolve().parent
OUT = ROOT.parent / "apps" / "web" / "public" / "ship"
WORK = ROOT / ".work"


def reset(samples: int = 64) -> bpy.types.Scene:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    try:
        bpy.ops.preferences.addon_enable(module="cycles")
    except Exception:  # already enabled
        pass
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = samples
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.03
    sc.cycles.use_denoising = True
    try:
        sc.cycles.denoiser = "OPENIMAGEDENOISE"
    except TypeError:
        pass
    sc.cycles.max_bounces = 4
    sc.cycles.diffuse_bounces = 2
    sc.cycles.glossy_bounces = 2
    sc.cycles.transmission_bounces = 4
    sc.cycles.volume_bounces = 0
    sc.cycles.sample_clamp_indirect = 4.0
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Medium High Contrast"
    sc.render.image_settings.file_format = "PNG"
    WORK.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    return sc


# ---------------------------------------------------------------- materials

_MATS: dict[str, bpy.types.Material] = {}
GRIDS: dict[str, dict] = {}  # seam-line parameters, re-drawn crisply by the web shader


def mat(name: str, color=(0.8, 0.8, 0.8), rough=0.5, metal=0.0, emit=None, strength=0.0,
        transmission=0.0, alpha=1.0, image: str | None = None, coat=0.0) -> bpy.types.Material:
    """Principled material, cached by name. `color` is sRGB 0..1 (converted to linear)."""
    if name in _MATS:
        return _MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*srgb(color), 1)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if coat:
        bsdf.inputs["Coat Weight"].default_value = coat
    if emit is not None:
        bsdf.inputs["Emission Color"].default_value = (*srgb(emit), 1)
        bsdf.inputs["Emission Strength"].default_value = strength
    if transmission:
        bsdf.inputs["Transmission Weight"].default_value = transmission
    if alpha < 1:
        bsdf.inputs["Alpha"].default_value = alpha
    if image:
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(str(image), check_existing=True)
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    _MATS[name] = m
    return m


def emissive(name: str, color, strength: float) -> bpy.types.Material:
    if name in _MATS:
        return _MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = (*srgb(color), 1)
    em.inputs["Strength"].default_value = strength
    nt.links.new(em.outputs[0], out.inputs[0])
    _MATS[name] = m
    return m


def image_mat(name: str, path: str | Path, rough=0.5, metal=0.0, emit_strength=0.0) -> bpy.types.Material:
    """Material whose colour (and optionally emission) comes from an image (screens, signs, panels)."""
    if name in _MATS:
        return _MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(str(path), check_existing=True)
    tex.interpolation = "Cubic"
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if emit_strength:
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = emit_strength
    _MATS[name] = m
    return m


def srgb(c):
    def f(x):
        return x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4
    return tuple(f(x) for x in c[:3])


def hexc(h: str):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


# ---------------------------------------------------------------- geometry

def _link(obj, coll=None):
    (coll or bpy.context.scene.collection).objects.link(obj)
    return obj


def mesh_obj(name: str, bm: bmesh.types.BMesh, material=None, smooth=False, coll=None):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth:
        me.shade_smooth()
    o = bpy.data.objects.new(name, me)
    if material:
        o.data.materials.append(material)
    return _link(o, coll)


def box(name, size, loc=(0, 0, 0), material=None, rot=(0, 0, 0), bevel=0.0, coll=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect="EDGES")
    o = mesh_obj(name, bm, material, coll=coll)
    o.location = loc
    o.rotation_euler = Euler(rot)
    return o


def cyl(name, r, h, loc=(0, 0, 0), material=None, segs=32, rot=(0, 0, 0), r2=None, cap=True, smooth=True, coll=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=cap, cap_tris=False, segments=segs, radius1=r, radius2=r if r2 is None else r2, depth=h)
    o = mesh_obj(name, bm, material, smooth=smooth, coll=coll)
    o.location = loc
    o.rotation_euler = Euler(rot)
    return o


def sphere(name, r, loc=(0, 0, 0), material=None, segs=24, rings=12, scale=(1, 1, 1), coll=None):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=r)
    bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    o = mesh_obj(name, bm, material, smooth=True, coll=coll)
    o.location = loc
    return o


def plane(name, w, d, loc=(0, 0, 0), material=None, rot=(0, 0, 0), coll=None):
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5)
    bmesh.ops.scale(bm, vec=Vector((w, d, 1)), verts=bm.verts)
    uv = bm.loops.layers.uv.new("UVMap")
    for f in bm.faces:
        for lp in f.loops:
            lp[uv].uv = (lp.vert.co.x / w + 0.5, lp.vert.co.y / d + 0.5)
    o = mesh_obj(name, bm, material, coll=coll)
    o.location = loc
    o.rotation_euler = Euler(rot)
    return o


def lathe(name, profile, segs=64, material=None, coll=None, uv=True, phase=math.pi):
    """Revolve [(r, z), ...] around Z with a cylindrical UV (u = angle, v = height).
    With the default phase the UV seam is at the back (+Y) and u = 0.5 faces the camera (-Y)."""
    bm = bmesh.new()
    zs = [p[1] for p in profile]
    zmin, zmax = min(zs), max(zs)
    rings = []
    for i in range(segs + 1):
        a = 2 * math.pi * i / segs + phase
        rings.append([bm.verts.new((r * math.sin(a), -r * math.cos(a), z)) for r, z in profile])
    uvl = bm.loops.layers.uv.new("UVMap") if uv else None
    for i in range(segs):
        for j in range(len(profile) - 1):
            f = bm.faces.new((rings[i][j], rings[i + 1][j], rings[i + 1][j + 1], rings[i][j + 1]))
            if uvl:
                for lp, (ii, jj) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                    lp[uvl].uv = (ii / segs, (profile[jj][1] - zmin) / (zmax - zmin))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6) if not uv else None
    bm.normal_update()
    return mesh_obj(name, bm, material, smooth=True, coll=coll)


def join(name, objs):
    objs = [o for o in objs if o is not None]
    if not objs:
        return None
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    o.name = name
    o.data.name = name
    return o


def apply_transforms(o):
    bpy.ops.object.select_all(action="DESELECT")
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


# ---------------------------------------------------------------- lights

def light(name, kind, loc, energy, color=(1, 1, 1), size=0.5, rot=(0, 0, 0), spot=None, blend=0.3):
    ld = bpy.data.lights.new(name, kind)
    ld.energy = energy
    ld.color = srgb(color)
    if kind in ("AREA",):
        ld.size = size
    elif kind in ("POINT", "SPOT"):
        ld.shadow_soft_size = size
    if kind == "SUN":
        ld.angle = size
    if kind == "SPOT" and spot:
        ld.spot_size = spot
        ld.spot_blend = blend
    o = bpy.data.objects.new(name, ld)
    o.location = loc
    o.rotation_euler = Euler(rot)
    return _link(o)


def aim(obj, target):
    d = Vector(target) - obj.location
    obj.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()


def world(color=(0.02, 0.03, 0.06), strength=1.0, image: str | Path | None = None):
    w = bpy.data.worlds.new("World")
    bpy.context.scene.world = w
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes.get("Background")
    bg.inputs["Strength"].default_value = strength
    if image:
        env = nt.nodes.new("ShaderNodeTexEnvironment")
        env.image = bpy.data.images.load(str(image), check_existing=True)
        nt.links.new(env.outputs["Color"], bg.inputs["Color"])
    else:
        bg.inputs["Color"].default_value = (*srgb(color), 1)
    return w


# ---------------------------------------------------------------- cameras & output

def pano_camera(loc, yaw_deg=-90.0):
    """Equirectangular camera. With the default yaw the image matches three.js
    equirect mapping exactly: centre = +X, u=0.75 = three +Z (= Blender -Y)."""
    cam = bpy.data.cameras.new("Pano")
    cam.type = "PANO"
    cam.panorama_type = "EQUIRECTANGULAR"
    o = bpy.data.objects.new("Pano", cam)
    o.location = loc
    o.rotation_euler = Euler((math.radians(90), 0, math.radians(yaw_deg)))
    _link(o)
    bpy.context.scene.camera = o
    return o


def persp_camera(loc, target, lens=28):
    cam = bpy.data.cameras.new("Cam")
    cam.lens = lens
    o = bpy.data.objects.new("Cam", cam)
    o.location = loc
    _link(o)
    aim(o, target)
    bpy.context.scene.camera = o
    return o


def render(path: Path | str, w: int, h: int, samples: int | None = None):
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.resolution_percentage = 100
    if samples:
        sc.cycles.samples = samples
    sc.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    return path


def rng(seed: int) -> random.Random:
    return random.Random(seed)


# ---------------------------------------------------------------- batched geometry (one mesh, many parts)

def batch(name, items, mats, coll=None):
    """Build many simple parts into ONE mesh (fast to render, one object).

    items: dicts with shape ('box'|'ico'|'cyl'|'cone'), size (x,y,z) or r/h,
    loc, rot (euler tuple), mat (index into mats), segs.
    """
    from mathutils import Matrix
    bm = bmesh.new()
    for it in items:
        shape = it.get("shape", "box")
        tmp = bmesh.new()
        if shape == "box":
            bmesh.ops.create_cube(tmp, size=1.0)
            bmesh.ops.scale(tmp, vec=Vector(it["size"]), verts=tmp.verts)
            if it.get("bevel"):
                bmesh.ops.bevel(tmp, geom=tmp.edges[:], offset=it["bevel"], segments=1, affect="EDGES")
        elif shape == "ico":
            bmesh.ops.create_icosphere(tmp, subdivisions=it.get("subd", 1), radius=it.get("r", 0.5))
            if "scale" in it:
                bmesh.ops.scale(tmp, vec=Vector(it["scale"]), verts=tmp.verts)
        else:  # cyl / cone
            r = it.get("r", 0.5)
            bmesh.ops.create_cone(tmp, cap_ends=it.get("cap", True), cap_tris=False, segments=it.get("segs", 12),
                                  radius1=r, radius2=it.get("r2", 0.0 if shape == "cone" else r), depth=it.get("h", 1.0))
            if "scale" in it:
                bmesh.ops.scale(tmp, vec=Vector(it["scale"]), verts=tmp.verts)
        rot = Euler(it.get("rot", (0, 0, 0))).to_matrix().to_4x4()
        bmesh.ops.transform(tmp, matrix=Matrix.Translation(Vector(it["loc"])) @ rot, verts=tmp.verts)
        for f in tmp.faces:
            f.material_index = it.get("mat", 0)
            f.smooth = shape in ("ico", "cyl", "cone")
        me = bpy.data.meshes.new("tmp")
        tmp.to_mesh(me)
        tmp.free()
        bm.from_mesh(me)
        bpy.data.meshes.remove(me)
    o = mesh_obj(name, bm, None, coll=coll)
    for m_ in mats:
        o.data.materials.append(m_)
    return o


def grid_mat(name, color, line_color, cell=(1.2, 0.8), line=0.015, rough=0.5, metal=0.0, mode="wall", emit_lines=0.0):
    """Panel / tile material: base colour with seam lines on a world-space grid.
    mode 'wall' uses (x+y, z); 'floor' uses (x, y)."""
    if name in _MATS:
        return _MATS[name]
    GRIDS[name] = {"line": line_color, "cell": list(cell), "width": line, "floor": mode == "floor"}
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(geo.outputs["Position"], sep.inputs[0])
    comb = nt.nodes.new("ShaderNodeCombineXYZ")
    if mode == "wall":
        add = nt.nodes.new("ShaderNodeMath")
        add.operation = "ADD"
        nt.links.new(sep.outputs["X"], add.inputs[0])
        nt.links.new(sep.outputs["Y"], add.inputs[1])
        nt.links.new(add.outputs[0], comb.inputs["X"])
        nt.links.new(sep.outputs["Z"], comb.inputs["Y"])
    else:
        nt.links.new(sep.outputs["X"], comb.inputs["X"])
        nt.links.new(sep.outputs["Y"], comb.inputs["Y"])
    brick = nt.nodes.new("ShaderNodeTexBrick")
    brick.offset = 0.0
    brick.squash_frequency = 1
    brick.inputs["Scale"].default_value = 1.0
    brick.inputs["Mortar Size"].default_value = line
    brick.inputs["Mortar Smooth"].default_value = 0.2
    brick.inputs["Brick Width"].default_value = cell[0]
    brick.inputs["Row Height"].default_value = cell[1]
    brick.inputs["Color1"].default_value = (*srgb(color), 1)
    c2 = tuple(min(1, x * 1.06) for x in color)
    brick.inputs["Color2"].default_value = (*srgb(c2), 1)
    brick.inputs["Mortar"].default_value = (*srgb(line_color), 1)
    nt.links.new(comb.outputs[0], brick.inputs["Vector"])
    nt.links.new(brick.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if emit_lines:
        inv = nt.nodes.new("ShaderNodeMath")
        inv.operation = "SUBTRACT"
        inv.inputs[0].default_value = 1.0
        nt.links.new(brick.outputs["Fac"], inv.inputs[1])
        nt.links.new(inv.outputs[0], bsdf.inputs["Emission Strength"])
        bsdf.inputs["Emission Color"].default_value = (*srgb(line_color), 1)
        mul = nt.nodes.new("ShaderNodeMath")
        mul.operation = "MULTIPLY"
        mul.inputs[1].default_value = emit_lines
        nt.links.new(inv.outputs[0], mul.inputs[0])
        nt.links.new(mul.outputs[0], bsdf.inputs["Emission Strength"])
    _MATS[name] = m
    return m


def screen(name, path, w, h, loc, rot, strength=3.0, frame_mat=None):
    """Emissive display with a thin bezel. Image is mapped to the full face."""
    o = plane(name, w, h, loc, image_mat(f"{name}_img", path, rough=0.25, emit_strength=strength), rot=rot)
    if frame_mat:
        f = box(f"{name}_frame", (w + 0.06, h + 0.06, 0.04), loc, frame_mat, rot=rot)
        f.location = Vector(loc) - (Euler(rot).to_matrix() @ Vector((0, 0, 0.025)))
    return o
