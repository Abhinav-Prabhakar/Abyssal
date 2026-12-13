"""Sonar & torpedo room: four tubes, eight reloads, loading rail and survey consoles."""
from __future__ import annotations

import math

from mathutils import Vector

from . import util, config, props

V = Vector
D2R = math.pi / 180.0
TAU = math.pi * 2.0

F = config.UPPER_Z
CEIL = config.CEIL_UPPER

WALL_Y = -27.44          # forward torpedo bulkhead face
TUBE_Y = -25.00
TUBE_LEN = 4.72
TUBE_R = 0.30


# ---------------------------------------------------------------------------
# Torpedo tubes
# ---------------------------------------------------------------------------
def _muzzle(comp, x, z, tag):
    y = WALL_Y + 0.10
    util.cyl(comp, "int_black", (x, y, z), 0.225, 0.028,
             axis=(0, 1, 0), seg=20, color=0.55)
    util.torus(comp, "int_brass", (x, y + 0.015, z), 0.285, 0.022,
               axis=(0, 1, 0), maj=22, minor=5)
    # hinge lugs and dogs on the muzzle door
    for sx in (-1, 1):
        util.box(comp, "int_steel", (x + sx * 0.285, y + 0.012, z - 0.04),
                 (0.09, 0.05, 0.16), color=0.7)
        util.cyl(comp, "int_steel", (x + sx * 0.285, y + 0.045, z + 0.05),
                 0.018, 0.20, axis=(0, 0, 1), seg=8, color=0.65)
    for k in range(4):
        a = 45 + 90 * k
        cx = x + math.cos(a * D2R) * 0.185
        cz = z + math.sin(a * D2R) * 0.185
        util.box(comp, "int_brass", (cx, y + 0.035, cz),
                 (0.045, 0.045, 0.10), rot=(0, a, 0), color=0.9)
    util.cyl(comp, "int_brass", (x, y + 0.05, z), 0.045, 0.045,
             axis=(0, 1, 0), seg=10)
    # number plate on the wall above the muzzle
    props.sign_plate(comp, (x, y + 0.02, z + 0.46), (0, 1, 0), (0, 0, 1),
                     tag, w=0.28, h=0.10, size=0.055,
                     plate="int_brass", ink="int_black")


def build_tubes(comp):
    defs = [
        (-1, -1.55, 1.00, "TUBE 1"),
        (1, 1.55, 1.00, "TUBE 2"),
        (-1, -2.05, -0.20, "TUBE 3"),
        (1, 2.05, -0.20, "TUBE 4"),
    ]
    for side, x, z, tag in defs:
        props.torpedo_tube(comp, (x, TUBE_Y, z), axis=(0, -1, 0),
                           length=TUBE_LEN, r=TUBE_R)
        _muzzle(comp, x, z, tag)
        util.add_collider(comp, f"torpedo_tube_{tag[-1]}",
                          (x, TUBE_Y, z), (0.74, TUBE_LEN + 0.10, 0.74),
                          "machinery")
        # red service band near the breech
        util.torus(comp, "int_red", (x, -22.95, z), TUBE_R + 0.006, 0.013,
                   axis=(0, 1, 0), maj=18, minor=4)
        for yy in (-26.55, -23.25):
            if z > 0.5:
                # hanger from the deckhead
                util.torus(comp, "int_steel", (x, yy, z), TUBE_R + 0.035,
                           0.018, axis=(0, 1, 0), maj=18, minor=4, color=0.65)
                util.cyl_pts(comp, "int_steel", (x, yy, z + TUBE_R + 0.04),
                             (x, yy, CEIL - 0.02), 0.016, 6, color=0.65)
                util.box(comp, "int_steel", (x, yy, CEIL - 0.04),
                         (0.16, 0.14, 0.05), color=0.62)
            else:
                # pedestal from the deck
                util.box(comp, "int_steel", (x, yy, F + 0.14),
                         (0.26, 0.16, 0.28), color=0.66)
                util.box(comp, "int_steel", (x, yy, z - TUBE_R - 0.03),
                         (0.42, 0.16, 0.06), color=0.68)
                util.torus(comp, "int_steel", (x, yy, z), TUBE_R + 0.035,
                           0.018, axis=(0, 1, 0), maj=18, minor=4, color=0.65)
                util.box(comp, "int_black", (x, yy, F + 0.006),
                         (0.42, 0.26, 0.014), color=0.6)
        # breech operating handwheel is at the aft end; add its guard
        util.box(comp, "int_steel", (x, -22.52, z + 0.02),
                 (0.58, 0.05, 0.05), color=0.62)
        side_name = "PORT" if side < 0 else "STBD"
        props.sign_plate(comp, (x + side * 0.02, -22.78, z + 0.43),
                         (0, 1, 0), (0, 0, 1), f"{side_name} - SURVEY",
                         w=0.38, h=0.08, size=0.026,
                         plate="int_paper", ink="int_black")


