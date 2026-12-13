"""Procedural prop library for the interior.

All props are built from primitives and appended to the per-material
accumulator in util.  Units are metres, Blender Z-up.
"""
from __future__ import annotations

import math
import random
from mathutils import Vector, Matrix, Euler

from . import util
from . import config

V = Vector
D2R = math.pi / 180.0
TAU = math.pi * 2.0


# ---------------------------------------------------------------------------
# small helpers
# ---------------------------------------------------------------------------
def yaw(center, angle_deg=0.0):
    m = Matrix.Translation(V(center)) @ Matrix.Rotation(angle_deg * D2R, 4, "Z")
    return m


def floor_base(center, yaw_deg=0.0):
    """Floor-standing frame: +X right, +Y forward, +Z up."""
    return yaw(center, yaw_deg)


def wall_normal_from_yaw(yaw_deg):
    """World normal pointing out of the front (+Y) of a floor frame."""
    a = yaw_deg * D2R
    return V((math.sin(a), math.cos(a), 0.0))


def front_up_from_yaw(yaw_deg):
    return V((0, 0, 1))


def facing_yaw(fx, fy):
    """Yaw so local +Y points along (fx, fy)."""
    return math.degrees(math.atan2(-fx, fy))


def rot_collider(comp, name, center, size, yaw_deg=0.0, kind="furniture"):
    c = abs(math.cos(yaw_deg * D2R))
    s = abs(math.sin(yaw_deg * D2R))
    hx = (size[0] * c + size[1] * s) * 0.5
    hy = (size[0] * s + size[1] * c) * 0.5
    util.add_collider(comp, name, center, (hx * 2, hy * 2, size[2]), kind)


def _mat(base, x=0.0, y=0.0, z=0.0, rz=0.0, rx=0.0, ry=0.0):
    m = base @ Matrix.Translation(V((x, y, z)))
    if rz:
        m = m @ Matrix.Rotation(rz * D2R, 4, "Z")
    if rx:
        m = m @ Matrix.Rotation(rx * D2R, 4, "X")
    if ry:
        m = m @ Matrix.Rotation(ry * D2R, 4, "Y")
    return m


def lbox(comp, mat, base, x, y, z, size, rz=0.0, rx=0.0, ry=0.0,
         color=1.0, bevel=0.0, segments=1):
    m = _mat(base, x, y, z, rz, rx, ry)
    if bevel:
        v, f, s = util.p_beveled_box(size, min(bevel, min(size) * 0.45), segments)
        util.emit(comp, mat, v, f, s, m, color)
    else:
        v, f, s = util.p_box(*size)
        util.emit(comp, mat, v, f, s, m, color)


def lcyl(comp, mat, base, x, y, z, r, h, seg=12, axis=(0, 0, 1),
         r2=None, color=1.0, caps=True):
    m = _mat(base, x, y, z)
    # local axis within the base frame
    q = V((0, 0, 1)).rotation_difference(V(axis).normalized())
    m = m @ q.to_matrix().to_4x4()
    v, f, s = util.p_cyl(r, h, seg, r2=r2, caps=caps)
    util.emit(comp, mat, v, f, s, m, color)


def ltorus(comp, mat, base, x, y, z, R, r, axis=(0, 0, 1), maj=18, minor=6, color=1.0):
    m = _mat(base, x, y, z)
    q = V((0, 0, 1)).rotation_difference(V(axis).normalized())
    m = m @ q.to_matrix().to_4x4()
    v, f, s = util.p_torus(R, r, maj, minor)
    util.emit(comp, mat, v, f, s, m, color)


def ltube(comp, mat, base, points, r, sides=8, color=1.0):
    pts = [base @ V(p) for p in points]
    util.tube(comp, mat, pts, r, sides, True, color)


# ---------------------------------------------------------------------------
# Gauges, panels, controls
# ---------------------------------------------------------------------------
def gauge(comp, center, normal=(0, -1, 0), up=(0, 0, 1), r=0.082,
          needle_deg=35.0, mat_face="int_paper", mat_bezel="int_brass",
          glass=True, color=1.0):
    base = util.make_transform(center, normal, up)
    # body / back plate
    lcyl(comp, "int_steel", base, 0, 0, -0.008, r * 1.13, 0.026, 20, color=0.82)
    # enamel face
    lcyl(comp, mat_face, base, 0, 0, 0.010, r * 0.96, 0.008, 24, color=color)
    # bezel
    ltorus(comp, mat_bezel, base, 0, 0, 0.020, r * 0.98, r * 0.16, maj=24, minor=6)
    # ticks: 12
    for k in range(12):
        a = k * 30.0
        rr = r * (0.78 if k % 3 == 0 else 0.74)
        ln = r * (0.20 if k % 3 == 0 else 0.13)
        lbox(comp, "int_black", base, 0, rr, 0.016,
             (r * 0.055, ln, 0.002), rz=a)
    # needle
    lbox(comp, "int_black", base, 0, r * 0.34, 0.020,
         (r * 0.045, r * 0.68, 0.003), rz=needle_deg)
    lcyl(comp, mat_bezel, base, 0, 0, 0.022, r * 0.09, 0.010, 10)
    # glass
    if glass:
        lcyl(comp, "int_glass", base, 0, 0, 0.029, r * 0.92, 0.006, 20, color=0.9)
    return base


def gauge_cluster(comp, center, normal, up, cols=3, rows=2, spacing=(0.21, 0.21),
                  r=0.075, needles=None, face="int_paper"):
    base = util.make_transform(center, normal, up)
    # local x is right, local y is up, local z is normal
    k = 0
    for j in range(rows):
        for i in range(cols):
            x = (i - (cols - 1) * 0.5) * spacing[0]
            y = (j - (rows - 1) * 0.5) * spacing[1]
            c = base @ V((x, y, 0.0))
            nd = (needles[k] if needles else 30 + 47 * k) % 360
            gauge(comp, c, normal, up, r=r, needle_deg=nd, mat_face=face)
            k += 1


def lamp(comp, center, normal=(0, -1, 0), up=(0, 0, 1), r=0.028,
         mat="int_red", ring="int_brass"):
    base = util.make_transform(center, normal, up)
    lcyl(comp, ring, base, 0, 0, -0.006, r * 1.55, 0.014, 14)
    lcyl(comp, mat, base, 0, 0, 0.010, r, 0.026, 14)
    lcyl(comp, "int_glass", base, 0, 0, 0.027, r * 0.95, 0.008, 14, color=0.8)


def toggle(comp, center, normal=(0, -1, 0), up=(0, 0, 1), guard=False, angle=18.0):
    base = util.make_transform(center, normal, up)
    lbox(comp, "int_steel", base, 0, 0, 0.0, (0.045, 0.065, 0.012), color=0.75)
    lbox(comp, "int_brass", base, 0, 0.012, 0.018, (0.012, 0.05, 0.012), rx=angle)
    lcyl(comp, "int_black", base, 0, 0.032, 0.023, 0.012, 0.018, 8)
    if guard:
        lbox(comp, "int_red", base, 0.036, 0, 0.035, (0.05, 0.024, 0.012), rz=-30)
        lcyl(comp, "int_brass", base, 0.036, 0, 0.02, 0.006, 0.05, 8)


def handwheel(comp, center, axis=(0, 0, 1), r=0.10, mat="int_red",
              spokes=3, hub=True, stem=True, stem_len=0.09):
    base = util.make_transform(center, axis)
    ltorus(comp, mat, base, 0, 0, 0, r, r * 0.11, maj=18, minor=5)
    for k in range(spokes):
        a = 360.0 * k / spokes
        lbox(comp, mat, base, 0, 0, 0, (r * 1.85, r * 0.10, r * 0.09), rz=a)
    if hub:
        lcyl(comp, "int_brass", base, 0, 0, 0, r * 0.20, 0.035, 10)
    if stem:
        lcyl(comp, "int_steel", base, 0, 0, -stem_len * 0.5 - 0.02,
             r * 0.08, stem_len, 8, color=0.7)
    return base


def valve(comp, center, axis=(0, 0, 1), r=0.065, wheel="int_red",
          wheel_r=0.105, flange=True):
    base = util.make_transform(center, axis)
    lcyl(comp, "int_steel", base, 0, 0, 0, r * 1.25, r * 2.2, 12, color=0.8)
    if flange:
        lcyl(comp, "int_steel", base, 0, 0, r * 1.4, r * 1.75, 0.022, 12, color=0.72)
        lcyl(comp, "int_steel", base, 0, 0, -r * 1.4, r * 1.75, 0.022, 12, color=0.72)
    # bonnet + stem along axis
    lcyl(comp, "int_brass", base, 0, 0, r * 1.55, r * 0.55, r * 1.1, 10)
    lcyl(comp, "int_steel", base, 0, 0, r * 2.2, r * 0.10, r * 0.8, 8)
    handwheel(comp, base @ V((0, 0, r * 2.6)), axis, r=wheel_r, mat=wheel)


def lever(comp, base, x, y, z, length=0.34, angle=15.0, knob="int_black",
          arm="int_steel"):
    """Control lever in a local frame, tilting about local X."""
    lbox(comp, arm, base, x, y, z + length * 0.5, (0.035, 0.035, length), rx=angle)
    tip = V((x, y - math.sin(angle * D2R) * length,
             z + math.cos(angle * D2R) * length))
    util.sphere(comp, knob, base @ tip, 0.032, 8, 5)
    # detent quadrant
    lbox(comp, "int_black", base, x, y + 0.10, z + 0.06,
         (0.07, 0.16, 0.02), rx=0)


def panel_surface(comp, center, size, normal=(0, -1, 0), up=(0, 0, 1),
                  mat="int_wall", color=1.0, bevel=0.0):
    base = util.make_transform(center, normal, up)
    lbox(comp, mat, base, 0, 0, 0, (size[0], size[1], size[2]),
         color=color, bevel=bevel, segments=1)
    return base


def sign_plate(comp, center, normal, up, text, w=0.26, h=0.07,
               plate="int_brass", ink="int_black", size=0.042):
    base = util.make_transform(center, normal, up)
    lbox(comp, plate, base, 0, 0, 0, (w, h, 0.008), bevel=0.004, segments=1)
    util.label(comp, text, tuple(V(center) + V(normal) * 0.008), size, normal, up,
               mat=ink, extrude=0.001)


