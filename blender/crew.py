"""The crew, in 3D: the channel's chibi proportions (big round head, bean body, thin limbs) as vinyl figures.

`figure()` builds one person facing +X at the origin, then moves them to `at`, turned by `yaw`.
Poses are just where the elbows and hands are.
"""
from __future__ import annotations

import math

import kit  # imports bpy first
import bpy
import bmesh
from mathutils import Matrix, Vector
from roomkit import E, M, torus, tube

SKIN = {"light": "f3c9a5", "tan": "d39a6c", "brown": "9a6238", "deep": "6b4126"}
HC = Vector((0, 0, 1.21))  # centre of the head
HR = 0.275


def _hair(keep, material, r=HR + 0.018, name="hair"):
    """A shell over the head, cut to a hairline. keep(x, y, z) works in units of the head radius."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=56, v_segments=36, radius=1)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not keep(*v.co)], context="VERTS")
    for v in bm.verts:
        wave = 1 + 0.02 * math.sin(math.atan2(v.co.y, v.co.x) * 9) * (1 - abs(v.co.z))
        v.co *= r * wave
    o = kit.mesh_obj(name, bm, material, smooth=True)
    o.location = HC
    mod = o.modifiers.new("thick", "SOLIDIFY")
    mod.thickness, mod.offset = 0.022, 1
    return o


def hair(style, colour):
    m = M(f"hair_{colour}", colour, 0.42, coat=0.35)
    ball = lambda r, x, y, z, s=(1, 1, 1): kit.sphere("hair", r, (x, y, HC.z + z), m, segs=28, rings=16, scale=s)  # noqa: E731
    front = lambda x, y, z: x < 0.62 - 0.35 * abs(y) or z > 0.52  # noqa: E731
    if style == "short":
        _hair(lambda x, y, z: z > -0.12 - 0.25 * (x < -0.1) and (x < 0.45 or z > 0.42 + 0.12 * math.sin(y * 7)), m)
        ball(0.09, 0.17, 0.05, 0.245, (1.25, 1.5, 0.55))
    elif style == "bob":
        _hair(lambda x, y, z: z > -0.72 and front(x, y, z), m)
        for s in (1, -1):
            ball(0.1, 0.05, s * 0.255, -0.15, (0.9, 0.5, 1.35))
    elif style == "bun":
        _hair(lambda x, y, z: z > -0.42 and front(x, y, z), m)
        ball(0.12, -0.1, 0, 0.31)
        torus("band", 0.075, 0.018, (-0.085, 0, HC.z + 0.245), M("hairband", "f2b632", 0.5), rot=(0, -0.3, 0), segs=28)
    elif style == "pony":
        _hair(lambda x, y, z: z > -0.35 and front(x, y, z), m)
        tube("tail", [(-0.27, 0, HC.z + 0.12), (-0.42, 0.02, HC.z + 0.02), (-0.43, 0.03, HC.z - 0.2), (-0.36, 0.02, HC.z - 0.36)], 0.062, m, 5)
        ball(0.062, -0.36, 0.02, -0.36)
        torus("band", 0.055, 0.018, (-0.29, 0, HC.z + 0.115), M("hairband", "f2b632", 0.5), rot=(0, 1.2, 0), segs=24)
    elif style == "afro":
        r = kit.rng(3)
        _hair(lambda x, y, z: z > -0.45 and front(x, y, z), m, HR + 0.05)
        for i in range(150):
            a, u = r.uniform(0, math.tau), r.uniform(-0.45, 1)
            s = math.sqrt(1 - u * u)
            x, y = s * math.cos(a), s * math.sin(a)
            if front(x, y, u):
                ball(r.uniform(0.05, 0.075), x * 0.325, y * 0.325, u * 0.325)
    elif style == "braids":
        _hair(lambda x, y, z: z > -0.4 and front(x, y, z) and not (abs(y) < 0.03 and z > 0.3), m)
        for s in (1, -1):
            for i in range(7):
                ball(0.05 - i * 0.0035, 0.02 + i * 0.012, s * (0.265 + 0.008 * i), -0.06 - i * 0.068, (1, 1, 0.85))
            kit.sphere("tie", 0.03, (0.1, s * 0.318, HC.z - 0.52), M("hairband", "f2b632", 0.5))


def face(skin, brow):
    black, white = M("eye_black", "15131a", 0.12, coat=1.0), M("eye_white", "fbfbf8", 0.25, coat=0.6)
    for s in (1, -1):
        for r, x, y, z, sc, m in (
            (0.062, 0.232, 0.098, 0.012, (0.5, 1, 1.24), white),
            (0.036, 0.262, 0.093, 0.004, (0.42, 1, 1.28), black),
            (0.0115, 0.279, 0.104, 0.027, (0.6, 1, 1), E("eye_glint", "ffffff", 2.5)),
        ):
            o = kit.sphere("eye", r, (x, s * y if m.name != "eye_glint" else s * y + 0.004, HC.z + z), m, segs=28, rings=16, scale=sc)
            o.rotation_euler = (0, 0, s * 0.36)
        tube("brow", [(0.24, s * 0.155, HC.z + 0.105), (0.262, s * 0.1, HC.z + 0.124), (0.272, s * 0.05, HC.z + 0.112)], 0.0125, brow, 3)
        kit.sphere("ear", 0.052, (0.0, s * 0.272, HC.z - 0.02), skin, scale=(0.75, 0.5, 1))
        kit.sphere("blush", 0.036, (0.238, s * 0.15, HC.z - 0.08), M("blush_" + skin.name, "e58a78", 0.7, alpha=0.35), scale=(0.3, 1, 0.6))
    tube("smile", [(0.263, 0.045, HC.z - 0.092), (0.268, 0.0, HC.z - 0.112), (0.263, -0.045, HC.z - 0.092)], 0.0085, M("mouth", "7a2f2f", 0.6), 3)


def figure(at=(0, 0, 0), yaw=0.0, *, suit="f2b632", trim="22304e", skin="tan", hair_style="short", hair_colour="1d1a20", left=((0.02, 0.27, 0.72), (0.06, 0.26, 0.52)),
           right=((0.02, -0.27, 0.72), (0.06, -0.26, 0.52)), seated=False, scale=1.0, extra=None):
    """left/right: (elbow, hand) in the figure's own space. extra(): props that move with the figure."""
    before = set(bpy.context.scene.objects)
    sk = M(f"skin_{skin}", SKIN[skin], 0.5, coat=0.15)
    cloth, dark = M(f"suit_{suit}", suit, 0.62), M(f"suit_{trim}", trim, 0.6)
    gold, boot = M("suit_gold", "f2b632", 0.45), M("boot", "20232c", 0.45, coat=0.3)
    kit.lathe("body", [(0.0, 0.46), (0.1, 0.468), (0.165, 0.51), (0.192, 0.6), (0.192, 0.72), (0.168, 0.84), (0.125, 0.93), (0.07, 0.975), (0.0, 0.985)], 48, cloth)
    torus("belt", 0.19, 0.016, (0, 0, 0.625), dark, segs=48)
    kit.box("buckle", (0.02, 0.055, 0.04), (0.2, 0, 0.625), gold, bevel=0.006)
    for z in (0.79, 0.755):  # the hull's double stripe
        torus("stripe", 0.183 if z > 0.77 else 0.189, 0.0065, (0, 0, z), gold, segs=48, sides=6)
    kit.cyl("collar", 0.095, 0.04, (0, 0, 0.965), dark, segs=32, r2=0.08)
    kit.sphere("head", HR, tuple(HC), sk, segs=56, rings=32, scale=(0.97, 1, 0.97))
    face(sk, M(f"hair_{hair_colour}", hair_colour, 0.42, coat=0.35))
    if hair_style:
        hair(hair_style, hair_colour)
    for s, (elbow, hand) in ((1, left), (-1, right)):
        tube("arm", [(0, s * 0.145, 0.885), elbow, hand], 0.044, cloth, 5)
        d = (Vector(hand) - Vector(elbow)).normalized()
        cuff = Vector(hand) - d * 0.012
        kit.cyl("cuff", 0.052, 0.035, tuple(cuff), dark, segs=24, rot=tuple(Vector((0, 0, 1)).rotation_difference(d).to_euler()))
        kit.sphere("hand", 0.056, tuple(Vector(hand) + d * 0.045), sk)
        if seated:
            tube("leg", [(0.02, s * 0.09, 0.53), (0.3, s * 0.1, 0.545), (0.4, s * 0.1, 0.44), (0.41, s * 0.1, 0.2)], 0.058, dark, 5)
            foot = (0.46, s * 0.1, 0.13)
        else:
            tube("leg", [(0, s * 0.085, 0.52), (0.01, s * 0.095, 0.3), (0, s * 0.1, 0.1)], 0.058, dark, 5)
            foot = (0.045, s * 0.1, 0.055)
        kit.sphere("shoe", 0.075, foot, boot, scale=(1.55, 1, 0.72))
        kit.box("sole", (0.19, 0.115, 0.018), (foot[0] - 0.004, foot[1], foot[2] - 0.046), M("sole", "e9ecf2", 0.6), bevel=0.008)
    if extra:
        extra()
    bpy.context.view_layer.update()
    T = Matrix.Translation(Vector(at)) @ Matrix.Rotation(yaw, 4, "Z") @ Matrix.Scale(scale, 4)
    made = [o for o in bpy.context.scene.objects if o not in before]
    for o in made:
        o.matrix_world = T @ o.matrix_world
    return made


