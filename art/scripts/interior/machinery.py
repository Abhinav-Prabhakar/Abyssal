"""Machinery & battery: diesel generator, switchboard, workshop, 120-cell bank,
motor room, guarded shaft tunnel and aft auxiliaries."""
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


# ---------------------------------------------------------------------------
# Lower deck: 120-cell battery bank under grates
# ---------------------------------------------------------------------------
def _cell(comp, x, y, z):
    util.box(comp, "int_black", (x, y, z), (0.22, 0.28, 0.50), color=0.88)
    util.box(comp, "int_black", (x, y, z + 0.275), (0.17, 0.23, 0.05),
             color=0.72)
    for sx in (-1, 1):
        util.cyl(comp, "int_brass", (x + sx * 0.062, y, z + 0.306),
                 0.018, 0.026, axis=(0, 0, 1), seg=6)
    util.box(comp, "int_wall", (x - 0.040, y + 0.141, z + 0.075),
             (0.080, 0.004, 0.075), color=0.92)


def build_battery_bank(comp):
    for side in (-1, 1):
        x0 = side * 1.515
        # tray platform, just clear of the inner hull
        util.box(comp, "int_steel", (x0, 9.45, -4.090),
                 (1.06, 3.94, 0.05), color=0.55)
        for i in range(5):
            for j in range(12):
                _cell(comp, x0 + (i - 2) * 0.24, 7.75 + j * 0.31, -3.82)
        # inter-cell lead straps
        for i in range(5):
            cx = x0 + (i - 2) * 0.24
            for j in range(11):
                cy = 7.75 + j * 0.31 + 0.155
                for sx in (-1, 1):
                    util.box(comp, "int_brass",
                             (cx + sx * 0.062, cy, -3.553),
                             (0.038, 0.050, 0.014), color=0.92)
        # floor grates in two liftable panels
        for cy in (8.40, 10.50):
            props.grate(comp, (x0, cy, L - 0.018),
                        (1.25, 2.02, 0.035), axis="x", bar=0.026, gap=0.082)
            for ex in (-0.625, 0.625):
                util.box(comp, "int_steel", (x0 + ex, cy, L - 0.020),
                         (0.05, 2.06, 0.05), color=0.60)
            for ey in (-1.01, 1.01):
                util.box(comp, "int_steel", (x0, cy + ey, L - 0.020),
                         (1.30, 0.05, 0.05), color=0.60)
            for ey in (-0.72, 0.72):
                util.torus(comp, "int_brass", (x0, cy + ey, L + 0.004),
                           0.055, 0.011, axis=(0, 0, 1), maj=12, minor=4)
            for ex in (-0.60, 0.60):
                for ey in (-1.0, 1.0):
                    util.box(comp, "int_brass",
                             (x0 + ex, cy + ey, L - 0.006),
                             (0.05, 0.05, 0.03), color=0.9)
        # yellow kerb and black hazard stripes on both long edges
        for ex in (-0.625, 0.625):
            util.box(comp, "int_brass", (x0 + ex, 9.45, L + 0.022),
                     (0.10, 4.16, 0.045), color=0.9)
            for j in range(10):
                util.box(comp, "int_black",
                         (x0 + ex, 7.57 + j * 0.42, L + 0.046),
                         (0.10, 0.13, 0.006))
        # under-grate strip light, so the cells read through the bars
        util.cyl(comp, "int_emissive", (x0, 9.45, -3.400),
                 0.016, 3.66, axis=(0, 1, 0), seg=6)
        for yy in (7.80, 9.45, 11.10):
            util.box(comp, "int_steel", (x0, yy, -3.392),
                     (0.06, 0.06, 0.05), color=0.6)
        # removable guard posts + rail at each end of the well
        for ey in (7.30, 11.60):
            for ex in (-0.52, 0.52):
                util.cyl_pts(comp, "int_brass", (x0 + ex, ey, L),
                             (x0 + ex, ey, L + 1.02), 0.020, 6)
            util.cyl_pts(comp, "int_brass",
                         (x0 - 0.52, ey, L + 0.99),
                         (x0 + 0.52, ey, L + 0.99), 0.020, 6)
            util.cyl_pts(comp, "int_brass",
                         (x0 - 0.52, ey, L + 0.54),
                         (x0 + 0.52, ey, L + 0.54), 0.016, 6)
            for ex in (-0.52, 0.52):
                util.add_collider(comp, f"batt_post_{side}_{ey:.0f}_{ex:.1f}",
                                  (x0 + ex, ey, L + 0.55),
                                  (0.08, 0.08, 1.05), "fixture")
        props.sign_plate(comp, (x0, 7.30, L + 0.74), (0, -1, 0), (0, 0, 1),
                         "BATTERY WELL - NO SMOKING", w=0.66, h=0.14,
                         size=0.026, plate="int_red", ink="int_wall")
        props.sign_plate(comp, (x0, 11.60, L + 0.74), (0, 1, 0), (0, 0, 1),
                         "LEAD-ACID CELLS 1-120", w=0.62, h=0.13,
                         size=0.026, plate="int_brass", ink="int_black")
    # watering manifold overhead
    for side in (-1, 1):
        x = side * 1.515
        util.cyl_pts(comp, "int_brass", (x, 7.55, -1.42),
                     (x, 11.35, -1.42), 0.022, 8)
        for yy in (7.95, 8.95, 9.95, 10.95):
            util.cyl_pts(comp, "int_brass", (x, yy, -1.42),
                         (x, yy, -1.55), 0.011, 6)
            util.box(comp, "int_brass", (x, yy, -1.57),
                     (0.11, 0.018, 0.018))
            util.box(comp, "int_brass", (x, yy, -1.57),
                     (0.018, 0.018, 0.070))
        for yy in (7.75, 9.45, 11.15):
            util.cyl_pts(comp, "int_steel", (x, yy, CEIL_LOW),
                         (x, yy, -1.42), 0.010, 5, color=0.65)
        props.handwheel(comp, (x, 7.42, -1.42), (0, 1, 0), r=0.075,
                        mat="int_red", spokes=3)
        props.sign_plate(comp, (x - side * 0.14, 9.90, -1.47),
                         (-side, 0, 0), (0, 0, 1),
                         "BATTERY WATERING", w=0.46, h=0.10,
                         size=0.024, plate="int_black", ink="int_wall")
    # hydrometer case and insulated tools on a shelf on the port shell
    util.box(comp, "int_teak", (-3.42, 10.10, L + 1.24),
             (0.30, 0.46, 0.05))
    for k in range(3):
        util.cyl(comp, "int_glass", (-3.44, 10.02 + k * 0.07, L + 1.34),
                 0.020, 0.17, axis=(0, 0, 1), seg=8, color=0.9)
        util.cyl(comp, "int_brass", (-3.44, 10.02 + k * 0.07, L + 1.26),
                 0.024, 0.03, axis=(0, 0, 1), seg=8)
    util.box(comp, "int_red", (-3.42, 10.32, L + 1.30),
             (0.26, 0.07, 0.03), color=0.9)
    util.box(comp, "int_steel", (-3.42, 10.32, L + 1.28),
             (0.10, 0.09, 0.02), color=0.8)
    for yy in (9.92, 10.28):
        util.cyl_pts(comp, "int_steel", (-3.58, yy, L + 1.20),
                     (-3.38, yy, L + 1.20), 0.012, 5, color=0.65)