# ---------------------------------------------------------------------------
# Seating / furniture
# ---------------------------------------------------------------------------
def seat(comp, center, face_dir=(0, -1, 0), leather=True, pedestal=True,
         arms=True, high_back=False, collider=False, name="seat", comp_hint=None):
    yaw_deg = facing_yaw(face_dir[0], face_dir[1])
    base = yaw(center, yaw_deg)
    cm = "int_leather" if leather else "int_wall"
    z = 0.0
    # pedestal
    if pedestal:
        lcyl(comp, "int_steel", base, 0, 0, 0.20, 0.085, 0.40, 12, color=0.7)
        lcyl(comp, "int_steel", base, 0, 0, 0.03, 0.22, 0.05, 16, color=0.7)
        lcyl(comp, "int_brass", base, 0, 0, 0.36, 0.105, 0.04, 12)
    else:
        for sx in (-0.22, 0.22):
            for sy in (-0.18, 0.18):
                lbox(comp, "int_steel", base, sx, sy, 0.19,
                     (0.035, 0.035, 0.38), color=0.7)
    # seat pan / cushion
    lbox(comp, "int_steel", base, 0, 0, 0.42, (0.56, 0.52, 0.08), color=0.62)
    lbox(comp, cm, base, 0, 0.01, 0.49, (0.52, 0.48, 0.10),
         bevel=0.035, segments=2, color=0.95)
    # back
    back_h = 0.70 if high_back else 0.55
    lbox(comp, "int_steel", base, 0, -0.27, 0.55 + back_h * 0.5,
         (0.54, 0.05, back_h), rx=8, color=0.62)
    lbox(comp, cm, base, 0, -0.235, 0.55 + back_h * 0.5,
         (0.48, 0.09, back_h * 0.86), rx=8, bevel=0.03, segments=2, color=0.95)
    if high_back:
        lbox(comp, cm, base, 0, -0.20, 1.27, (0.34, 0.10, 0.16),
             rx=8, bevel=0.03, segments=2)
    # arms
    if arms:
        for sx in (-0.31, 0.31):
            lbox(comp, "int_steel", base, sx, 0.0, 0.66,
                 (0.035, 0.44, 0.035), color=0.7)
            lbox(comp, "int_leather", base, sx, 0.06, 0.69,
                 (0.07, 0.30, 0.045), bevel=0.015)
            lbox(comp, "int_steel", base, sx, 0.17, 0.55,
                 (0.03, 0.03, 0.20), color=0.7)
    # brass studs on cushion edge
    for sx in (-0.26, 0.26):
        for sy in (-0.20, 0.22):
            util.sphere(comp, "int_brass", base @ V((sx, sy, 0.53)), 0.012, 6, 3)
    if collider:
        cc = (center[0], center[1], center[2] + 0.65)
        rot_collider(comp_hint or comp, name, cc, (0.78, 0.82, 1.30), yaw_deg)
    return base


def bench(comp, center, length=1.9, face_dir=(0, -1, 0), leather=True,
          back=True, collider=True, name="bench"):
    yaw_deg = facing_yaw(face_dir[0], face_dir[1])
    base = yaw(center, yaw_deg)
    cm = "int_leather" if leather else "int_teak"
    for sx in (-length * 0.5 + 0.12, length * 0.5 - 0.12):
        for sy in (-0.18, 0.18):
            lbox(comp, "int_steel", base, sx, sy, 0.22,
                 (0.045, 0.045, 0.44), color=0.65)
    lbox(comp, "int_teak", base, 0, 0, 0.44, (length, 0.46, 0.06), bevel=0.01)
    lbox(comp, cm, base, 0, 0, 0.50, (length - 0.06, 0.42, 0.09),
         bevel=0.025, segments=2)
    if back:
        lbox(comp, "int_teak", base, 0, -0.25, 0.76,
             (length, 0.05, 0.55), rx=6)
        lbox(comp, cm, base, 0, -0.215, 0.73, (length - 0.08, 0.08, 0.40),
             rx=6, bevel=0.02, segments=2)
    if collider:
        rot_collider(comp, name, (center[0], center[1], center[2] + 0.45),
                     (length + 0.05, 0.62, 0.95), yaw_deg)
    return base


def table(comp, center, size=(1.2, 2.2, 0.07), top_z=0.87, face_dir=(0, 1, 0),
          material="int_teak", legs=True, collider=True, name="table",
          skirt=True):
    yaw_deg = facing_yaw(face_dir[0], face_dir[1])
    base = yaw(center, yaw_deg)
    top = center[2] + top_z
    base = Matrix.Translation(V((center[0], center[1], 0))) @ \
        Matrix.Rotation(yaw_deg * D2R, 4, "Z")
    lbox(comp, material, base, 0, 0, top, size, bevel=0.012, segments=2)
    if skirt:
        lbox(comp, material, base, 0, 0, top - 0.06,
             (size[0] - 0.08, size[1] - 0.08, 0.08))
    if legs:
        for sx in (-size[0] * 0.5 + 0.08, size[0] * 0.5 - 0.08):
            for sy in (-size[1] * 0.5 + 0.08, size[1] * 0.5 - 0.08):
                lbox(comp, "int_steel", base, sx, sy,
                     center[2] + (top_z - 0.04) * 0.5,
                     (0.055, 0.055, top_z - 0.04), color=0.6)
        lbox(comp, "int_steel", base, 0, 0, center[2] + 0.12,
             (size[0] - 0.2, size[1] - 0.2, 0.04), color=0.6)
    if collider:
        rot_collider(comp, name, (center[0], center[1], top - 0.1),
                     (size[0], size[1], 1.0), yaw_deg)
    return base


def chair_simple(comp, center, face_dir=(0, 1, 0), mat="int_laminate"):
    yaw_deg = facing_yaw(face_dir[0], face_dir[1])
    base = yaw(center, yaw_deg)
    lbox(comp, mat, base, 0, 0, 0.44, (0.44, 0.44, 0.045), bevel=0.01)
    lbox(comp, mat, base, 0, -0.21, 0.68, (0.42, 0.04, 0.46), rx=5)
    for sx in (-0.18, 0.18):
        for sy in (-0.18, 0.18):
            lbox(comp, "int_steel", base, sx, sy, 0.22,
                 (0.025, 0.025, 0.43), color=0.7)
    return base


def locker(comp, center, normal, up, w=0.55, d=0.42, h=1.85,
           doors=2, mat="int_paint", name=None, collider=False):
    base = util.make_transform(center, normal, up)
    lbox(comp, mat, base, 0, 0, 0, (w, h, d), color=0.94)
    # recessed door frames
    dw = w / doors
    for i in range(doors):
        x = -w * 0.5 + dw * (i + 0.5)
        lbox(comp, "int_wall", base, x, 0, d * 0.5 + 0.006,
             (dw - 0.035, h - 0.10, 0.018), color=0.98)
        # vents
        for k in range(3):
            lbox(comp, "int_black", base, x, h * 0.18 + k * 0.045,
                 d * 0.5 + 0.018, (dw - 0.12, 0.012, 0.004))
        lcyl(comp, "int_brass", base, x + dw * 0.5 - 0.06, 0, d * 0.5 + 0.026,
             0.014, 0.06, 8, axis=(1, 0, 0))
    # base plinth
    lbox(comp, "int_paint", base, 0, -h * 0.5 + 0.04, 0,
         (w - 0.06, 0.08, d - 0.05), color=0.8)
    if collider:
        nm = name or "locker"
        cc = V(center) + V(normal).normalized() * 0.0
        rot_collider(comp, nm, cc, (w, d, h), 0)


def bunk_pair(comp, x, y, side=1, zbase=config.LOWER_Z, pair_id=0,
              collider=True):
    """One alcove with two stacked bunks.  Runs along Y, opening to +X*side."""
    x = float(x)
    n0 = 0
    w = 0.74
    L = 1.92
    # end partitions
    for yy in (y - L * 0.5 - 0.035, y + L * 0.5 + 0.035):
        util.box(comp, "int_wall", (x, yy, zbase + 1.15),
                 (0.90, 0.07, 2.30), color=0.99)
    # back panel against hull
    util.box(comp, "int_paint", (x + side * (w * 0.5 + 0.015), y, zbase + 1.15),
             (0.035, L, 2.30), color=0.9)
    # frame posts
    for yy in (y - L * 0.5 + 0.04, y + L * 0.5 - 0.04):
        for zz in (zbase + 0.20,):
            util.cyl_pts(comp, "int_steel",
                         (x - side * w * 0.5, yy, zz),
                         (x - side * w * 0.5, yy, zbase + 2.18),
                         0.025, 6, color=0.62)
            util.cyl_pts(comp, "int_steel",
                         (x + side * w * 0.5, yy, zz),
                         (x + side * w * 0.5, yy, zbase + 2.18),
                         0.024, 6, color=0.62)
    # two mattresses
    for tier in (0, 1):
        mz = zbase + 0.40 + tier * 0.86
        # steel frame rails
        for dz in (0.0, 0.10):
            for sx in (-1, 1):
                util.cyl_pts(comp, "int_steel",
                             (x + sx * w * 0.5, y - L * 0.5 + 0.02, mz + dz - 0.08),
                             (x + sx * w * 0.5, y + L * 0.5 - 0.02, mz + dz - 0.08),
                             0.018, 6, color=0.62)
        util.box(comp, "int_steel", (x, y, mz - 0.06), (w - 0.06, L - 0.03, 0.035),
                 color=0.58)
        util.box(comp, "int_leather", (x, y, mz + 0.02), (w - 0.08, L - 0.06, 0.10),
                 bevel=0.03, segments=2, color=0.92)
        # pillow
        util.box(comp, "int_wall", (x, y + L * 0.33, mz + 0.10),
                 (w - 0.14, 0.34, 0.10), bevel=0.03, segments=2, color=1.0)
        # folded blanket
        util.box(comp, "int_leather", (x, y - L * 0.26, mz + 0.09),
                 (w - 0.10, 0.48, 0.06), bevel=0.015, segments=1, color=0.82)
        # reading light
        lx = x - side * (w * 0.5 - 0.06)
        util.cyl_pts(comp, "int_brass",
                     (x - side * (w * 0.5 + 0.01), y - L * 0.42, mz + 0.52),
                     (lx, y - L * 0.42, mz + 0.52), 0.012, 6)
        util.cyl(comp, "int_emissive", (lx, y - L * 0.42, mz + 0.47),
                 0.045, 0.05, axis=(0, 0, 1), seg=10, color=1.0)
        # curtain, folded to the side
        util.box(comp, "int_leather", (x - side * (w * 0.5 + 0.03), y - L * 0.30,
                                       mz + 0.30),
                 (0.02, 0.55, 0.42), color=0.72)
        # personal photo on the back panel
        px = x + side * (w * 0.5 + 0.002)
        util.box(comp, "int_paper", (px, y + 0.2, mz + 0.35),
                 (0.006, 0.15, 0.11), color=0.9)
    # ladder-style rungs at the foot? no.  A small locker drawer at the foot
    util.box(comp, "int_paint", (x, y + L * 0.5 + 0.02, zbase + 0.22),
             (w - 0.10, 0.3, 0.35), color=0.9)
    if collider:
        util.add_collider(comp, f"bunk_{pair_id}",
                          (x, y, zbase + 1.18), (0.94, L + 0.12, 2.34),
                          "fixture")
    # a couple of personal props
    mug(comp, (x + side * 0.22, y + 0.55, zbase + 1.34), scale=0.9)
    books(comp, (x + side * 0.18, y - 0.55, zbase + 1.34), count=3, axis="y")


