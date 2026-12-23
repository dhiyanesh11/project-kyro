"""Procedural albedo textures (numpy/PIL) for the exterior: hull livery and launch-site ground.

Hull texture is cylindrical: u = angle (0.5 = front, facing the default camera),
v = height (0 = hull base, 1 = nose tip). Layout measured off the ARK-100K hull art.
"""
from __future__ import annotations

import math
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent
FONT = ROOT.parent / "node_modules/@fontsource/b612/files/b612-latin-700-normal.woff"

# ---- hull geometry shared with exterior.py (spec units: hull half-width = 1, y down from tip)
NOSE, BOT = 2.05, 5.15
S = 2.6  # metres per spec unit (hull radius in metres)


def bezier(t):
    p = [(1, NOSE), (1, 1.25), (0.17, 0.0), (0.0, 0.0)]
    u = 1 - t
    x = u**3 * p[0][0] + 3 * u * u * t * p[1][0] + 3 * u * t * t * p[2][0] + t**3 * p[3][0]
    y = u**3 * p[0][1] + 3 * u * u * t * p[1][1] + 3 * u * t * t * p[2][1] + t**3 * p[3][1]
    return x, y


def radius_at(y):
    if y >= NOSE:
        return 1.0
    if y <= 0:
        return 0.0
    lo, hi = 0.0, 1.0
    for _ in range(30):
        mid = (lo + hi) / 2
        if bezier(mid)[1] > y:
            lo = mid
        else:
            hi = mid
    return bezier((lo + hi) / 2)[0]


def hull_profile(steps=56):
    """[(radius_spec, y_spec)] from base to tip."""
    pts = [(0.001, BOT), (1.0, BOT), (1.0, 3.6), (1.0, NOSE)]
    for i in range(1, steps + 1):
        x, y = bezier(i / steps)
        pts.append((max(x, 0.001), y))
    return pts


