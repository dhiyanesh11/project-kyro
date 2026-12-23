"""Night sky equirectangular panorama in three.js orientation (u=0.5 → +X, u=0.75 → +Z).

Milky Way with dust lanes, faint nebulae, ~14k stars with colour temperature,
a moon with maria and halo, distant mountain ranges and a city glow on the horizon.
Pure numpy/OpenCV: fast, deterministic, crisp stars.
"""
from __future__ import annotations

import math
from pathlib import Path

import cv2
import numpy as np

W, H = 4096, 2048
# Moon direction (three.js coords): behind-left of the default camera, 32° up.
MOON_AZ, MOON_EL = math.radians(-118), math.radians(32)
CITY_AZ = math.radians(-60)  # city glow centre on the horizon


def moon_dir_three():
    return (math.cos(MOON_AZ) * math.cos(MOON_EL), math.sin(MOON_EL), math.sin(MOON_AZ) * math.cos(MOON_EL))


def _grid():
    u = (np.arange(W) + 0.5) / W
    v = (np.arange(H) + 0.5) / H
    phi = (u - 0.5) * 2 * np.pi
    lat = (0.5 - v) * np.pi
    P, L = np.meshgrid(phi, lat)
    d = np.stack([np.cos(P) * np.cos(L), np.sin(L), np.sin(P) * np.cos(L)], -1)
    return P, L, d


def fbm(shape, seed, octaves=6, base=4):
    rs = np.random.RandomState(seed)
    acc = np.zeros(shape, np.float32)
    amp, total = 1.0, 0.0
    for o in range(octaves):
        n = base * 2 ** o
        small = rs.rand(n, n * 2).astype(np.float32)
        acc += amp * cv2.resize(small, (shape[1], shape[0]), interpolation=cv2.INTER_CUBIC)
        total += amp
        amp *= 0.55
    return acc / total


def horizon_profile(seed, amp, base, octaves=5):
    rs = np.random.RandomState(seed)
    x = np.zeros(W, np.float32)
    a = 1.0
    for o in range(octaves):
        n = 6 * 2 ** o
        pts = rs.rand(n + 1)
        pts[-1] = pts[0]  # seamless wrap
        x += a * np.interp(np.linspace(0, n, W), np.arange(n + 1), pts).astype(np.float32)
        a *= 0.5
    x = (x - x.min()) / (x.max() - x.min())
    return base + amp * x