def mug(comp, loc, scale=1.0, mat="int_wall"):
    base = Matrix.Translation(V(loc))
    lcyl(comp, mat, base, 0, 0, 0, 0.043 * scale, 0.085 * scale, 12)
    ltorus(comp, mat, base, 0, 0, 0.042 * scale, 0.034 * scale, 0.010 * scale,
           axis=(1, 0, 0), maj=10, minor=4)
    lcyl(comp, "int_black", base, 0, 0, 0.043 * scale, 0.035 * scale, 0.004, 12)


def books(comp, loc, count=4, axis="y", angle=0.0, size=1.0):
    base = yaw(loc, angle)
    mats = ["int_red", "int_paper", "int_leather", "int_black", "int_laminate"]
    for i in range(count):
        h = (0.035 + 0.012 * (i % 3)) * size
        w = (0.15 + 0.02 * (i % 2)) * size
        d = (0.21 - 0.01 * i) * size
        if axis == "y":
            lbox(comp, mats[i % len(mats)], base, 0, 0, h * 0.5 + i * 0.0,
                 (w, d, h), rz=2.0 * (i % 2))
        else:
            lbox(comp, mats[i % len(mats)], base, 0, 0, h * 0.5,
                 (d, w, h), rz=2.0 * (i % 2))


def papers(comp, loc, normal=(0, 0, 1), up=(0, -1, 0), n=3):
    base = util.make_transform(loc, normal, up)
    for i in range(n):
        lbox(comp, "int_paper", base, 0.006 * i, 0.006 * i, 0.0015 * i,
             (0.21 - 0.01 * i, 0.30, 0.0015), rz=3.0 * i, color=0.95)


def boots(comp, loc, yaw_deg=0.0):
    base = yaw(loc, yaw_deg)
    for sx in (-0.075, 0.075):
        lbox(comp, "int_black", base, sx, 0, 0.13, (0.10, 0.15, 0.26),
             bevel=0.02, segments=1, color=0.8)
        lbox(comp, "int_black", base, sx, 0.08, 0.035, (0.10, 0.26, 0.07),
             bevel=0.02, segments=1, color=0.8)


def guitar_case(comp, loc, normal, up):
    base = util.make_transform(loc, normal, up)
    # simple fitted case silhouette
    lbox(comp, "int_black", base, 0, 0, 0, (0.38, 1.00, 0.12),
         bevel=0.05, segments=2, color=0.7)
    lbox(comp, "int_black", base, 0, 0.42, 0, (0.26, 0.30, 0.12),
         bevel=0.05, segments=2, color=0.7)
    lbox(comp, "int_brass", base, 0, -0.20, 0.065, (0.05, 0.06, 0.02))


# ---------------------------------------------------------------------------
# Lighting
# ---------------------------------------------------------------------------
def cage_lamp(comp, center, drop=0.24, r=0.13, mat_shade="int_paint"):
    base = Matrix.Translation(V(center))
    lcyl(comp, "int_steel", base, 0, 0, 0.02, 0.018, drop, 8, color=0.7)
    lcyl(comp, mat_shade, base, 0, 0, -drop - 0.04, r, 0.14, 16,
         r2=r * 0.45, color=0.9)
    util.sphere(comp, "int_emissive",
                (center[0], center[1], center[2] - drop - 0.09), r * 0.42, 10, 6)
    # cage
    for zz in (-drop - 0.02, -drop - 0.12):
        ltorus(comp, "int_steel", base, 0, 0, zz, r * 0.85, 0.006, maj=14, minor=4,
               color=0.6)
    for k in range(4):
        a = 45 + 90 * k
        x = math.cos(a * D2R) * r * 0.85
        y = math.sin(a * D2R) * r * 0.85
        lcyl(comp, "int_steel", base, x, y, -drop - 0.07, 0.005, 0.15, 5,
             color=0.6)
    lcyl(comp, "int_brass", base, 0, 0, 0.0, 0.055, 0.035, 12)
    # ceiling rose
    lcyl(comp, "int_steel", base, 0, 0, 0.005, 0.06, 0.02, 12, color=0.7)


def dome_light(comp, center, normal=(0, 0, -1), r=0.15):
    base = util.make_transform(center, normal)
    lcyl(comp, "int_steel", base, 0, 0, 0.01, r * 1.15, 0.03, 18, color=0.7)
    lcyl(comp, "int_emissive", base, 0, 0, 0.012, r * 0.85, 0.025, 18, color=1.0)
    util.hemi(comp, "int_glass", (center[0], center[1], center[2] - 0.01),
              r, normal, 16, 3, 0.85)
    ltorus(comp, "int_brass", base, 0, 0, -0.005, r * 1.0, 0.012, maj=18, minor=4)


def red_night_light(comp, center, normal=(0, -1, 0)):
    base = util.make_transform(center, normal)
    lbox(comp, "int_black", base, 0, 0, 0, (0.09, 0.045, 0.06), bevel=0.01)
    lcyl(comp, "int_red", base, 0, 0, 0.035, 0.032, 0.025, 12)


def vent_grille(comp, center, normal, up, w=0.32, h=0.18):
    base = util.make_transform(center, normal, up)
    lbox(comp, "int_steel", base, 0, 0, 0, (w, h, 0.008), color=0.75)
    for k in range(6):
        y = -h * 0.5 + h * (k + 0.5) / 6
        lbox(comp, "int_black", base, 0, y, 0.008, (w - 0.025, 0.012, 0.004))


def fire_extinguisher(comp, center, normal=(0, -1, 0), up=(0, 0, 1)):
    """Wall-mounted; local z is out from the wall, local y is up."""
    base = util.make_transform(center, normal, up)
    lcyl(comp, "int_red", base, 0, 0.26, 0.10, 0.085, 0.46, 14,
         axis=(0, 1, 0), color=0.95)
    util.sphere(comp, "int_red", base @ V((0, 0.50, 0.10)), 0.085, 12, 6,
                scale=(1, 0.5, 1))
    lcyl(comp, "int_brass", base, 0, 0.78, 0.10, 0.028, 0.09, 8, axis=(0, 1, 0))
    lbox(comp, "int_black", base, 0.07, 0.72, 0.10, (0.05, 0.04, 0.03))
    ltube(comp, "int_black", base,
          [(0.03, 0.76, 0.10), (0.11, 0.52, 0.12), (0.09, 0.20, 0.11)], 0.012, 5)
    lbox(comp, "int_steel", base, 0, 0.36, 0.06, (0.20, 0.03, 0.02), color=0.7)
    lbox(comp, "int_paper", base, 0, 0.35, 0.175, (0.06, 0.09, 0.002))


# ---------------------------------------------------------------------------
# Consoles / electronics
# ---------------------------------------------------------------------------
def crt(comp, center, normal=(0, -1, 0), up=(0, 0, 1), w=0.36, h=0.30,
        depth=0.30, screen_w=0.26, screen_h=0.20, base_plate=True, screen="int_emissive"):
    base = util.make_transform(center, normal, up)
    lbox(comp, "int_steel", base, 0, 0, -depth * 0.5, (w, h, depth), color=0.8)
    lbox(comp, "int_black", base, 0, 0.012, 0.004, (w - 0.035, h - 0.035, 0.012))
    lbox(comp, screen, base, 0.015, 0.02, 0.014, (screen_w, screen_h, 0.006),
         color=0.95)
    # scan bars / cursor
    for k in range(3):
        lbox(comp, "int_black", base, 0.015, 0.02 + (k - 1) * 0.05,
             0.018, (screen_w * 0.8, 0.004, 0.002))
    # knobs
    for k in range(3):
        lcyl(comp, "int_black", base, -w * 0.5 + 0.04, -h * 0.5 + 0.055 + k * 0.06,
             0.012, 0.018, 0.016, 8, axis=(0, 0, 1))
    if base_plate:
        lbox(comp, "int_steel", base, 0, 0, -depth - 0.01, (w + 0.04, h + 0.04, 0.02),
             color=0.7)


