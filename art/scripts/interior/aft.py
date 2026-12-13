"""Aft tunnel: emergency tiller, stern-plane hydraulics, depth gauges and escape trunk."""
from __future__ import annotations

import math

from mathutils import Vector

from . import util, config, props

V = Vector
D2R = math.pi / 180.0
TAU = math.pi * 2.0

F = config.UPPER_Z
CEIL = 1.15          # low aft deckhead (2.05 m above the deck)


# ---------------------------------------------------------------------------
# Emergency tiller and steering gear
# ---------------------------------------------------------------------------
def build_tiller(comp):
    px, py = 0.0, 27.00
    util.box(comp, "int_diamond", (px, py, F + 0.010),
             (1.70, 1.50, 0.020), color=0.8)
    for k in range(6):
        util.box(comp, "int_black", (px, py - 0.64 + k * 0.26, F + 0.021),
                 (1.56, 0.05, 0.003), color=0.5)
    # pedestal and column
    util.cyl(comp, "int_steel", (px, py, F + 0.10), 0.27, 0.20,
             axis=(0, 0, 1), seg=22, color=0.65)
    util.torus(comp, "int_brass", (px, py, F + 0.19), 0.245, 0.018,
               axis=(0, 0, 1), maj=22, minor=5)
    util.cyl(comp, "int_paint", (px, py, F + 0.37), 0.105, 0.36,
             axis=(0, 0, 1), seg=14, color=0.9)
    util.cyl(comp, "int_brass", (px, py, F + 0.55), 0.145, 0.055,
             axis=(0, 0, 1), seg=16)
    # manual steering quadrant: a red sector with teeth
    for k in range(7):
        a = -54 + 18 * k
        rad = 0.47
        util.box(comp, "int_red",
                 (px + math.sin(a * D2R) * rad,
                  py + math.cos(a * D2R) * rad, F + 0.60),
                 (0.05, 0.12, 0.045), rot=(0, 0, -a), color=0.9)
    for k in range(6):
        a = -45 + 18 * k
        rad = 0.40
        util.box(comp, "int_red",
                 (px + math.sin(a * D2R) * rad,
                  py + math.cos(a * D2R) * rad, F + 0.60),
                 (0.22, 0.05, 0.030), rot=(0, 0, -a), color=0.82)
    # hub and the tiller arm
    util.cyl(comp, "int_brass", (px, py, F + 0.70), 0.115, 0.16,
             axis=(0, 0, 1), seg=16)
    util.box(comp, "int_red", (px, py, F + 0.83),
             (1.34, 0.10, 0.075), color=0.92)
    for sx in (-1, 1):
        util.box(comp, "int_red", (px + sx * 0.40, py, F + 0.83),
                 (0.20, 0.12, 0.095), color=0.9)
        util.cyl(comp, "int_black", (px + sx * 0.64, py, F + 0.83),
                 0.042, 0.20, axis=(1, 0, 0), seg=10)
        util.torus(comp, "int_brass", (px + sx * 0.72, py, F + 0.83),
                   0.048, 0.010, axis=(1, 0, 0), maj=10, minor=4)
    # brass index pointer and arc scale on the deck plate
    util.box(comp, "int_brass", (px, py - 0.55, F + 0.026),
             (0.035, 0.16, 0.010), color=0.95)
    for k in range(5):
        util.box(comp, "int_black",
                 (px - 0.30 + k * 0.15, py - 0.57, F + 0.023),
                 (0.018, 0.08, 0.004), color=0.5)
    # rudder-angle repeater on the column, facing forward
    props.gauge(comp, (px, py - 0.115, F + 0.63), (0, -1, 0), (0, 0, 1),
                r=0.105, needle_deg=18, mat_face="int_wall")
    props.sign_plate(comp, (px, py - 0.115, F + 0.865), (0, -1, 0),
                     (0, 0, 1), "EMERGENCY TILLER", w=0.44, h=0.085,
                     size=0.030, plate="int_brass", ink="int_black")
    props.sign_plate(comp, (px, py - 0.115, F + 0.395), (0, -1, 0),
                     (0, 0, 1), "RUDDER ANGLE", w=0.26, h=0.06,
                     size=0.024, plate="int_black", ink="int_wall")
    # deck stops
    for sx in (-1, 1):
        util.box(comp, "int_steel", (px + sx * 0.78, py - 0.30, F + 0.10),
                 (0.10, 0.20, 0.20), color=0.6)
    util.add_collider(comp, "emergency_tiller", (px, py, F + 0.55),
                      (1.62, 0.55, 1.40), "machinery")


