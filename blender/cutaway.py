"""The ship cut open like a doll's house, with every walkable room lit in its real place, and the same ship closed.

  python blender/cutaway.py test   # quick, to /tmp/cutaway.png
  python blender/cutaway.py        # apps/web/public/img/cutaway.webp and src/compartments/cutaway.json

The JSON holds where each room ended up in the picture (percent), so the page can point at it.
"""
from __future__ import annotations

import json
import math
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import kit  # noqa: E402  (imports bpy first)
import bpy  # noqa: E402
import bmesh  # noqa: E402
import cv2  # noqa: E402
import numpy as np  # noqa: E402
from bpy_extras.object_utils import world_to_camera_view  # noqa: E402
from mathutils import Vector  # noqa: E402

import exterior as ex  # noqa: E402
import textures as tx  # noqa: E402
from roomkit import E, M  # noqa: E402

WEB = kit.ROOT.parent / "apps/web"
S = tx.S
BAY = (1.0, 0.39)  # room window at its widest, spec units
SIZE = (1100, 1500)


def rooms():
    """(slug, height on the hull) straight from the website's own room files."""
    out = []
    for f in sorted((WEB / "src/compartments").glob("*.ts")):
        t = f.read_text()
        y = re.search(r"^\s*hullY: ([\d.]+)", t, re.M)
        if y and "slug: '" in t:
            out.append((re.search(r"slug: '(\w+)'", t)[1], float(y[1])))
    return sorted(out, key=lambda r: r[1])


def bay_w(y):
    """The nose is narrow: a room there gets a smaller window."""
    return min(BAY[0], 2 * tx.radius_at(y - BAY[1] / 2) * 0.88)


def pt(x, y, depth=0.0):
    return Vector((x * S, depth, ex.zs(y)))


