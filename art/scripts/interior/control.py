"""Control room: helm, dive station, periscope well, chart table, radio,
lower sonar shack, server room, CIC and battery maintenance aisle."""
from __future__ import annotations

import math

from mathutils import Vector

from . import util, config, props

V = Vector
D2R = math.pi / 180.0
TAU = math.pi * 2.0

F = config.UPPER_Z
L = config.LOWER_Z
CEIL = config.CEIL_UPPER
CEIL_LOW = config.CEIL_LOWER


def _wall_x(y, z, side, inset=0.045):
    return side * (util.half_width(y, z) - inset)


def _bolts(comp, center, normal, up, radius, count, mat="int_brass", r=0.011):
    b = util.make_transform(center, normal, up)
    for k in range(count):
        a = TAU * k / count
        x = math.cos(a) * radius
        y = math.sin(a) * radius
        props.lcyl(comp, mat, b, x, y, 0.0, r, 0.012, 6)


def _gauge_row(comp, x0, x1, n, y, z, r=0.062, needles=None):
    for i in range(n):
        x = x0 + (x1 - x0) * (i / max(1, n - 1))
        nd = needles[i] if needles and i < len(needles) else 30 + 37 * i
        props.gauge(comp, (x, y, z), (0, 1, 0), (0, 0, 1), r=r, needle_deg=nd)


def _console_shell(comp, cx, cy, w, d, h, yaw=0.0, mat="int_paint"):
    base = props.floor_base((cx, cy, F), yaw)
    props.lbox(comp, "int_black", base, 0, 0, 0.035, (w, d, 0.07), color=0.55)
    props.lbox(comp, mat, base, 0, 0, h * 0.5, (w, d, h),
              bevel=0.015, segments=2, color=0.9)
    props.lbox(comp, "int_steel", base, 0, 0, h + 0.005, (w + 0.04, d + 0.03, 0.025),
              color=0.68)
    props.lbox(comp, "int_black", base, 0, d * 0.5 + 0.004, 0.11,
              (w - 0.10, 0.008, 0.15), color=0.5)
    # panel seams and kick vents
    for i in range(1, 3):
        x = -w * 0.5 + w * i / 3
        props.lbox(comp, "int_black", base, x, d * 0.5 + 0.005, h * 0.50,
                  (0.007, 0.004, h * 0.72), color=0.45)
    for k in range(4):
        props.lbox(comp, "int_black", base, -w * 0.5 + 0.20, d * 0.5 + 0.005,
                  0.055 + k * 0.022, (0.24, 0.004, 0.008))
    props.rot_collider(comp, "console_" + mat, (cx, cy, F + h * 0.5),
                       (w + 0.06, d + 0.26, h + 0.6), yaw)
    return base