# ---------------------------------------------------------------------------
# Eight reload torpedoes in two racks
# ---------------------------------------------------------------------------
def _v_saddle(comp, x, y, z):
    for dx, ang in ((-0.145, -32), (0.145, 32)):
        util.box(comp, "int_black", (x + dx, y, z),
                 (0.17, 0.12, 0.030), rot=(0, ang, 0), color=0.85)


def build_racks(comp):
    for side in (-1, 1):
        x = side * 2.70
        # three portal frames
        for yy in (-25.65, -23.00, -20.35):
            for dx in (-0.30, 0.30):
                util.box(comp, "int_steel", (x + dx, yy, F + 0.50),
                         (0.07, 0.09, 1.00), color=0.66)
            util.box(comp, "int_steel", (x, yy, F + 0.98),
                     (0.70, 0.09, 0.06), color=0.66)
            util.box(comp, "int_steel", (x, yy, F + 0.06),
                     (0.70, 0.09, 0.07), color=0.60)
            for dx in (-0.30, 0.30):
                util.box(comp, "int_brass", (x + dx, yy, F + 0.03),
                         (0.12, 0.14, 0.02), color=0.9)
        # longitudinal rails for the upper tier
        for dx in (-0.23, 0.23):
            util.box(comp, "int_steel", (x + dx, -22.98, F + 0.86),
                     (0.06, 5.48, 0.06), color=0.68)
        # four cradles on the lower tier
        cradle_y = (-25.35, -23.25, -22.70, -20.60)
        for yy in cradle_y:
            props.cradle(comp, (x, yy, F), width=0.62)
        # V blocks for the upper tier
        for yy in cradle_y:
            _v_saddle(comp, x, yy, F + 0.885)
        # eight torpedoes: two rows of four (two tiers x two lengths)
        for yc in (-24.30, -21.65):
            for zc in (-0.32, 0.25):
                props.torpedo(comp, (x, yc, zc), axis=(0, -1, 0),
                              length=2.6, r=0.26)
                for dy in (-0.86, 0.86):
                    util.torus(comp, "int_black", (x, yc + dy, zc),
                               0.272, 0.010, axis=(0, 1, 0), maj=16,
                               minor=4, color=0.55)
                    util.box(comp, "int_steel", (x, yc + dy, zc + 0.27),
                             (0.08, 0.06, 0.035), color=0.65)
        # rack stencil facing the aisle
        props.sign_plate(comp, (x - side * 0.365, -20.52, F + 0.93),
                         (-side, 0, 0), (0, 0, 1), "SURVEY / DRILL",
                         w=0.44, h=0.10, size=0.028,
                         plate="int_paper", ink="int_black")
        # a rolled canvas cover parked on the top rail
        util.cyl(comp, "int_wall", (x, -20.65, F + 1.10),
                 0.085, 0.72, axis=(0, 1, 0), seg=10, color=0.94)
        for yy in (-20.95, -20.35):
            util.torus(comp, "int_black", (x, yy, F + 1.10), 0.095, 0.010,
                       axis=(0, 1, 0), maj=12, minor=4, color=0.55)
        util.add_collider(comp, f"torpedo_rack_{side}",
                          (x, -22.98, F + 0.62), (0.84, 5.55, 1.52),
                          "machinery")


