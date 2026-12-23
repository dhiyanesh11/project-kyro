"""Home page and link-preview stills.

  python blender/hero.py test      # quick, small, several angles in /tmp/hero_*.jpg
  python blender/hero.py           # final hero.webp, hero_tall.webp and og.jpg
  python blender/hero.py only hero # final render of one of them
  python blender/hero.py grade     # redo sky and colour from the last renders, no Cycles

Cycles renders the launch pad on transparency; the night sky is drawn per pixel at output
size (pin-sharp stars, no stretched panorama), then graded with a little lens glow.
"""
from __future__ import annotations

import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import kit  # noqa: E402  (imports bpy first)
import bpy  # noqa: E402
import cv2  # noqa: E402
import numpy as np  # noqa: E402

import exterior as ex  # noqa: E402
import sky  # noqa: E402

FG_GAIN = 0.34  # the pad is lit for the live 3D ship; this exposes it for a photograph
sky.CITY_AZ = 1.12  # the town sits low on the left, where the headline has room above it
IMG = kit.ROOT.parent / "apps/web/public/img"


def smooth_sky():
    """Everything in the sky that is soft: gradient, city glow, Milky Way, nebulae, moon halo. Linear light."""
    P, L, d = sky._grid()
    up = np.clip(L / (np.pi / 2), 0, 1)[..., None] ** 0.42
    s = np.array([0.022, 0.040, 0.088]) * (1 - up) + np.array([0.0025, 0.0045, 0.016]) * up
    s = s.astype(np.float32)
    dphi = np.angle(np.exp(1j * (P - sky.CITY_AZ)))
    s += (np.exp(-(dphi / 0.55) ** 2) * np.exp(-np.clip(L, 0, None) / 0.12))[..., None] * np.array([0.15, 0.082, 0.038])
    shape = L.shape
    n = np.cross([0.62, 0.22, 0.75], [-0.25, 0.9, 0.42])  # rises from behind the hangar to above the ship
    n /= np.linalg.norm(n)
    band = np.abs((d * n).sum(-1))
    clouds, dust = sky.fbm(shape, 3, 7, 3), sky.fbm(shape, 9, 6, 6)
    mw = np.exp(-(band / 0.19) ** 2) * np.clip(clouds * 1.6 - 0.45, 0, None) * np.clip(1.25 - dust * 1.5, 0, 1)
    s += mw[..., None] * np.array([0.125, 0.115, 0.165])
    s += (np.clip(sky.fbm(shape, 21, 6, 2) - 0.55, 0, None) * 0.12)[..., None] * np.array([0.3, 0.06, 0.3])
    return s, n


def rays(cam, w, h):
    """Unit view direction of every pixel, in three.js axes, plus a projector for single directions."""
    m = np.array(cam.matrix_world.to_3x3())
    f = cam.data.lens / cam.data.sensor_width * max(w, h)
    x, y = np.meshgrid(np.arange(w) + 0.5 - w / 2, h / 2 - np.arange(h) - 0.5)
    v = np.stack([x / f, y / f, -np.ones_like(x)], -1) @ m.T
    v /= np.linalg.norm(v, axis=-1, keepdims=True)
    inv = np.linalg.inv(m)

    def project(dirs3):
        b = np.stack([dirs3[:, 0], -dirs3[:, 2], dirs3[:, 1]], -1) @ inv.T
        ok = b[:, 2] < -1e-3
        return ok, w / 2 + f * b[:, 0] / -b[:, 2], h / 2 - f * b[:, 1] / -b[:, 2]

    return np.stack([v[..., 0], v[..., 2], -v[..., 1]], -1).astype(np.float32), project