# ---------------------------------------------------------------------------
# Helm station
# ---------------------------------------------------------------------------
def build_helm(comp):
    cx, cy = -2.55, -18.34
    _console_shell(comp, cx, cy, 2.45, 0.64, 1.00)
    # raised instrument binnacle
    bb = props.floor_base((cx, cy - 0.16, F), 0)
    props.lbox(comp, "int_paint", bb, 0, 0, 1.30, (2.20, 0.24, 0.60),
              bevel=0.012, segments=2, color=0.88)
    props.lbox(comp, "int_black", bb, 0, 0.126, 1.30, (2.10, 0.012, 0.52), color=0.7)
    # brass instrument panel screws
    for k in range(8):
        props.lcyl(comp, "int_brass", bb, -1.0 + k * 0.286, 0.138, 1.06,
                  0.008, 0.012, 6)
        props.lcyl(comp, "int_brass", bb, -1.0 + k * 0.286, 0.138, 1.56,
                  0.008, 0.012, 6)
    # ship's wheel
    wheel_c = (cx - 0.30, cy + 0.27, F + 1.02)
    props.handwheel(comp, wheel_c, (0, 1, 0), r=0.26, mat="int_brass", spokes=6,
                    stem_len=0.16)
    # wheel axle housing to the console
    util.cyl_pts(comp, "int_steel", (cx - 0.30, cy + 0.18, F + 1.02),
                 (cx - 0.30, cy + 0.02, F + 1.02), 0.055, 12, color=0.7)
    # rudder angle indicator (top centre)
    props.gauge(comp, (cx - 0.30, cy - 0.030, F + 1.56), (0, 1, 0), (0, 0, 1),
                r=0.105, needle_deg=22, mat_face="int_paper")
    util.label(comp, "RUDDER", (cx - 0.30, cy - 0.015, F + 1.44), 0.052,
               (0, 1, 0), (0, 0, 1), mat="int_black")
    # gauge row
    _gauge_row(comp, cx - 0.98, cx + 0.62, 4, cy - 0.033, F + 1.32, r=0.070,
               needles=[24, 132, 300, 78])
    util.label(comp, "GYRO", (cx - 0.98, cy - 0.020, F + 1.225), 0.043,
               (0, 1, 0), (0, 0, 1))
    util.label(comp, "DEPTH", (cx - 0.445, cy - 0.020, F + 1.225), 0.043,
               (0, 1, 0), (0, 0, 1))
    util.label(comp, "SPEED", (cx + 0.09, cy - 0.020, F + 1.225), 0.043,
               (0, 1, 0), (0, 0, 1))
    util.label(comp, "PLANES", (cx + 0.62, cy - 0.020, F + 1.225), 0.043,
               (0, 1, 0), (0, 0, 1))
    # inclinometer: curved spirit level
    inc = (cx + 0.92, cy - 0.035, F + 1.38)
    props.panel_surface(comp, inc, (0.30, 0.26, 0.035), (0, 1, 0), (0, 0, 1),
                        mat="int_black", color=0.8)
    for k in range(9):
        a = -40 + 10 * k
        px = inc[0] + math.sin(a * D2R) * 0.105
        pz = inc[2] + math.cos(a * D2R) * 0.105 - 0.105
        util.sphere(comp, "int_glass", (px, inc[1] + 0.02, pz + 0.02), 0.008, 6, 3)
    util.sphere(comp, "int_red", (inc[0] + 0.012, inc[1] + 0.024,
                                  inc[2] - 0.085), 0.017, 8, 5)
    util.label(comp, "INCLINOMETER", (inc[0], inc[1] + 0.02, inc[2] - 0.005),
               0.032, (0, 1, 0), (0, 0, 1), mat="int_paper")
    # engine order telegraph (chrome pedestal, twin faces)
    eot_x = cx + 0.80
    util.cyl(comp, "int_brass", (eot_x, cy + 0.02, F + 1.18), 0.055, 0.34,
             axis=(0, 0, 1), seg=14)
    util.cyl(comp, "int_black", (eot_x, cy + 0.02, F + 1.30), 0.10, 0.14,
             axis=(0, 0, 1), seg=16)
    for sy in (-1, 1):
        yface = cy + 0.02 + sy * 0.075
        util.cyl(comp, "int_brass", (eot_x, yface, F + 1.40), 0.145, 0.05,
                 axis=(0, sy, 0), seg=22)
        util.cyl(comp, "int_paper", (eot_x, yface + sy * 0.028, F + 1.40),
                 0.123, 0.008, axis=(0, sy, 0), seg=24)
        util.cyl(comp, "int_glass", (eot_x, yface + sy * 0.036, F + 1.40),
                 0.118, 0.006, axis=(0, sy, 0), seg=24, color=0.85)
        # order needle and engraved arc
        for k in range(7):
            a = -60 + 20 * k
            px = eot_x + math.sin(a * D2R) * 0.095
            pz = F + 1.40 + math.cos(a * D2R) * 0.095
            util.box(comp, "int_black", (px, yface + sy * 0.033, pz),
                     (0.012, 0.002, 0.018), rot=(0, 0, -a))
        util.box(comp, "int_red", (eot_x, yface + sy * 0.038, F + 1.40),
                 (0.012, 0.003, 0.11), rot=(0, -28 * sy, 0))
    util.label(comp, "E.O.T.", (eot_x, cy + 0.155, F + 1.27), 0.033,
               (0, 1, 0), (0, 0, 1), mat="int_brass")
    # throttle lever with detent quadrant on the console top
    tx = cx + 0.48
    util.box(comp, "int_black", (tx, cy + 0.14, F + 1.01), (0.26, 0.24, 0.03),
             color=0.8)
    util.box(comp, "int_steel", (tx + 0.03, cy + 0.14, F + 1.14),
             (0.032, 0.032, 0.28), rot=(0, 18, 0), color=0.75)
    util.sphere(comp, "int_brass", (tx + 0.075, cy + 0.14, F + 1.28), 0.045, 10, 6)
    for k in range(5):
        util.box(comp, "int_steel", (tx - 0.08 + k * 0.04, cy + 0.245,
                                     F + 1.035), (0.012, 0.012, 0.026))
    util.label(comp, "THROTTLE", (tx, cy + 0.245, F + 0.965), 0.033,
               (0, 1, 0), (0, 0, 1), mat="int_paper")
    # small attitude CRT on the console front
    props.crt(comp, (cx + 1.10, cy + 0.335, F + 0.56), (0, 1, 0), (0, 0, 1),
              w=0.30, h=0.24, depth=0.16, screen_w=0.22, screen_h=0.16)
    # guarded ballast toggles on the console front, port end
    for k in range(3):
        props.toggle(comp, (cx - 0.96 + k * 0.11, cy + 0.335, F + 0.58),
                     (0, 1, 0), (0, 0, 1), guard=True, angle=24 if k == 1 else -20)
    util.label(comp, "FLOOD  BLOW  TRIM", (cx - 0.85, cy + 0.345, F + 0.50),
               0.028, (0, 1, 0), (0, 0, 1), mat="int_paper")
    # worn footrest
    util.box(comp, "int_steel", (cx - 0.30, cy + 0.66, F + 0.08),
             (1.10, 0.16, 0.05), color=0.55)
    for sx in (-1, 1):
        util.cyl_pts(comp, "int_steel",
                     (cx - 0.30 + sx * 0.46, cy + 0.66, F + 0.01),
                     (cx - 0.30 + sx * 0.46, cy + 0.66, F + 0.08), 0.018, 6,
                     color=0.6)
    # helm seat + co-pilot seat
    props.seat(comp, (cx - 0.40, cy + 1.48, F), (0, -1, 0), leather=True,
               high_back=True, collider=True, name="helm_seat")
    props.seat(comp, (cx + 1.02, cy + 1.48, F), (0, -1, 0), leather=True,
               collider=True, name="copilot_seat")
    props.sign_plate(comp, (cx - 0.40, -19.73, F + 1.90), (0, 1, 0),
                     (0, 0, 1), "HELM", w=0.22, h=0.06, size=0.036)
    # alarm panel on the port wall by the helm
    ay = cy + 0.75
    ax = _wall_x(ay, F + 0.9, -1, 0.035)
    props.panel_surface(comp, (ax, ay, F + 1.10), (0.62, 0.44, 0.035),
                        (1, 0, 0), (0, 0, 1), mat="int_black", color=0.6)
    for i in range(4):
        for j in range(3):
            lx = -0.22 + j * 0.22
            lz = -0.14 + i * 0.095
            props.lamp(comp, (ax + 0.028, ay + lx, F + 1.10 + lz), (1, 0, 0),
                       (0, 0, 1), r=0.016,
                       mat="int_red" if (i + j) % 3 == 0 else "int_emissive")
    util.label(comp, "ALARM", (ax + 0.030, ay, F + 1.35), 0.052, (1, 0, 0),
               (0, 0, 1), mat="int_paper")
    # handrail on the port wall between helm and chart table
    ys = [-17.4, -16.8, -16.2]
    for yy in ys:
        util.cyl_pts(comp, "int_brass",
                     (_wall_x(yy, F + 0.85, -1, 0.03), yy, F + 0.85),
                     (_wall_x(yy, F + 0.85, -1, 0.10), yy, F + 0.85),
                     0.018, 6)
    util.cyl_pts(comp, "int_brass",
                 (_wall_x(-17.4, F + 0.85, -1, 0.10), -17.4, F + 0.85),
                 (_wall_x(-16.2, F + 0.85, -1, 0.10), -16.2, F + 0.85),
                 0.022, 8)