# ---------------------------------------------------------------------------
# Lower deck: motor room, gearbox and propeller shaft
# ---------------------------------------------------------------------------
def build_motor_room(comp):
    for side in (-1, 1):
        x = side * 0.68
        props.electric_motor(comp, (x, 15.40, L + 0.86), side=side,
                             length=1.90, r=0.54)
        util.add_collider(comp, f"motor_{side}", (x, 15.40, L + 0.84),
                          (1.55, 2.55, 1.74), "machinery")
        props.sign_plate(comp, (x, 14.26, L + 0.86), (0, -1, 0), (0, 0, 1),
                         f"M{1 if side < 0 else 2} 1.6 MW", w=0.34, h=0.10,
                         size=0.030, plate="int_brass", ink="int_black")
        # oil pot and grease point on the bearing housing
        util.cyl(comp, "int_brass", (x + side * 0.30, 16.10, L + 1.30),
                 0.045, 0.10, axis=(0, 0, 1), seg=8)
        util.cyl(comp, "int_black", (x + side * 0.30, 16.10, L + 1.36),
                 0.020, 0.04, axis=(0, 0, 1), seg=6)
    # reduction gearbox between the motors
    util.box(comp, "int_paint", (0, 17.34, L + 0.58),
             (0.95, 1.05, 0.90), bevel=0.02, segments=1, color=0.9)
    util.box(comp, "int_steel", (0, 17.34, L + 1.055),
             (0.80, 0.90, 0.05), color=0.7)
    for sx in (-1, 1):
        for sy in (-1, 1):
            util.box(comp, "int_brass",
                     (sx * 0.34, 17.34 + sy * 0.41, L + 1.07),
                     (0.05, 0.05, 0.03), color=0.9)
    for side in (-1, 1):
        p1 = V((side * 0.68, 16.94, L + 0.86))
        p2 = V((side * 0.30, 17.17, L + 0.82))
        util.cyl_pts(comp, "int_steel", p1, p2, 0.075, 10, color=0.82)
        mid = (p1 + p2) * 0.5
        axis = (p2 - p1).normalized()
        util.cyl(comp, "int_red", tuple(mid), 0.135, 0.055,
                 axis=tuple(axis), seg=12)
    util.cyl_pts(comp, "int_steel", (0, 17.34, L + 0.14),
                 (0, 17.62, L - 0.53), 0.11, 10, color=0.82)
    util.cyl(comp, "int_red", (0, 17.50, L - 0.22), 0.18, 0.06,
             axis=(0, 0.5, -1), seg=12)
    util.add_collider(comp, "reduction_gear", (0, 17.34, L + 0.55),
                      (1.15, 1.20, 1.25), "machinery")
    # lubrication panel and gauges on the hull, port side
    util.box(comp, "int_paint", (-3.42, 15.10, L + 1.10),
             (0.10, 0.70, 0.55), color=0.9)
    for k in range(2):
        props.gauge(comp, (-3.36, 14.96 + k * 0.28, L + 1.24),
                    (1, 0, 0), (0, 0, 1), r=0.060,
                    mat_face="int_wall")
    props.sign_plate(comp, (-3.36, 15.10, L + 0.86), (1, 0, 0), (0, 0, 1),
                     "LUBE OIL", w=0.26, h=0.07, size=0.024,
                     plate="int_brass", ink="int_black")
    # floor runner along the starboard walkway
    util.box(comp, "int_black", (1.95, 14.70, L + 0.008),
             (0.62, 5.10, 0.012), color=0.7)