# ---------------------------------------------------------------------------
# Stern-plane hydraulic power pack and accumulators
# ---------------------------------------------------------------------------
def build_hydraulics(comp):
    props.hydraulic_pack(comp, (3.30, 22.80, F), yaw_deg=90)
    # bolt the pack down and tie it to the shell with a red pressure hose
    for sx in (-1, 1):
        for sy in (-1, 1):
            util.box(comp, "int_brass",
                     (3.30 + sx * 0.25, 22.80 + sy * 0.32, F + 0.025),
                     (0.12, 0.12, 0.03), color=0.9)
    util.cyl_pts(comp, "int_red", (3.60, 22.55, F + 0.70),
                 (3.95, 22.30, F + 0.55), 0.030, 8)
    util.cyl(comp, "int_brass", (3.92, 22.33, F + 0.56), 0.055, 0.10,
             axis=(1, 0, 0), seg=10)
    props.handwheel(comp, (3.99, 22.30, F + 0.56), (1, 0, 0), r=0.08,
                    mat="int_red", spokes=3)
    props.sign_plate(comp, (3.29, 22.35, F + 1.03), (-1, 0, 0),
                     (0, 0, 1), "STERN PLANES", w=0.36, h=0.08,
                     size=0.026, plate="int_brass", ink="int_black")
    # three accumulator bottles on a rack, port side
    for k in range(3):
        yy = 22.25 + k * 0.70
        props.accumulator_bottle(comp, (-3.18, yy, F + 0.68),
                                 axis=(0, 0, 1), length=1.10, r=0.145)
    for yy in (21.98, 23.88):
        for xx in (-3.40, -2.96):
            util.box(comp, "int_steel", (xx, yy, F + 0.55),
                     (0.05, 0.06, 1.12), color=0.62)
    util.box(comp, "int_steel", (-3.18, 22.93, F + 0.10),
             (0.58, 2.02, 0.05), color=0.62)
    util.box(comp, "int_steel", (-3.18, 22.93, F + 1.08),
             (0.58, 2.02, 0.05), color=0.62)
    for yy in (22.25, 22.95, 23.65):
        util.box(comp, "int_steel", (-3.18, yy, F + 0.22),
                 (0.60, 0.06, 0.05), color=0.6)
    props.sign_plate(comp, (-2.90, 22.95, F + 0.72), (1, 0, 0),
                     (0, 0, 1), "ACCUMULATORS 210 bar", w=0.48, h=0.09,
                     size=0.022, plate="int_red", ink="int_wall")
    util.add_collider(comp, "accumulator_rack", (-3.18, 22.95, F + 0.60),
                      (0.62, 2.05, 1.30), "fixture")
    # pressure manifold on the shell aft of the rack
    util.box(comp, "int_paint", (-3.30, 24.60, F + 0.58),
             (0.18, 0.55, 0.55), color=0.9)
    for k in range(3):
        props.valve(comp, (-3.19, 24.40 + k * 0.18, F + 0.58),
                    (1, 0, 0), r=0.045, wheel_r=0.075)
    props.gauge(comp, (-3.19, 24.72, F + 0.82), (1, 0, 0), (0, 0, 1),
                r=0.065, needle_deg=64, mat_face="int_wall")
    # hose runs from the pack to the tiller, clipped to the deckhead
    red = [(3.35, 23.20, 0.62), (3.20, 23.90, 0.91),
           (2.55, 24.80, 1.00), (1.35, 25.65, 1.00),
           (0.55, 26.40, 0.95), (0.18, 26.92, -0.07)]
    blk = [(3.30, 23.30, 0.54), (3.12, 24.00, 0.85),
           (2.45, 24.92, 0.94), (1.25, 25.78, 0.94),
           (0.45, 26.50, 0.89), (0.10, 26.92, -0.13)]
    util.tube(comp, "int_red", red, 0.030, 8)
    util.tube(comp, "int_black", blk, 0.024, 7)
    for yy in (23.90, 24.80, 25.65, 26.40):
        util.box(comp, "int_steel", (1.9, yy, 1.03),
                 (0.10, 0.06, 0.08), color=0.65)
    # hand pump and reservoir for local control
    util.cyl(comp, "int_paint", (2.55, 26.20, F + 0.22),
             0.24, 0.44, axis=(0, 0, 1), seg=14, color=0.9)
    util.cyl(comp, "int_steel", (2.55, 26.20, F + 0.47),
             0.20, 0.06, axis=(0, 0, 1), seg=14, color=0.7)
    util.cyl_pts(comp, "int_steel", (2.55, 26.20, F + 0.50),
                 (2.55, 26.20, F + 0.64), 0.035, 8, color=0.7)
    util.cyl_pts(comp, "int_steel", (2.45, 26.20, F + 0.62),
                 (2.05, 26.12, F + 0.74), 0.020, 8, color=0.65)
    util.cyl(comp, "int_black", (2.02, 26.11, F + 0.75), 0.045, 0.16,
             axis=(1, 0, 0), seg=10)
    util.tube(comp, "int_black",
              [(2.55, 26.20, F + 0.50), (2.62, 26.35, F + 0.62),
               (2.65, 26.62, F + 0.55)], 0.016, 6)
    util.add_collider(comp, "hand_pump", (2.55, 26.20, F + 0.35),
                      (0.52, 0.52, 0.80), "fixture")