def rack(comp, center, normal, up, w=0.55, h=1.9, d=0.5, units=8, leds=True,
         glass=False, label_text=None):
    base = util.make_transform(center, normal, up)
    lbox(comp, "int_black", base, 0, 0, 0, (w, h, d), color=0.85)
    # frame
    lbox(comp, "int_steel", base, 0, h * 0.5, d * 0.5, (w + 0.03, 0.03, 0.03), color=0.7)
    lbox(comp, "int_steel", base, 0, -h * 0.5, d * 0.5, (w + 0.03, 0.03, 0.03), color=0.7)
    for sx in (-w * 0.5, w * 0.5):
        lbox(comp, "int_steel", base, sx, 0, d * 0.5, (0.025, h, 0.03), color=0.7)
    uh = (h - 0.12) / units
    for i in range(units):
        y = -h * 0.5 + 0.06 + uh * (i + 0.5)
        lbox(comp, "int_paint", base, 0, y, d * 0.5 - 0.01,
             (w - 0.06, uh - 0.02, 0.01), color=0.85)
        # vent slots
        for k in range(3):
            lbox(comp, "int_black", base, 0.04, y - 0.02 + k * 0.015,
                 d * 0.5 + 0.001, (w * 0.30, 0.006, 0.002))
        if leds:
            for k in range(3):
                col = ["int_red", "int_emissive", "int_glass"][k % 3]
                lcyl(comp, col, base, -w * 0.5 + 0.07 + k * 0.03, y,
                     d * 0.5 + 0.004, 0.006, 0.008, 6)
    if glass:
        lbox(comp, "int_glass", base, 0, 0, d * 0.5 + 0.02, (w - 0.08, h - 0.12, 0.01),
             color=0.8)
        lbox(comp, "int_steel", base, w * 0.44, 0, d * 0.5 + 0.028,
             (0.03, 0.22, 0.02), color=0.7)
    if label_text:
        util.label(comp, label_text, base @ V((0, h * 0.5 + 0.05, d * 0.5)),
                   0.055, normal, up, mat="int_black")


def switchboard(comp, center, normal, up, w=1.9, h=1.6, cols=3):
    base = util.make_transform(center, normal, up)
    lbox(comp, "int_paint", base, 0, 0, 0, (w, h, 0.20), color=0.9)
    # dead-front panel divisions
    for i in range(cols):
        x = -w * 0.5 + w * (i + 0.5) / cols
        lbox(comp, "int_black", base, x, 0, 0.105,
             (w / cols - 0.035, h - 0.08, 0.012), color=0.9)
        # meters
        gauge(comp, base @ V((x - 0.20, h * 0.22, 0.14)), normal, up, r=0.055)
        gauge(comp, base @ V((x + 0.20, h * 0.22, 0.14)), normal, up, r=0.055)
        # breaker handles
        for k in range(4):
            lbox(comp, "int_black", base, x + (k - 1.5) * 0.11,
                 -h * 0.10, 0.135, (0.06, 0.16, 0.03))
            lbox(comp, "int_steel", base, x + (k - 1.5) * 0.11,
                 -h * 0.10, 0.155, (0.045, 0.05, 0.018), color=0.7)
        # brass label
        lbox(comp, "int_brass", base, x, h * 0.40, 0.125, (w / cols - 0.11, 0.045, 0.008))
        # porcelain insulators on top
        for k in range(3):
            lcyl(comp, "int_wall", base, x + (k - 1) * 0.16, h * 0.5 + 0.04, 0.02,
                 0.035, 0.08, 8, r2=0.024, color=0.95)
    # busbars
    for k in range(4):
        lbox(comp, "int_brass", base, 0, h * 0.5 + 0.12 + k * 0.025, 0.0,
             (w - 0.1, 0.018, 0.018))
    lbox(comp, "int_black", base, 0, 0, 0.18, (w - 0.05, h - 0.05, 0.012), color=0.85)
    # rubber mat
    lbox(comp, "int_black", base, 0, -h * 0.5 - 0.5, 0,
         (w, 0.8, 0.025), color=0.9)
    # danger placard
    lbox(comp, "int_red", base, -w * 0.5 + 0.15, h * 0.48, 0.22,
         (0.22, 0.09, 0.006))
    util.label(comp, "DANGER", base @ V((-w * 0.5 + 0.15, h * 0.48, 0.226)),
               0.04, normal, up, mat="int_paper", extrude=0.001)


def sonar_console(comp, center, yaw_deg=0.0, wide=1.25):
    """Floor console; operator stands at local +Y and looks toward local -Y."""
    base = floor_base(center, yaw_deg)
    fwd = base.to_3x3() @ V((0, 1, 0))     # toward operator
    upw = V((0, 0, 1))
    h = 0.86
    lbox(comp, "int_paint", base, 0, 0, h * 0.5, (wide, 0.68, h), color=0.88)
    lbox(comp, "int_black", base, 0, 0, h + 0.01, (wide - 0.05, 0.72, 0.06),
         rx=0, color=0.9)
    lbox(comp, "int_paint", base, 0, -0.20, h + 0.16, (wide - 0.08, 0.28, 0.22),
         color=0.9)
    # waterfall CRT facing the operator
    crt(comp, base @ V((-0.24, 0.02, h + 0.36)), fwd, upw,
        w=0.46, h=0.40, depth=0.28, screen_w=0.34, screen_h=0.27)
    # second small scope
    crt(comp, base @ V((0.36, 0.02, h + 0.31)), fwd, upw,
        w=0.26, h=0.28, depth=0.22, screen_w=0.18, screen_h=0.18)
    # rows of knobs on the desk
    for k in range(7):
        lcyl(comp, "int_black", base, -wide * 0.5 + 0.14 + k * 0.10,
             -0.26, h + 0.05, 0.016, 0.02, 8)
    # headphone hook on the right side
    lcyl(comp, "int_steel", base, wide * 0.5 - 0.07, 0.12, h + 0.28,
         0.012, 0.14, 6, axis=(0, 0, 1), color=0.7)
    ltorus(comp, "int_black", base, wide * 0.5 - 0.07, 0.12, h + 0.35,
           0.075, 0.014, axis=(1, 0, 0), maj=14, minor=4)
    # desk paper and mug
    papers(comp, base @ V((0.12, 0.24, h + 0.035)), V((0, 0, 1)), V((0, 1, 0)), n=2)
    mug(comp, base @ V((0.48, 0.20, h + 0.04)), scale=0.9)
    util.label(comp, "SONAR", base @ V((-0.05, 0.345, h * 0.62)), 0.06,
               fwd, upw, mat="int_black")
    rot_collider(comp, "sonar_console",
                 (center[0], center[1], center[2] + h * 0.5),
                 (wide + 0.1, 1.0, h + 0.9), yaw_deg)
    return base


def radio_rack(comp, center, normal, up):
    base = util.make_transform(center, normal, up)
    lbox(comp, "int_paint", base, 0, 0, 0, (1.15, 1.65, 0.48), color=0.9)
    crt(comp, base @ V((-0.28, 0.36, 0.28)), normal, up,
        w=0.36, h=0.26, depth=0.18, screen_w=0.22, screen_h=0.15)
    rack(comp, base @ V((0.34, 0.0, 0.03)), normal, up,
         w=0.34, h=1.4, d=0.30, units=7)
    # HF radio face + tuning dial
    gauge(comp, base @ V((-0.30, 0.02, 0.28)), normal, up, r=0.10, needle_deg=200)
    for k in range(5):
        lcyl(comp, "int_black", base, -0.48 + k * 0.09, -0.22, 0.32,
             0.022, 0.025, 8, axis=(0, 0, 1))
    # crypto box with padlock
    lbox(comp, "int_black", base, 0.25, -0.55, 0.30, (0.30, 0.20, 0.22), bevel=0.01)
    lbox(comp, "int_brass", base, 0.25, -0.55, 0.43, (0.07, 0.03, 0.08))
    # clock stopped at 04:12
    clock(comp, base @ V((-0.38, 0.48, 0.55)), normal, up, r=0.11, hh=4, mm=12)
    # weather fax paper curling
    papers(comp, base @ V((0.24, -0.20, 0.30)), normal, up, n=3)
    # antenna coax, disappearing into the cable duct behind the rack
    ltube(comp, "int_black", base,
          [(0.50, 0.55, 0.70), (0.55, 0.55, 0.10), (0.44, 0.4, -0.22)], 0.012, 5)
    rot_collider(comp, "radio_rack", center, (1.3, 1.8, 1.8), 0)


def clock(comp, center, normal, up, r=0.12, hh=4, mm=12):
    base = util.make_transform(center, normal, up)
    lcyl(comp, "int_brass", base, 0, 0, 0, r * 1.12, 0.04, 20)
    lcyl(comp, "int_paper", base, 0, 0, 0.023, r * 0.94, 0.01, 24)
    ltorus(comp, "int_brass", base, 0, 0, 0.03, r, r * 0.07, maj=20, minor=4)
    for k in range(12):
        a = k * 30.0
        lbox(comp, "int_black", base, 0, 0, 0.032,
             (r * 0.045, r * 0.12, 0.003), rz=a)
    # hands
    lbox(comp, "int_black", base, 0, 0, 0.036, (r * 0.06, r * 0.48, 0.003),
         rz=hh * 30 + mm * 0.5)
    lbox(comp, "int_black", base, 0, 0, 0.038, (r * 0.045, r * 0.76, 0.003),
         rz=mm * 6)
    lcyl(comp, "int_brass", base, 0, 0, 0.04, r * 0.09, 0.01, 8)


# ---------------------------------------------------------------------------
# Portholes and hatches
# ---------------------------------------------------------------------------
def porthole(comp, y, z, side=1, r=config.PORT_R):
    rr = util.hull_radius(y)
    hw = math.sqrt(max(rr * rr - z * z, 0.01))
    x = side * (hw - 0.035)
    # inward hull normal, tilted with the shell
    normal = V((-x / rr, 0, -z / rr)).normalized()
    center = V((x, y, z))
    base = util.make_transform(center, normal)
    # backing dark disc against the hull
    lcyl(comp, "int_black", base, 0, 0, -0.035, r * 1.0, 0.02, 24, color=0.8)
    lcyl(comp, "int_glass", base, 0, 0, -0.012, r * 0.94, 0.035, 28, color=0.9)
    # heavy brass ring + bolts
    ltorus(comp, "int_brass", base, 0, 0, 0.020, r * 1.02, r * 0.13, maj=28, minor=7)
    lcyl(comp, "int_steel", base, 0, 0, 0.0, r * 1.28, 0.06, 28, color=0.8)
    lcyl(comp, "int_black", base, 0, 0, 0.026, r * 0.99, 0.004, 24, color=0.7)
    for k in range(8):
        a = TAU * k / 8 + 0.2
        lcyl(comp, "int_brass", base, math.cos(a) * r * 1.16,
             math.sin(a) * r * 1.16, 0.026, r * 0.06, 0.018, 6)
    # dog lever
    lbox(comp, "int_brass", base, 0, -r * 1.02, 0.055, (0.10, 0.035, 0.02), rz=18)
    lbox(comp, "int_steel", base, 0, -r * 1.12, 0.075, (0.025, 0.15, 0.025))
    # inner shelf / drip rail
    lbox(comp, "int_brass", base, 0, 0, r * 0.55, (r * 2.2, 0.03, 0.02))
    return center