# ---------------------------------------------------------------------------
# Dive station
# ---------------------------------------------------------------------------
def build_dive(comp):
    cx, cy = 2.60, -18.34
    _console_shell(comp, cx, cy, 2.30, 0.64, 1.00)
    bb = props.floor_base((cx, cy - 0.16, F), 0)
    props.lbox(comp, "int_paint", bb, 0, 0, 1.28, (2.05, 0.24, 0.56),
              bevel=0.012, segments=2, color=0.88)
    props.lbox(comp, "int_black", bb, 0, 0.126, 1.28, (1.96, 0.012, 0.48), color=0.7)
    # yoke: bar + grips on a yoke shaft
    yx = cx - 0.10
    util.cyl_pts(comp, "int_steel", (yx, cy + 0.32, F + 1.06),
                 (yx, cy + 0.02, F + 1.06), 0.055, 12, color=0.72)
    util.box(comp, "int_steel", (yx, cy + 0.32, F + 1.06), (0.72, 0.06, 0.06),
             color=0.7)
    for sx in (-1, 1):
        util.cyl_pts(comp, "int_black", (yx + sx * 0.33, cy + 0.32, F + 1.06),
                     (yx + sx * 0.33, cy + 0.32, F + 1.30), 0.028, 10)
        util.sphere(comp, "int_black", (yx + sx * 0.33, cy + 0.32, F + 1.33),
                    0.042, 10, 6)
    util.torus(comp, "int_brass", (yx, cy + 0.32, F + 1.06), 0.09, 0.014,
               axis=(0, 1, 0), maj=18, minor=5)
    util.label(comp, "PLANES", (yx, cy + 0.255, F + 0.98), 0.042,
               (0, 1, 0), (0, 0, 1), mat="int_paper")
    # main gauge cluster
    _gauge_row(comp, cx - 0.86, cx + 0.84, 5, cy - 0.033, F + 1.34, r=0.062,
               needles=[20, 64, 110, 210, 330])
    # depth transducer readouts on the console front
    for k in range(2):
        props.gauge(comp, (cx - 0.30 + k * 0.52, cy + 0.335, F + 0.58),
                    (0, 1, 0), (0, 0, 1), r=0.075, needle_deg=90 + 80 * k)
        util.label(comp, "DEPTH", (cx - 0.30 + k * 0.52, cy + 0.345, F + 0.48),
                   0.032, (0, 1, 0), (0, 0, 1), mat="int_paper")
    # compressed-air manifold: four brass valves on a black panel
    am = (cx - 0.90, cy - 0.032, F + 1.24)
    props.panel_surface(comp, am, (0.36, 0.40, 0.04), (0, 1, 0), (0, 0, 1),
                        mat="int_black", color=0.6)
    for k in range(4):
        props.valve(comp, (am[0], am[1] + 0.035, F + 1.06 + k * 0.09),
                    (0, 1, 0), r=0.026, wheel_r=0.055, wheel="int_red")
    util.label(comp, "AIR", (am[0], am[1] + 0.045, F + 1.43), 0.036,
               (0, 1, 0), (0, 0, 1), mat="int_paper")
    # emergency blow: red mushroom under a flip guard
    eb = (cx + 0.92, cy + 0.10, F + 1.06)
    util.box(comp, "int_black", (eb[0], eb[1], eb[2] - 0.04),
             (0.18, 0.18, 0.04), color=0.6)
    util.cyl(comp, "int_red", (eb[0], eb[1] + 0.02, eb[2] + 0.03), 0.055, 0.05,
             axis=(0, 1, 0), seg=14)
    util.sphere(comp, "int_red", (eb[0], eb[1] + 0.055, eb[2] + 0.03), 0.058, 12,
                6, scale=(1, 0.5, 1))
    util.box(comp, "int_glass", (eb[0], eb[1] + 0.075, eb[2] + 0.10),
             (0.16, 0.012, 0.14), rot=(24, 0, 0), color=0.8)
    util.box(comp, "int_steel", (eb[0], eb[1] + 0.055, eb[2] + 0.17),
             (0.18, 0.03, 0.02), color=0.65)
    util.label(comp, "EMERGENCY BLOW", (eb[0], eb[1] + 0.09, eb[2] - 0.09), 0.026,
               (0, 1, 0), (0, 0, 1), mat="int_paper")
    # ballast board on the starboard wall
    by = cy + 0.65
    bx = _wall_x(by, F + 0.75, 1, 0.035)
    props.panel_surface(comp, (bx, by, F + 0.90), (0.56, 1.05, 0.045),
                        (-1, 0, 0), (0, 0, 1), mat="int_black", color=0.6)
    for k in range(3):
        tx = -0.17 + k * 0.17
        util.cyl(comp, "int_glass", (bx - 0.03, by + tx, F + 0.96),
                 0.030, 0.66, axis=(0, 0, 1), seg=12, color=0.85)
        util.cyl(comp, "int_red", (bx - 0.03, by + tx, F + 0.72),
                 0.023, 0.30, axis=(0, 0, 1), seg=12)
        util.cyl(comp, "int_brass", (bx - 0.03, by + tx, F + 1.30),
                 0.040, 0.05, axis=(0, 0, 1), seg=12)
        util.cyl(comp, "int_brass", (bx - 0.03, by + tx, F + 0.61),
                 0.040, 0.04, axis=(0, 0, 1), seg=12)
        util.label(comp, ["FWD", "MID", "AFT"][k], (bx - 0.055, by + tx, F + 0.52),
                   0.026, (-1, 0, 0), (0, 0, 1), mat="int_paper")
    util.label(comp, "BALLAST", (bx - 0.06, by, F + 1.50), 0.052, (-1, 0, 0),
               (0, 0, 1), mat="int_paper")
    # dive seat
    props.seat(comp, (cx - 0.05, cy + 1.48, F), (0, -1, 0), leather=True,
               collider=True, name="dive_seat")
    props.sign_plate(comp, (cx - 0.05, -19.73, F + 1.90), (0, 1, 0),
                     (0, 0, 1), "DIVE", w=0.22, h=0.06, size=0.036)
    # bubble inclinometer above the yoke
    util.cyl(comp, "int_glass", (yx, cy + 0.015, F + 1.48), 0.09, 0.05,
             axis=(0, 1, 0), seg=18, color=0.85)
    util.sphere(comp, "int_emissive", (yx, cy + 0.035, F + 1.48), 0.018, 8, 5)
    util.label(comp, "BUBBLE", (yx, cy + 0.02, F + 1.38), 0.026, (0, 1, 0),
               (0, 0, 1), mat="int_paper")


