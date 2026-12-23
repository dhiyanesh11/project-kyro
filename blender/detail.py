"""Reusable fine detail: doors, vents, access panels, conduits, extinguishers, buttons."""
from __future__ import annotations

import math

import kit
from roomkit import E, M

_U = {"+x": (0, 1), "-x": (0, -1), "+y": (-1, 0), "-y": (1, 0)}   # along the wall
_N = {"+x": (-1, 0), "-x": (1, 0), "+y": (0, -1), "-y": (0, 1)}   # into the room


def _at(wall, pos, z, out, along=0.0):
    """Point on a wall: `pos` = (x, y) on the wall plane, `out` metres into the room."""
    u, n = _U[wall], _N[wall]
    return (pos[0] + u[0] * along + n[0] * out, pos[1] + u[1] * along + n[1] * out, z)


def _sz(wall, along, deep, high):
    return (deep, along, high) if wall in ("+x", "-x") else (along, deep, high)


def part(wall, pos, along, z, out, w, d, h, mat, bevel=0.0):
    return kit.box("d", _sz(wall, w, d, h), _at(wall, pos, z, out, along), mat, bevel=bevel)


def door(wall, pos, accent="66e6ff"):
    """Bulkhead door: frame, two leaves, window slits, hazard sill, status lamp and keypad."""
    frame, leaf = M("door_frame", "8d98ad", 0.3, 0.85), M("door_leaf", "3a4763", 0.35, 0.7)
    dark, glow = M("door_dark", "151a28", 0.5, 0.4), E(f"door_glow_{accent}", accent, 5)
    for s in (1, -1):
        part(wall, pos, s * 0.82, 1.2, 0.08, 0.16, 0.16, 2.4, frame, 0.02)
        part(wall, pos, s * 0.36, 1.14, 0.04, 0.7, 0.06, 2.26, leaf, 0.015)
        part(wall, pos, s * 0.36, 1.65, 0.075, 0.14, 0.01, 0.5, glow)
        for z in (0.35, 0.75, 1.15):
            part(wall, pos, s * 0.36, z, 0.078, 0.52, 0.012, 0.035, dark)
    part(wall, pos, 0, 2.47, 0.09, 1.8, 0.18, 0.16, frame, 0.02)
    part(wall, pos, 0, 2.47, 0.185, 0.7, 0.01, 0.04, glow)
    part(wall, pos, 0, 1.14, 0.075, 0.025, 0.012, 2.26, dark)
    for i in range(9):
        part(wall, pos, -0.64 + i * 0.16, 0.012, 0.22, 0.08, 0.2, 0.012, M("hz_y", "e8b021", 0.5))
    part(wall, pos, 1.08, 1.25, 0.04, 0.18, 0.05, 0.3, dark, 0.01)
    for r in range(3):
        for c in range(3):
            part(wall, pos, 1.035 + c * 0.045, 1.2 + r * 0.045, 0.07, 0.03, 0.012, 0.03, frame)
    part(wall, pos, 1.08, 1.36, 0.07, 0.11, 0.012, 0.04, glow)


def vent(wall, pos, z, w=0.7, h=0.35):
    frame, slat = M("vent_frame", "8d98ad", 0.35, 0.8), M("vent_slat", "1b2133", 0.5, 0.6)
    part(wall, pos, 0, z, 0.012, w, 0.024, h, frame, 0.006)
    for i in range(6):
        part(wall, pos, 0, z - h / 2 + 0.045 + i * (h - 0.09) / 5, 0.03, w - 0.08, 0.02, 0.022, slat)


def panel(wall, pos, z, w=0.55, h=0.7, led="59ff8c"):
    """Screwed-on access panel with a handle and two status LEDs."""
    plate, screw = M("acc_plate", "5a6784", 0.4, 0.7), M("acc_screw", "c9d2e2", 0.25, 1.0)
    part(wall, pos, 0, z, 0.012, w, 0.022, h, plate, 0.008)
    for sx in (-1, 1):
        for sz in (-1, 1):
            part(wall, pos, sx * (w / 2 - 0.04), z + sz * (h / 2 - 0.04), 0.028, 0.025, 0.012, 0.025, screw, 0.005)
    part(wall, pos, 0, z - h * 0.18, 0.04, w * 0.45, 0.03, 0.03, screw, 0.008)
    part(wall, pos, -0.07, z + h * 0.28, 0.028, 0.035, 0.012, 0.035, E(f"led_{led}", led, 7))
    part(wall, pos, 0.07, z + h * 0.28, 0.028, 0.035, 0.012, 0.035, E("led_ffb238", "ffb238", 7))


def extinguisher(wall, pos, z=0.9):
    red, black = M("ext_red", "c0272d", 0.3, 0.3), M("ext_blk", "14151a", 0.5)
    c = _at(wall, pos, z, 0.14)
    kit.cyl("ext", 0.085, 0.45, c, red, segs=16)
    kit.sphere("extcap", 0.085, (c[0], c[1], z + 0.22), red, segs=12, rings=6, scale=(1, 1, 0.6))
    kit.cyl("extneck", 0.03, 0.08, (c[0], c[1], z + 0.31), black, segs=8)
    part(wall, pos, 0.04, z + 0.36, 0.14, 0.14, 0.03, 0.025, black)
    part(wall, pos, 0, z - 0.05, 0.05, 0.22, 0.02, 0.04, black)


def conduits(wall, pos, z, length, n=3):
    """A run of pipes with clamps along a wall."""
    cols = ["8d98ad", "c9a14a", "3a4763"]
    axis = (math.pi / 2, 0, 0) if wall in ("+x", "-x") else (0, math.pi / 2, 0)
    for i in range(n):
        kit.cyl("pipe", 0.035 - i * 0.006, length, _at(wall, pos, z - i * 0.09, 0.07), M(f"cond_{i}", cols[i % 3], 0.3, 0.9), segs=10, rot=axis)
    for k in range(int(length // 1.6) + 1):
        part(wall, pos, -length / 2 + 0.2 + k * 1.6, z - (n - 1) * 0.045, 0.05, 0.06, 0.1, n * 0.09 + 0.03, M("clamp", "232a3c", 0.5, 0.7), 0.008)


def buttons(origin, cols, rows, pitch=0.07, yaw=0.0):
    """A small block of lit keys lying on a desk top."""
    colors = ["66e6ff", "ffb238", "59ff8c", "ff4d52", "e8f6ff"]
    ca, sa = math.cos(yaw), math.sin(yaw)
    for i in range(cols):
        for j in range(rows):
            dx, dy = (j - rows / 2) * pitch, (i - cols / 2) * pitch
            c = colors[(i * 3 + j * 5) % 5] if (i + j) % 3 == 0 else "2b3550"
            mat = E(f"key_{c}", c, 2.5) if c != "2b3550" else M("key_off", "2b3550", 0.4)
            kit.box("key", (pitch * 0.62, pitch * 0.62, 0.018), (origin[0] + dx * ca - dy * sa, origin[1] + dx * sa + dy * ca, origin[2]), mat, rot=(0, 0, yaw))