def escape_hatch(comp, center, z_floor, r=0.34, wheel_r=0.24):
    # coaming ring
    util.cyl(comp, "int_steel", (center[0], center[1], z_floor + 0.06),
             r + 0.075, 0.12, axis=(0, 0, 1), seg=24, color=0.72)
    util.cyl(comp, "int_steel", (center[0], center[1], z_floor + 0.13),
             r, 0.03, axis=(0, 0, 1), seg=24, color=0.7)
    # hatch plate
    util.cyl(comp, "int_steel", (center[0], center[1], z_floor + 0.15),
             r - 0.01, 0.03, axis=(0, 0, 1), seg=24, color=0.8)
    # dogs
    for k in range(6):
        a = TAU * k / 6
        util.box(comp, "int_brass",
                 (center[0] + math.cos(a) * (r + 0.05),
                  center[1] + math.sin(a) * (r + 0.05), z_floor + 0.17),
                 (0.06, 0.10, 0.03), rot=(0, 0, math.degrees(a)))
    # yellow handwheel on a short spindle
    util.cyl(comp, "int_steel", (center[0], center[1], z_floor + 0.22),
             0.035, 0.12, axis=(0, 0, 1), seg=10, color=0.7)
    handwheel(comp, (center[0], center[1], z_floor + 0.30),
              (0, 0, 1), r=wheel_r, mat="int_emissive", spokes=3)
    # yellow paint ring
    util.cyl(comp, "int_emissive", (center[0], center[1], z_floor + 0.035),
             r + 0.15, 0.012, axis=(0, 0, 1), seg=24, color=0.7)


def escape_trunk(comp, center, z0, z1, r=0.34):
    # trunk collar and ladder; built as an open cage so the rungs read
    util.cyl(comp, "int_paint", (center[0], center[1], z0 + 0.08),
             r + 0.02, 0.16, axis=(0, 0, 1), seg=24, color=0.9)
    for k in range(4):
        a = TAU * k / 4 + 0.3
        px = center[0] + math.cos(a) * r * 0.82
        py = center[1] + math.sin(a) * r * 0.82
        util.cyl_pts(comp, "int_steel", (px, py, z0), (px, py, z1),
                     0.020, 6, color=0.68)
    for i in range(7):
        z = z0 + 0.25 + i * (z1 - z0 - 0.35) / 7
        util.cyl_pts(comp, "int_steel",
                     (center[0] - r * 0.80, center[1], z),
                     (center[0] + r * 0.80, center[1], z), 0.018, 6, color=0.65)
    util.cyl(comp, "int_steel", (center[0], center[1], z1 + 0.02),
             r + 0.08, 0.07, axis=(0, 0, 1), seg=24, color=0.7)
    util.cyl(comp, "int_black", (center[0], center[1], z1 + 0.06),
             r, 0.02, axis=(0, 0, 1), seg=24, color=0.5)
    handwheel(comp, (center[0], center[1], z1 + 0.12), (0, 0, 1),
              r=0.20, mat="int_emissive")


# ---------------------------------------------------------------------------
# Galley / living
# ---------------------------------------------------------------------------
def counter(comp, center, size=(1.8, 0.62, 0.9), yaw_deg=0.0,
            top_mat="int_steel", doors=2):
    """Floor-standing counter: size=(width, depth, height), front faces local +Y."""
    base = floor_base(center, yaw_deg)
    w, d, h = size
    lbox(comp, "int_laminate", base, 0, 0, h * 0.5, (w, d, h), color=0.95)
    lbox(comp, top_mat, base, 0, 0, h + 0.02, (w + 0.04, d + 0.03, 0.04), color=0.9)
    ltube(comp, "int_brass", base,
          [(-w * 0.5, -d * 0.5, h + 0.06),
           (w * 0.5, -d * 0.5, h + 0.06),
           (w * 0.5, d * 0.5, h + 0.06),
           (-w * 0.5, d * 0.5, h + 0.06),
           (-w * 0.5, -d * 0.5, h + 0.06)], 0.008, 6)
    for i in range(doors):
        x = -w * 0.5 + w * (i + 0.5) / doors
        lbox(comp, "int_wall", base, x, d * 0.5 + 0.008, h * 0.42,
             (w / doors - 0.04, 0.012, h * 0.62), color=0.98)
        lbox(comp, "int_black", base, x, d * 0.5 + 0.017, h * 0.62,
             (0.12, 0.006, 0.025))
    lbox(comp, "int_steel", base, 0, d * 0.5 + 0.005, 0.08,
         (w - 0.06, 0.02, 0.14), color=0.6)


def stove(comp, center, yaw_deg=0.0):
    base = floor_base(center, yaw_deg)
    h = 0.90
    lbox(comp, "int_steel", base, 0, 0, h * 0.5, (0.64, 0.58, h), color=0.8)
    lbox(comp, "int_black", base, 0, 0.01, h + 0.01, (0.58, 0.52, 0.03), color=0.8)
    for i in range(3):
        x = (i - 1) * 0.19
        ltorus(comp, "int_black", base, x, 0.01, h + 0.03, 0.075, 0.010, maj=14, minor=4)
        for k in range(3):
            a = 60 * k
            lbox(comp, "int_steel", base, x, 0.01, h + 0.04,
                 (0.13, 0.012, 0.012), rz=a)
    # back splash and fiddle rail
    lbox(comp, "int_steel", base, 0, -0.28, h + 0.16, (0.64, 0.03, 0.30), color=0.75)
    ltube(comp, "int_brass", base, [(-0.30, 0.25, h + 0.09), (0.30, 0.25, h + 0.09)],
          0.008, 6)
    for i in range(3):
        lcyl(comp, "int_black", base, -0.22 + i * 0.22, 0.30, h * 0.72,
             0.025, 0.035, 8, axis=(0, 1, 0))
    # oven door
    lbox(comp, "int_black", base, 0, 0.295, 0.36, (0.50, 0.012, 0.40), color=0.85)
    lbox(comp, "int_brass", base, 0, 0.305, 0.58, (0.34, 0.02, 0.025))


def sink(comp, center, yaw_deg=0.0, h=0.90):
    base = floor_base(center, yaw_deg)
    lbox(comp, "int_steel", base, 0, 0, h, (0.64, 0.46, 0.05), color=0.85)
    lbox(comp, "int_black", base, 0, 0, h + 0.015, (0.46, 0.30, 0.02), color=0.7)
    lcyl(comp, "int_brass", base, 0, -0.20, h + 0.10, 0.018, 0.18, 8)
    lbox(comp, "int_brass", base, 0, -0.13, h + 0.19, (0.025, 0.14, 0.025))
    lcyl(comp, "int_brass", base, 0, 0.0, h + 0.11, 0.018, 0.02, 8)
    # under-sink cabinet
    lbox(comp, "int_laminate", base, 0, 0, h * 0.5 - 0.02, (0.58, 0.42, h - 0.10),
         color=0.95)


def fridge(comp, center, yaw_deg=0.0, w=0.62, d=0.58, h=1.25):
    base = floor_base(center, yaw_deg)
    lbox(comp, "int_steel", base, 0, 0, h * 0.5, (w, d, h), color=0.8)
    lbox(comp, "int_steel", base, 0, d * 0.5 + 0.006, h * 0.55,
         (w - 0.05, 0.02, h * 0.80), color=0.88)
    lbox(comp, "int_black", base, 0, d * 0.5 + 0.018, h * 0.30,
         (w - 0.10, 0.004, 0.012))
    lcyl(comp, "int_brass", base, w * 0.32, d * 0.5 + 0.04, h * 0.55,
         0.018, 0.15, 8, axis=(0, 0, 1))
    lbox(comp, "int_paper", base, 0.08, d * 0.5 + 0.012, h * 0.82,
         (0.16, 0.004, 0.10), color=0.9)
    # ice on the gasket
    for i in range(4):
        util.sphere(comp, "int_wall", base @ V((-0.22 + i * 0.15, d * 0.5 + 0.01,
                                                h * 0.15)), 0.015, 6, 3,
                    scale=(1.0, 0.6, 1.2))


def washer(comp, center, yaw_deg=0.0, w=0.62, d=0.64, h=0.86):
    base = floor_base(center, yaw_deg)
    lbox(comp, "int_wall", base, 0, 0, h * 0.5, (w, d, h), color=0.98)
    lcyl(comp, "int_glass", base, 0, d * 0.5 + 0.012, h * 0.48,
         0.20, 0.02, 20, axis=(0, 1, 0), color=0.8)
    ltorus(comp, "int_steel", base, 0, d * 0.5 + 0.018, h * 0.48, 0.21, 0.018,
           axis=(0, 1, 0), maj=20, minor=5, color=0.8)
    lbox(comp, "int_black", base, 0, d * 0.5 + 0.012, h * 0.86,
         (0.40, 0.02, 0.08))
    for k in range(3):
        lcyl(comp, "int_brass", base, -0.22 + k * 0.08, d * 0.5 + 0.02,
             h * 0.72, 0.014, 0.02, 8, axis=(0, 1, 0))
    lbox(comp, "int_black", base, 0, 0, 0.04, (0.56, d - 0.1, 0.06))


def drying_rack(comp, center, yaw_deg=0.0, w=1.05, d=0.42, h=1.85):
    base = floor_base(center, yaw_deg)
    for x in (-w * 0.5, w * 0.5):
        for y in (-d * 0.5, d * 0.5):
            lbox(comp, "int_steel", base, x, y, h * 0.5,
                 (0.03, 0.03, h), color=0.7)
    for k in range(3):
        z = 0.30 + k * 0.52
        lbox(comp, "int_steel", base, 0, 0, z, (w, d, 0.02), color=0.7)
        # hanging uniform / towels
        for j in range(2 if k < 2 else 1):
            xx = -0.25 + j * 0.5
            lbox(comp, "int_wall", base, xx, 0, z - 0.26,
                 (0.28, d - 0.05, 0.36), color=0.96)
            lbox(comp, "int_black", base, xx, 0, z - 0.48,
                 (0.18, d - 0.17, 0.08), color=0.9)
    lbox(comp, "int_steel", base, 0, 0, h + 0.01, (w, d, 0.02), color=0.7)