# ---------------------------------------------------------------------------
# Periscope well
# ---------------------------------------------------------------------------
def build_periscope(comp):
    px, py = 0.0, -13.85
    # well curb and deck ring
    util.cyl(comp, "int_steel", (px, py, F + 0.025), 0.98, 0.05,
             axis=(0, 0, 1), seg=32, color=0.66)
    for r, h in ((0.90, 0.035), (0.72, 0.028)):
        util.torus(comp, "int_brass", (px, py, F + 0.06), r, 0.016,
                   axis=(0, 0, 1), maj=36, minor=5)
    for k in range(12):
        a = TAU * k / 12
        util.cyl(comp, "int_steel",
                 (px + math.cos(a) * 0.86, py + math.sin(a) * 0.86, F + 0.065),
                 0.012, 0.018, axis=(0, 0, 1), seg=6, color=0.7)
    # rubber mat around the well
    util.cyl(comp, "int_black", (px, py, F + 0.008), 1.06, 0.012,
             axis=(0, 0, 1), seg=32, color=0.7)
    # attack periscope
    ax = px - 0.30
    util.cyl(comp, "int_steel", (ax, py, (F + CEIL) * 0.5), 0.075,
             CEIL - F, axis=(0, 0, 1), seg=18, color=0.78)
    util.cyl(comp, "int_brass", (ax, py, F + 0.55), 0.10, 0.06,
             axis=(0, 0, 1), seg=18)
    util.cyl(comp, "int_steel", (ax, py, F + 1.35), 0.155, 0.10,
             axis=(0, 0, 1), seg=20, color=0.68)
    # eyepiece head
    hz = F + 1.62
    util.box(comp, "int_black", (ax, py + 0.06, hz), (0.26, 0.22, 0.30),
             bevel=0.03, segments=2, color=0.7)
    util.cyl(comp, "int_steel", (ax, py + 0.19, hz), 0.060, 0.16,
             axis=(0, 1, 0), seg=16, color=0.8)
    util.torus(comp, "int_black", (ax, py + 0.28, hz), 0.058, 0.016,
               axis=(0, 1, 0), maj=16, minor=5)
    util.cyl(comp, "int_glass", (ax, py + 0.272, hz), 0.043, 0.006,
             axis=(0, 1, 0), seg=16, color=0.8)
    for sx in (-1, 1):
        util.cyl_pts(comp, "int_brass", (ax + sx * 0.13, py + 0.10, hz - 0.12),
                     (ax + sx * 0.21, py - 0.04, hz - 0.20), 0.017, 8)
        util.sphere(comp, "int_black", (ax + sx * 0.21, py - 0.04, hz - 0.20),
                    0.028, 8, 5)
    # azimuth ring and training gear
    util.cyl(comp, "int_brass", (ax, py, F + 0.30), 0.19, 0.035,
             axis=(0, 0, 1), seg=22)
    util.torus(comp, "int_black", (ax, py, F + 0.31), 0.17, 0.012,
               axis=(0, 0, 1), maj=22, minor=4)
    # observation periscope
    ox = px + 0.42
    util.cyl(comp, "int_paint", (ox, py, (F + CEIL) * 0.5), 0.125,
             CEIL - F, axis=(0, 0, 1), seg=22, color=0.9)
    util.cyl(comp, "int_steel", (ox, py, F + 1.22), 0.185, 0.34,
             axis=(0, 0, 1), seg=22, color=0.74)
    util.box(comp, "int_black", (ox, py + 0.09, F + 1.56), (0.38, 0.30, 0.34),
             bevel=0.04, segments=2, color=0.65)
    util.cyl(comp, "int_steel", (ox, py + 0.26, F + 1.52), 0.095, 0.22,
             axis=(0, 1, 0), seg=18, color=0.8)
    util.torus(comp, "int_black", (ox, py + 0.39, F + 1.52), 0.09, 0.02,
               axis=(0, 1, 0), maj=18, minor=5)
    util.cyl(comp, "int_glass", (ox, py + 0.382, F + 1.52), 0.070, 0.008,
             axis=(0, 1, 0), seg=18, color=0.85)
    for sx in (-1, 1):
        util.cyl_pts(comp, "int_brass", (ox + sx * 0.17, py + 0.12, F + 1.29),
                     (ox + sx * 0.25, py - 0.02, F + 1.18), 0.020, 8)
        util.sphere(comp, "int_black", (ox + sx * 0.25, py - 0.02, F + 1.18),
                    0.032, 8, 5)
    # hydraulic column and hoses
    hx = px + 0.02
    util.cyl(comp, "int_paint", (hx, py - 0.36, F + 1.12), 0.075, 1.85,
             axis=(0, 0, 1), seg=16, color=0.85)
    for k in range(3):
        util.tube(comp, "int_black",
                  [(hx + 0.16, py - 0.50, F + 0.20 + k * 0.04),
                   (hx + 0.30, py - 0.40, F + 0.55 + k * 0.08),
                   (hx + 0.18, py - 0.18, F + 1.05 + k * 0.06)], 0.016, 6)
    props.valve(comp, (hx, py - 0.52, F + 0.38), (0, 1, 0), r=0.05, wheel_r=0.09)
    # canvas cover folded at the foot of the observation scope
    util.box(comp, "int_wall", (ox + 0.26, py + 0.36, F + 0.16),
             (0.34, 0.42, 0.20), bevel=0.05, segments=2, color=0.94)
    util.box(comp, "int_leather", (ox + 0.26, py + 0.36, F + 0.29),
             (0.30, 0.38, 0.05), bevel=0.02, color=0.7)
    for k in range(2):
        util.cyl_pts(comp, "int_brass",
                     (ox + 0.26 - 0.16, py + 0.20 + k * 0.30, F + 0.27),
                     (ox + 0.26 + 0.16, py + 0.20 + k * 0.30, F + 0.27),
                     0.006, 5)
    # fold-down chart shelf on the attack scope
    util.box(comp, "int_teak", (ax - 0.02, py + 0.44, F + 0.92),
             (0.50, 0.32, 0.035), bevel=0.01)
    util.cyl_pts(comp, "int_steel", (ax - 0.02, py + 0.28, F + 0.90),
                 (ax - 0.02, py + 0.44, F + 0.90), 0.012, 6, color=0.65)
    props.papers(comp, (ax - 0.04, py + 0.44, F + 0.94), (0, 0, 1), (0, 1, 0), n=2)
    props.mug(comp, (ax + 0.17, py + 0.44, F + 0.96), scale=0.8)
    # colliders
    util.add_collider(comp, "periscope_attack", (ax, py, F + 1.30),
                      (0.42, 0.42, 2.60), "fixture")
    util.add_collider(comp, "periscope_obs", (ox, py, F + 1.30),
                      (0.52, 0.52, 2.60), "fixture")
    util.add_collider(comp, "periscope_shelf", (ax - 0.02, py + 0.44, F + 0.96),
                      (0.56, 0.40, 1.10), "fixture")