# ---------------------------------------------------------------------------
# Escape trunk in the low deckhead
# ---------------------------------------------------------------------------
def build_escape_trunk(comp):
    ex, ey = 1.35, 24.30
    util.cyl(comp, "int_steel", (ex, ey, F + 0.05), 0.40, 0.10,
             axis=(0, 0, 1), seg=22, color=0.66)
    util.torus(comp, "int_brass", (ex, ey, F + 0.10), 0.39, 0.016,
               axis=(0, 0, 1), maj=22, minor=5)
    for sx in (-0.28, 0.28):
        util.cyl_pts(comp, "int_steel", (ex + sx, ey, F + 0.10),
                     (ex + sx, ey, CEIL - 0.06), 0.022, 7, color=0.66)
    for k in range(6):
        z = F + 0.26 + k * 0.145
        util.cyl_pts(comp, "int_steel", (ex - 0.26, ey, z),
                     (ex + 0.26, ey, z), 0.018, 6, color=0.64)
    for z in (F + 0.55, F + 0.86):
        util.torus(comp, "int_steel", (ex, ey, z), 0.36, 0.012,
                   axis=(0, 0, 1), maj=16, minor=4, color=0.62)
    # yellow/black band on the bottom collar
    for k in range(8):
        a = 45 * k
        util.box(comp, "int_black",
                 (ex + math.cos(a * D2R) * 0.405,
                  ey + math.sin(a * D2R) * 0.405, F + 0.105),
                 (0.10, 0.018, 0.05), rot=(0, 0, a + 90), color=0.55)
    # coaming and hatch in the deckhead
    util.cyl(comp, "int_steel", (ex, ey, CEIL + 0.035), 0.43, 0.09,
             axis=(0, 0, 1), seg=20, color=0.68)
    util.cyl(comp, "int_steel", (ex, ey, CEIL - 0.010), 0.365, 0.030,
             axis=(0, 0, 1), seg=20, color=0.74)
    util.torus(comp, "int_black", (ex, ey, CEIL - 0.026), 0.365, 0.014,
               axis=(0, 0, 1), maj=20, minor=4, color=0.5)
    for k in range(6):
        a = 60 * k + 15
        util.box(comp, "int_brass",
                 (ex + math.cos(a * D2R) * 0.30,
                  ey + math.sin(a * D2R) * 0.30, CEIL - 0.035),
                 (0.055, 0.10, 0.030), rot=(0, 0, a), color=0.9)
    util.cyl_pts(comp, "int_steel", (ex, ey, CEIL - 0.03),
                 (ex, ey, CEIL - 0.12), 0.030, 8, color=0.65)
    props.handwheel(comp, (ex, ey, CEIL - 0.145), (0, 0, 1), r=0.175,
                    mat="int_emissive", spokes=3)
    props.sign_plate(comp, (ex, ey - 0.58, CEIL - 0.015), (0, 0, -1),
                     (0, 1, 0), "ESCAPE TRUNK - AFT CASING", w=0.55,
                     h=0.10, size=0.026, plate="int_red", ink="int_wall")
    props.sign_plate(comp, (ex + 0.47, ey, F + 0.72), (-1, 0, 0),
                     (0, 0, 1), "AFT ESCAPE", w=0.30, h=0.08, size=0.026,
                     plate="int_brass", ink="int_black")
    util.add_collider(comp, "aft_escape_trunk", (ex, ey, F + 0.65),
                      (0.92, 0.86, 1.60), "fixture")