def draw_sky(cam, w, h, milky=1.0):
    soft, n = smooth_sky()
    d, project = rays(cam, w, h)
    phi, lat = np.arctan2(d[..., 2], d[..., 0]), np.arcsin(np.clip(d[..., 1], -1, 1))
    H, W = soft.shape[:2]
    u, v = ((phi / (2 * math.pi)) + 0.5) * W, (0.5 - lat / math.pi) * H
    out = cv2.remap(soft.astype(np.float32), u.astype(np.float32), v.astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_WRAP)

    # Stars: most are faint and small; a few are bright. Drawn as sub-pixel dots, never as blobs.
    rs = np.random.RandomState(11)
    dirs = rs.normal(size=(90_000, 3))
    dirs /= np.linalg.norm(dirs, axis=1, keepdims=True)
    dirs = dirs[rs.rand(len(dirs)) < 0.3 + 0.7 * np.exp(-(np.abs(dirs @ n) / 0.2) ** 2)]
    ok, sx, sy = project(dirs)
    ok &= (sx > 2) & (sx < w - 3) & (sy > 2) & (sy < h - 3) & (dirs[:, 1] > 0.01)
    scale = max(w, h) / 1920
    for (x, y, el) in zip(sx[ok], sy[ok], dirs[ok, 1]):
        b = min(rs.pareto(1.9) * 0.05 + 0.03, 1.8) * min(el / 0.18, 1)
        r = (0.55 + min(b, 1.4) * 0.45) * scale
        tint = np.array([1.0, 0.86, 0.7]) if rs.rand() < 0.2 else np.array([0.8, 0.88, 1.0]) if rs.rand() < 0.5 else np.ones(3)
        x0, y0, k = int(x), int(y), max(2, int(r * 3))
        yy, xx = np.mgrid[y0 - k:y0 + k + 1, x0 - k:x0 + k + 1]
        if yy.min() < 0 or xx.min() < 0 or yy.max() >= h or xx.max() >= w:
            continue
        out[y0 - k:y0 + k + 1, x0 - k:x0 + k + 1] += (np.exp(-((xx - x) ** 2 + (yy - y) ** 2) / (2 * r * r)) * b)[..., None] * tint

    # Two mountain ridges and the city, worked out per pixel so the edges stay clean.
    col = np.clip(((phi / (2 * math.pi)) + 0.5) * W, 0, W - 1)
    for prof, tint in ((sky.horizon_profile(11, 0.13, 0.015), (0.017, 0.028, 0.056)), (sky.horizon_profile(17, 0.07, 0.004), (0.008, 0.012, 0.025))):
        ridge = np.interp(col, np.arange(W), prof)
        cover = np.clip((ridge - lat) * f_px(cam, w, h), 0, 1)[..., None]
        out = out * (1 - cover) + np.array(tint) * cover
    city_dist = np.angle(np.exp(1j * (phi - sky.CITY_AZ)))
    block = np.floor(phi / 0.011).astype(int)
    rb = np.random.RandomState(4).rand(4096)
    tall = (0.01 + rb[block % 4096] ** 2 * 0.055) * np.exp(-(city_dist / 0.55) ** 4)
    tower = (lat < tall) & (lat > -0.002)
    out = np.where(tower[..., None], np.array([0.012, 0.014, 0.026]), out)
    cu, cv = np.floor(phi / 0.0024).astype(int), np.floor(lat / 0.0032).astype(int)
    inside = (np.mod(phi / 0.0024, 1) < 0.62) & (np.mod(lat / 0.0032, 1) < 0.55)
    lit = (np.random.RandomState(5).rand(1 << 16)[(cu * 7919 + cv * 104729) & 0xFFFF] < 0.34) & tower & inside
    out = np.where(lit[..., None], np.array([1.3, 0.85, 0.4]) * (0.35 + 0.65 * rb[(cu * 31 + cv) & 4095])[..., None], out)
    return np.where((lat < -0.002)[..., None], np.array([0.012, 0.016, 0.03]), out)


def clear_view(objs):
    """Takes out the two lamp masts and the lightning rod on the headline's side. Their light stays."""
    import bmesh

    for name in ("props", "glow"):
        mesh = objs[name].data
        world = objs[name].matrix_world
        bm = bmesh.new()
        bm.from_mesh(mesh)
        gone = [v for v in bm.verts if (p := world @ v.co).x > 12.4 and p.x < 17.4 and 12.4 < abs(p.y) < 17.4]
        bmesh.ops.delete(bm, geom=gone, context="VERTS")
        bm.to_mesh(mesh)
        bm.free()


def f_px(cam, w, h):
    return cam.data.lens / cam.data.sensor_width * max(w, h)