def shell():
    """Back half of the painted hull, and the white cut edge."""
    hull = ex.build_hull()
    bm = bmesh.new()
    bm.from_mesh(hull.data)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0.02, 0), plane_no=(0, -1, 0), clear_outer=True)
    bm.to_mesh(hull.data)
    bm.free()
    prof = [p for p in tx.hull_profile(80) if p[0] > 0.002]
    right = [(r, y) for r, y in prof]
    bm = bmesh.new()

    def ring(k, depth):
        pts = [(r * k, y if k == 1 else min(y + 0.05, tx.BOT - 0.05)) for r, y in right]
        return [bm.verts.new(pt(x, y, depth)) for x, y in pts] + [bm.verts.new(pt(-x, y, depth)) for x, y in pts[::-1]]
    a, b, a2, b2 = ring(1, -0.05), ring(0.952, -0.05), ring(1, 0.1), ring(0.952, 0.35)
    n = len(a)
    for i in range(n - 1):
        for p, q in ((a, b), (a2, a), (b, b2)):
            bm.faces.new((p[i], p[i + 1], q[i + 1], q[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    kit.mesh_obj("cut", bm, M("cut_white", "eef1f5", 0.45))
    bm = bmesh.new()  # dark back wall
    bm.faces.new([bm.verts.new(pt(x * 0.965, y, 0.3)) for x, y in right] + [bm.verts.new(pt(-x * 0.965, y, 0.3)) for x, y in right[::-1]])
    kit.mesh_obj("backwall", bm, M("cut_back", "0b1426", 0.7))


def pods(bays):
    layout = json.loads((kit.ROOT.parent / "packages/shared/data/podLayout.json").read_text())
    size, sealed = layout["podSize"], layout["pod069Visual"]
    mats = [M("pod_off", "2a3f6b", 0.35), E("pod_on", "ffbf4a", 3.2), E("pod_red", "ff2a1f", 9), M("pod_edge", "4b659b", 0.3)]
    r = kit.rng(31)
    items = []
    for i, (x, y, *_rest) in enumerate(layout["pods"]):
        if any(abs(x) < bay_w(by) / 2 + 0.03 and abs(y - by) < BAY[1] / 2 + 0.045 for _, by in bays):
            continue
        lit = r.random() < 0.10 + 0.10 * math.sin(y * 2.1 + x * 3) ** 2
        k = 2 if i == sealed else 1 if lit else (3 if r.random() < 0.12 else 0)
        w, h = size["PW"] * S * (2.2 if k == 2 else 1), size["PH"] * S * (1.8 if k == 2 else 1)
        items.append({"shape": "box", "size": (w, 0.16, h), "loc": tuple(pt(x, y, 0.16 if k != 2 else 0.1)), "mat": k})
    kit.batch("pods", items, mats)
    ys = sorted({p[1] for p in layout["pods"]})
    rib = M("rib", "a9b6cc", 0.35, 0.6)
    for y in ys[::size["DECK_RIB_EVERY_ROWS"]]:
        w = 2 * tx.radius_at(y - 0.03) * 0.95 * S
        if w > 0.3:
            kit.box("rib", (w, 0.3, 0.028), tuple(pt(0, y - 0.027, 0.13)), rib)
    kit.box("spine", (0.045, 0.1, (tx.BOT - 0.35) * S), tuple(pt(0, (tx.BOT + 0.3) / 2, 0.24)), E("spine", "8fe4ff", 2.2))


def bay(slug, y):
    """A room, seen through the side it was cut from: its own picture at the back, walls and floor round it."""
    w, h = bay_w(y) * S, BAY[1] * S
    c = pt(0, y, 0)
    img = kit.image_mat(f"room_{slug}", WEB / f"public/img/og/{slug}.jpg", rough=0.9, emit_strength=1.15)
    img.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0, 0, 0, 1)
    p = kit.plane(f"view_{slug}", w, h, (c.x, 0.1, c.z), img, rot=(math.pi / 2, 0, 0))
    uv = p.data.uv_layers.active.data
    crop = (w / h) / (1200 / 630)
    for lp in uv:  # fill the bay without squeezing the picture
        if crop > 1:
            lp.uv = (lp.uv[0], 0.5 + (lp.uv[1] - 0.5) / crop)
        else:
            lp.uv = (0.5 + (lp.uv[0] - 0.5) * crop, lp.uv[1])
    fr = M("bayframe", "eef1f5", 0.4)
    for dz in (-1, 1):
        kit.box("bf", (w + 0.09, 0.22, 0.045), (c.x, -0.0, c.z + dz * (h / 2 + 0.022)), fr, bevel=0.006)
    for dx in (-1, 1):
        kit.box("bf", (0.045, 0.22, h + 0.09), (c.x + dx * (w / 2 + 0.022), -0.0, c.z), fr, bevel=0.006)
    return c


def main(test, closed=False):
    name = "hull" if closed else "cutaway"
    kit.reset(24 if test else 96)
    kit._MATS.clear()
    sc = bpy.context.scene
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    sc.render.film_transparent = True
    sc.render.image_settings.color_mode = "RGBA"
    ex.build_rocket()
    centres = {}
    if closed:
        ex.build_hull()
    else:
        bays = rooms()
        shell()
        pods(bays)
        centres = {slug: bay(slug, y) for slug, y in bays}
    kit.sphere("beacon", 0.09, (0, 0, ex.zs(0) + 0.05), E("beacon", "bff0ff", 14))
    for sx, col in ((-1, "ff3b34"), (1, "3bff8a")):
        kit.sphere("nav", 0.07, (sx * 2.05 * S, 0, ex.zs(4.5)), E(f"nav{sx}", col, 14))
    kit.world((0.35, 0.45, 0.65), 0.35)
    for loc, e, col, size in (((-7, -13, 17), 1500, "fff1dc", 5), ((9, -9, 9), 520, "9cc4ff", 5), ((-10, 9, 14), 1500, "7fb4ff", 5), ((10, 9, 18), 1200, "ffd9a8", 4)):
        kit.aim(kit.light("k", "AREA", loc, e, kit.hexc(col), size=size), (0, 0, 10))
    mid = (ex.zs(0) + ex.zs(5.85)) / 2
    cam = kit.persp_camera((-5.2, -36, mid + 2.2), (0, 0, mid), lens=62)
    cam.data.sensor_fit = "VERTICAL"
    cam.data.sensor_height = 28
    w, h = (SIZE[0] * 2 // 5, SIZE[1] * 2 // 5) if test else SIZE
    png = kit.WORK / f"{name}.png"
    kit.render(png, w, h)
    im = cv2.imread(str(png), cv2.IMREAD_UNCHANGED)
    ys, xs = np.where(im[..., 3] > 4)
    x0, x1, y0, y1 = max(xs.min() - 6, 0), min(xs.max() + 7, w), max(ys.min() - 6, 0), min(ys.max() + 7, h)
    im = im[y0:y1, x0:x1]
    out, ys_of = {}, {} if closed else dict(bays)
    for slug, c in centres.items():
        half = Vector((bay_w(ys_of[slug]) * S / 2, 0, BAY[1] * S / 2))
        a, b = (world_to_camera_view(sc, cam, c + Vector((s * half.x, -0.1, -s * half.z))) for s in (-1, 1))
        box = [(a.x * w - x0) / (x1 - x0), ((1 - a.y) * h - y0) / (y1 - y0), (b.x - a.x) * w / (x1 - x0), (a.y - b.y) * h / (y1 - y0)]
        out[slug] = [round(float(v) * 100, 2) for v in box]
    if test:
        bg = np.full((*im.shape[:2], 3), (34, 19, 11), np.uint8)
        al = im[..., 3:] / 255.0
        cv2.imwrite(f"/tmp/{name}.png", (im[..., :3] * al + bg * (1 - al)).astype(np.uint8))
    else:
        cv2.imwrite(str(WEB / f"public/img/{name}.webp"), im, [cv2.IMWRITE_WEBP_QUALITY, 88])
        if closed:
            return
        (WEB / "src/compartments/cutaway.json").write_text(json.dumps({"width": im.shape[1], "height": im.shape[0], "rooms": out}, indent=1) + "\n")
    print("cutaway", im.shape, out, flush=True)


if __name__ == "__main__":
    for closed in (False, True):
        main("test" in sys.argv, closed)