def build(out: Path, stars_on: bool = True) -> Path:
    """stars_on=False for the website: there the stars are drawn live, as points (three/Stars.tsx)."""
    P, L, d = _grid()
    sky = np.zeros((H, W, 3), np.float32)

    # gradient: deep navy zenith → teal-navy horizon (linear-ish values)
    up = np.clip(L / (np.pi / 2), 0, 1)
    zen = np.array([0.006, 0.009, 0.028])
    hor = np.array([0.045, 0.07, 0.13])
    t = up[..., None] ** 0.42
    sky[:] = hor * (1 - t) + zen * t

    # city light pollution: warm dome around CITY_AZ
    dphi = np.angle(np.exp(1j * (P - CITY_AZ)))
    glow = np.exp(-(dphi / 0.55) ** 2) * np.exp(-np.clip(L, 0, None) / 0.12)
    sky += glow[..., None] * np.array([0.12, 0.075, 0.04])

    # Milky Way: tilted great-circle band with fbm structure and dust lanes
    n = np.array([0.35, 0.55, -0.76]); n /= np.linalg.norm(n)
    band = np.abs((d * n).sum(-1))
    core = np.exp(-(band / 0.16) ** 2)
    clouds = fbm((H, W), 3, 7, 3)
    dust = fbm((H, W), 9, 6, 6)
    mw = core * np.clip(clouds * 1.6 - 0.45, 0, None) * np.clip(1.25 - dust * 1.5, 0, 1)
    sky += mw[..., None] * np.array([0.16, 0.15, 0.19])

    # faint nebula tints (magenta / teal) away from the band
    neb = fbm((H, W), 21, 6, 2)
    neb2 = fbm((H, W), 33, 6, 2)
    sky += (np.clip(neb - 0.55, 0, None) * 0.35)[..., None] * np.array([0.35, 0.05, 0.3])
    sky += (np.clip(neb2 - 0.58, 0, None) * 0.3)[..., None] * np.array([0.02, 0.2, 0.25])

    # stars: uniform on the sphere, more in the Milky Way
    rs = np.random.RandomState(7)
    count = 14000
    v3 = rs.normal(size=(count * 2, 3))
    v3 /= np.linalg.norm(v3, axis=1, keepdims=True)
    bandw = np.exp(-(np.abs(v3 @ n) / 0.2) ** 2)
    keep = rs.rand(len(v3)) < (0.45 + 0.55 * bandw)
    v3 = v3[keep][:count]
    mag = rs.pareto(2.2, len(v3)) + 0.25
    temps = rs.rand(len(v3))
    stars = np.zeros((H, W, 3), np.float32)
    for (x, y, z), m, tc in zip(v3, mag, temps):
        if y < -0.02:
            continue
        phi = math.atan2(z, x)
        lat = math.asin(max(-1, min(1, y)))
        px = int(((phi / (2 * math.pi)) + 0.5) * W) % W
        py = int((0.5 - lat / math.pi) * H)
        col = (np.array([1.0, 0.82, 0.62]) * (1 - tc) + np.array([0.7, 0.82, 1.0]) * tc) if tc < 0.3 or tc > 0.7 else np.array([1, 1, 1.0])
        b = min(m * 0.55, 6.0)
        stars[py, px] += col * b
        if m > 3:
            stars[max(py - 1, 0):py + 2, max(px - 1, 0):px + 2] += col * b * 0.25
    stars = cv2.GaussianBlur(stars, (0, 0), 0.7)
    # stars fade near the horizon haze
    stars *= np.clip((L / 0.09), 0, 1)[..., None]
    if stars_on:
        sky += stars

    # moon with maria + halo
    md = np.array(moon_dir_three())
    cosang = np.clip((d * md).sum(-1), -1, 1)
    ang = np.arccos(cosang)
    R = math.radians(2.2)
    disc = ang < R
    maria = fbm((H, W), 5, 5, 40)
    lit = np.clip(1.25 - maria * 0.7, 0.55, 1.2)
    sky[disc] = np.array([1.05, 1.0, 0.92]) * lit[disc][:, None]
    halo = np.exp(-(ang / math.radians(9)) ** 2) * 0.22 + np.exp(-(ang / math.radians(3.5)) ** 2) * 0.5
    sky += (halo * (~disc))[..., None] * np.array([0.55, 0.62, 0.8])

    # distant mountain ranges (two layers) and city skyline near CITY_AZ
    col_idx = np.arange(W)
    far = horizon_profile(11, 0.13, 0.015)
    near = horizon_profile(17, 0.07, 0.004)
    lat_col = L[:, 0]
    for prof, tint in ((far, np.array([0.03, 0.045, 0.085])), (near, np.array([0.014, 0.02, 0.04]))):
        mask = lat_col[:, None] < prof[None, :]
        rim = np.exp(-((prof[None, :] - lat_col[:, None]) / 0.004) ** 2) * mask
        sky = np.where(mask[..., None], tint + rim[..., None] * np.array([0.05, 0.06, 0.09]), sky)

    city = np.exp(-(np.angle(np.exp(1j * (P[0] - CITY_AZ))) / 0.55) ** 4)
    srs = np.random.RandomState(4)
    heights = np.zeros(W, np.float32)
    x = 0
    while x < W:
        w = srs.randint(6, 26)
        heights[x:x + w] = (0.012 + srs.rand() ** 1.5 * 0.05) * city[x:x + w]
        x += w
    bmask = (lat_col[:, None] < heights[None, :]) & (lat_col[:, None] > -0.002)
    sky = np.where(bmask[..., None], np.array([0.012, 0.014, 0.026]), sky)
    windows = (srs.rand(H, W) < 0.11) & bmask
    sky[windows] = np.array([1.4, 0.95, 0.45]) * (0.4 + srs.rand(windows.sum(), 1))

    # ground below the horizon: dark, matches the 3D ground edge under fog
    below = L < np.minimum(near, far)[None, :] * 0 - 0.0005
    sky[below & ~bmask] = np.array([0.012, 0.016, 0.03])

    # tone map (filmic-ish) and write sRGB
    out_img = sky / (1 + sky * 0.35)
    out_img = np.clip(out_img, 0, 1) ** (1 / 2.2)
    out.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(out), (out_img[..., ::-1] * 255).astype(np.uint8))
    # linear HDR copy for Blender world lighting
    cv2.imwrite(str(out.with_suffix('.hdr')), sky[..., ::-1].astype(np.float32))
    return out


if __name__ == '__main__':
    import sys
    p = build(Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/sky.png'))
    print('wrote', p)