# ---------------------------------------------------------------------------
# Chart table
# ---------------------------------------------------------------------------
def build_chart_table(comp):
    cx, cy = -0.35, -10.70
    top = F + 0.92
    w, d = 1.42, 2.18
    base = props.floor_base((cx, cy, F), 0)
    # legs and frame
    for sx in (-1, 1):
        for sy in (-1, 1):
            props.lbox(comp, "int_steel", base, sx * (w * 0.5 - 0.10),
                       sy * (d * 0.5 - 0.12), 0.44, (0.06, 0.06, 0.88), color=0.62)
    props.lbox(comp, "int_steel", base, 0, 0, 0.24,
               (w - 0.22, d - 0.26, 0.05), color=0.6)
    props.lbox(comp, "int_steel", base, 0, 0, 0.12,
               (w - 0.50, d - 0.60, 0.04), color=0.55)
    # top with a raised fiddle rail
    props.lbox(comp, "int_teak", base, 0, 0, 0.89, (w, d, 0.07),
               bevel=0.012, segments=2)
    props.ltube(comp, "int_brass", base,
                [(-w * 0.5 - 0.012, -d * 0.5 - 0.012, 0.93),
                 (w * 0.5 + 0.012, -d * 0.5 - 0.012, 0.93),
                 (w * 0.5 + 0.012, d * 0.5 + 0.012, 0.93),
                 (-w * 0.5 - 0.012, d * 0.5 + 0.012, 0.93),
                 (-w * 0.5 - 0.012, -d * 0.5 - 0.012, 0.93)], 0.012, 6)
    # backlit chart surface (frosted glass is represented by the lit panel)
    props.lbox(comp, "int_glass", base, 0, 0, 0.922, (w - 0.10, d - 0.14, 0.008),
               color=0.75)
    props.lbox(comp, "int_emissive", base, 0, 0, 0.932,
               (w - 0.18, d - 0.22, 0.004), color=0.7)
    # chart paper, folded in half
    props.lbox(comp, "int_paper", base, -0.04, 0.08, 0.938, (0.86, 1.36, 0.005),
               rz=2.5, color=0.97)
    props.lbox(comp, "int_paper", base, 0.05, 0.02, 0.941, (0.82, 1.24, 0.004),
               rz=-1.0, color=0.94)
    # chart lines: depth contours, track
    for k in range(6):
        yy = -0.45 + k * 0.17
        props.lbox(comp, "int_black", base, 0.02, yy, 0.945,
                   (0.70 - 0.03 * k, 0.003, 0.0015), rz=2)
    for k in range(4):
        xx = -0.30 + k * 0.18
        props.lbox(comp, "int_black", base, xx, 0.04, 0.945,
                   (0.003, 0.95, 0.0015), rz=2)
    for k in range(3):
        props.lbox(comp, "int_red", base, -0.24 + k * 0.10, -0.20 + k * 0.30,
                   0.947, (0.030, 0.004, 0.0015), rz=24)
    # weighted corners
    for sx in (-1, 1):
        for sy in (-1, 1):
            util.cyl(comp, "int_brass",
                     (cx + sx * (w * 0.5 - 0.08), cy + sy * (d * 0.5 - 0.10),
                      top + 0.025), 0.037, 0.045, axis=(0, 0, 1), seg=12)
    # sextant box, binoculars, dividers, parallel rule, logbook, mug
    props.sextant_box(comp, (cx + 0.44, cy - 0.68, top + 0.012),
                      (0, 0, 1), (0, 1, 0))
    props.binoculars(comp, (cx - 0.42, cy + 0.80, top + 0.006),
                     (0, 0, 1), (0, -1, 0))
    props.dividers(comp, (cx + 0.34, cy + 0.38, top + 0.012),
                   (0, 0, 1), (0, -1, 0))
    props.parallel_rule(comp, (cx - 0.20, cy + 0.22, top + 0.012),
                        (0, 0, 1), (0, -1, 0))
    props.logbook(comp, (cx - 0.40, cy - 0.50, top + 0.012),
                  (0, 0, 1), (0, 1, 0))
    props.mug(comp, (cx + 0.52, cy + 0.06, top + 0.04), scale=0.9)
    # pencils
    for k in range(3):
        util.box(comp, "int_black",
                 (cx - 0.10 + k * 0.035, cy - 0.92, top + 0.012),
                 (0.009, 0.20, 0.009), rot=(0, 0, 8 + k * 6))
    # folding stools, port side
    for sy in (-0.55, 0.55):
        props.chair_simple(comp, (cx - 1.02, cy + sy, F), (1, 0, 0),
                           mat="int_teak")
    # chart lamp on a gooseneck at the forward end
    lx, ly = cx, cy - 1.06
    util.cyl_pts(comp, "int_brass", (lx, ly, top + 0.02),
                 (lx, ly, top + 0.55), 0.016, 8)
    util.cyl_pts(comp, "int_brass", (lx, ly, top + 0.55),
                 (lx + 0.05, ly + 0.42, top + 0.78), 0.014, 8)
    util.cyl(comp, "int_brass", (lx + 0.05, ly + 0.42, top + 0.80), 0.11, 0.10,
             axis=(0, 0, 1), seg=18, r2=0.05)
    util.cyl(comp, "int_emissive", (lx + 0.05, ly + 0.42, top + 0.75), 0.095,
             0.02, axis=(0, 0, 1), seg=18)
    util.label(comp, "CHART", (cx, cy + 0.98, top + 0.012), 0.055,
               (0, 0, 1), (0, -1, 0), mat="int_paper")
    # colliders
    util.add_collider(comp, "chart_table", (cx, cy, F + 0.55),
                      (w + 0.10, d + 0.10, 1.10), "furniture")
    for sy in (-0.55, 0.55):
        util.add_collider(comp, f"chart_stool_{sy}", (cx - 1.02, cy + sy, F + 0.45),
                          (0.52, 0.52, 0.9), "furniture")
    # overhead chart lamp (cage)
    props.cage_lamp(comp, (cx, cy, CEIL), drop=0.32, r=0.16)


# ---------------------------------------------------------------------------
# Captain's chair, radio rack, aft bulkhead panels
# ---------------------------------------------------------------------------
def build_captain(comp):
    cx, cy = 2.02, -8.98
    dais = F + 0.14
    util.box(comp, "int_teak", (cx, cy, F + 0.07), (1.30, 1.30, 0.14),
             bevel=0.02, segments=2)
    util.torus(comp, "int_brass", (cx, cy, F + 0.145), 0.60, 0.014,
               axis=(0, 0, 1), maj=32, minor=4)
    props.seat(comp, (cx, cy, dais), (0, -1, 0), leather=True, high_back=True,
               arms=True, collider=False)
    # armrest repeater
    util.box(comp, "int_black", (cx + 0.36, cy + 0.10, dais + 0.72),
             (0.16, 0.24, 0.06), rot=(0, 0, 0), color=0.7)
    for k in range(3):
        props.lamp(comp, (cx + 0.30 + k * 0.058, cy + 0.20, dais + 0.72),
                   (0, 0, 1), (0, 1, 0), r=0.012,
                   mat="int_emissive" if k == 0 else "int_red")
    # brass footrail
    util.cyl_pts(comp, "int_brass", (cx - 0.48, cy + 0.62, F + 0.16),
                 (cx + 0.48, cy + 0.62, F + 0.16), 0.020, 8)
    for sx in (-1, 1):
        util.cyl_pts(comp, "int_brass", (cx + sx * 0.48, cy + 0.62, F),
                     (cx + sx * 0.48, cy + 0.62, F + 0.16), 0.014, 6)
    util.add_collider(comp, "captain_dais", (cx, cy, F + 0.85),
                      (1.36, 1.36, 1.7), "furniture")


def build_radio(comp):
    # port side, aft of the chart table
    y = -8.80
    x = _wall_x(y, F + 1.05, -1, 0.02)
    props.radio_rack(comp, (x + 0.26, y, F + 0.85), (1, 0, 0), (0, 0, 1))
    # fold-down operator seat and desk
    props.chair_simple(comp, (x + 0.86, y, F), (-1, 0, 0), mat="int_black")
    props.panel_surface(comp, (x + 0.40, y + 0.02, F + 0.76), (0.62, 0.05, 0.42),
                        (1, 0, 0), (0, 0, 1), mat="int_teak")
    util.box(comp, "int_steel", (x + 0.42, y, F + 0.55), (0.52, 0.05, 0.04),
             color=0.6)
    props.papers(comp, (x + 0.62, y, F + 0.79), (0, 0, 1), (0, 1, 0), n=2)
    props.mug(comp, (x + 0.56, y - 0.22, F + 0.81), scale=0.8)
    # curtain rail and folded curtain
    util.cyl_pts(comp, "int_brass", (x + 0.70, y - 0.72, F + 2.02),
                 (x + 0.70, y + 0.72, F + 2.02), 0.014, 8)
    for yy in (y - 0.70, y + 0.70):
        util.cyl_pts(comp, "int_brass", (x + 0.70, yy, F + 2.02),
                     (_wall_x(yy, F + 2.02, -1, 0.02), yy, F + 2.02), 0.010, 5)
    util.box(comp, "int_leather", (x + 0.67, y - 0.57, F + 1.66),
             (0.06, 0.30, 0.66), bevel=0.02, color=0.7)
    for k in range(4):
        util.box(comp, "int_leather", (x + 0.67 + (k % 2) * 0.02,
                                       y - 0.67 + k * 0.05, F + 1.66),
                 (0.03, 0.045, 0.64), color=0.64)
    # HF antenna feed through the deckhead
    util.tube(comp, "int_black",
              [(x + 0.40, y + 0.55, F + 0.45), (x + 0.50, y + 0.60, F + 1.55),
               (x + 0.48, y + 0.60, CEIL)], 0.012, 6)
    util.add_collider(comp, "radio_rack", (x + 0.10, y, F + 0.95),
                      (0.72, 1.45, 1.95), "furniture")
    util.add_collider(comp, "radio_desk", (x + 0.40, y, F + 0.6),
                      (0.55, 0.75, 1.2), "furniture")