def toilet(comp, center, yaw_deg=0.0):
    base = floor_base(center, yaw_deg)
    lbox(comp, "int_wall", base, 0, 0, 0.26, (0.40, 0.52, 0.42),
         bevel=0.04, segments=2, color=1.0)
    lcyl(comp, "int_wall", base, 0, 0.02, 0.49, 0.19, 0.07, 16, color=1.0)
    lbox(comp, "int_black", base, 0, -0.22, 0.55, (0.34, 0.06, 0.035), color=0.9)
    lbox(comp, "int_wall", base, 0, -0.28, 0.72, (0.38, 0.16, 0.38),
         bevel=0.02, color=1.0)
    lbox(comp, "int_steel", base, 0, -0.365, 0.84, (0.30, 0.012, 0.04), color=0.8)
    for k in range(2):
        lbox(comp, "int_black", base, 0.18, 0.02, 0.34 + k * 0.07,
             (0.06, 0.03, 0.025))


def sink_small(comp, center, normal=(0, -1, 0), up=(0, 0, 1)):
    base = util.make_transform(center, normal, up)
    lbox(comp, "int_wall", base, 0, 0, 0, (0.48, 0.20, 0.28),
         bevel=0.02, color=1.0)
    lbox(comp, "int_black", base, 0, 0, 0.155, (0.34, 0.14, 0.02), color=0.8)
    lcyl(comp, "int_brass", base, 0, -0.11, 0.16, 0.014, 0.13, 8,
         axis=(0, 0, 1))
    lbox(comp, "int_brass", base, 0, -0.07, 0.26, (0.022, 0.08, 0.022))


def mirror(comp, center, normal, up, w=0.50, h=0.65):
    base = util.make_transform(center, normal, up)
    lbox(comp, "int_glass", base, 0, 0, 0, (w, h, 0.012), color=0.9)
    for sx in (-w * 0.5, w * 0.5):
        lbox(comp, "int_brass", base, sx, 0, 0.008, (0.02, h, 0.012))
    for sy in (-h * 0.5, h * 0.5):
        lbox(comp, "int_brass", base, 0, sy, 0.008, (w, 0.02, 0.012))


# ---------------------------------------------------------------------------
# Machinery props
# ---------------------------------------------------------------------------
def battery_cell(comp, center, size=(0.22, 0.28, 0.52)):
    base = Matrix.Translation(V(center))
    lbox(comp, "int_black", base, 0, 0, 0, size, bevel=0.01, segments=1, color=0.9)
    lbox(comp, "int_black", base, 0, 0, size[2] * 0.5 + 0.02,
         (size[0] * 0.75, size[1] * 0.75, 0.05), color=0.8)
    for k in range(2):
        lcyl(comp, "int_brass", base, (k - 0.5) * size[0] * 0.42, 0,
             size[2] * 0.5 + 0.055, 0.022, 0.035, 6)
    lbox(comp, "int_paper", base, 0, size[1] * 0.5 + 0.002, 0.06,
         (size[0] * 0.55, 0.002, 0.10), color=0.8)


def battery_tray(comp, x, y, cols=3, rows=4, z=-3.82):
    # cells on a wooden/lead tray, beneath a floor grate
    for i in range(cols):
        for j in range(rows):
            battery_cell(comp, (x + (i - (cols - 1) / 2) * 0.24,
                                y + (j - (rows - 1) / 2) * 0.31, z))
    base = Matrix.Translation(V((x, y, z - 0.30)))
    lbox(comp, "int_steel", base, 0, 0, 0,
         (cols * 0.24 + 0.08, rows * 0.31 + 0.08, 0.05), color=0.6)


def grate(comp, center, size, axis="y", bar=0.028, gap=0.085, mat="int_steel"):
    """Slatted floor grate, top at center z."""
    x, y, z = center
    sx, sy, sz = size
    base = Matrix.Translation(V((x, y, z)))
    if axis == "y":
        n = max(2, int(sx / (bar + gap)))
        for i in range(n):
            xx = -sx * 0.5 + (i + 0.5) * sx / n
            lbox(comp, mat, base, xx, 0, 0, (sx / n * 0.42, sy, 0.035), color=0.72)
        # cross bars
        for yy in (-sy * 0.45, 0.0, sy * 0.45):
            lbox(comp, mat, base, 0, yy, -0.02, (sx, 0.05, 0.03), color=0.6)
    else:
        n = max(2, int(sy / (bar + gap)))
        for j in range(n):
            yy = -sy * 0.5 + (j + 0.5) * sy / n
            lbox(comp, mat, base, 0, yy, 0, (sx, sy / n * 0.42, 0.035), color=0.72)
        for xx in (-sx * 0.45, 0.0, sx * 0.45):
            lbox(comp, mat, base, xx, 0, -0.02, (0.05, sy, 0.03), color=0.6)


def electric_motor(comp, center, side=1, length=1.9, r=0.54):
    base = Matrix.Translation(V(center))
    # bed plate
    lbox(comp, "int_paint", base, 0, 0, -r - 0.16, (1.15, length + 0.5, 0.3), color=0.85)
    # stator body
    lcyl(comp, "int_paint", base, 0, 0, 0, r, length, 24, axis=(0, 1, 0), color=0.92)
    for k in range(5):
        yy = -length * 0.4 + k * length * 0.2
        ltorus(comp, "int_steel", base, 0, yy, 0, r + 0.01, 0.025,
               axis=(0, 1, 0), maj=24, minor=5, color=0.7)
    # end bells
    lcyl(comp, "int_steel", base, 0, length * 0.5 + 0.10, 0, r * 0.72, 0.22,
         20, axis=(0, 1, 0), color=0.75)
    lcyl(comp, "int_steel", base, 0, -length * 0.5 - 0.10, 0, r * 0.72, 0.22,
         20, axis=(0, 1, 0), color=0.75)
    # shaft
    lcyl(comp, "int_steel", base, 0, length * 0.5 + 0.30, 0, 0.09, 0.6,
         12, axis=(0, 1, 0), color=0.9)
    # terminal box
    lbox(comp, "int_black", base, 0, 0, r + 0.06, (0.34, 0.38, 0.18), bevel=0.01)
    # cooling ducts
    lcyl(comp, "int_steel", base, side * (r + 0.10), 0, 0, 0.14, length * 0.85,
         10, axis=(0, 1, 0), color=0.7)
    # vermilion flanges at the shaft coupling
    for yy in (length * 0.5 + 0.62, length * 0.5 + 0.76):
        lcyl(comp, "int_red", base, 0, yy, 0, 0.16, 0.04, 14, axis=(0, 1, 0))
    # lifting eyes
    for yy in (-0.4, 0.4):
        ltorus(comp, "int_steel", base, 0, yy, r + 0.2, 0.055, 0.014,
               axis=(1, 0, 0), maj=12, minor=4, color=0.7)
    # gauges and grease points
    for k in range(3):
        gauge(comp, base @ V((r * 0.78, -0.4 + k * 0.3, r + 0.18)),
              (0, 0, 1), (0, 1, 0), r=0.035)
    return base


def hydraulic_pack(comp, center, yaw_deg=0.0):
    base = floor_base(center, yaw_deg)
    lbox(comp, "int_paint", base, 0, 0, 0.36, (0.85, 0.60, 0.72), color=0.9)
    lcyl(comp, "int_steel", base, 0, -0.02, 0.52, 0.20, 0.40, 16,
         axis=(1, 0, 0), color=0.8)
    lcyl(comp, "int_black", base, 0, -0.02, 0.52, 0.06, 0.52, 8,
         axis=(1, 0, 0))
    # reservoir on top
    lcyl(comp, "int_paint", base, 0.05, 0, 0.86, 0.18, 0.52, 14,
         axis=(0, 1, 0), color=0.85)
    # valves on the front manifold
    for k in range(3):
        valve(comp, base @ V((-0.28 + k * 0.28, 0.34, 0.70)), (0, 1, 0),
              r=0.04, wheel_r=0.075)
    # hoses
    ltube(comp, "int_black", base,
          [(-0.35, 0.32, 0.55), (-0.35, 0.42, 0.2), (-0.2, 0.36, 0.04)], 0.024, 6)
    gauge(comp, base @ V((0.30, 0.315, 0.62)), (0, 1, 0), (0, 0, 1), r=0.06)
    rot_collider(comp, "hydraulic_pack",
                 (center[0], center[1], center[2] + 0.55), (0.95, 1.0, 1.1), yaw_deg)


def accumulator_bottle(comp, center, axis=(0, 1, 0), length=1.15, r=0.14):
    base = util.make_transform(center, axis)
    lcyl(comp, "int_paint", base, 0, 0, 0, r, length, 16, r2=r, color=0.92)
    util.sphere(comp, "int_paint", base @ V((0, 0, length * 0.5)), r, 14, 6,
                scale=(1, 1, 0.6), color=0.92)
    util.sphere(comp, "int_paint", base @ V((0, 0, -length * 0.5)), r, 14, 6,
                scale=(1, 1, 0.6), color=0.92)
    lcyl(comp, "int_brass", base, 0, 0, length * 0.5 + 0.02, r * 0.25, 0.10, 8)
    valve(comp, base @ V((0, 0, length * 0.5 + 0.10)), axis, r=0.035,
          wheel_r=0.07, wheel="int_red")
    for k in range(3):
        lcyl(comp, "int_steel", base, 0, 0, -length * 0.35 + k * 0.2,
             r * 1.10, 0.04, 16, color=0.7)