# ---------------------------------------------------------------------------
# Instruments, bench and fittings
# ---------------------------------------------------------------------------
def build_instruments(comp):
    # instrument board on the starboard shell
    util.box(comp, "int_paint", (3.60, 25.55, F + 0.62),
             (0.06, 1.05, 0.88), color=0.9)
    for k, yy in enumerate((25.23, 25.87)):
        props.gauge(comp, (3.555, yy, F + 0.68), (-1, 0, 0), (0, 0, 1),
                    r=0.135, needle_deg=35 + 50 * k, mat_face="int_wall")
        util.torus(comp, "int_brass", (3.55, yy, F + 0.68), 0.18, 0.014,
                   axis=(1, 0, 0), maj=20, minor=4)
    props.sign_plate(comp, (3.54, 25.55, F + 1.02), (-1, 0, 0),
                     (0, 0, 1), "STERN PLANES - HYDRAULIC", w=0.56,
                     h=0.09, size=0.022, plate="int_brass", ink="int_black")
    props.sign_plate(comp, (3.54, 25.55, F + 0.20), (-1, 0, 0),
                     (0, 0, 1), "DEPTH / PLANE ANGLE", w=0.46, h=0.07,
                     size=0.020, plate="int_black", ink="int_wall")
    # big depth gauge close to the tiller
    props.gauge(comp, (3.46, 26.30, F + 0.55), (-1, 0, 0), (0, 0, 1),
                r=0.155, needle_deg=210, mat_face="int_wall")
    util.torus(comp, "int_brass", (3.455, 26.30, F + 0.55), 0.205, 0.016,
               axis=(1, 0, 0), maj=22, minor=5)
    props.sign_plate(comp, (3.45, 26.30, F + 0.86), (-1, 0, 0),
                     (0, 0, 1), "DEPTH - FEET", w=0.30, h=0.07,
                     size=0.024, plate="int_black", ink="int_wall")
    # low bench on the port side, clear of the deckhead
    bx, by = -3.10, 25.10
    util.box(comp, "int_paint", (bx, by, F + 0.40),
             (0.60, 1.40, 0.06), color=0.9)
    for sx in (-0.24, 0.24):
        for sy in (-0.62, 0.62):
            util.box(comp, "int_steel", (bx + sx, by + sy, F + 0.18),
                     (0.055, 0.055, 0.38), color=0.62)
    util.box(comp, "int_steel", (bx, by, F + 0.14),
             (0.54, 1.28, 0.035), color=0.6)
    # tools and a coil of hose on the bench
    util.box(comp, "int_black", (bx + 0.10, by - 0.35, F + 0.44),
             (0.26, 0.16, 0.04), color=0.7)
    for k in range(3):
        util.cyl(comp, "int_steel", (bx - 0.04 + k * 0.07, by + 0.10, F + 0.46),
                 0.012, 0.20, axis=(0, 1, 0), seg=6, color=0.7)
    for k in range(3):
        util.torus(comp, "int_black", (bx, by + 0.42, F + 0.47 + k * 0.025),
                   0.16, 0.014, axis=(0, 0, 1), maj=16, minor=4)
    util.add_collider(comp, "aft_bench", (bx, by, F + 0.35),
                      (0.66, 1.46, 0.80), "fixture")
    # shelf above the bench, kept below the deckhead
    util.box(comp, "int_steel", (-3.42, 25.10, F + 1.00),
             (0.26, 1.35, 0.035), color=0.65)
    for k in range(4):
        util.box(comp, "int_black", (-3.42, 24.60 + k * 0.33, F + 1.09),
                 (0.20, 0.24, 0.14), color=0.75)
    # flush inspection plate in the deck, port side of the aisle
    util.cyl(comp, "int_black", (-1.35, 22.80, F + 0.008), 0.30, 0.016,
             axis=(0, 0, 1), seg=20, color=0.55)
    util.torus(comp, "int_brass", (-1.35, 22.80, F + 0.017), 0.30, 0.012,
               axis=(0, 0, 1), maj=20, minor=4)
    for k in range(4):
        a = 45 + 90 * k
        util.box(comp, "int_brass",
                 (-1.35 + math.cos(a * D2R) * 0.21,
                  22.80 + math.sin(a * D2R) * 0.21, F + 0.020),
                 (0.05, 0.08, 0.02), rot=(0, 0, a), color=0.9)
    props.sign_plate(comp, (-1.35, 22.80, F + 0.010), (0, 0, 1),
                     (0, -1, 0), "BILGE ACCESS", w=0.24, h=0.05,
                     size=0.018, plate="int_black", ink="int_wall")
    # stowed breathing set and spare hose beside the escape trunk
    util.cyl(comp, "int_steel", (2.20, 23.55, F + 0.42), 0.11, 0.55,
             axis=(0, 0, 1), seg=12, color=0.7)
    util.cyl(comp, "int_black", (2.20, 23.55, F + 0.72), 0.05, 0.10,
             axis=(0, 0, 1), seg=8)
    util.tube(comp, "int_black",
              [(2.20, 23.55, F + 0.74), (2.12, 23.45, F + 0.92),
               (2.02, 23.32, F + 0.72)], 0.014, 6)
    util.torus(comp, "int_brass", (2.20, 23.55, F + 0.47), 0.14, 0.012,
               axis=(0, 0, 1), maj=12, minor=4)
    util.tube(comp, "int_red",
              [(2.05, 23.75, F + 0.02), (1.95, 24.10, F + 0.10),
               (2.10, 24.45, F + 0.02)], 0.020, 6)