def build_shaft(comp):
    zsh = L - 0.55
    util.cyl_pts(comp, "int_steel", (0, 17.60, zsh),
                 (0, 20.95, zsh), 0.16, 14, color=0.88)
    # vermilion coupling flanges
    for yy in (18.05, 19.00, 19.95, 20.90):
        util.cyl(comp, "int_red", (0, yy, zsh), 0.24, 0.06,
                 axis=(0, 1, 0), seg=16)
        for k in range(8):
            a = TAU * k / 8
            util.box(comp, "int_brass",
                     (math.cos(a) * 0.19, yy, zsh + math.sin(a) * 0.19),
                     (0.035, 0.075, 0.035), color=0.9)
    # bearing pedestals and clamps
    for yy in (18.30, 20.00):
        util.box(comp, "int_steel", (0, yy, zsh - 0.15),
                 (0.34, 0.26, 0.20), color=0.6)
        util.torus(comp, "int_brass", (0, yy, zsh), 0.19, 0.028,
                   axis=(0, 1, 0), maj=14, minor=4)
    # shaft guard: rings and longitudinal bars, seen through the grate
    for yy in (18.70, 19.25, 19.80, 20.35):
        util.torus(comp, "int_steel", (0, yy, zsh), 0.30, 0.018,
                   axis=(0, 1, 0), maj=16, minor=4, color=0.7)
    for adeg in (-62, -22, 22, 62):
        a = adeg * D2R
        util.cyl_pts(comp, "int_steel",
                     (math.sin(a) * 0.30, 18.62, zsh + math.cos(a) * 0.30),
                     (math.sin(a) * 0.30, 20.90, zsh + math.cos(a) * 0.30),
                     0.012, 5, color=0.65)
    # stuffing box with gland nuts and a drip pipe
    util.cyl(comp, "int_steel", (0, 20.78, zsh), 0.245, 0.26,
             axis=(0, 1, 0), seg=18, color=0.68)
    util.cyl(comp, "int_red", (0, 20.66, zsh), 0.275, 0.045,
             axis=(0, 1, 0), seg=18)
    for k in range(6):
        a = TAU * k / 6
        util.cyl(comp, "int_brass",
                 (math.cos(a) * 0.205, 20.60, zsh + math.sin(a) * 0.205),
                 0.022, 0.06, axis=(0, 1, 0), seg=6, color=0.9)
    util.cyl_pts(comp, "int_brass", (0.16, 20.82, zsh - 0.20),
                 (0.16, 20.86, -4.045), 0.014, 6)
    util.cyl(comp, "int_black", (0.16, 20.88, -4.075), 0.14, 0.018,
             axis=(0, 0, 1), seg=14, color=0.35)
    # trench grate
    props.grate(comp, (0, 19.74, L - 0.018), (1.10, 2.36, 0.035),
                axis="x", bar=0.026, gap=0.082)
    for ex in (-0.55, 0.55):
        util.box(comp, "int_steel", (ex, 19.74, L - 0.020),
                 (0.05, 2.40, 0.05), color=0.6)
    for ey in (-1.18, 1.18):
        util.box(comp, "int_steel", (0, 19.74 + ey, L - 0.020),
                 (1.15, 0.05, 0.05), color=0.6)
    for ey in (-0.90, 0.10):
        util.torus(comp, "int_brass", (0, 19.74 + ey, L + 0.004),
                   0.055, 0.011, axis=(0, 0, 1), maj=12, minor=4)
    # guard rails around the open forward part of the trench
    for side in (-1, 1):
        x = side * 0.78
        for yy in (18.55, 19.10, 19.64):
            util.cyl_pts(comp, "int_brass", (x, yy, L),
                         (x, yy, L + 1.06), 0.020, 6)
        util.cyl_pts(comp, "int_brass", (x, 18.55, L + 1.02),
                     (x, 19.64, L + 1.02), 0.020, 6)
        util.cyl_pts(comp, "int_brass", (x, 18.55, L + 0.55),
                     (x, 19.64, L + 0.55), 0.015, 6)
        util.add_collider(comp, f"shaft_rail_{side}", (x, 19.10, L + 0.55),
                          (0.10, 1.14, 1.10), "rail")
    for yy in (L + 0.55, L + 1.02):
        util.cyl_pts(comp, "int_brass", (-0.78, 18.56, yy),
                     (0.78, 18.56, yy), 0.020, 6)
    util.add_collider(comp, "shaft_rail_front", (0, 18.56, L + 0.55),
                      (1.66, 0.10, 1.10), "rail")
    props.sign_plate(comp, (0, 18.52, L + 0.80), (0, -1, 0), (0, 0, 1),
                     "SHAFT - KEEP CLEAR", w=0.56, h=0.11, size=0.026,
                     plate="int_red", ink="int_wall")
    # low ribbed tunnel over the aft end of the trench
    for yy in (19.66, 20.00, 20.34, 20.68, 20.92):
        for sx in (-1, 1):
            util.box(comp, "int_paint", (sx * 1.0, yy, L + 0.775),
                     (0.07, 0.09, 1.55), color=0.9)
        util.box(comp, "int_paint", (0, yy, L + 1.600),
                 (2.07, 0.09, 0.10), color=0.9)
    util.box(comp, "int_paint", (0, 20.29, L + 1.625),
             (2.07, 1.30, 0.05), color=0.86)
    for sx in (-1, 1):
        util.box(comp, "int_paint", (sx * 1.0, 20.33, L + 0.30),
                 (0.05, 1.26, 0.60), color=0.86)
        # rivets on the outside of the tunnel wall
        for yy in (19.80, 20.10, 20.40, 20.70):
            for zz in (L + 0.35, L + 0.85, L + 1.35):
                util.sphere(comp, "int_paint",
                            (sx * 1.043, yy, zz), 0.016, 6, 3,
                            scale=(0.6, 1, 1), color=0.85)
    # access hatch on the starboard tunnel wall
    util.cyl(comp, "int_steel", (1.045, 20.28, L + 0.95),
             0.20, 0.03, axis=(1, 0, 0), seg=18, color=0.7)
    util.torus(comp, "int_brass", (1.065, 20.28, L + 0.95),
               0.20, 0.014, axis=(1, 0, 0), maj=18, minor=4)
    for k in range(6):
        a = TAU * k / 6
        util.box(comp, "int_brass",
                 (1.07, 20.28 + math.cos(a) * 0.17,
                  L + 0.95 + math.sin(a) * 0.17),
                 (0.02, 0.05, 0.05), color=0.9)
    util.cyl(comp, "int_red", (1.085, 20.28, L + 0.95), 0.055, 0.02,
             axis=(1, 0, 0), seg=10)
    props.sign_plate(comp, (0.0, 19.64, L + 1.42), (0, -1, 0), (0, 0, 1),
                     "SHAFT TUNNEL  1.55 m", w=0.62, h=0.11,
                     size=0.026, plate="int_brass", ink="int_black")
    # red inspection lamp inside the tunnel
    util.cyl(comp, "int_steel", (0, 20.05, L + 1.50), 0.035, 0.07,
             axis=(0, 0, 1), seg=8, color=0.6)
    util.cyl(comp, "int_red", (0, 20.05, L + 1.44), 0.045, 0.035,
             axis=(0, 0, 1), seg=10, color=1.0)


