"""Compartments → walkable 3D rooms with lighting baked into vertex colours.

  python blender/build_rooms.py <slug ...|all>

Each compartments/<slug>.py only builds geometry and lights. This script merges
it per material, bakes Cycles light onto the vertices and writes
  apps/web/public/ship/rooms/<slug>.glb    geometry + baked light (meshopt)
  apps/web/public/ship/rooms/<slug>.json   materials, glow points, exposure
  apps/web/public/ship/rooms/tex/*.webp    screens and signs
Edges stay razor sharp at any screen size and the visitor can walk around.
"""
from __future__ import annotations

import importlib
import json
import math
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import kit  # noqa: E402  (imports bpy first)
import bpy  # noqa: E402
import bmesh  # noqa: E402
import cv2  # noqa: E402
import numpy as np  # noqa: E402

import roomkit  # noqa: E402
import screens  # noqa: E402
import sky  # noqa: E402

OUT = kit.OUT / "rooms"
TEX = OUT / "tex"
LM_SCALE = 8.0       # vertex colour = sqrt(irradiance / LM_SCALE)
MAX_EDGE = 0.36      # metres between light samples
SHARP = 0.7          # radians: split vertices here so light never bleeds round a corner
SLUGS = ["bridge", "observation", "lab_library", "medbay", "corridor", "galley", "garden", "storage", "engine"]


def lin(v):
    return [round(float(x), 4) for x in v[:3]]


def describe(mat: bpy.types.Material) -> dict:
    """What the web shader needs to redraw this material."""
    nodes = mat.node_tree.nodes
    em = next((n for n in nodes if n.type == "EMISSION"), None)
    if em:
        c, k = em.inputs["Color"].default_value, em.inputs["Strength"].default_value
        return {"type": "plasma" if mat.name.startswith("plasma") else "emit", "color": lin(c), "k": round(k, 2)}
    b = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    tex = next((n for n in nodes if n.type == "TEX_IMAGE"), None)
    d = {"type": "lit", "color": lin(b.inputs["Base Color"].default_value), "rough": round(b.inputs["Roughness"].default_value, 2),
         "metal": round(b.inputs["Metallic"].default_value, 2)}
    if tex:
        src = Path(bpy.path.abspath(tex.image.filepath))
        d.update(tex=src.stem, color=[1, 1, 1])
        TEX.mkdir(parents=True, exist_ok=True)
        cv2.imwrite(str(TEX / f"{src.stem}.webp"), cv2.imread(str(src)), [cv2.IMWRITE_WEBP_QUALITY, 90])
        if b.inputs["Emission Strength"].default_value > 0.5:
            d.update(type="screen", k=round(b.inputs["Emission Strength"].default_value, 2))
    elif mat.name in kit.GRIDS:
        g = kit.GRIDS[mat.name]
        base = next(n for n in nodes if n.type == "TEX_BRICK").inputs["Color1"].default_value
        d.update(color=lin(base), grid={"line": lin(kit.srgb(g["line"])), "cell": g["cell"], "width": g["width"], "floor": g["floor"]})
    elif b.inputs["Transmission Weight"].default_value > 0.3:
        d["type"] = "glass"
    return d


def merged_by_material() -> dict[str, bmesh.types.BMesh]:
    deps = bpy.context.evaluated_depsgraph_get()
    out: dict[str, bmesh.types.BMesh] = {}
    for ob in [o for o in bpy.context.scene.objects if o.type == "MESH"]:
        ev = ob.evaluated_get(deps)
        me = ev.to_mesh()
        me.transform(ob.matrix_world)
        if ob.matrix_world.determinant() < 0:
            me.flip_normals()
        used = {p.material_index for p in me.polygons}
        for i in used:
            mat = me.materials[i] if i < len(me.materials) else None
            if mat is None:
                continue
            part = bmesh.new()
            part.from_mesh(me)
            bmesh.ops.delete(part, geom=[f for f in part.faces if f.material_index != i], context="FACES")
            for f in part.faces:
                f.material_index = 0
            tmp = bpy.data.meshes.new("tmp")
            part.to_mesh(tmp)
            part.free()
            out.setdefault(mat.name, bmesh.new()).from_mesh(tmp)
            bpy.data.meshes.remove(tmp)
        ev.to_mesh_clear()
    for ob in [o for o in bpy.context.scene.objects if o.type == "MESH"]:
        bpy.data.objects.remove(ob)
    return out


def refine(bm: bmesh.types.BMesh, lit: bool) -> None:
    bm.normal_update()
    sharp = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0.0) > SHARP]
    if sharp:
        bmesh.ops.split_edges(bm, edges=sharp)
    ngons = [f for f in bm.faces if len(f.verts) > 4]
    if ngons:
        bmesh.ops.triangulate(bm, faces=ngons)
    if lit:
        for _ in range(7):
            long = [e for e in bm.edges if e.calc_length() > MAX_EDGE]
            if not long:
                break
            bmesh.ops.subdivide_edges(bm, edges=long, cuts=1, use_grid_fill=True)