# ---------------------------------------------------------------------------
# Lighting and atmosphere
# ---------------------------------------------------------------------------
def build_lighting(comp):
    for yy in (22.55, 25.35):
        # Flush, not pendant: the aft deckhead is only 2.05 m above the deck.
        util.box(comp, "int_steel", (0.0, yy, CEIL - 0.015),
                 (0.24, 0.72, 0.03), color=0.68)
        util.box(comp, "int_emissive", (0.0, yy, CEIL - 0.033),
                 (0.17, 0.62, 0.005), color=1.0)
    props.red_night_light(comp, (0.0, 21.18, 0.42), (0, 1, 0))
    # bulkhead work lamp over the bench
    util.cyl_pts(comp, "int_black", (-3.48, 25.55, F + 0.98),
                 (-3.30, 25.48, F + 1.08), 0.008, 5)
    util.cyl(comp, "int_paint", (-3.27, 25.46, F + 1.03), 0.085, 0.10,
             axis=(0.6, 0, 0.8), seg=12, r2=0.03, color=0.9)
    util.cyl(comp, "int_emissive", (-3.23, 25.45, F + 0.98), 0.055, 0.03,
             axis=(0.6, 0, 0.8), seg=10)
    # small red lamp at the tiller
    util.cyl(comp, "int_black", (0.0, 27.28, F + 0.50), 0.045, 0.07,
             axis=(0, 0, 1), seg=8)
    util.cyl(comp, "int_red", (0.0, 27.28, F + 0.56), 0.055, 0.035,
             axis=(0, 0, 1), seg=10, color=1.0)


# ---------------------------------------------------------------------------
def build(comp):
    build_tiller(comp)
    build_hydraulics(comp)
    build_escape_trunk(comp)
    build_instruments(comp)
    build_lighting(comp)