# ---------------------------------------------------------------------------
# Sonar blister access, escape hatch
# ---------------------------------------------------------------------------
def build_sonar_hatch(comp):
    cx, cz = 0.0, 0.10
    y = WALL_Y + 0.10
    # heavy bolted coaming
    util.torus(comp, "int_steel", (cx, y, cz), 0.60, 0.035,
               axis=(0, 1, 0), maj=26, minor=6, color=0.62)
    util.cyl(comp, "int_steel", (cx, y + 0.015, cz), 0.52, 0.045,
             axis=(0, 1, 0), seg=26, color=0.72)
    util.cyl(comp, "int_glass", (cx, y + 0.045, cz), 0.31, 0.018,
             axis=(0, 1, 0), seg=24, color=0.30)
    util.torus(comp, "int_brass", (cx, y + 0.058, cz), 0.31, 0.020,
               axis=(0, 1, 0), maj=24, minor=5)
    # eight dogs
    for k in range(8):
        a = 22.5 + 45 * k
        px = cx + math.cos(a * D2R) * 0.44
        pz = cz + math.sin(a * D2R) * 0.44
        util.box(comp, "int_brass", (px, y + 0.045, pz),
                 (0.05, 0.05, 0.13), rot=(0, a, 0), color=0.9)
        util.cyl(comp, "int_steel", (px, y + 0.075, pz),
                 0.012, 0.04, axis=(0, 1, 0), seg=6, color=0.6)
    # hinge block and central wheel
    util.box(comp, "int_steel", (0.56, y + 0.02, cz),
             (0.14, 0.12, 0.34), color=0.65)
    for zz in (cz - 0.12, cz + 0.12):
        util.cyl(comp, "int_steel", (0.55, y + 0.06, zz), 0.035, 0.14,
                 axis=(0, 0, 1), seg=8, color=0.62)
    props.handwheel(comp, (cx, y + 0.13, cz), (0, 1, 0), r=0.155,
                    mat="int_brass", spokes=4)
    # cable conduit climbing to the deckhead
    util.cyl_pts(comp, "int_steel", (0.46, y + 0.02, cz + 0.52),
                 (0.46, y + 0.02, 1.12), 0.030, 7, color=0.65)
    util.tube(comp, "int_black",
              [(0.46, y + 0.02, 1.10), (0.40, -27.28, 1.45),
               (0.18, -27.10, 1.60)], 0.020, 6)
    props.sign_plate(comp, (cx, y + 0.03, 0.86), (0, 1, 0), (0, 0, 1),
                     "SONAR BLISTER", w=0.46, h=0.10, size=0.030,
                     plate="int_brass", ink="int_black")
    props.sign_plate(comp, (cx, y + 0.03, 0.72), (0, 1, 0), (0, 0, 1),
                     "DOGS 8 - KEEP DOGGED", w=0.50, h=0.08, size=0.024,
                     plate="int_black", ink="int_wall")
    props.red_night_light(comp, (0.86, y + 0.03, 0.55), (0, 1, 0))


def build_escape(comp):
    cx, cy = 0.0, -26.90
    props.escape_hatch(comp, (cx, cy), F, r=0.36, wheel_r=0.22)
    # hazard ring around the coaming
    for k in range(12):
        a = 30 * k
        util.box(comp, "int_black",
                 (cx + math.cos(a * D2R) * 0.485,
                  cy + math.sin(a * D2R) * 0.485, F + 0.004),
                 (0.13, 0.022, 0.006), rot=(0, 0, a + 90), color=0.6)
    # flat placard on the deck just aft of the hatch
    props.sign_plate(comp, (cx, cy + 0.60, F + 0.012), (0, 0, 1),
                     (0, -1, 0), "ESCAPE HATCH - BOW LOCKOUT",
                     w=0.66, h=0.11, size=0.030,
                     plate="int_red", ink="int_wall")
    props.sign_plate(comp, (0.0, WALL_Y + 0.10, -0.62), (0, 1, 0),
                     (0, 0, 1), "BOW LOCKOUT BELOW - 1 m TRUNK",
                     w=0.54, h=0.09, size=0.024,
                     plate="int_brass", ink="int_black")
    util.add_collider(comp, "bow_escape", (cx, cy, F + 0.12),
                      (1.02, 1.02, 0.22), "fixture", False)