def smooth(me: bpy.types.Mesh, col: np.ndarray) -> np.ndarray:
    """One neighbour pass removes most of the path-tracing grain."""
    ev = np.empty(len(me.edges) * 2, np.int32)
    me.edges.foreach_get("vertices", ev)
    a, b = ev[0::2], ev[1::2]
    acc, n = np.zeros_like(col), np.zeros(len(col))
    np.add.at(acc, a, col[b])
    np.add.at(acc, b, col[a])
    np.add.at(n, a, 1)
    np.add.at(n, b, 1)
    n = np.maximum(n, 1)[:, None]
    return 0.55 * col + 0.45 * acc / n


def light_points() -> list[dict]:
    out = []
    for o in bpy.context.scene.objects:
        if o.type == "LIGHT" and o.data.type != "SUN":
            p = o.matrix_world.translation
            out.append({"p": [round(p.x, 2), round(p.z, 2), round(-p.y, 2)], "c": lin(o.data.color), "e": round(o.data.energy, 1), **({"h": 0} if o.data.type == "POINT" else {})})
    return out


def build(slug: str) -> None:
    kit.reset(220)
    kit._MATS.clear()
    kit.GRIDS.clear()
    sc = bpy.context.scene
    sc.cycles.max_bounces = 3
    sc.cycles.use_adaptive_sampling = False
    meta = importlib.import_module(f"compartments.{slug}").build()
    bpy.context.view_layer.update()
    lights = light_points()

    merged = merged_by_material()
    materials, lit, keep = {}, [], []
    for name, bm in merged.items():
        mat = bpy.data.materials[name]
        d = materials[name] = describe(mat)
        refine(bm, d["type"] == "lit")
        if d["type"] == "lit":  # metals have no diffuse light to bake; the web shader adds the metal look back
            bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
            bsdf.inputs["Metallic"].default_value = 0.0
        me = bpy.data.meshes.new(name)
        bm.to_mesh(me)
        bm.free()
        me.materials.clear()
        me.materials.append(mat)
        ob = bpy.data.objects.new(name, me)
        sc.collection.objects.link(ob)
        keep.append(ob)
        if d["type"] == "lit":
            me.color_attributes.new("lm", "FLOAT_COLOR", "POINT")
            me.color_attributes.active_color_index = 0
            lit.append(ob)
        elif d["type"] == "glass":
            ob.visible_shadow = False

    bpy.ops.object.select_all(action="DESELECT")
    for o in lit:
        o.select_set(True)
    bpy.context.view_layer.objects.active = lit[0]
    sc.render.bake.target = "VERTEX_COLORS"
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, use_clear=True)

    verts = 0
    for o in keep:
        verts += len(o.data.vertices)
        if o not in lit:
            continue
        attr = o.data.color_attributes["lm"]
        raw = np.empty(len(attr.data) * 4, np.float32)
        attr.data.foreach_get("color", raw)
        rgba = raw.reshape(-1, 4)
        rgb = rgba[:, :3].astype(np.float64)
        for _ in range(3):
            rgb = smooth(o.data, rgb)
        rgba[:, :3] = np.sqrt(np.clip(rgb / LM_SCALE, 0, 1))
        rgba[:, 3] = 1
        attr.data.foreach_set("color", rgba.ravel())

    OUT.mkdir(parents=True, exist_ok=True)
    glb = OUT / f"{slug}.glb"
    bpy.ops.object.select_all(action="DESELECT")
    for o in keep:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(glb), export_format="GLB", use_selection=True, export_materials="PLACEHOLDER",
                              export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_normals=True,
                              export_texcoords=True, export_yup=True, export_apply=True)
    tmp = kit.WORK / f"{slug}_mo.glb"
    subprocess.run(["npx", "-y", "@gltf-transform/cli@4", "meshopt", str(glb), str(tmp), "--level", "medium"],
                   check=True, cwd=kit.ROOT.parent, capture_output=True)
    tmp.replace(glb)
    info = {"materials": materials, "lights": lights, "exposure": meta.get("exposure", 0.0),
            "sky": {"bridge": "pad", "observation": "space"}.get(slug), "lmScale": LM_SCALE}
    (OUT / f"{slug}.json").write_text(json.dumps(info, separators=(",", ":")))
    print(f"ROOM {slug}: {verts} verts, {glb.stat().st_size // 1024} KB, {len(materials)} materials", flush=True)


if __name__ == "__main__":
    which = sys.argv[1:] or ["all"]
    roomkit.SCR.update(screens.build_all())
    if not (kit.WORK / "sky.hdr").exists():
        sky.build(kit.WORK / "sky")
    for s in SLUGS if which == ["all"] else which:
        build(s)