def air_compressor(comp, center, yaw_deg=0.0):
    base = floor_base(center, yaw_deg)
    lbox(comp, "int_steel", base, 0, 0, 0.12, (0.95, 0.62, 0.24), color=0.7)
    lcyl(comp, "int_paint", base, -0.20, 0, 0.52, 0.26, 0.58, 16,
         axis=(1, 0, 0), color=0.9)
    lcyl(comp, "int_paint", base, 0.26, 0, 0.47, 0.15, 0.74, 12,
         axis=(1, 0, 0), color=0.85)
    for k in range(4):
        lcyl(comp, "int_steel", base, 0.26, 0, 0.36 + k * 0.07, 0.12, 0.04,
             12, axis=(1, 0, 0), color=0.7)
    gauge(comp, base @ V((-0.18, 0.315, 0.55)), (0, 1, 0), (0, 0, 1), r=0.05)
    lcyl(comp, "int_black", base, -0.20, 0, 0.86, 0.13, 0.40, 12,
         axis=(1, 0, 0))
    valve(comp, base @ V((0.26, 0.34, 0.30)), (0, 1, 0), r=0.04, wheel_r=0.07)
    rot_collider(comp, "compressor",
                 (center[0], center[1], center[2] + 0.5), (1.2, 0.9, 1.2), yaw_deg)


def lathe(comp, center, yaw_deg=0.0, length=1.7):
    base = floor_base(center, yaw_deg)
    axis_z = 0.88
    # pedestal / chip pan
    lbox(comp, "int_paint", base, 0, 0, 0.14, (0.72, length, 0.28), color=0.88)
    lbox(comp, "int_black", base, 0, 0, 0.30, (0.54, length - 0.08, 0.04), color=0.7)
    # bed
    lbox(comp, "int_steel", base, 0, 0, 0.78, (0.34, length - 0.1, 0.16), color=0.75)
    for k in range(10):
        yy = -length * 0.4 + k * length * 0.08
        lbox(comp, "int_steel", base, 0, yy, 0.86, (0.36, 0.03, 0.03), color=0.65)
    # headstock
    lbox(comp, "int_paint", base, 0, length * 0.42, 1.02, (0.50, 0.42, 0.48), color=0.9)
    lcyl(comp, "int_steel", base, 0, length * 0.42, axis_z, 0.10, 0.32, 16,
         axis=(0, 1, 0), color=0.8)
    # chuck
    lcyl(comp, "int_steel", base, 0, length * 0.22, axis_z, 0.16, 0.10, 16,
         axis=(0, 1, 0), color=0.85)
    for k in range(3):
        a = 120 * k
        lbox(comp, "int_black", base, 0, length * 0.22, axis_z,
             (0.30, 0.04, 0.04), rz=a)
    # tailstock
    lbox(comp, "int_paint", base, 0, -length * 0.40, 0.98, (0.30, 0.26, 0.28), color=0.85)
    lcyl(comp, "int_steel", base, 0, -length * 0.28, axis_z, 0.035, 0.20, 10,
         axis=(0, 1, 0), color=0.8)
    # carriage + cross slide
    lbox(comp, "int_steel", base, 0, 0.02, 0.92, (0.46, 0.26, 0.10), color=0.7)
    lbox(comp, "int_black", base, 0.05, 0.02, 1.00, (0.16, 0.16, 0.16), color=0.8)
    for k in range(2):
        handwheel(comp, base @ V((0.25, 0.02 + (k - 0.5) * 0.13, 0.92)),
                  (1, 0, 0), r=0.07, mat="int_black", spokes=3)
    # splash guard at the back of the bed
    lbox(comp, "int_steel", base, -0.34, 0, 1.18, (0.04, length - 0.1, 0.36),
         color=0.7)
    # swarf and oil can
    lbox(comp, "int_black", base, 0.10, -0.20, 1.02, (0.10, 0.50, 0.02), color=0.8)
    lcyl(comp, "int_brass", base, -0.35, -0.55, 0.31, 0.05, 0.16, 8)
    rot_collider(comp, "lathe",
                 (center[0], center[1], center[2] + 0.8), (1.0, length + 0.2, 1.6),
                 yaw_deg)


def drill_press(comp, center, yaw_deg=0.0):
    base = floor_base(center, yaw_deg)
    lbox(comp, "int_steel", base, 0, 0, 0.06, (0.55, 0.75, 0.12), color=0.7)
    lcyl(comp, "int_paint", base, 0, -0.02, 0.92, 0.055, 1.72, 12, color=0.9)
    lbox(comp, "int_paint", base, 0, 0.05, 1.42, (0.24, 0.50, 0.22), color=0.85)
    lcyl(comp, "int_steel", base, 0, 0.25, 1.26, 0.035, 0.35, 10, axis=(0, 0, 1))
    lcyl(comp, "int_black", base, 0, 0.25, 1.08, 0.07, 0.12, 10, axis=(0, 0, 1))
    lbox(comp, "int_steel", base, 0, 0.18, 0.84, (0.32, 0.32, 0.04), color=0.75)
    for k in range(3):
        lbox(comp, "int_black", base, 0.0, -0.12, 0.28 + k * 0.05,
             (0.26, 0.20, 0.02))
    handwheel(comp, base @ V((0.24, 0.05, 1.42)), (1, 0, 0), r=0.09,
              mat="int_black", spokes=3)
    # vise on the base
    lbox(comp, "int_steel", base, -0.20, -0.55, 0.20, (0.22, 0.26, 0.14), color=0.7)
    lbox(comp, "int_steel", base, -0.27, -0.55, 0.32, (0.09, 0.28, 0.10), color=0.8)
    lbox(comp, "int_brass", base, -0.18, -0.55, 0.30, (0.03, 0.22, 0.08))
    lcyl(comp, "int_steel", base, -0.20, -0.83, 0.26, 0.03, 0.35, 8,
         axis=(0, 1, 0))
    handwheel(comp, base @ V((-0.20, -1.00, 0.26)), (0, 1, 0), r=0.08,
              mat="int_black", spokes=2)
    rot_collider(comp, "drill_press",
                 (center[0], center[1], center[2] + 0.9), (0.8, 0.9, 1.8), yaw_deg)


def vice(comp, base, normal=(0, 0, 1), up=(0, 1, 0)):
    # base is a transform; vice jaws open along local Y
    lbox(comp, "int_steel", base, 0, 0, 0.10, (0.22, 0.26, 0.14), color=0.7)
    lbox(comp, "int_steel", base, -0.07, 0, 0.22, (0.09, 0.28, 0.10), color=0.8)
    lbox(comp, "int_brass", base, 0.02, 0, 0.20, (0.03, 0.22, 0.08))
    lcyl(comp, "int_steel", base, 0, -0.28, 0.16, 0.03, 0.35, 8, axis=(0, 1, 0))
    handwheel(comp, base @ V((0, -0.45, 0.16)), (0, 1, 0), r=0.08,
              mat="int_black", spokes=2)


def workbench(comp, center, yaw_deg=0.0, length=1.8, top=0.92, pegboard=False):
    """Workbench length along local X, depth along local Y, back at local -Y."""
    base = floor_base(center, yaw_deg)
    lbox(comp, "int_teak", base, 0, 0, top, (length, 0.65, 0.06), bevel=0.01)
    for xx in (-length * 0.5 + 0.08, length * 0.5 - 0.08):
        for yy in (-0.24, 0.24):
            lbox(comp, "int_steel", base, xx, yy, top * 0.5,
                 (0.055, 0.055, top), color=0.65)
    lbox(comp, "int_steel", base, 0, 0, 0.18, (length - 0.2, 0.55, 0.04),
         color=0.6)
    # drawers under the right end
    for k in range(2):
        lbox(comp, "int_paint", base, length * 0.28, 0.28, 0.52 - k * 0.25,
             (0.40, 0.05, 0.24), color=0.9)
        lbox(comp, "int_brass", base, length * 0.28, 0.31, 0.52 - k * 0.25,
             (0.10, 0.01, 0.02))
    if pegboard:
        lbox(comp, "int_laminate", base, 0, -0.32, top + 0.52,
             (length, 0.03, 0.86), color=0.9)
        # tool silhouettes on the backboard
        for k in range(6):
            xx = -length * 0.4 + k * length * 0.16
            lbox(comp, "int_steel", base, xx, -0.30, top + 0.62,
                 (0.035, 0.02, 0.25), color=0.7)
            lbox(comp, "int_black", base, xx, -0.30, top + 0.40,
                 (0.035, 0.02, 0.12))
    # bench lamp
    lcyl(comp, "int_steel", base, 0.1, -0.15, top + 0.35, 0.018, 0.70, 8,
         color=0.7)
    lcyl(comp, "int_steel", base, 0.1, -0.15, top + 0.72, 0.08, 0.10, 10,
         r2=0.03, color=0.7)
    lcyl(comp, "int_emissive", base, 0.1, -0.15, top + 0.67, 0.065, 0.03, 10)
    rot_collider(comp, "workbench",
                 (center[0], center[1], center[2] + 0.8),
                 (length + 0.1, 0.8, 1.7), yaw_deg)


# ---------------------------------------------------------------------------
# Torpedo room
# ---------------------------------------------------------------------------
def torpedo_tube(comp, center, length=4.9, r=0.30, axis=(0, 1, 0)):
    base = util.make_transform(center, axis)
    # tube body
    lcyl(comp, "int_steel", base, 0, 0, 0, r, length, 20, color=0.75)
    # muzzle ring
    for zz in (length * 0.5, length * 0.5 - 0.28):
        lcyl(comp, "int_brass", base, 0, 0, zz, r * 1.14, 0.06, 20)
        ltorus(comp, "int_steel", base, 0, 0, zz, r * 0.92, 0.035, maj=20, minor=5,
               color=0.7)
    # breech
    lcyl(comp, "int_steel", base, 0, 0, -length * 0.5 - 0.10, r * 1.15, 0.22, 20,
         color=0.7)
    lcyl(comp, "int_paint", base, 0, 0, -length * 0.5 + 0.30, r * 1.05, 0.08, 20,
         color=0.9)
    # frame ribs
    for zz in (length * 0.5 - 0.6, 0.0, -length * 0.5 + 0.6):
        ltorus(comp, "int_steel", base, 0, 0, zz, r * 1.06, 0.025,
               maj=20, minor=4, color=0.65)
    # upper guide rail and trunnions
    lbox(comp, "int_steel", base, 0, r + 0.07, 0.4, (0.10, length * 0.5, 0.05),
         color=0.7)
    # breech handle
    handwheel(comp, base @ V((0, -length * 0.5 - 0.25, 0)), (0, 1, 0),
              r=0.20, mat="int_brass", spokes=4)
    # warning placard
    lbox(comp, "int_paper", base, 0, 0, 0, (0.20, 0.16, 0.004), rz=0)
    return base