# ---------------------------------------------------------------------------
# Upper deck: main diesel generator
# ---------------------------------------------------------------------------
def build_diesel(comp):
    ox, oy = 2.55, 12.80
    base = props.floor_base((ox, oy, F), 0)
    props.lbox(comp, "int_black", base, 0, 0, 0.015,
               (1.25, 3.60, 0.03), color=0.45)
    for sx in (-1, 1):
        props.lbox(comp, "int_paint", base, sx * 0.50, 0, 0.22,
                   (0.16, 3.55, 0.18), color=0.9)
    for yy in (-1.50, -0.20, 1.10):
        props.lbox(comp, "int_paint", base, 0, yy, 0.22,
                   (1.16, 0.14, 0.16), color=0.85)
    for sx in (-1, 1):
        for yy in (-1.40, 0.10, 1.40):
            props.lcyl(comp, "int_black", base, sx * 0.50, yy, 0.10,
                       0.075, 0.16, 10, color=0.7)
    props.lbox(comp, "int_paint", base, 0, 0, 0.36,
               (0.95, 3.15, 0.10), color=0.88)
    # alternator forward
    props.lcyl(comp, "int_paint", base, 0, -1.30, 0.82, 0.42, 0.95, 20,
               axis=(0, 1, 0), color=0.92)
    for k in range(4):
        props.ltorus(comp, "int_steel", base, 0, -1.66 + k * 0.26, 0.82,
                     0.435, 0.022, axis=(0, 1, 0), maj=20, minor=5,
                     color=0.7)
    props.lcyl(comp, "int_steel", base, 0, -0.78, 0.82, 0.30, 0.16, 16,
               axis=(0, 1, 0), color=0.8)
    props.lcyl(comp, "int_steel", base, 0, -1.82, 0.82, 0.30, 0.16, 16,
               axis=(0, 1, 0), color=0.8)
    props.lbox(comp, "int_black", base, 0, -1.30, 1.26,
               (0.30, 0.34, 0.16), color=0.8)
    util.cyl(comp, "int_red", (ox, oy - 0.72, F + 0.82), 0.235, 0.055,
             axis=(0, 1, 0), seg=14)
    # crankcase, oil sump
    props.lbox(comp, "int_paint", base, 0, 0.40, 0.58,
               (0.92, 2.10, 0.58), bevel=0.015, segments=1, color=0.9)
    props.lbox(comp, "int_black", base, 0, 0.40, 0.27,
               (0.72, 1.90, 0.18), color=0.55)
    # V banks with valve covers and injectors
    for side in (-1, 1):
        props.lbox(comp, "int_paint", base, side * 0.30, 0.40, 1.02,
                   (0.40, 2.00, 0.50), ry=side * 22, bevel=0.012,
                   segments=1, color=0.88)
        for k in range(6):
            yy = 0.40 + (k - 2.5) * 0.32
            props.lbox(comp, "int_black", base, side * 0.41, yy, 1.30,
                       (0.32, 0.28, 0.08), ry=side * 22, color=0.72)
            props.lbox(comp, "int_steel", base, side * 0.41, yy, 1.345,
                       (0.26, 0.20, 0.02), ry=side * 22, color=0.7)
            # injector and high-pressure line from the rail
            props.lcyl(comp, "int_brass", base, side * 0.44, yy, 1.375,
                       0.019, 0.10, 6)
            p1 = V((side * 0.58, yy, 1.245))
            p2 = V((side * 0.44, yy, 1.40))
            m = base @ ((p1 + p2) * 0.5)
            d = (base.to_3x3() @ (p2 - p1))
            util.cyl(comp, "int_brass", tuple(m), 0.007, d.length,
                     axis=tuple(d.normalized()), seg=5)
        # fuel rail
        props.lcyl(comp, "int_brass", base, side * 0.58, 0.40, 1.245,
                   0.016, 1.92, 6, axis=(0, 1, 0))
        for yy in (-0.40, 1.20):
            props.lcyl(comp, "int_steel", base, side * 0.50, yy, 1.16,
                       0.012, 0.18, 5, axis=(0, 1, 0), color=0.7)
    # intake manifold in the valley
    props.lcyl(comp, "int_steel", base, 0, 0.40, 1.31, 0.062, 1.80, 10,
               axis=(0, 1, 0), color=0.72)
    for yy in (-0.30, 0.40, 1.10):
        for side in (-1, 1):
            props.lcyl(comp, "int_steel", base, side * 0.13, yy, 1.28,
                       0.028, 0.18, 7, axis=(side * 0.5, 0, 0.5), color=0.7)
    # turbocharger at the aft end
    props.ltorus(comp, "int_steel", base, 0, 1.66, 1.02, 0.15, 0.062,
                 axis=(0, 1, 0), maj=16, minor=6, color=0.7)
    props.lcyl(comp, "int_steel", base, 0, 1.66, 1.02, 0.145, 0.16, 14,
               axis=(0, 1, 0), color=0.78)
    props.lcyl(comp, "int_black", base, 0, 1.75, 1.02, 0.10, 0.10, 12,
               axis=(0, 1, 0))
    props.lcyl(comp, "int_brass", base, 0, 1.80, 1.02, 0.035, 0.04, 8,
               axis=(0, 1, 0))
    props.lcyl(comp, "int_steel", base, 0.20, 1.66, 0.95, 0.06, 0.24, 8,
               axis=(1, 0, 0), color=0.7)
    # lifting eyes
    for yy in (-0.30, 1.05):
        props.ltorus(comp, "int_steel", base, 0, yy, 1.12, 0.055, 0.013,
                     axis=(1, 0, 0), maj=10, minor=4, color=0.7)
    # engine nameplate (inboard face) and gauge bracket
    props.sign_plate(comp, (ox - 0.47, oy + 0.15, F + 0.72),
                     (-1, 0, 0), (0, 0, 1), "E-12 TURBO DIESEL",
                     w=0.56, h=0.10, size=0.028, plate="int_brass",
                     ink="int_black")
    util.box(comp, "int_black", (ox - 0.50, oy - 0.55, F + 0.95),
             (0.06, 0.62, 0.30), color=0.8)
    for k in range(3):
        props.gauge(comp, (ox - 0.54, oy - 0.78 + k * 0.22, F + 0.98),
                    (-1, 0, 0), (0, 0, 1), r=0.050,
                    needle_deg=20 + 55 * k, mat_face="int_wall")
    # cold and hot coolant hoses to the hull
    for sx in (-1, 1):
        util.cyl_pts(comp, "int_black", (ox + sx * 0.30, oy - 0.72, F + 0.40),
                     (ox + sx * 0.80, oy - 0.90, F + 0.15),
                     0.045, 8)
    # lagged exhaust: turbo up and aft along the deckhead
    pts = [(ox, oy + 1.72, F + 1.10),
           (ox + 0.38, oy + 1.84, F + 1.55),
           (ox + 0.50, oy + 2.10, 1.36),
           (ox + 0.50, 20.85, 1.36)]
    util.tube(comp, "int_steel", pts, 0.070, 8, color=0.7)
    util.tube(comp, "int_wall", pts, 0.112, 8, color=0.94)
    for k in range(8):
        yy = 15.20 + k * 0.72
        util.torus(comp, "int_steel", (ox + 0.50, yy, 1.36),
                   0.118, 0.012, axis=(0, 1, 0), maj=12, minor=4,
                   color=0.62)
    # heat-shield cage around the hot vertical run
    for sx in (-1, 1):
        for sy in (-1, 1):
            util.cyl_pts(comp, "int_steel",
                         (ox + 0.38 + sx * 0.17, oy + 1.84 + sy * 0.17,
                          F + 1.28),
                         (ox + 0.38 + sx * 0.17, oy + 1.84 + sy * 0.17,
                          1.34), 0.010, 5, color=0.68)
    for zz in (F + 1.34, F + 1.62, 1.28):
        util.torus(comp, "int_steel", (ox + 0.38, oy + 1.84, zz),
                   0.175, 0.010, axis=(0, 0, 1), maj=12, minor=4,
                   color=0.62)
    props.sign_plate(comp, (ox + 0.38, oy + 1.84 - 0.20, 0.55),
                     (0, -1, 0), (0, 0, 1), "HOT", w=0.14, h=0.06,
                     size=0.036, plate="int_red", ink="int_wall")
    # day tank on the starboard shell, with sight glass and fuel line
    util.box(comp, "int_paint", (3.55, 12.55, F + 1.10),
             (0.55, 1.00, 0.36), bevel=0.02, segments=1, color=0.9)
    for yy in (12.15, 12.95):
        util.box(comp, "int_steel", (3.55, yy, F + 1.10),
                 (0.59, 0.05, 0.40), color=0.62)
    util.cyl(comp, "int_glass", (3.26, 12.83, F + 1.10), 0.020, 0.30,
             axis=(0, 0, 1), seg=8, color=0.9)
    for zz in (F + 0.94, F + 1.26):
        util.cyl(comp, "int_brass", (3.26, 12.83, zz), 0.028, 0.03,
                 axis=(0, 0, 1), seg=8)
    props.sign_plate(comp, (3.27, 12.55, F + 1.20), (-1, 0, 0), (0, 0, 1),
                     "DIESEL", w=0.28, h=0.07, size=0.026,
                     plate="int_brass", ink="int_black")
    util.tube(comp, "int_brass",
              [(3.30, 12.55, F + 0.94), (3.05, 12.95, F + 0.70),
               (2.85, 13.30, F + 0.55)], 0.024, 7)
    props.handwheel(comp, (3.10, 12.78, F + 0.72), (0.5, 0.5, 0.6),
                    r=0.055, mat="int_red", spokes=3)
    # fuel filters on a bracket aft of the engine
    util.box(comp, "int_steel", (3.45, 14.35, F + 0.52),
             (0.30, 0.44, 0.05), color=0.6)
    for k in range(2):
        yy = 14.21 + k * 0.28
        util.cyl(comp, "int_paint", (3.45, yy, F + 0.62), 0.10, 0.40,
                 axis=(0, 0, 1), seg=14, color=0.9)
        util.cyl(comp, "int_brass", (3.45, yy, F + 0.84), 0.108, 0.04,
                 axis=(0, 0, 1), seg=14)
        util.cyl(comp, "int_black", (3.45, yy, F + 0.40), 0.085, 0.06,
                 axis=(0, 0, 1), seg=12)
    util.tube(comp, "int_brass",
              [(3.45, 14.21, F + 0.40), (3.33, 14.05, F + 0.30),
               (3.10, 13.95, F + 0.35)], 0.014, 6)
    util.add_collider(comp, "diesel_generator", (ox, oy, F + 0.82),
                      (1.52, 3.72, 1.72), "machinery")
    util.add_collider(comp, "fuel_filters", (3.45, 14.35, F + 0.6),
                      (0.34, 0.5, 1.0), "fixture")