def build_aft_panels(comp):
    # annunciator panel starboard of the upper door
    x, w = 1.45, 0.92
    util.box(comp, "int_paint", (x, -7.555, F + 1.02), (w, 0.035, 0.50),
             color=0.9)
    util.box(comp, "int_black", (x, -7.575, F + 1.02), (w - 0.04, 0.012, 0.44),
             color=0.7)
    for i in range(3):
        for j in range(4):
            lx = x - 0.26 + i * 0.26
            lz = F + 0.84 + j * 0.105
            props.lamp(comp, (lx, -7.60, lz), (0, -1, 0), (0, 0, 1), r=0.018,
                       mat="int_emissive" if (i + j) % 4 == 0 else "int_red")
    util.label(comp, "ANNUNCIATOR", (x, -7.585, F + 1.31), 0.045, (0, -1, 0),
               (0, 0, 1), mat="int_paper")
    # sonar repeater
    props.crt(comp, (-3.35, -7.62, F + 1.08), (0, -1, 0), (0, 0, 1),
              w=0.34, h=0.28, depth=0.18, screen_w=0.24, screen_h=0.18)
    util.label(comp, "SONAR REPEATER", (-3.35, -7.585, F + 1.26), 0.034,
               (0, -1, 0), (0, 0, 1), mat="int_paper")
    # clock stopped at 04:12
    props.clock(comp, (-2.62, -7.62, F + 1.54), (0, -1, 0), (0, 0, 1),
                r=0.105, hh=4, mm=12)
    # alarm box
    util.box(comp, "int_red", (-2.10, -7.58, F + 1.00), (0.20, 0.10, 0.26),
             bevel=0.01)
    util.cyl(comp, "int_black", (-2.10, -7.63, F + 1.10), 0.035, 0.03,
             axis=(0, 1, 0), seg=12)
    util.label(comp, "ALARM", (-2.10, -7.645, F + 0.92), 0.030, (0, -1, 0),
               (0, 0, 1), mat="int_paper")
    # fire extinguisher beside the door, clear of the opening
    props.fire_extinguisher(comp, (-0.80, -7.56, F + 0.86), (0, -1, 0),
                            (0, 0, 1))
    props.sign_plate(comp, (-0.80, -7.54, F + 1.46), (0, -1, 0), (0, 0, 1),
                     "FIRE", w=0.18, h=0.05, size=0.030, plate="int_red",
                     ink="int_paper")
    # caution stripe on the deck strip behind the ladder opening
    util.box(comp, "int_emissive", (-1.25, -7.82, F + 0.008), (1.05, 0.07, 0.006),
             color=0.4)
    util.label(comp, "MIND THE HATCH", (-1.25, -7.82, F + 0.012), 0.033,
               (0, 0, 1), (0, -1, 0), mat="int_black")


# ---------------------------------------------------------------------------
# Overhead lights / atmosphere
# ---------------------------------------------------------------------------
def build_upper_lighting(comp):
    for (x, y, drop) in ((-1.5, -16.6, 0.24), (1.5, -12.4, 0.24),
                         (-1.9, -8.5, 0.26)):
        props.cage_lamp(comp, (x, y, CEIL), drop=drop, r=0.15)
    for (x, y) in ((0.6, -15.2), (-0.8, -11.1), (2.4, -10.0)):
        props.dome_light(comp, (x, y, CEIL), (0, 0, -1), r=0.14)
    # red night lights: one on the forward bulkhead and one aft
    props.red_night_light(comp, (1.20, -7.58, F + 1.18), (0, -1, 0))
    rx = _wall_x(-9.6, F + 1.5, -1, 0.02)
    props.red_night_light(comp, (rx, -9.6, F + 1.5), (1, 0, 0))
    # CO2 placard and extinguisher on the forward bulkhead starboard
    util.box(comp, "int_red", (1.55, -19.72, F + 1.20), (0.34, 0.02, 0.24))
    util.label(comp, "CO2", (1.55, -19.705, F + 1.20), 0.075, (0, 1, 0),
               (0, 0, 1), mat="int_paper")
    props.fire_extinguisher(comp, (-3.30, -19.72, F + 0.86), (0, 1, 0),
                            (0, 0, 1))
    # ventilation slots on the aft bulkhead above the door
    props.vent_grille(comp, (0.25, -7.55, F + 1.78), (0, -1, 0), (0, 0, 1),
                      w=0.55, h=0.16)
    # brass handrail along the starboard side aft
    ys = [-12.4, -11.4, -10.4, -9.4]
    for yy in ys:
        util.cyl_pts(comp, "int_brass",
                     (_wall_x(yy, F + 0.90, 1, 0.03), yy, F + 0.90),
                     (_wall_x(yy, F + 0.90, 1, 0.11), yy, F + 0.90), 0.017, 6)
    util.cyl_pts(comp, "int_brass",
                 (_wall_x(-12.4, F + 0.90, 1, 0.11), -12.4, F + 0.90),
                 (_wall_x(-9.4, F + 0.90, 1, 0.11), -9.4, F + 0.90), 0.020, 8)
    # acoustic tiles on the forward bulkhead
    for i in range(4):
        for j in range(2):
            util.box(comp, "int_wall",
                     (-2.6 + i * 0.55, -19.73, F + 0.55 + j * 0.55),
                     (0.48, 0.03, 0.48), color=0.97)
    # deck mat under the helm
    util.box(comp, "int_black", (-2.55, -17.8, F + 0.005), (2.65, 0.70, 0.008),
             color=0.85)