# ---------------------------------------------------------------------------
# Survey / fire-control consoles
# ---------------------------------------------------------------------------
def _survey_console(comp, x, crt=True, tag="FC"):
    yw = -19.86
    # cabinet and desk top
    util.box(comp, "int_paint", (x, yw - 0.20, F + 0.40),
             (1.18, 0.40, 0.80), bevel=0.010, segments=1, color=0.92)
    util.box(comp, "int_black", (x, yw - 0.398, F + 0.38),
             (1.04, 0.012, 0.62), color=0.55)
    util.box(comp, "int_black", (x, yw - 0.21, F + 0.815),
             (1.24, 0.45, 0.035), color=0.85)
    util.box(comp, "int_steel", (x, yw - 0.225, F + 0.865),
             (1.26, 0.05, 0.045), color=0.68)
    # dead-front instrument panel
    util.box(comp, "int_paint", (x, yw - 0.155, F + 1.10),
             (1.12, 0.11, 0.46), bevel=0.008, segments=1, color=0.94)
    util.box(comp, "int_steel", (x, yw - 0.218, F + 0.90),
             (1.16, 0.05, 0.045), color=0.66)
    if crt:
        # CRT hood and screen
        util.box(comp, "int_black", (x, yw - 0.245, F + 1.12),
                 (0.50, 0.10, 0.36), bevel=0.010, segments=1, color=0.82)
        util.box(comp, "int_glass", (x, yw - 0.301, F + 1.12),
                 (0.36, 0.006, 0.24), color=0.85)
        for zz in (-0.06, 0.0, 0.06):
            util.box(comp, "int_emissive", (x - 0.02, yw - 0.305, F + 1.12 + zz),
                     (0.22 - abs(zz), 0.004, 0.008), color=0.85)
        for sx in (-1, 1):
            util.box(comp, "int_steel", (x + sx * 0.195, yw - 0.30, F + 1.12),
                     (0.025, 0.02, 0.30), color=0.65)
        util.box(comp, "int_steel", (x, yw - 0.30, F + 1.12 + 0.185),
                 (0.42, 0.02, 0.025), color=0.65)
        util.box(comp, "int_steel", (x, yw - 0.30, F + 1.12 - 0.185),
                 (0.42, 0.02, 0.025), color=0.65)
        # analog repeaters flanking the tube
        for sx in (-1, 1):
            for dz in (-0.04, 0.12):
                props.gauge(comp, (x + sx * 0.39, yw - 0.218, F + 1.06 + dz),
                            (0, -1, 0), (0, 0, 1), r=0.050,
                            needle_deg=20 + 40 * (sx + 1) + 30 * dz)
        props.sign_plate(comp, (x - 0.37, yw - 0.222, F + 0.98),
                         (0, -1, 0), (0, 0, 1), "DEPTH",
                         w=0.14, h=0.035, size=0.018,
                         plate="int_brass", ink="int_black")
        props.sign_plate(comp, (x + 0.37, yw - 0.222, F + 0.98),
                         (0, -1, 0), (0, 0, 1), "SPEED",
                         w=0.14, h=0.035, size=0.018,
                         plate="int_brass", ink="int_black")
    else:
        # plotting board: sloped chart desk with repeaters over it
        util.box(comp, "int_black", (x, yw - 0.255, F + 1.10),
                 (1.06, 0.34, 0.035), rot=(-24, 0, 0), color=0.6)
        util.box(comp, "int_paper", (x, yw - 0.31, F + 1.115),
                 (0.80, 0.30, 0.006), rot=(-24, 0, 0), color=0.98)
        # chart grid and a pencilled track
        for k in range(5):
            util.box(comp, "int_black", (x - 0.32 + k * 0.16, yw - 0.316,
                                         F + 1.118),
                     (0.004, 0.24, 0.001), rot=(-24, 0, 0), color=0.5)
        util.tube(comp, "int_red",
                  [(x - 0.25, yw - 0.318, F + 1.10),
                   (x - 0.05, yw - 0.330, F + 1.115),
                   (x + 0.16, yw - 0.320, F + 1.125),
                   (x + 0.30, yw - 0.330, F + 1.10)], 0.004, 4)
        for sx in (-1, 1):
            props.gauge(comp, (x + sx * 0.40, yw - 0.218, F + 1.13),
                        (0, -1, 0), (0, 0, 1), r=0.045,
                        needle_deg=30 + 50 * (sx + 1))
        props.sign_plate(comp, (x, yw - 0.22, F + 0.97),
                         (0, -1, 0), (0, 0, 1), "SURVEY PLOT",
                         w=0.30, h=0.07, size=0.022,
                         plate="int_paper", ink="int_black")
    # toggles under the panel
    for k in range(5):
        props.toggle(comp, (x - 0.24 + k * 0.12, yw - 0.218,
                            F + 0.90), (0, -1, 0), (0, 0, 1),
                     guard=(k == 2))
    # brass tag strip
    props.sign_plate(comp, (x, yw - 0.218, F + 0.84),
                     (0, -1, 0), (0, 0, 1),
                     "FIRE CONTROL - SURVEY", w=0.42, h=0.05, size=0.016,
                     plate="int_brass", ink="int_black")
    # desk clutter: chart, dividers and coffee tin
    util.box(comp, "int_paper", (x - 0.14, yw - 0.21, F + 0.838),
             (0.50, 0.28, 0.006), color=0.96)
    for a in (-18, 18):
        util.box(comp, "int_brass", (x - 0.14, yw - 0.21, F + 0.846),
                 (0.008, 0.20, 0.004), rot=(0, 0, a), color=0.95)
    props.coffee_tin(comp, (x + 0.40, yw - 0.26, F + 0.833))
    util.box(comp, "int_black", (x + 0.10, yw - 0.14, F + 0.842),
             (0.012, 0.15, 0.008), rot=(0, 0, 8), color=0.8)
    # gooseneck work lamp
    util.cyl_pts(comp, "int_black", (x + 0.50, yw - 0.08, F + 0.90),
                 (x + 0.42, yw - 0.22, F + 1.42), 0.008, 5)
    util.cyl(comp, "int_paint", (x + 0.40, yw - 0.24, F + 1.40),
             0.075, 0.09, axis=(0, 0, 1), seg=12, r2=0.03, color=0.92)
    util.cyl(comp, "int_emissive", (x + 0.40, yw - 0.24, F + 1.355),
             0.048, 0.025, axis=(0, 0, 1), seg=10)
    # stool
    props.seat(comp, (x, yw - 0.62, F), face_dir=(0, 1, 0), leather=False,
               pedestal=True, arms=False, high_back=False, collider=False)
    util.add_collider(comp, f"survey_console_{tag}", (x, yw - 0.20, F + 0.60),
                      (1.34, 0.60, 1.50), "fixture")