# ---------------------------------------------------------------------------
# Upper deck: main switchboard
# ---------------------------------------------------------------------------
def build_switchboard(comp):
    # flat steel backboard bridging the curved shell
    util.box(comp, "int_paint", (-3.72, 14.65, F + 1.08),
             (0.14, 2.30, 2.16), color=0.9)
    props.switchboard(comp, (-3.62, 14.65, F + 0.95), (1, 0, 0), (0, 0, 1),
                      w=1.90, h=1.55, cols=3)
    # busbars and insulators above the dead-front panels
    for k in range(3):
        zz = F + 1.76 + k * 0.07
        util.box(comp, "int_brass", (-3.50, 14.65, zz),
                 (0.05, 1.90, 0.018), color=0.95)
        for yy in (13.85, 15.45):
            util.cyl(comp, "int_wall", (-3.50, yy, zz - 0.055),
                     0.033, 0.08, axis=(0, 0, 1), seg=8, color=0.98)
    props.sign_plate(comp, (-3.55, 14.65, F + 2.10), (1, 0, 0), (0, 0, 1),
                     "MAIN SWITCHBOARD", w=0.76, h=0.10, size=0.030,
                     plate="int_brass", ink="int_black")
    for yy in (13.78, 15.52):
        props.sign_plate(comp, (-3.53, yy, F + 1.38), (1, 0, 0), (0, 0, 1),
                         "DANGER 415 V", w=0.40, h=0.10, size=0.028,
                         plate="int_red", ink="int_wall")
    # rubber floor mat
    util.box(comp, "int_black", (-3.02, 14.65, F + 0.006),
             (0.88, 2.10, 0.012), color=0.55)
    for k in range(8):
        util.box(comp, "int_black", (-3.02, 13.75 + k * 0.26, F + 0.013),
                 (0.80, 0.04, 0.002), color=0.35)
    # conduits up to the deckhead
    for yy in (13.90, 14.65, 15.40):
        util.cyl_pts(comp, "int_black", (-3.56, yy, F + 1.80),
                     (-3.56, yy, CEIL), 0.028, 7)
    util.cyl_pts(comp, "int_black", (-3.56, 13.90, CEIL - 0.05),
                 (-1.60, 15.40, CEIL - 0.05), 0.028, 7)
    util.box(comp, "int_steel", (-1.60, 15.40, CEIL - 0.08),
             (0.20, 0.20, 0.12), color=0.65)
    util.cyl_pts(comp, "int_black", (-1.60, 15.40, CEIL - 0.05),
                 (1.90, 14.30, CEIL - 0.05), 0.028, 7)
    util.add_collider(comp, "switchboard", (-3.86, 14.65, F + 0.85),
                      (0.98, 2.32, 1.72), "fixture")