# ---------------------------------------------------------------------------
# Lower control room
# ---------------------------------------------------------------------------
def build_lower_sonar(comp):
    # console on the port side, operator faces outboard
    props.sonar_console(comp, (-2.02, -17.00, L), yaw_deg=-90, wide=1.25)
    # acoustic tile lining around the shack
    ys = [-18.30, -17.20, -16.10, -15.30]
    for yy in ys:
        ax = _wall_x(yy, L + 1.15, -1, 0.02)
        util.box(comp, "int_wall", (ax, yy, L + 1.15), (0.03, 0.98, 1.00),
                 color=0.98)
        for k in range(3):
            util.box(comp, "int_paint",
                     (ax + 0.025, yy - 0.32 + k * 0.32, L + 0.88),
                     (0.006, 0.30, 0.012), color=0.7)
            util.box(comp, "int_paint",
                     (ax + 0.025, yy - 0.32 + k * 0.32, L + 1.42),
                     (0.006, 0.30, 0.012), color=0.7)
    # curtain rail across the aft edge of the shack
    util.cyl_pts(comp, "int_brass", (-2.35, -15.30, L + 2.06),
                 (-1.30, -15.30, L + 2.06), 0.012, 6)
    util.box(comp, "int_leather", (-2.30, -15.30, L + 1.60),
             (0.34, 0.05, 0.86), bevel=0.02, color=0.62)
    for k in range(5):
        util.box(comp, "int_leather", (-2.38 + k * 0.07, -15.30, L + 1.60),
                 (0.04, 0.025, 0.84), color=0.58)
    # log desk beside the console
    util.box(comp, "int_teak", (-2.00, -15.92, L + 0.78), (0.55, 0.90, 0.05),
             bevel=0.01)
    for yy in (-16.30, -15.55):
        util.cyl_pts(comp, "int_steel", (-2.00, yy, L), (-2.00, yy, L + 0.76),
                     0.020, 6, color=0.62)
    props.papers(comp, (-2.00, -15.92, L + 0.81), (0, 0, 1), (0, 1, 0), n=3)
    props.logbook(comp, (-2.17, -15.68, L + 0.82), (0, 0, 1), (0, -1, 0))
    props.mug(comp, (-1.83, -16.20, L + 0.84), scale=0.8)
    # headphones rack on the wall above the desk
    ax = _wall_x(-15.60, L + 1.55, -1, 0.02)
    util.box(comp, "int_steel", (ax, -15.60, L + 1.55), (0.03, 0.50, 0.05),
             color=0.65)
    for k in range(3):
        yy = -15.60 - 0.16 + k * 0.16
        util.cyl_pts(comp, "int_steel", (ax + 0.02, yy, L + 1.53),
                     (ax + 0.14, yy, L + 1.53), 0.010, 6, color=0.6)
        util.torus(comp, "int_black", (ax + 0.14, yy, L + 1.44), 0.065, 0.014,
                   axis=(1, 0, 0), maj=12, minor=4)
    util.label(comp, "SONAR", (ax + 0.03, -16.70, L + 1.90), 0.060,
               (1, 0, 0), (0, 0, 1), mat="int_black")
    # green hooded light
    props.cage_lamp(comp, (-2.10, -16.80, CEIL_LOW), drop=0.22, r=0.11)
    util.cyl(comp, "int_emissive", (-2.07, -16.55, L + 1.75), 0.045, 0.05,
             axis=(0, 0, 1), seg=10)
    # colliders
    util.add_collider(comp, "sonar_desk", (-2.00, -15.92, L + 0.60),
                      (0.60, 0.95, 1.1), "furniture")


def build_server(comp):
    # racks along the starboard wall, within the narrow lower-deck chord
    for k, yy in enumerate((-14.55, -13.85, -13.15, -12.45)):
        x = 2.00
        props.rack(comp, (x, yy, L + 0.98), (-1, 0, 0), (0, 0, 1),
                   w=0.55, h=1.90, d=0.48, units=8,
                   leds=True, glass=(k == 1),
                   label_text=None)
        util.add_collider(comp, f"server_rack_{k}", (x, yy, L + 0.98),
                          (0.60, 0.62, 1.95), "furniture")
        # cable spaghetti up to the deckhead
        for j in range(2):
            util.tube(comp, "int_black",
                      [(x + 0.16 - j * 0.32, yy + 0.08, L + 1.86),
                       (x + 0.10 - j * 0.24, yy + 0.02, CEIL_LOW - 0.16),
                       (x + 0.05, yy - 0.10, CEIL_LOW)], 0.014, 5)
    # cracked glass door, ajar
    hinge = (2.28, -15.02, L + 0.95)
    util.cyl_pts(comp, "int_steel", (hinge[0], hinge[1], L),
                 (hinge[0], hinge[1], L + 1.95), 0.028, 8, color=0.62)
    # a glass door leaf rotated open toward the aisle
    ang = 32 * D2R
    cx = hinge[0] - math.cos(ang) * 0.44
    cy = hinge[1] - math.sin(ang) * 0.44
    util.box(comp, "int_glass", (cx, cy, L + 0.95), (0.02, 0.86, 1.86),
             rot=(0, 0, 32), color=0.8)
    util.box(comp, "int_steel", (cx, cy, L + 1.90), (0.035, 0.90, 0.03),
             rot=(0, 0, 32), color=0.6)
    util.box(comp, "int_steel", (cx, cy, L + 0.02), (0.035, 0.90, 0.03),
             rot=(0, 0, 32), color=0.6)
    # cracked hinge: a bent bracket
    util.box(comp, "int_steel", (hinge[0], hinge[1] - 0.34, L + 1.50),
             (0.06, 0.16, 0.05), rot=(0, 0, 18), color=0.55)
    util.add_collider(comp, "server_door", (cx, cy, L + 0.95),
                      (0.50, 0.90, 1.9), "fixture")
    # cold blue working light
    props.cage_lamp(comp, (1.55, -13.55, CEIL_LOW), drop=0.20, r=0.10,
                    mat_shade="int_steel")
    util.box(comp, "int_emissive", (1.58, -13.55, L + 1.80), (0.06, 0.34, 0.02))