# ---------------------------------------------------------------- hats

def cap(colour="22304e", badge=True):
    m, gold = M(f"cap_{colour}", colour, 0.55), M("suit_gold", "f2b632", 0.45)
    kit.lathe("capband", [(0.262, 1.33), (0.27, 1.37), (0.262, 1.41)], 48, m)
    kit.lathe("captop", [(0.262, 1.40), (0.315, 1.475), (0.31, 1.505), (0.2, 1.535), (0.0, 1.545)], 48, M("cap_white", "f3f5f8", 0.5))
    kit.lathe("capcord", [(0.266, 1.355), (0.274, 1.362), (0.266, 1.369)], 48, gold)
    bm = bmesh.new()  # visor
    rows = [[bm.verts.new((r * math.cos(a) + 0.03 * (r > 0.3), r * math.sin(a), z - 0.05 * (r > 0.3) * math.cos(a))) for a in (math.radians(-62 + k * 6.2) for k in range(21))] for r, z in ((0.255, 1.345), (0.37, 1.335))]
    for k in range(20):
        bm.faces.new((rows[0][k], rows[1][k], rows[1][k + 1], rows[0][k + 1]))
    o = kit.mesh_obj("visor", bm, M("visor", "12151d", 0.15, coat=1.0), smooth=True)
    o.modifiers.new("t", "SOLIDIFY").thickness = 0.012
    if badge:
        kit.sphere("badge", 0.034, (0.285, 0, 1.415), gold, scale=(0.4, 1, 1))


