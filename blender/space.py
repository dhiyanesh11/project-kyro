"""View from the Observation Deck: Milky Way panorama and the surface of Kepler-452b.

  python blender/space.py    →  ship/tex/space.webp, ship/tex/planet.webp
Stars are not in the image: the site draws them as points so they stay pin sharp.
"""
from __future__ import annotations

import cv2
import numpy as np
from scipy.ndimage import map_coordinates

import kit

TEX = kit.OUT / "tex"
BAND = np.array([0.32, 0.62, -0.42]) / np.linalg.norm([0.32, 0.62, -0.42])   # pole of the galaxy (mirrored in SpaceView.tsx)
CORE = np.array([0.55, 0.18, 0.82])
CORE = CORE - BAND * (CORE @ BAND)
CORE /= np.linalg.norm(CORE)


def sphere(w, h):
    phi = ((np.arange(w) + 0.5) / w - 0.5) * 2 * np.pi
    lat = (0.5 - (np.arange(h) + 0.5) / h) * np.pi
    P, L = np.meshgrid(phi, lat)
    return np.stack([np.cos(P) * np.cos(L), np.sin(L), np.sin(P) * np.cos(L)], -1).astype(np.float32)


def fbm(d, seed, freq=2.0, octaves=7, gain=0.52):
    """Noise sampled in 3D, so there is no seam and no pinching at the poles."""
    rs = np.random.RandomState(seed)
    acc, amp, tot = np.zeros(d.shape[:2], np.float32), 1.0, 0.0
    for _ in range(octaves):
        lattice = rs.rand(32, 32, 32).astype(np.float32)
        c = (d * freq + rs.rand(3) * 32).transpose(2, 0, 1)
        acc += amp * map_coordinates(lattice, c, order=2, mode="grid-wrap", prefilter=False)
        tot += amp
        amp *= gain
        freq *= 2.03
    acc /= tot
    return np.clip((acc - acc.mean()) / (acc.std() * 4.5) + 0.5, 0, 1)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def write(name, rgb, q=88):
    TEX.mkdir(parents=True, exist_ok=True)
    out = np.clip(rgb, 0, 1) ** (1 / 2.2)
    out += (np.random.RandomState(1).rand(*out.shape) - 0.5) / 255  # dither: no banding in the dark
    cv2.imwrite(str(TEX / name), (np.clip(out, 0, 1)[..., ::-1] * 255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q])


def milky_way(w=4096, h=2048):
    d = sphere(w, h)
    warp = np.stack([fbm(d, s, 2.2, 4) - 0.5 for s in (1, 2, 3)], -1)
    dw = d + warp * 0.22
    b = (dw * BAND).sum(-1)                      # distance from the galactic plane
    toward = np.clip((d * CORE).sum(-1), -1, 1)  # 1 at the galactic core
    width = 0.075 + 0.055 * smooth(0.55, 1.0, toward)
    glow = np.exp(-(b / width) ** 2)
    wide = np.exp(-(b / (width * 2.6)) ** 2)
    clouds = fbm(dw, 5, 7.5, 8, 0.6)
    fine = fbm(d, 6, 60, 5, 0.75)
    lanes = smooth(0.42, 0.66, fbm(dw, 8, 8.5, 8, 0.6)) * np.exp(-((b + 0.012) / (width * 0.55)) ** 2)
    light = glow * (0.25 + 1.25 * smooth(0.3, 0.8, clouds)) * (0.55 + 0.9 * fine) + wide * 0.10
    light *= 0.45 + 1.5 * smooth(0.1, 1.0, toward) ** 1.6
    bulge = np.exp(-((1 - toward) / 0.016)) * np.exp(-(b / 0.085) ** 2)
    cool, warm = np.array([0.50, 0.62, 0.95]), np.array([1.0, 0.76, 0.50])
    mix = smooth(0.35, 0.98, toward)[..., None]
    img = light[..., None] * (cool * (1 - mix) + warm * mix) * 0.20 + bulge[..., None] * np.array([1.0, 0.76, 0.50]) * 0.16
    img *= 1 - lanes[..., None] * np.array([0.80, 0.86, 0.92])
    red = smooth(0.70, 0.93, fbm(d, 12, 18, 5)) * glow * smooth(0.45, 0.7, clouds)
    img += red[..., None] * np.array([0.62, 0.10, 0.20]) * 0.30
    veil = smooth(0.5, 0.95, fbm(d, 21, 1.6, 6)) * 0.022
    img += veil[..., None] * np.array([0.25, 0.55, 0.95]) + np.array([0.0022, 0.0032, 0.0075])
    lum = img.mean(-1, keepdims=True)
    img = np.clip(lum + (img - lum) * 1.35, 0, None) * smooth(-0.004, 0.05, lum)  # deep blacks, richer colour
    write("space.webp", img)


def planet(w=2048, h=1024):
    d = sphere(w, h)
    warp = np.stack([fbm(d, 40 + s, 2.0, 5) - 0.5 for s in range(3)], -1)
    land_h = fbm(d + warp * 0.55, 44, 1.9, 9, 0.56)
    detail = fbm(d, 45, 14, 6, 0.6)
    lat = np.abs(d[..., 1])
    land = smooth(0.515, 0.535, land_h)
    depth = smooth(0.28, 0.53, land_h)[..., None]
    sea = np.array([0.006, 0.035, 0.085]) * (1 - depth) + np.array([0.02, 0.17, 0.22]) * depth
    dry = smooth(0.35, 0.7, fbm(d, 47, 3, 6))[..., None]
    ground = np.array([0.085, 0.12, 0.045]) * (1 - dry) + np.array([0.36, 0.20, 0.095]) * dry
    peaks = smooth(0.66, 0.82, land_h)[..., None]
    ground = ground * (1 - peaks) + np.array([0.30, 0.25, 0.22]) * peaks
    ground = ground * (0.62 + 0.8 * detail[..., None])
    img = sea * (1 - land[..., None]) + ground * land[..., None]
    ice = smooth(0.82, 0.92, lat + (detail - 0.5) * 0.16)[..., None]
    img = img * (1 - ice) + np.array([0.72, 0.80, 0.88]) * ice
    bands = np.sin(d[..., 1] * 11 + (warp[..., 0]) * 9) * 0.10
    swirl = fbm(d * np.array([1, 2.1, 1], np.float32) + warp * 0.9, 51, 2.8, 9, 0.58) + bands
    cloud = smooth(0.52, 0.80, swirl)[..., None] * 0.92
    shade = np.roll(cloud, (3, 5), (0, 1))
    img = img * (1 - 0.45 * shade)
    img = img * (1 - cloud) + np.array([0.86, 0.88, 0.90]) * cloud * (0.72 + 0.45 * detail[..., None])
    write("planet.webp", img)


if __name__ == "__main__":
    milky_way()
    planet()