def torpedo(comp, center, axis=(0, 1, 0), length=2.6, r=0.26):
    base = util.make_transform(center, axis)
    lcyl(comp, "int_black", base, 0, 0, 0, r, length * 0.72, 18, color=0.92)
    lcyl(comp, "int_black", base, 0, 0, length * 0.36, r * 0.72, length * 0.28,
         18, r2=r * 0.12, color=0.92)
    # nose
    util.sphere(comp, "int_black", base @ V((0, 0, length * 0.5)), r * 0.20, 12, 5,
                scale=(1, 1, 1.8), color=0.9)
    # tail fins
    for k in range(4):
        a = 90 * k
        lbox(comp, "int_steel", base, 0, 0, -length * 0.40,
             (r * 1.6, 0.02, 0.34), rz=a, color=0.75)
    # yellow band + drill stencil plate
    lcyl(comp, "int_emissive", base, 0, 0, length * 0.30, r * 1.02, 0.08, 18,
         color=0.55)
    lcyl(comp, "int_emissive", base, 0, 0, -length * 0.18, r * 1.02, 0.05, 18,
         color=0.55)
    # prop
    for k in range(4):
        a = 45 + 90 * k
        lbox(comp, "int_brass", base, 0, 0, -length * 0.48,
             (0.16, 0.015, 0.10), rz=a)
    # skids / bands
    for zz in (-0.2, 0.25):
        ltorus(comp, "int_steel", base, 0, 0, zz, r * 1.02, 0.015,
               maj=16, minor=4, color=0.65)


def cradle(comp, center, width=0.62):
    base = Matrix.Translation(V(center))
    for sx in (-width * 0.5, width * 0.5):
        for yy in (-0.20, 0.20):
            lbox(comp, "int_steel", base, sx, yy, 0.16, (0.05, 0.05, 0.32),
                 color=0.7)
    # curved saddle (approximated with three angled plates)
    for k in range(3):
        a = -30 + 30 * k
        m = base @ Matrix.Translation(V((0, 0, 0.31))) @ \
            Matrix.Rotation(a * D2R, 4, "Y")
        v, f, s = util.p_box(0.58, 0.14, 0.03)
        util.emit(comp, "int_steel", v, f, s, m, 0.7)
    lbox(comp, "int_black", base, 0, 0, 0.31, (0.62, 0.16, 0.02), color=0.8)
    lbox(comp, "int_steel", base, 0, 0, 0.02, (0.7, 0.5, 0.03), color=0.6)


def chain_hoist(comp, center, drop=1.0):
    base = Matrix.Translation(V(center))
    # trolley on the loading beam
    lbox(comp, "int_steel", base, 0, 0, 0.06, (0.22, 0.30, 0.10), color=0.7)
    for k in range(4):
        lcyl(comp, "int_steel", base, 0, -0.1 + k * 0.06, 0.14, 0.045, 0.05, 8,
             axis=(1, 0, 0), color=0.6)
    # chain and hook
    lcyl(comp, "int_black", base, 0, 0, -drop * 0.5, 0.012, drop, 5)
    lbox(comp, "int_steel", base, 0, 0, -drop - 0.02, (0.08, 0.16, 0.03), color=0.7)
    util.cyl(comp, "int_steel", (center[0], center[1], center[2] - drop - 0.14),
             0.018, 0.20, axis=(0, 1, 0), seg=5, color=0.7)
    util.torus(comp, "int_steel", (center[0], center[1], center[2] - drop - 0.25),
               0.035, 0.012, axis=(1, 0, 0), maj=10, minor=4, color=0.7)


# ---------------------------------------------------------------------------
# Misc detail
# ---------------------------------------------------------------------------
def radio_set(comp, center, normal, up):
    base = util.make_transform(center, normal, up)
    lbox(comp, "int_black", base, 0, 0, 0, (0.45, 0.25, 0.20), bevel=0.01, color=0.9)
    lbox(comp, "int_glass", base, 0, 0.03, 0.11, (0.26, 0.11, 0.01), color=0.9)
    for k in range(4):
        lcyl(comp, "int_brass", base, -0.16 + k * 0.11, -0.02, 0.12,
             0.022, 0.02, 8, axis=(0, 0, 1))
    lbox(comp, "int_steel", base, 0, -0.06, 0.19, (0.02, 0.18, 0.20), color=0.7)
    for k in range(5):
        lbox(comp, "int_steel", base, 0, -0.06, 0.22 + k * 0.03,
             (0.02, 0.14, 0.008), color=0.6)


def sextant_box(comp, center, normal=(0, 0, 1), up=(0, -1, 0)):
    base = util.make_transform(center, normal, up)
    lbox(comp, "int_teak", base, 0, 0, 0, (0.34, 0.28, 0.12),
         bevel=0.02, segments=2)
    lbox(comp, "int_brass", base, 0, 0.0, 0.065, (0.35, 0.02, 0.015))
    lbox(comp, "int_black", base, 0, 0.0, 0.075, (0.05, 0.10, 0.01))


def binoculars(comp, center, normal=(0, 0, 1), up=(0, -1, 0)):
    base = util.make_transform(center, normal, up)
    for sx in (-0.045, 0.045):
        lcyl(comp, "int_black", base, sx, 0, 0.05, 0.035, 0.16, 10, axis=(0, 0, 1))
        lcyl(comp, "int_glass", base, sx, 0, 0.135, 0.025, 0.012, 10, axis=(0, 0, 1))
    lbox(comp, "int_black", base, 0, 0, 0.05, (0.06, 0.05, 0.05))


def dividers(comp, center, normal=(0, 0, 1), up=(0, -1, 0)):
    base = util.make_transform(center, normal, up)
    for a in (-20, 20):
        lbox(comp, "int_brass", base, 0, 0, 0.02, (0.008, 0.18, 0.006), rz=a)
    lcyl(comp, "int_brass", base, 0, 0.09, 0.025, 0.015, 0.01, 8)


def parallel_rule(comp, center, normal=(0, 0, 1), up=(0, -1, 0)):
    base = util.make_transform(center, normal, up)
    lbox(comp, "int_teak", base, 0, 0.03, 0.005, (0.50, 0.06, 0.012))
    lbox(comp, "int_teak", base, 0, -0.03, 0.005, (0.50, 0.06, 0.012))
    for sx in (-0.20, 0.20):
        lcyl(comp, "int_brass", base, sx, 0, 0.014, 0.008, 0.035, 6)


def tool_roll(comp, center):
    base = Matrix.Translation(V(center))
    lcyl(comp, "int_leather", base, 0, 0, 0.02, 0.05, 0.36, 10, axis=(1, 0, 0),
         color=0.85)
    for k in range(3):
        lcyl(comp, "int_steel", base, 0.06 + k * 0.02, 0, 0.03, 0.015, 0.24, 6,
             axis=(1, 0, 0), color=0.8)


def coffee_tin(comp, center):
    base = Matrix.Translation(V(center))
    lcyl(comp, "int_red", base, 0, 0, 0.08, 0.09, 0.16, 14)
    lcyl(comp, "int_brass", base, 0, 0, 0.17, 0.095, 0.02, 14)
    lbox(comp, "int_paper", base, 0, 0.091, 0.08, (0.10, 0.002, 0.08))


def sextant(comp, center, normal=(0, 0, 1), up=(0, -1, 0)):
    base = util.make_transform(center, normal, up)
    # simple brass arc + frame
    ltorus(comp, "int_brass", base, 0, 0, 0.02, 0.13, 0.012, maj=18, minor=4,
           color=0.9)
    lbox(comp, "int_brass", base, 0, 0.12, 0.02, (0.02, 0.26, 0.012))
    lbox(comp, "int_black", base, 0.03, 0.06, 0.03, (0.08, 0.10, 0.02))
    lcyl(comp, "int_glass", base, 0.05, 0.10, 0.04, 0.025, 0.01, 10, axis=(0, 0, 1))


def logbook(comp, center, normal=(0, 0, 1), up=(0, -1, 0)):
    base = util.make_transform(center, normal, up)
    lbox(comp, "int_leather", base, 0, 0, 0.015, (0.24, 0.31, 0.03),
         bevel=0.005)
    lbox(comp, "int_paper", base, 0.0, 0.0, 0.033, (0.21, 0.28, 0.018))
    lbox(comp, "int_paper", base, 0, 0, 0.043, (0.21, 0.28, 0.004), rz=2)
    # pen
    lbox(comp, "int_blue" if False else "int_black", base, 0.12, -0.06, 0.048,
         (0.012, 0.18, 0.008), rz=12)


def framed_photo(comp, center, normal, up, w=0.16, h=0.20):
    base = util.make_transform(center, normal, up)
    lbox(comp, "int_brass", base, 0, 0, 0, (w + 0.03, h + 0.03, 0.012))
    lbox(comp, "int_paper", base, 0, 0, 0.008, (w, h, 0.004), color=0.95)
    lbox(comp, "int_black", base, 0, 0.035, 0.011, (w * 0.7, h * 0.25, 0.002),
         color=0.6)


def mug_row(comp, center, count=4, along="x", spacing=0.13):
    for i in range(count):
        dx = (i - (count - 1) / 2) * spacing if along == "x" else 0
        dy = (i - (count - 1) / 2) * spacing if along == "y" else 0
        mug(comp, (center[0] + dx, center[1] + dy, center[2]), scale=0.85)


def toolbox(comp, center, normal=(0, 0, 1), up=(0, -1, 0)):
    base = util.make_transform(center, normal, up)
    lbox(comp, "int_red", base, 0, 0, 0.10, (0.42, 0.22, 0.20),
         bevel=0.015, segments=1)
    lbox(comp, "int_steel", base, 0, 0, 0.21, (0.44, 0.24, 0.02), color=0.7)
    lbox(comp, "int_black", base, 0, 0, 0.27, (0.16, 0.03, 0.025))


def key_ring(comp, center, normal, up):
    base = util.make_transform(center, normal, up)
    lcyl(comp, "int_brass", base, 0, 0, 0, 0.03, 0.01, 12)
    for k in range(4):
        lbox(comp, "int_steel", base, 0, -0.05, 0, (0.012, 0.09, 0.006), rz=20 * k)