def hard_hat(colour="f2b632"):
    m = M(f"hat_{colour}", colour, 0.3, coat=0.7)
    kit.lathe("hat", [(0.35, 1.3), (0.352, 1.315), (0.312, 1.325), (0.3, 1.4), (0.24, 1.5), (0.13, 1.555), (0.0, 1.57)], 56, m)
    kit.box("ridge", (0.46, 0.05, 0.03), (0, 0, 1.55), m, bevel=0.012)
    kit.cyl("lamp", 0.045, 0.05, (0.3, 0, 1.43), M("lampbody", "22252e", 0.4), segs=28, rot=(0, math.pi / 2 - 0.2, 0))
    kit.cyl("lens", 0.036, 0.01, (0.328, 0, 1.436), E("headlamp", "fff3d0", 14), segs=28, rot=(0, math.pi / 2 - 0.2, 0))


def chef_hat():
    m = M("chef", "f8f8f5", 0.75)
    kit.lathe("band", [(0.255, 1.36), (0.262, 1.37), (0.262, 1.5), (0.255, 1.51)], 48, m)
    for k in range(9):
        a = k * math.tau / 9
        kit.sphere("puff", 0.135, (0.15 * math.cos(a), 0.15 * math.sin(a), 1.575), m, scale=(1, 1, 0.92))
    kit.sphere("puff", 0.17, (0, 0, 1.62), m)