def build_cic(comp):
    # bench under the port deck edge
    props.bench(comp, (-1.95, -11.80, L), length=1.80, face_dir=(1, 0, 0),
                leather=True, name="cic_bench")
    # chart drawer under the bench
    util.box(comp, "int_paint", (-2.03, -11.20, L + 0.30), (0.46, 0.86, 0.24),
             bevel=0.008, color=0.88)
    for k in range(2):
        util.box(comp, "int_brass", (-1.79, -11.40 + k * 0.40, L + 0.30),
                 (0.02, 0.12, 0.02))
    # breaker panel on the port wall, high on the hull
    bx = _wall_x(-10.70, L + 1.42, -1, 0.03)
    props.panel_surface(comp, (bx, -10.70, L + 1.42), (0.62, 0.80, 0.05),
                        (1, 0, 0), (0, 0, 1), mat="int_paint")
    for i in range(3):
        for j in range(4):
            props.toggle(comp, (bx + 0.04, -10.96 + j * 0.17,
                                L + 1.18 + i * 0.20),
                         (1, 0, 0), (0, 0, 1), guard=False,
                         angle=20 if (i + j) % 2 else -20)
    util.label(comp, "CIC BREAKERS", (bx + 0.05, -10.70, L + 1.88), 0.045,
               (1, 0, 0), (0, 0, 1), mat="int_black")
    # safe
    util.box(comp, "int_steel", (-2.00, -9.85, L + 0.31), (0.52, 0.52, 0.62),
             bevel=0.015, segments=2, color=0.7)
    util.cyl(comp, "int_brass", (-1.72, -9.85, L + 0.35), 0.075, 0.03,
             axis=(1, 0, 0), seg=16)
    for k in range(12):
        a = TAU * k / 12
        util.box(comp, "int_black", (-1.705, -9.85 + math.sin(a) * 0.058,
                                     L + 0.35 + math.cos(a) * 0.058),
                 (0.004, 0.006, 0.014), rot=(a * 180 / math.pi, 0, 0))
    util.add_collider(comp, "safe", (-2.00, -9.85, L + 0.31),
                      (0.58, 0.58, 0.65), "furniture")
    util.add_collider(comp, "cic_bench", (-1.95, -11.80, L + 0.55),
                      (0.70, 1.90, 1.0), "furniture")
    # a small shelf over the bench with binders
    util.box(comp, "int_steel", (-2.20, -11.80, L + 1.62), (0.30, 1.70, 0.04),
             color=0.62)
    for k in range(4):
        util.box(comp, "int_red" if k % 2 else "int_black",
                 (-2.20, -12.35 + k * 0.34, L + 1.75),
                 (0.22, 0.28, 0.24), rot=(0, 8, 0))
    # battery maintenance aisle aft
    for side, xx in ((-1, -1.95), (1, 1.95)):
        props.battery_tray(comp, xx, -10.12, cols=3, rows=4, z=L + 0.55)
        util.add_collider(comp, f"control_battery_{side}",
                          (xx, -10.12, L + 0.35), (0.80, 1.06, 0.75),
                          "furniture")
        # yellow-ish safety rail
        for yy in (-11.15, -9.10):
            util.cyl_pts(comp, "int_brass", (side * 1.38, yy, L),
                         (side * 1.38, yy, L + 1.02), 0.020, 6)
        util.cyl_pts(comp, "int_brass", (side * 1.38, -11.15, L + 0.98),
                     (side * 1.38, -9.10, L + 0.98), 0.020, 8)
        util.cyl_pts(comp, "int_brass", (side * 1.38, -11.15, L + 0.55),
                     (side * 1.38, -9.10, L + 0.55), 0.016, 6)
    # watering manifold above the port battery tray
    util.cyl_pts(comp, "int_brass", (-1.95, -11.35, L + 1.62),
                 (-1.95, -9.00, L + 1.62), 0.020, 8)
    for k in range(5):
        util.cyl_pts(comp, "int_brass", (-1.95, -11.15 + k * 0.48, L + 1.62),
                     (-1.95, -11.15 + k * 0.48, L + 1.42), 0.010, 5)
        props.valve(comp, (-1.95, -11.15 + k * 0.48, L + 1.38), (0, 0, 1),
                    r=0.024, wheel_r=0.045)
    util.label(comp, "BATTERY WATERING", (-1.95, -10.2, L + 1.70), 0.040,
               (0, 0, 1), (0, -1, 0), mat="int_paper")
    # warning placards
    for side, xx in ((-1, -2.38), (1, 2.38)):
        util.box(comp, "int_red", (xx, -10.12, L + 1.30), (0.03, 0.30, 0.22))
        util.label(comp, "LEAD-ACID", (xx, -10.12, L + 1.30), 0.032,
                   (side, 0, 0), (0, 0, 1), mat="int_paper")


def build_lower_workbench(comp):
    # small workbench tucked along the forward bulkhead
    props.workbench(comp, (1.35, -18.00, L), yaw_deg=90, length=1.80,
                    top=0.92, pegboard=False)
    # tool chest underneath
    util.box(comp, "int_red", (1.35, -18.55, L + 0.20), (0.34, 0.60, 0.32),
             bevel=0.02)
    # parts bins on the forward bulkhead
    for k in range(3):
        util.box(comp, "int_black", (1.90 - k * 0.22, -19.62, L + 1.52),
                 (0.18, 0.26, 0.18), bevel=0.01)
        util.label(comp, "SPARES", (1.90 - k * 0.22, -19.48, L + 1.52), 0.018,
                   (0, 1, 0), (0, 0, 1), mat="int_paper")
    # drop light
    util.cyl_pts(comp, "int_black", (1.35, -17.95, CEIL_LOW),
                 (1.35, -18.05, L + 1.72), 0.010, 5)
    util.cyl(comp, "int_emissive", (1.35, -18.05, L + 1.66), 0.06, 0.06,
             axis=(0, 0, 1), seg=12)


def build_lower_hydraulics(comp):
    # periscope hydraulic power unit under the well
    props.hydraulic_pack(comp, (0.10, -13.62, L), yaw_deg=90)
    props.accumulator_bottle(comp, (-0.60, -14.45, L + 0.44), (1, 0, 0),
                             length=1.10, r=0.15)
    props.accumulator_bottle(comp, (-0.60, -14.45, L + 1.00), (1, 0, 0),
                             length=1.10, r=0.15)
    # hose run up the deckhead toward the well
    util.tube(comp, "int_black",
              [(0.30, -13.62, L + 1.10), (0.50, -13.90, L + 1.70),
               (0.70, -13.95, CEIL_LOW)], 0.020, 6)
    util.add_collider(comp, "accumulators", (-0.30, -14.45, L + 0.72),
                      (0.80, 1.20, 1.5), "furniture")
    # bilge pump and trim manifold on the forward bulkhead
    util.box(comp, "int_paint", (1.30, -19.60, L + 0.42), (0.55, 0.34, 0.80),
             bevel=0.02, color=0.88)
    for k in range(3):
        props.valve(comp, (1.10 + k * 0.20, -19.38, L + 0.48), (0, 1, 0),
                    r=0.032, wheel_r=0.060)
    util.label(comp, "TRIM", (1.30, -19.36, L + 0.94), 0.045, (0, 1, 0),
               (0, 0, 1), mat="int_paper")


def build_lower_lighting(comp):
    for (x, y) in ((-1.5, -16.8), (-1.4, -12.4), (1.4, -12.9), (0.0, -9.4)):
        props.dome_light(comp, (x, y, CEIL_LOW), (0, 0, -1), r=0.13)
    rx = _wall_x(-9.1, L + 1.60, -1, 0.02)
    props.red_night_light(comp, (rx, -9.1, L + 1.60), (1, 0, 0))
    # cable tray runs already in hull; add junction boxes
    for k, yy in enumerate((-18.6, -15.4, -11.0, -8.6)):
        util.box(comp, "int_steel", (3.55, yy, L + 2.10), (0.16, 0.26, 0.22),
                 bevel=0.01, color=0.7)
        util.label(comp, f"J{k+1}", (3.46, yy, L + 2.10), 0.036, (-1, 0, 0),
                   (0, 0, 1), mat="int_paper")
    # deck mats at the sonar and server stations
    util.box(comp, "int_black", (-1.35, -16.9, L + 0.005), (0.70, 1.45, 0.008),
             color=0.85)
    util.box(comp, "int_black", (1.45, -13.5, L + 0.005), (0.70, 2.60, 0.008),
             color=0.85)


# ---------------------------------------------------------------------------
# Entry
# ---------------------------------------------------------------------------
def build(comp):
    build_helm(comp)
    build_dive(comp)
    build_periscope(comp)
    build_chart_table(comp)
    build_captain(comp)
    build_radio(comp)
    build_aft_panels(comp)
    build_upper_lighting(comp)
    build_lower_sonar(comp)
    build_server(comp)
    build_cic(comp)
    build_lower_workbench(comp)
    build_lower_hydraulics(comp)
    build_lower_lighting(comp)