# ---------------------------------------------------------------------------
# Upper deck: workshop
# ---------------------------------------------------------------------------
def build_workshop(comp):
    props.lathe(comp, (2.50, 17.15, F), yaw_deg=180, length=1.70)
    props.drill_press(comp, (2.55, 15.50, F), yaw_deg=90)
    props.workbench(comp, (3.14, 19.35, F), yaw_deg=90, length=1.65,
                    top=0.92, pegboard=True)
    base = props.floor_base((3.14, 19.90, F + 0.95), 90)
    props.vice(comp, base, (0, 0, 1), (0, 1, 0))
    # portable radio, tool box and a dismantled injector
    util.box(comp, "int_black", (3.10, 18.72, F + 1.01),
             (0.30, 0.17, 0.18), bevel=0.008, segments=1, color=0.92)
    util.box(comp, "int_glass", (3.10, 18.63, F + 1.035),
             (0.19, 0.012, 0.075), color=0.9)
    for k in range(2):
        util.cyl(comp, "int_brass", (2.99 + k * 0.08, 18.62, F + 0.94),
                 0.018, 0.02, axis=(0, 1, 0), seg=8)
    util.cyl(comp, "int_red", (3.22, 18.62, F + 1.02), 0.012, 0.012,
             axis=(0, 1, 0), seg=6)
    util.cyl_pts(comp, "int_steel", (3.22, 18.72, F + 1.12),
                 (3.34, 18.60, F + 1.55), 0.004, 4, color=0.7)
    util.box(comp, "int_wall", (3.10, 18.63, F + 1.01),
             (0.21, 0.002, 0.085), color=0.95)
    for k in range(4):
        util.box(comp, "int_black", (3.02 + k * 0.045, 18.628,
                                     F + 1.01), (0.012, 0.002, 0.070))
    props.toolbox(comp, (3.10, 19.02, F + 0.95), (0, 0, 1), (0, -1, 0))
    util.box(comp, "int_steel", (3.10, 19.60, F + 0.98),
             (0.24, 0.18, 0.05), color=0.75)
    for k in range(3):
        util.cyl(comp, "int_brass", (3.04 + k * 0.06, 19.60, F + 1.01),
                 0.012, 0.07, axis=(0, 0, 1), seg=6)
    # bin shelf above the bench
    util.box(comp, "int_teak", (3.42, 19.35, F + 1.62),
             (0.30, 1.70, 0.035))
    for k in range(6):
        yy = 18.62 + k * 0.27
        util.box(comp, "int_black", (3.42, yy, F + 1.75),
                 (0.26, 0.22, 0.18), color=0.75)
        util.box(comp, "int_wall", (3.29, yy, F + 1.74),
                 (0.004, 0.15, 0.07), color=0.95)
        util.box(comp, "int_brass", (3.29, yy, F + 1.66),
                 (0.012, 0.05, 0.012), color=0.9)
    # welding machine and cables under the aft bench end
    util.box(comp, "int_red", (2.55, 20.45, F + 0.22),
             (0.40, 0.30, 0.36), bevel=0.02, segments=1, color=0.9)
    util.box(comp, "int_black", (2.55, 20.29, F + 0.22),
             (0.28, 0.02, 0.18))
    for k in range(2):
        util.cyl(comp, "int_brass", (2.44 + k * 0.14, 20.29, F + 0.18),
                 0.022, 0.03, axis=(0, 1, 0), seg=8)
    util.tube(comp, "int_black",
              [(2.45, 20.55, F + 0.10), (2.30, 20.52, F + 0.05),
               (2.20, 20.20, F + 0.06), (2.28, 19.98, F + 0.30)], 0.018, 6)
    util.tube(comp, "int_red",
              [(2.65, 20.55, F + 0.10), (2.80, 20.45, F + 0.06),
               (2.88, 20.10, F + 0.06)], 0.015, 6)
    # welding curtain on a rail, folded back along the aft bulkhead
    util.cyl_pts(comp, "int_steel", (2.10, 20.78, F + 1.80),
                 (3.60, 20.78, F + 1.80), 0.018, 8, color=0.7)
    for k in range(4):
        util.box(comp, "int_black", (2.30 + k * 0.33, 20.78, F + 1.02),
                 (0.30, 0.02, 1.50), rot=(0, 0, 4 * (k % 2)), color=0.8)
        util.box(comp, "int_steel", (2.30 + k * 0.33, 20.77, F + 1.74),
                 (0.08, 0.04, 0.08), color=0.6)
    props.sign_plate(comp, (2.85, 20.74, F + 1.90), (0, -1, 0), (0, 0, 1),
                     "WELDING  ARC EYES", w=0.44, h=0.09, size=0.024,
                     plate="int_red", ink="int_wall")
    # bench lamp over the lathe
    util.cyl_pts(comp, "int_black", (2.15, 17.30, CEIL),
                 (2.18, 17.25, F + 1.92), 0.008, 5)
    util.cyl(comp, "int_paint", (2.18, 17.25, F + 1.85), 0.105, 0.11,
             axis=(0, 0, 1), seg=14, r2=0.035, color=0.9)
    util.cyl(comp, "int_emissive", (2.18, 17.25, F + 1.80), 0.065, 0.03,
             axis=(0, 0, 1), seg=10)
    # bar stock racked against the shell, clear of the porthole
    for k in range(4):
        util.cyl(comp, "int_steel", (3.78, 16.34 + k * 0.08, F + 0.60),
                 0.018, 1.10, axis=(0, 0, 1), seg=6, color=0.7)
    util.box(comp, "int_teak", (3.78, 16.46, F + 0.06),
             (0.30, 0.44, 0.08), color=0.9)
    # floor mat
    util.box(comp, "int_black", (2.85, 18.30, F + 0.008),
             (0.86, 2.60, 0.010), color=0.7)