def build_consoles(comp):
    _survey_console(comp, 1.55, crt=True, tag="stbd")
    _survey_console(comp, -1.55, crt=False, tag="port")


# ---------------------------------------------------------------------------
# Loading rail, stores and atmosphere
# ---------------------------------------------------------------------------
def build_loading_rail(comp):
    xb = -0.95
    z0 = 1.55
    y0, y1 = -27.15, -20.55
    yc = (y0 + y1) * 0.5
    # I-beam
    util.box(comp, "int_paint", (xb, yc, z0 + 0.07),
             (0.19, y1 - y0, 0.018), color=0.9)
    util.box(comp, "int_paint", (xb, yc, z0 - 0.07),
             (0.19, y1 - y0, 0.018), color=0.9)
    util.box(comp, "int_paint", (xb, yc, z0),
             (0.024, y1 - y0, 0.11), color=0.85)
    for yy in (y0, y1):
        util.box(comp, "int_steel", (xb, yy, z0 + 0.12),
                 (0.10, 0.10, 0.16), color=0.65)
        util.cyl_pts(comp, "int_steel", (xb, yy, z0 + 0.18),
                     (xb, yy, CEIL - 0.02), 0.010, 5, color=0.62)
        util.box(comp, "int_steel", (xb, yy, CEIL - 0.04),
                 (0.18, 0.16, 0.05), color=0.6)
    # trolley and short chain
    props.chain_hoist(comp, (xb, -26.02, z0 - 0.09), drop=0.10)
    # end stops and SWL plate
    for yy in (y0 + 0.12, y1 - 0.12):
        util.box(comp, "int_red", (xb, yy, z0 + 0.06),
                 (0.22, 0.04, 0.06), color=0.9)
    props.sign_plate(comp, (xb + 0.10, -24.4, z0 + 0.02),
                     (1, 0, 0), (0, 0, 1), "SWL 2 T", w=0.20, h=0.06,
                     size=0.026, plate="int_brass", ink="int_black")