def hull_textures(out_albedo: Path, out_emissive: Path, size=2048):
    W = H = size
    y_of_v = lambda v: BOT - v * BOT  # v=0 base → y=BOT ; v=1 tip → y=0
    v_of_y = lambda y: 1 - y / BOT
    row = lambda y: int((1 - v_of_y(y)) * (H - 1))  # image row (0 = top = tip)

    img = np.zeros((H, W, 3), np.float32)
    rows = np.arange(H)
    ys = rows / (H - 1) * BOT  # spec y per image row
    # base paint: warm white at top, cool silver toward the base, subtle vertical sheen bands
    t = (ys / BOT)[:, None]
    top = np.array([0.95, 0.955, 0.965])
    bot = np.array([0.80, 0.83, 0.87])
    img[:] = (top * (1 - t) + bot * t)[:, None, :][:, :, 0, :] if False else (top * (1 - t[..., None]) + bot * t[..., None])
    rs = np.random.RandomState(3)
    grime = cv2.resize(rs.rand(64, 64).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
    img *= (0.975 + 0.04 * grime)[..., None]

    pil = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))
    d = ImageDraw.Draw(pil)
    emi = Image.new("L", (W, H), 0)
    de = ImageDraw.Draw(emi)

    def u_px(u):
        return int((u % 1.0) * W)

    def arc_w(spec_len, y):
        """Width in px of a spec-length arc at height y (texture u spans 2πr)."""
        r = max(radius_at(y), 0.05)
        return spec_len / (2 * math.pi * r) * W

    seam = (176, 184, 198)
    # vertical panel seams (24 around) and horizontal seams every ~0.42 spec on the body
    for k in range(24):
        x = u_px(k / 24 + 1 / 48)
        d.line([(x, row(NOSE)), (x, row(4.55))], fill=seam, width=2)
    for y in np.arange(2.25, 4.55, 0.42):
        d.line([(0, row(y)), (W, row(y))], fill=seam, width=2)
    for y in np.arange(0.5, NOSE, 0.36):
        d.line([(0, row(y)), (W, row(y))], fill=seam, width=2)
    # rivets along horizontal seams
    for y in np.arange(2.25, 4.55, 0.42):
        for k in range(0, W, 18):
            d.ellipse([k - 2, row(y) - 6, k + 2, row(y) - 2], fill=(165, 172, 186))

    # cockpit window band (front)
    for y0, y1 in ((0.62, 0.86),):
        w = arc_w(0.95, (y0 + y1) / 2)
        x0, x1 = W / 2 - w / 2, W / 2 + w / 2
        d.rounded_rectangle([x0, row(y0), x1, row(y1)], radius=int((row(y1) - row(y0)) * 0.45), fill=(24, 46, 92), outline=(30, 34, 48), width=6)
        d.rounded_rectangle([x0 + 18, row(y0) + 10, x1 - 40, row(y0) + 26], radius=8, fill=(110, 150, 205))

    # porthole bands: two rows, four clusters of six windows around the hull
    for yb in (1.2, 1.58, 1.98, 2.92, 3.22):
        for dy in (-0.05, 0.05):
            y = yb + dy
            ww = arc_w(0.075, y)
            hh = (row(y + 0.026) - row(y - 0.026))
            step = arc_w(0.13, y) / W
            for centre in (0.5 - 0.085, 0.5 + 0.085, 0.0 - 0.085, 0.0 + 0.085):
                for i in range(6):
                    u = centre + (i - 2.5) * step * (1 if centre % 1 > 0.5 or centre < 0 else 1)
                    cx = u_px(u)
                    box = [cx - ww / 2, row(y) - hh / 2, cx + ww / 2, row(y) + hh / 2]
                    d.rounded_rectangle(box, radius=max(2, int(hh * 0.3)), fill=(255, 196, 92), outline=(26, 30, 44), width=3)
                    de.rounded_rectangle(box, radius=max(2, int(hh * 0.3)), fill=235)

    # gold livery stripes
    gold = (240, 180, 60)
    for y, th in ((2.30, 0.05), (2.41, 0.05), (4.42, 0.06)):
        d.rectangle([0, row(y - th / 2), W, row(y + th / 2)], fill=gold)
        d.line([(0, row(y - th / 2)), (W, row(y - th / 2))], fill=(196, 140, 40), width=2)

    # dark engine skirt with ribs
    d.rectangle([0, row(4.56), W, H], fill=(30, 36, 52))
    for k in range(48):
        x = u_px(k / 48)
        d.line([(x, row(4.56)), (x, H)], fill=(44, 52, 72), width=3)
    d.rectangle([0, row(4.56), W, row(4.56) + 6], fill=(18, 20, 30))

    # stencil + hatch on front and back
    font = ImageFont.truetype(str(FONT), int((row(3.98) - row(3.74))))
    for centre in (0.5, 0.0):
        tx = u_px(centre - 0.055)
        text = "ARK-100K"
        bbox = d.textbbox((0, 0), text, font=font)
        tw = bbox[2] - bbox[0]
        pos = (tx - tw / 2, row(3.86) - (bbox[3] - bbox[1]) / 2 - bbox[1])
        if centre == 0.0:  # wraps the seam: draw on both edges
            for off in (0, W):
                d.text((pos[0] + off, pos[1]), text, font=font, fill=(40, 46, 62))
        else:
            d.text(pos, text, font=font, fill=(40, 46, 62))
        hx = u_px(centre + 0.07)
        hw = arc_w(0.16, 3.86)
        hy0, hy1 = row(3.70), row(4.02)
        for off in ((0, W) if centre == 0.0 else (0,)):
            bx = [hx - hw / 2 + off, hy0, hx + hw / 2 + off, hy1]
            d.rounded_rectangle(bx, radius=int(hw * 0.28), fill=(196, 202, 216), outline=(30, 34, 48), width=5)
            d.rounded_rectangle([bx[0] + hw * 0.22, hy0 + (hy1 - hy0) * 0.14, bx[2] - hw * 0.22, hy0 + (hy1 - hy0) * 0.36], radius=6, fill=(30, 40, 62))
            d.rectangle([bx[0] + hw * 0.18, hy1 - (hy1 - hy0) * 0.16, bx[2] - hw * 0.18, hy1 - (hy1 - hy0) * 0.1], fill=gold)

    # grid-glass nose tip
    d.rectangle([0, 0, W, row(0.16)], fill=(150, 175, 205))
    for k in range(0, W, 64):
        d.line([(k, 0), (k, row(0.16))], fill=(90, 110, 140), width=3)

    pil = pil.filter(ImageFilter.SMOOTH)
    out_albedo.parent.mkdir(parents=True, exist_ok=True)
    pil.save(out_albedo)
    emi.resize((W // 2, H // 2), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1)).save(out_emissive)
    return out_albedo, out_emissive


# ---------------------------------------------------------------- ground

GROUND_SIZE = 84.0  # metres, centred on the rocket


def ground_texture(out: Path, size=2048):
    N = size
    m_per_px = GROUND_SIZE / N
    xs = (np.arange(N) + 0.5) * m_per_px - GROUND_SIZE / 2
    X, Y = np.meshgrid(xs, -xs)  # image row 0 = +Y (north)
    R = np.hypot(X, Y)
    rs = np.random.RandomState(12)

    def noise(scale, seed):
        r = np.random.RandomState(seed)
        n = max(4, int(GROUND_SIZE / scale))
        return cv2.resize(r.rand(n, n).astype(np.float32), (N, N), interpolation=cv2.INTER_CUBIC)

    n1, n2, n3 = noise(1.5, 1), noise(6, 2), noise(0.4, 3)
    # dark grass/gravel field
    img = np.zeros((N, N, 3), np.float32)
    img[:] = np.array([0.14, 0.16, 0.12])
    img *= (0.75 + 0.5 * n2 * n1)[..., None]

    # concrete apron (radius 21) with expansion-joint grid and stains
    apron = R < 26
    conc = np.array([0.56, 0.56, 0.55]) * (0.88 + 0.12 * n1 + 0.05 * n3)[..., None]
    joints = ((np.abs(((X + 0.0) % 4.0) - 2.0) > 1.97) | (np.abs(((Y + 0.0) % 4.0) - 2.0) > 1.97))
    conc = np.where(joints[..., None], conc * 0.72, conc)
    scorch = np.exp(-(R / 10.0) ** 2) * (0.55 + 0.45 * n2)
    conc *= (1 - 0.6 * scorch)[..., None]
    img = np.where(apron[..., None], conc, img)
    # apron edge kerb
    img = np.where(((R > 25.8) & (R < 26.2))[..., None], np.array([0.7, 0.7, 0.68]), img)

    # asphalt access road east (+X) and service loop
    road = (X > 8) & (np.abs(Y) < 3.6)
    loop = (np.abs(R - 31) < 2.8)
    asphalt = np.array([0.075, 0.08, 0.09]) * (0.85 + 0.3 * n3)[..., None]
    img = np.where((road | loop)[..., None], asphalt, img)
    centre_line = road & (np.abs(Y) < 0.08) & (((X % 3.0) < 1.8))
    edge_lines = road & (np.abs(np.abs(Y) - 3.3) < 0.07)
    loop_lines = loop & (np.abs(R - 31) < 0.07) & (((np.arctan2(Y, X) * 31) % 3.0) < 1.8)
    img = np.where((centre_line | loop_lines)[..., None], np.array([0.85, 0.62, 0.12]), img)
    img = np.where(edge_lines[..., None], np.array([0.8, 0.8, 0.78]), img)

    # pad markings: yellow ring + hazard chevrons, white H-style safety box
    ring = np.abs(R - 12.6) < 0.2
    img = np.where(ring[..., None], np.array([0.86, 0.66, 0.1]), img)
    ang = np.arctan2(Y, X)
    haz = (np.abs(R - 13.6) < 0.5) & ((((ang + np.pi) / (2 * np.pi) * 64) % 2) < 1)
    img = np.where(haz[..., None], np.array([0.86, 0.66, 0.1]), img)
    haz_dark = (np.abs(R - 13.6) < 0.5) & ~haz
    img = np.where(haz_dark[..., None], np.array([0.06, 0.06, 0.07]), img)

    # tyre tracks / crawlerway gravel strip west (-X)
    crawl = (X < -8) & (np.abs(Y) < 6) & ~apron
    img = np.where(crawl[..., None], np.array([0.33, 0.31, 0.29]) * (0.8 + 0.4 * n3)[..., None], img)

    out.parent.mkdir(parents=True, exist_ok=True)
    srgb = np.clip(img, 0, 1) ** (1 / 2.2)
    cv2.imwrite(str(out), (srgb[..., ::-1] * 255).astype(np.uint8))
    return out


if __name__ == "__main__":
    w = ROOT / ".work"
    hull_textures(w / "hull_albedo.png", w / "hull_emissive.png")
    ground_texture(w / "ground_albedo.png")
    print("ok")