# ---------------------------------------------------------------------------
# Upper deck: aft auxiliaries, escape trunk, fire station, spares
# ---------------------------------------------------------------------------
def build_aft_trunk(comp):
    props.air_compressor(comp, (-3.20, 17.00, F), yaw_deg=90)
    props.hydraulic_pack(comp, (-2.75, 18.80, F), yaw_deg=90)
    # hydraulic accumulators on a rack above the power pack
    for k in range(2):
        yy = 19.42 + k * 0.42
        util.cyl(comp, "int_paint", (-2.75, yy, 0.58), 0.135, 0.72,
                 axis=(0, 1, 0), seg=14, color=0.9)
        util.sphere(comp, "int_paint", (-2.75, yy - 0.36, 0.58), 0.135,
                    10, 5, scale=(1, 0.6, 1), color=0.9)
        util.sphere(comp, "int_paint", (-2.75, yy + 0.36, 0.58), 0.135,
                    10, 5, scale=(1, 0.6, 1), color=0.9)
        util.cyl(comp, "int_brass", (-2.75, yy, 0.90), 0.035, 0.10,
                 axis=(0, 0, 1), seg=6)
        props.handwheel(comp, (-2.75, yy, 0.96), (0, 0, 1), r=0.045,
                        mat="int_red", spokes=3)
        for sy in (-0.30, 0.30):
            util.box(comp, "int_steel", (-2.75, yy + sy, 0.30),
                     (0.32, 0.04, 0.05), color=0.65)
            util.cyl_pts(comp, "int_steel", (-2.75, yy + sy, 0.30),
                         (-2.75, yy + sy, CEIL), 0.010, 5, color=0.65)
    # air dryer against the shell
    util.cyl(comp, "int_paint", (-3.38, 19.95, F + 0.65), 0.17, 1.25,
             axis=(0, 0, 1), seg=16, color=0.9)
    util.sphere(comp, "int_paint", (-3.38, 19.95, F + 1.28), 0.17, 12, 5,
                scale=(1, 1, 0.55), color=0.9)
    util.sphere(comp, "int_paint", (-3.38, 19.95, F + 0.02), 0.17, 12, 5,
                scale=(1, 1, 0.55), color=0.9)
    props.gauge(comp, (-3.19, 19.95, F + 0.95), (1, 0, 0), (0, 0, 1),
                r=0.055, mat_face="int_wall")
    util.cyl_pts(comp, "int_brass", (-3.38, 19.95, F + 0.00),
                 (-3.38, 19.72, F - 0.20), 0.018, 6)
    props.handwheel(comp, (-3.38, 19.72, F - 0.20), (0, 1, 0), r=0.045,
                    mat="int_red", spokes=2)
    util.cyl_pts(comp, "int_steel", (-3.38, 19.95, F + 1.30),
                 (-3.02, 19.60, F + 1.75), 0.030, 7, color=0.65)
    props.sign_plate(comp, (-3.20, 19.95, F + 1.12), (1, 0, 0), (0, 0, 1),
                     "AIR DRYER", w=0.30, h=0.08, size=0.026,
                     plate="int_brass", ink="int_black")
    util.add_collider(comp, "air_dryer", (-3.38, 19.95, F + 0.65),
                      (0.45, 0.45, 1.38), "fixture")
    # escape trunk in the port aft corner
    ex, ey = -1.90, 20.50
    util.box(comp, "int_paint", (ex, 20.96, F + 1.10),
             (0.94, 0.06, 2.20), color=0.9)
    for sx in (-1, 1):
        util.box(comp, "int_paint", (ex + sx * 0.47, 20.60, F + 1.10),
                 (0.05, 0.78, 2.20), color=0.88)
    util.box(comp, "int_brass", (ex, 20.92, F + 0.02),
             (0.94, 0.92, 0.03), color=0.9)
    props.escape_trunk(comp, (ex, ey), F, F + 2.42, r=0.34)
    props.sign_plate(comp, (ex, 20.92, F + 1.72), (0, -1, 0), (0, 0, 1),
                     "ESCAPE TRUNK", w=0.44, h=0.10, size=0.028,
                     plate="int_red", ink="int_wall")
    props.sign_plate(comp, (ex, 20.92, F + 1.55), (0, -1, 0), (0, 0, 1),
                     "CASING HATCH ABOVE", w=0.46, h=0.08, size=0.022,
                     plate="int_brass", ink="int_black")
    util.add_collider(comp, "escape_trunk", (ex, 20.55, F + 1.15),
                      (0.98, 0.96, 2.35), "fixture")
    # a stowed breathing set beside the trunk
    util.cyl(comp, "int_steel", (-1.18, 20.80, F + 0.45), 0.11, 0.55,
             axis=(0, 0, 1), seg=12, color=0.7)
    util.cyl(comp, "int_black", (-1.18, 20.80, F + 0.76), 0.05, 0.10,
             axis=(0, 0, 1), seg=8)
    util.tube(comp, "int_black",
              [(-1.18, 20.80, F + 0.78), (-1.10, 20.72, F + 0.95),
               (-1.02, 20.62, F + 0.72)], 0.014, 6)
    util.torus(comp, "int_steel", (-1.18, 20.80, F + 0.50), 0.14, 0.012,
               axis=(0, 0, 1), maj=12, minor=4, color=0.65)


def build_fire_station(comp):
    # CO2 bottles on the forward bulkhead, starboard
    for k in range(2):
        xx = 2.42 + k * 0.32
        util.cyl(comp, "int_red", (xx, 6.42, F + 0.55), 0.16, 1.02,
                 axis=(0, 0, 1), seg=14)
        util.sphere(comp, "int_red", (xx, 6.42, F + 1.06), 0.16, 12, 5,
                    scale=(1, 1, 0.55))
        util.cyl(comp, "int_brass", (xx, 6.42, F + 1.18), 0.045, 0.10,
                 axis=(0, 0, 1), seg=8)
        props.handwheel(comp, (xx, 6.42, F + 1.24), (0, 0, 1), r=0.055,
                        mat="int_brass", spokes=3)
        util.box(comp, "int_steel", (xx, 6.42, F + 0.10),
                 (0.22, 0.22, 0.06), color=0.6)
    util.cyl_pts(comp, "int_brass", (2.42, 6.42, F + 1.28),
                 (3.16, 6.42, F + 1.28), 0.022, 7)
    util.cyl_pts(comp, "int_brass", (3.16, 6.42, F + 1.28),
                 (3.16, 6.42, CEIL), 0.022, 7)
    props.sign_plate(comp, (2.74, 6.26, F + 1.55), (0, 1, 0), (0, 0, 1),
                     "CO2 FLOOD", w=0.44, h=0.12, size=0.034,
                     plate="int_red", ink="int_wall")
    util.add_collider(comp, "co2_bottles", (2.74, 6.52, F + 0.62),
                      (0.90, 0.46, 1.35), "fixture")
    # fire hose reel port side of the forward bulkhead
    util.cyl(comp, "int_red", (-0.90, 6.42, F + 0.80), 0.24, 0.14,
             axis=(0, 1, 0), seg=18)
    util.cyl(comp, "int_black", (-0.90, 6.42, F + 0.80), 0.10, 0.18,
             axis=(0, 1, 0), seg=10)
    for k in range(5):
        util.torus(comp, "int_black", (-0.90, 6.42, F + 0.62 + k * 0.09),
                   0.22, 0.020, axis=(0, 1, 0), maj=16, minor=4)
    util.cyl(comp, "int_brass", (-0.90, 6.30, F + 0.55), 0.035, 0.10,
             axis=(0, 1, 0), seg=8)
    props.sign_plate(comp, (-0.90, 6.26, F + 1.18), (0, 1, 0), (0, 0, 1),
                     "FIRE HOSE", w=0.30, h=0.08, size=0.026,
                     plate="int_red", ink="int_wall")