def shot(name, size, cam, lens, samples, vapour=True):
    w, h = size
    sc = bpy.context.scene
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = "OPEN_EXR"
    sc.render.image_settings.color_mode = "RGBA"
    camera = kit.persp_camera(cam[0], cam[1], lens=lens)
    raw = kit.WORK / f"{name}.exr"
    if samples or not raw.exists():
        kit.render(raw, w, h, samples or 72)
    img = bpy.data.images.load(str(raw))
    px = np.empty(w * h * 4, np.float32)
    img.pixels.foreach_get(px)
    fg = px.reshape(h, w, 4)[::-1].copy()
    bpy.context.view_layer.update()
    lin = draw_sky(camera, w, h).astype(np.float32)
    if vapour:
        lin = vent(lin, fg, camera, w, h)
    lin = fg[..., :3] * FG_GAIN + lin * (1 - fg[..., 3:4])
    # lens glow from the lamps, at quarter size
    hot = np.clip(lin - 0.9, 0, 6)
    small = cv2.resize(hot, (w // 4, h // 4), interpolation=cv2.INTER_AREA)
    glow = sum(cv2.GaussianBlur(small, (0, 0), s * w / 1920) * k for s, k in ((3, 0.32), (12, 0.22), (45, 0.18)))
    lin += cv2.resize(glow, (w, h), interpolation=cv2.INTER_LINEAR)
    out = lin / (1 + lin * 0.32)
    out = np.clip(out * 1.12, 0, 1) ** (1 / 2.2)
    out = np.clip(out + (out - 0.42) * 0.07, 0, 1)  # a touch more contrast
    out += np.random.RandomState(1).normal(0, 0.0035, out.shape[:2])[..., None]  # dither: no banding in the sky
    return (np.clip(out, 0, 1)[..., ::-1] * 255).astype(np.uint8)


def vent(lin, fg, camera, w, h):
    """Cold vapour drifting off the pad behind the ship."""
    n = cv2.resize(sky.fbm((256, 512), 5, 6, 4).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
    d, _ = rays(camera, w, h)
    lat = np.arcsin(np.clip(d[..., 1], -1, 1))
    low = np.exp(-((lat - 0.02) / 0.10) ** 2)
    k = np.clip(n * 2.0 - 0.6, 0, 1) * low
    return lin * (1 - k[..., None] * 0.5) + np.array([0.10, 0.115, 0.165]) * k[..., None]


# name: (width, height), (camera, target), lens
FRAMES = {
    "hero": ((1920, 1080), ((3.2, 26.5, 1.7), (6.9, 0, 9.7)), 27),
    "hero_tall": ((1080, 1920), ((2.0, 27.5, 1.7), (-0.4, 0, 3.6)), 27),
    "og": ((1200, 630), ((2.6, 27.5, 1.9), (3.4, 0, 9.6)), 29),
}

if __name__ == "__main__":
    kit.reset(48)
    # The hull and ground textures already exist after a bake: use the same ones the live 3D ship wears.
    if (kit.WORK / "hull_albedo.png").exists():
        ex.tx.hull_textures = lambda *_: None
    if (kit.WORK / "ground_albedo.png").exists():
        ex.tx.ground_texture = lambda *_: None
    objs, _, _ = ex.build_scene()
    # Photographed from the far side, where the tower stands on the right: turn the ship to face us.
    for part in ("hull", "rocket"):
        objs[part].rotation_euler[2] += math.pi
    clear_view(objs)
    rim = kit.light("rim", "AREA", (-26, -16, 20), energy=9000, color=(0.55, 0.72, 1.0), size=9)
    kit.aim(rim, (0, 0, 11))
    sc = bpy.context.scene
    sc.view_settings.exposure = 0.0
    mode = sys.argv[1] if len(sys.argv) > 1 else ""
    grade = mode == "grade"
    only = sys.argv[2] if mode == "only" else None
    test = bool(mode) and not grade and not only
    for name, ((w, h), cam, lens) in FRAMES.items():
        if (test and mode not in ("test", name)) or (only and only != name):
            continue
        img = shot(name, (int(w * 0.4), int(h * 0.4)) if test else (w, h), cam, lens, 0 if grade else 12 if test else 72)
        if test:
            cv2.imwrite(f"/tmp/hero_{name}.jpg", img)
        elif name == "og":
            cv2.imwrite(str(IMG / "og.jpg"), img, [cv2.IMWRITE_JPEG_QUALITY, 86])
        else:
            cv2.imwrite(str(kit.OUT / f"{name}.webp"), img, [cv2.IMWRITE_WEBP_QUALITY, 84])
        print("done", name, flush=True)