def build_stores(comp):
    # fire extinguisher on the aft wall, outboard of the console
    x, y = 2.42, -19.94
    util.cyl(comp, "int_red", (x, y, F + 0.55), 0.125, 0.62,
             axis=(0, 0, 1), seg=14)
    util.sphere(comp, "int_red", (x, y, F + 0.86), 0.125, 12, 5,
                scale=(1, 1, 0.55))
    util.cyl(comp, "int_brass", (x, y, F + 0.98), 0.040, 0.10,
             axis=(0, 0, 1), seg=8)
    props.handwheel(comp, (x, y, F + 1.03), (0, 0, 1), r=0.050,
                    mat="int_black", spokes=2)
    util.tube(comp, "int_black",
              [(x + 0.10, y - 0.02, F + 0.88), (x + 0.16, y - 0.10, F + 0.60),
               (x + 0.12, y - 0.14, F + 0.35)], 0.014, 6)
    util.box(comp, "int_steel", (x, y, F + 0.12), (0.24, 0.24, 0.06),
             color=0.6)
    props.sign_plate(comp, (x, y + 0.02, F + 1.12), (0, 1, 0), (0, 0, 1),
                     "CO2", w=0.18, h=0.07, size=0.03,
                     plate="int_red", ink="int_wall")
    # hemp line coiled on the forward wall beside the sonar hatch
    for k in range(3):
        util.torus(comp, "int_paper", (-1.36, WALL_Y + 0.11 + k * 0.003, 0.30),
                   0.16, 0.020, axis=(0, 1, 0), maj=18, minor=5, color=0.9)
    util.cyl(comp, "int_brass", (-1.36, WALL_Y + 0.09, 0.50), 0.020, 0.24,
             axis=(0, 1, 0), seg=8)
    props.sign_plate(comp, (-1.36, WALL_Y + 0.115, 0.60), (0, 1, 0),
                     (0, 0, 1), "HEMP", w=0.16, h=0.06, size=0.022,
                     plate="int_brass", ink="int_black")
    # grease can and bucket near the starboard rack foot
    util.cyl(comp, "int_steel", (2.25, -20.05, F + 0.13), 0.10, 0.26,
             axis=(0, 0, 1), seg=12, color=0.72)
    util.cyl(comp, "int_brass", (2.25, -20.05, F + 0.27), 0.104, 0.03,
             axis=(0, 0, 1), seg=12)
    util.cyl(comp, "int_steel", (2.48, -20.32, F + 0.16), 0.13, 0.32,
             axis=(0, 0, 1), seg=14, color=0.7)
    util.torus(comp, "int_steel", (2.48, -20.32, F + 0.34), 0.13, 0.008,
               axis=(0, 0, 1), maj=14, minor=4, color=0.65)
    # floor runner down the working aisle
    util.box(comp, "int_black", (0.10, -22.90, F + 0.006),
             (1.15, 5.30, 0.012), color=0.55)
    for k in range(9):
        util.box(comp, "int_black", (0.10, -25.35 + k * 0.56, F + 0.013),
                 (1.05, 0.04, 0.002), color=0.35)
    # brass tie-down rings
    for x, y in ((-1.8, -20.20), (1.8, -20.20), (-1.8, -25.85), (1.8, -25.85)):
        util.torus(comp, "int_brass", (x, y, F + 0.016), 0.055, 0.012,
                   axis=(0, 0, 1), maj=12, minor=4)


# ---------------------------------------------------------------------------
# Lighting
# ---------------------------------------------------------------------------
def build_lighting(comp):
    for yy in (-21.35, -24.25, -26.55):
        props.dome_light(comp, (0, yy, CEIL), normal=(0, 0, -1), r=0.145)
    props.cage_lamp(comp, (1.20, -20.80, CEIL), drop=0.24, r=0.12)
    props.cage_lamp(comp, (-1.20, -21.30, CEIL), drop=0.28, r=0.12)
    props.red_night_light(comp, (0.92, -19.92, 0.32), (0, 1, 0))


# ---------------------------------------------------------------------------
def build(comp):
    build_tubes(comp)
    build_racks(comp)
    build_sonar_hatch(comp)
    build_escape(comp)
    build_consoles(comp)
    build_loading_rail(comp)
    build_stores(comp)
    build_lighting(comp)