def build_spares(comp):
    # open steel shelving on the port side of the forward bulkhead
    for xx in (-1.72, -3.06):
        util.cyl_pts(comp, "int_steel", (xx, 6.45, F),
                     (xx, 6.45, CEIL), 0.018, 6, color=0.65)
    for zz in (F + 0.32, F + 0.92, F + 1.52):
        util.box(comp, "int_teak", (-2.39, 6.48, zz),
                 (1.44, 0.36, 0.04))
        util.box(comp, "int_steel", (-2.39, 6.30, zz + 0.02),
                 (1.44, 0.03, 0.03), color=0.65)
    # bins and coiled stores
    for j, zz in enumerate((F + 0.50, F + 1.10, F + 1.70)):
        for k in range(5):
            xx = -3.00 + k * 0.30
            util.box(comp, "int_black", (xx, 6.50, zz),
                     (0.26, 0.28, 0.24), color=0.75)
            util.box(comp, "int_wall", (xx, 6.37, zz),
                     (0.16, 0.004, 0.08), color=0.95)
            util.box(comp, "int_brass", (xx, 6.36, zz - 0.06),
                     (0.05, 0.010, 0.012))
    util.cyl(comp, "int_black", (-2.60, 6.44, F + 0.62), 0.13, 0.16,
             axis=(0, 1, 0), seg=14)
    util.cyl(comp, "int_black", (-3.00, 6.44, F + 0.62), 0.13, 0.16,
             axis=(0, 1, 0), seg=14)
    props.sign_plate(comp, (-2.39, 6.28, F + 1.86), (0, 1, 0), (0, 0, 1),
                     "SPARES - GASKETS - VALVES", w=0.66, h=0.10,
                     size=0.024, plate="int_brass", ink="int_black")
    util.add_collider(comp, "spares_rack", (-2.39, 6.52, F + 0.90),
                      (1.62, 0.52, 1.90), "fixture")
    # oil drums and a waste bin along the port shell forward of the switchboard
    for k in range(2):
        util.cyl(comp, "int_red", (-3.58, 11.60 + k * 0.42, F + 0.44),
                 0.20, 0.86, axis=(0, 0, 1), seg=14, color=0.9)
        util.torus(comp, "int_steel", (-3.58, 11.60 + k * 0.42, F + 0.66),
                   0.205, 0.012, axis=(0, 0, 1), maj=14, minor=4,
                   color=0.65)
        util.torus(comp, "int_steel", (-3.58, 11.60 + k * 0.42, F + 0.22),
                   0.205, 0.012, axis=(0, 0, 1), maj=14, minor=4,
                   color=0.65)
    util.add_collider(comp, "oil_drums", (-3.58, 11.81, F + 0.45),
                      (0.50, 0.86, 0.90), "fixture")


# ---------------------------------------------------------------------------
# Lighting
# ---------------------------------------------------------------------------
def build_lower_lighting(comp):
    for yy in (8.30, 12.30, 16.40):
        # Lower deckhead clearance is 2.32 m; keep the pendants short so the
        # 2.0 m walking envelope stays clear.
        props.cage_lamp(comp, (0, yy, CEIL_LOW), drop=0.14, r=0.13)
    props.red_night_light(comp, (-3.55, 10.55, L + 1.76), (1, 0, 0))
    util.cyl_pts(comp, "int_black", (1.55, 14.60, CEIL_LOW),
                 (1.62, 14.60, L + 1.58), 0.008, 5)
    util.cyl(comp, "int_paint", (1.62, 14.60, L + 1.50), 0.095, 0.10,
             axis=(0, 0, 1), seg=12, r2=0.03, color=0.9)
    util.cyl(comp, "int_emissive", (1.62, 14.60, L + 1.45), 0.060, 0.03,
             axis=(0, 0, 1), seg=10)
    # strip light over the battery aisle
    util.box(comp, "int_steel", (0, 9.45, CEIL_LOW - 0.05),
             (0.16, 1.40, 0.06), color=0.7)
    util.box(comp, "int_emissive", (0, 9.45, CEIL_LOW - 0.085),
             (0.11, 1.30, 0.02), color=1.0)
    # small red lamp inside the shaft tunnel is built with the tunnel


def build_upper_lighting(comp):
    for yy in (8.40, 13.60, 18.40):
        util.box(comp, "int_steel", (0, yy, CEIL - 0.06),
                 (0.22, 1.30, 0.08), color=0.7)
        util.box(comp, "int_emissive", (-0.0, yy, CEIL - 0.105),
                 (0.16, 1.20, 0.02), color=1.0)
    props.cage_lamp(comp, (2.20, 12.20, CEIL), drop=0.30, r=0.14)
    props.cage_lamp(comp, (-2.60, 18.60, CEIL), drop=0.28, r=0.13)
    props.cage_lamp(comp, (-2.60, 7.20, CEIL), drop=0.30, r=0.13)
    props.red_night_light(comp, (-1.95, 6.32, CEIL - 0.45), (0, 1, 0))
    # work lamp over the diesel, on a reel
    util.cyl(comp, "int_steel", (1.55, 11.40, CEIL - 0.06),
             0.09, 0.10, axis=(0, 0, 1), seg=12, color=0.7)
    util.cyl_pts(comp, "int_black", (1.55, 11.40, CEIL - 0.12),
                 (1.75, 11.55, 0.70), 0.008, 5)
    util.cyl(comp, "int_paint", (1.75, 11.55, 0.63), 0.085, 0.10,
             axis=(0, 0, 1), seg=12, r2=0.03, color=0.9)
    util.cyl(comp, "int_emissive", (1.75, 11.55, 0.58), 0.055, 0.03,
             axis=(0, 0, 1), seg=10)


# ---------------------------------------------------------------------------
def build(comp):
    build_battery_bank(comp)
    build_motor_room(comp)
    build_shaft(comp)
    build_diesel(comp)
    build_switchboard(comp)
    build_workshop(comp)
    build_aft_trunk(comp)
    build_fire_station(comp)
    build_spares(comp)
    build_lower_lighting(comp)
    build_upper_lighting(comp)
