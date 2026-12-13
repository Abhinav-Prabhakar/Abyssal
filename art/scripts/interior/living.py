"""Living spaces: wardroom, galley, cabins, head, lower berths, mess, laundry."""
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


def _wall_x(y, z, side, inset=0.035):
    return side * (util.half_width(y, z) - inset)


# ---------------------------------------------------------------------------
# Partition walls with cabin doors
# ---------------------------------------------------------------------------
def _door_frame(comp, fixed, yc, w, z0, h, axis="x", mat="int_brass"):
    """Frame + open leaf for a cabin door. axis 'x' = wall normal X."""
    if axis == "x":
        for sy in (-1, 1):
            util.box(comp, "int_steel", (fixed, yc + sy * (w * 0.5 + 0.03),
                                        z0 + h * 0.5),
                     (0.10, 0.06, h + 0.06), color=0.72)
        util.box(comp, "int_steel", (fixed, yc, z0 + h + 0.03),
                 (0.10, w + 0.12, 0.06), color=0.72)
        util.box(comp, "int_brass", (fixed, yc + w * 0.5 - 0.10,
                                     z0 + 1.02),
                 (0.12, 0.025, 0.24), color=0.9)
        # leaf flat against the wall, opening aft
        lx = fixed + 0.075
        util.box(comp, "int_laminate", (lx, yc + w, z0 + h * 0.5),
                 (0.035, w - 0.04, h - 0.05), bevel=0.008,
                 segments=1, color=0.96)
        util.box(comp, "int_black", (lx + 0.022, yc + w,
                                     z0 + h * 0.5),
                 (0.004, w - 0.12, h - 0.15))
        props.handwheel(comp, (lx + 0.03, yc + w + 0.26, z0 + 1.02),
                        (1, 0, 0), r=0.045, mat="int_brass", spokes=3)
    else:
        for sx in (-1, 1):
            util.box(comp, "int_steel", (yc + sx * (w * 0.5 + 0.03), fixed,
                                        z0 + h * 0.5),
                     (0.06, 0.10, h + 0.06), color=0.72)
        util.box(comp, "int_steel", (yc, fixed, z0 + h + 0.03),
                 (w + 0.12, 0.10, 0.06), color=0.72)
        util.box(comp, "int_brass", (yc + w * 0.5 - 0.10, fixed,
                                     z0 + 1.02),
                 (0.025, 0.12, 0.24), color=0.9)
        ly = fixed + 0.075
        util.box(comp, "int_laminate", (yc + w, ly, z0 + h * 0.5),
                 (w - 0.04, 0.035, h - 0.05), bevel=0.008,
                 segments=1, color=0.96)
        props.handwheel(comp, (yc + w + 0.26, ly + 0.03, z0 + 1.02),
                        (0, 1, 0), r=0.045, mat="int_brass", spokes=3)


def _ywall(comp, x, y0, y1, doors, z0, z1, thick=0.06):
    """Wall in the YZ plane at fixed x, with door gaps [(y_center, w, h)]."""
    spans = [(y0, y1)]
    for (yc, w, h) in doors:
        a, b = yc - w * 0.5, yc + w * 0.5
        new = []
        for (s0, s1) in spans:
            if b <= s0 or a >= s1:
                new.append((s0, s1))
            else:
                if a > s0:
                    new.append((s0, a))
                if b < s1:
                    new.append((b, s1))
        spans = new
    for (a, b) in spans:
        if b - a < 0.04:
            continue
        util.box(comp, "int_wall", (x, (a + b) * 0.5, (z0 + z1) * 0.5),
                 (thick, b - a, z1 - z0), color=0.98)
        util.add_collider(comp, f"part_x{x:.2f}_{a:.2f}",
                          (x, (a + b) * 0.5, (z0 + z1) * 0.5),
                          (thick + 0.04, b - a, z1 - z0), "wall", True)
    for (yc, w, h) in doors:
        if z0 + h < z1 - 0.02:
            util.box(comp, "int_wall", (x, yc, (z0 + h + z1) * 0.5),
                     (thick, w, z1 - z0 - h), color=0.98)
            util.add_collider(comp, f"part_lintel_{x:.2f}_{yc:.2f}",
                              (x, yc, (z0 + h + z1) * 0.5),
                              (thick + 0.04, w, z1 - z0 - h), "wall", True)
        _door_frame(comp, x, yc, w, z0, h, axis="x")


def _xwall(comp, y, x0, x1, doors, z0, z1, thick=0.06):
    """Wall in the XZ plane at fixed y, with door gaps [(x_center, w, h)]."""
    spans = [(x0, x1)]
    for (xc, w, h) in doors:
        a, b = xc - w * 0.5, xc + w * 0.5
        new = []
        for (s0, s1) in spans:
            if b <= s0 or a >= s1:
                new.append((s0, s1))
            else:
                if a > s0:
                    new.append((s0, a))
                if b < s1:
                    new.append((b, s1))
        spans = new
    for (a, b) in spans:
        if b - a < 0.04:
            continue
        util.box(comp, "int_wall", ((a + b) * 0.5, y, (z0 + z1) * 0.5),
                 (b - a, thick, z1 - z0), color=0.98)
        util.add_collider(comp, f"part_y{y:.2f}_{a:.2f}",
                          ((a + b) * 0.5, y, (z0 + z1) * 0.5),
                          (b - a, thick + 0.04, z1 - z0), "wall", True)
    for (xc, w, h) in doors:
        if z0 + h < z1 - 0.02:
            util.box(comp, "int_wall", (xc, y, (z0 + h + z1) * 0.5),
                     (w, thick, z1 - z0 - h), color=0.98)
            util.add_collider(comp, f"part_lintel_y{y:.2f}_{xc:.2f}",
                              (xc, y, (z0 + h + z1) * 0.5),
                              (w, thick + 0.04, z1 - z0 - h), "wall", True)
        _door_frame(comp, y, xc, w, z0, h, axis="y")


# ---------------------------------------------------------------------------
# Upper living
# ---------------------------------------------------------------------------
def build_wardroom(comp):
    # table with benches (six seats)
    props.table(comp, (-0.80, -4.20, F), size=(1.20, 2.10, 0.07),
                top_z=0.87, face_dir=(0, 1, 0), material="int_teak",
                name="ward_table")
    props.bench(comp, (-1.85, -4.20, F), length=2.10, face_dir=(1, 0, 0),
                leather=True, name="ward_bench_port")
    props.bench(comp, (0.25, -4.20, F), length=2.10, face_dir=(-1, 0, 0),
                leather=True, name="ward_bench_stbd")
    top = F + 0.87
    # oilcloth, plates, mugs and cutlery
    util.box(comp, "int_wall", (-0.80, -4.20, top + 0.006),
             (1.06, 1.94, 0.006), color=0.97)
    for i, (xx, yy) in enumerate(((-1.14, -4.95), (-0.46, -4.95),
                                  (-1.14, -4.20), (-0.46, -4.20),
                                  (-1.14, -3.45), (-0.46, -3.45))):
        util.cyl(comp, "int_wall", (xx, yy, top + 0.020), 0.115, 0.016,
                 axis=(0, 0, 1), seg=18, color=1.0)
        util.cyl(comp, "int_brass", (xx, yy, top + 0.031), 0.080, 0.004,
                 axis=(0, 0, 1), seg=16)
        props.mug(comp, (xx + 0.16, yy + 0.10, top + 0.045), scale=0.85)
        util.box(comp, "int_steel", (xx - 0.18, yy, top + 0.015),
                 (0.03, 0.14, 0.006), rot=(0, 0, 10), color=0.7)
    # bread board and a bowl of fruit (brass rivets for fruit)
    util.box(comp, "int_teak", (-0.60, -3.15, top + 0.012),
             (0.42, 0.30, 0.022), bevel=0.008)
    util.cyl(comp, "int_wall", (-0.60, -3.15, top + 0.05), 0.11, 0.06,
             axis=(0, 0, 1), seg=18, color=0.95)
    for k in range(5):
        a = TAU * k / 5
        util.sphere(comp, "int_brass",
                    (-0.60 + math.cos(a) * 0.05, -3.15 + math.sin(a) * 0.05,
                     top + 0.085), 0.035, 8, 5)
    # sideboard against the port hull
    props.counter(comp, (-3.35, -4.40, F), size=(1.70, 0.50, 0.90),
                  yaw_deg=-90, top_mat="int_teak", doors=2)
    util.add_collider(comp, "sideboard", (-3.35, -4.40, F + 0.55),
                      (0.56, 1.76, 1.1), "furniture")
    # strap and bottles
    for yy in (-4.90, -3.90):
        util.box(comp, "int_leather", (-3.06, yy, F + 1.02),
                 (0.04, 0.09, 0.45), color=0.7)
    for k in range(4):
        util.cyl(comp, "int_glass", (-3.22, -4.75 + k * 0.24, F + 1.02),
                 0.045, 0.24, axis=(0, 0, 1), seg=10, color=0.85)
        util.cyl(comp, "int_brass", (-3.22, -4.75 + k * 0.24, F + 1.16),
                 0.050, 0.03, axis=(0, 0, 1), seg=10)
    # bookcase on the forward partition
    for k in range(3):
        util.box(comp, "int_teak", (-2.35 + k * 0.55, -7.42, F + 1.42),
                 (0.48, 0.16, 0.035))
        for j in range(4):
            util.box(comp, ["int_red", "int_paper", "int_leather", "int_black"][j],
                     (-2.35 + k * 0.55 - 0.15 + j * 0.10, -7.40, F + 1.58),
                     (0.045, 0.12, 0.24), rot=(0, 0, 4 * (j % 2)))
    # brass lamp over the table
    lamp = (-0.80, -4.20)
    util.cyl_pts(comp, "int_brass", (lamp[0], lamp[1], CEIL),
                 (lamp[0], lamp[1], F + 2.05), 0.014, 6)
    util.cyl(comp, "int_brass", (lamp[0], lamp[1], F + 2.02), 0.075, 0.05,
             axis=(0, 0, 1), seg=12)
    util.cyl(comp, "int_laminate", (lamp[0], lamp[1], F + 1.95), 0.30, 0.10,
             axis=(0, 0, 1), seg=24, r2=0.10)
    util.cyl(comp, "int_emissive", (lamp[0], lamp[1], F + 1.90), 0.16, 0.02,
             axis=(0, 0, 1), seg=20)
    # porthole curtains (porthole itself is built by hull)
    py, pz = -3.90, 0.38
    px = _wall_x(py, pz, 1, 0.02)
    util.cyl_pts(comp, "int_brass", (px - 0.14, py - 0.55, pz + 0.42),
                 (px - 0.14, py + 0.55, pz + 0.42), 0.012, 6)
    util.box(comp, "int_leather", (px - 0.13, py - 0.44, pz + 0.10),
             (0.05, 0.28, 0.56), bevel=0.02, color=0.76)
    for k in range(4):
        util.box(comp, "int_leather", (px - 0.13 + (k % 2) * 0.015,
                                       py - 0.52 + k * 0.045, pz + 0.10),
                 (0.025, 0.04, 0.54), color=0.7)
    # framed chart and a photo on the aft partition
    util.box(comp, "int_brass", (-1.10, -7.43, F + 1.62), (0.56, 0.02, 0.42))
    util.box(comp, "int_paper", (-1.10, -7.415, F + 1.62), (0.50, 0.008, 0.36))
    for k in range(3):
        util.box(comp, "int_black", (-1.30 + k * 0.16, -7.410, F + 1.60),
                 (0.006, 0.002, 0.24), rot=(0, 12, 0))
    for k in range(3):
        util.box(comp, "int_red", (-1.34, -7.405, F + 1.48 + k * 0.12),
                 (0.16, 0.002, 0.006))
    # runner rug under the table
    util.box(comp, "int_leather", (-0.80, -4.20, F + 0.008),
             (2.30, 3.10, 0.010), color=0.55)
    for k in range(2):
        util.box(comp, "int_brass", (-0.80, -5.72 + k * 3.04, F + 0.014),
                 (2.10, 0.02, 0.004))


def build_galley(comp):
    x = 3.22
    # counter runs along the starboard hull
    props.counter(comp, (x, -0.92, F), size=(1.05, 0.62, 0.90),
                  yaw_deg=90, top_mat="int_steel", doors=2)
    props.counter(comp, (x, 1.58, F), size=(0.85, 0.62, 0.90),
                  yaw_deg=90, top_mat="int_steel", doors=1)
    props.sink(comp, (x, -0.10, F), yaw_deg=90)
    props.stove(comp, (x, 0.78, F), yaw_deg=90)
    props.fridge(comp, (2.42, 1.98, F), yaw_deg=180, h=1.30)
    for (nm, cy, ln) in (("galley_counter_a", -0.92, 1.1),
                         ("galley_counter_b", 1.58, 0.9),
                         ("galley_sink", -0.10, 0.7),
                         ("galley_stove", 0.78, 0.7),
                         ("galley_fridge", 1.98, 0.7)):
        util.add_collider(comp, nm,
                          (x if nm != "galley_fridge" else 2.42, cy, F + 0.55),
                          (0.70 if nm != "galley_fridge" else 0.68, ln, 1.2),
                          "furniture")
    # fiddles, utensils, chopping board
    top = F + 0.92
    util.box(comp, "int_teak", (x - 0.20, -0.55, top + 0.012),
             (0.34, 0.42, 0.024), bevel=0.006)
    util.box(comp, "int_steel", (x - 0.22, -0.50, top + 0.030),
             (0.035, 0.20, 0.006), color=0.8)
    util.cyl(comp, "int_black", (x - 0.10, -0.50, top + 0.03), 0.02, 0.14,
             axis=(0, 1, 0), seg=8)
    for k in range(3):
        util.cyl(comp, "int_brass", (x - 0.37, -1.25 + k * 0.18, top + 0.10),
                 0.024, 0.30, axis=(0, 0, 1), seg=8)
    # knife strip on the wall
    kx = _wall_x(0.20, F + 1.55, 1, 0.02)
    util.box(comp, "int_black", (kx, 0.20, F + 1.55), (0.02, 0.62, 0.05))
    for k in range(5):
        util.box(comp, "int_steel", (kx - 0.022, 0.02 + k * 0.10, F + 1.47),
                 (0.006, 0.022, 0.20), rot=(0, 4, 0), color=0.8)
    # extract hood and duct
    util.box(comp, "int_steel", (x - 0.10, 0.78, F + 1.52),
             (0.86, 0.72, 0.22), bevel=0.02, color=0.78)
    util.box(comp, "int_black", (x - 0.10, 0.78, F + 1.405),
             (0.72, 0.56, 0.012), color=0.5)
    util.box(comp, "int_steel", (x - 0.10, 0.78, F + 2.15),
             (0.34, 0.34, 1.05), color=0.8)
    for k in range(3):
        util.box(comp, "int_steel", (x - 0.60, 0.78, F + 1.42 + k * 0.03),
                 (0.02, 0.66, 0.008), color=0.7)
    # pantry lockers on the port side
    for k, yy in enumerate((-1.05, -0.25, 0.55, 1.35)):
        px = _wall_x(yy, F + 1.0, -1, 0.02)
        # px is the hull-side face; the locker body sits inboard of it.
        props.locker(comp, (px + 0.20, yy, F + 0.95), (1, 0, 0), (0, 0, 1),
                     w=0.62, d=0.40, h=1.90, doors=2, mat="int_laminate",
                     name=f"pantry_{k}", collider=False)
        util.box(comp, "int_paper", (px + 0.02, yy, F + 1.62),
                 (0.02, 0.24, 0.10), color=0.94)
        util.label(comp, ["DRY", "TINS", "JARS", "SPARES"][k],
                   (px + 0.045, yy, F + 1.62), 0.032, (-1, 0, 0), (0, 0, 1),
                   mat="int_black")
    util.add_collider(comp, "pantry_lockers", (-3.90, 0.15, F + 0.95),
                      (0.55, 2.90, 1.95), "furniture")
    # coffee percolator and mugs on the counter
    util.cyl(comp, "int_steel", (x - 0.05, -1.35, top + 0.13), 0.09, 0.26,
             axis=(0, 0, 1), seg=14, color=0.85)
    util.cyl(comp, "int_glass", (x - 0.05, -1.35, top + 0.20), 0.062, 0.14,
             axis=(0, 0, 1), seg=14, color=0.85)
    props.mug_row(comp, (x + 0.05, 1.20, top + 0.02), count=4, along="y",
                  spacing=0.13)
    # dumbwaiter hatch in the deck by the galley
    dx, dy = 0.55, 1.92
    util.box(comp, "int_steel", (dx, dy, F + 0.035), (0.78, 0.62, 0.07),
             bevel=0.012, color=0.7)
    util.box(comp, "int_laminate", (dx, dy, F + 0.075), (0.66, 0.50, 0.03),
             bevel=0.01, color=0.95)
    for sx in (-1, 1):
        for sy in (-1, 1):
            util.box(comp, "int_brass", (dx + sx * 0.31, dy + sy * 0.25,
                                         F + 0.075), (0.05, 0.05, 0.04))
    util.cyl(comp, "int_brass", (dx, dy, F + 0.095), 0.06, 0.012,
             axis=(0, 0, 1), seg=12)
    util.label(comp, "DUMBWAITER", (dx, dy + 0.18, F + 0.095), 0.032,
               (0, 0, 1), (0, -1, 0), mat="int_black")
    util.add_collider(comp, "dumbwaiter_hatch", (dx, dy, F + 0.04),
                      (0.84, 0.68, 0.10), "fixture", False)
    # dry goods shelves over the pantry
    for k in range(2):
        util.box(comp, "int_teak", (-3.30, 0.15, F + 1.85 + k * 0.30),
                 (0.36, 2.7, 0.03))
        for j in range(7):
            util.cyl(comp, "int_glass" if j % 2 else "int_wall",
                     (-3.30, -0.95 + j * 0.38, F + 1.93 + k * 0.30),
                     0.055, 0.15, axis=(0, 0, 1), seg=8, color=0.85)


def build_cabins(comp):
    # longitudinal partitions with two doors each
    _ywall(comp, 1.55, 2.35, 6.15,
           [(3.30, 0.72, 1.96), (5.02, 0.72, 1.96)], F, F + 2.56)
    _ywall(comp, -1.55, 2.35, 6.15,
           [(3.10, 0.68, 1.96), (4.92, 0.68, 1.96)], F, F + 2.56)
    hw = util.half_width(4.0, F + 0.8) + 0.06
    _xwall(comp, 2.35, 1.55, hw, [], F, F + 2.56)
    _xwall(comp, 2.35, -hw, -1.55, [], F, F + 2.56)
    _xwall(comp, 4.45, 1.55, hw, [], F, F + 2.56)
    _xwall(comp, 4.15, -hw, -1.55, [], F, F + 2.56)
    # corridor runner and night light
    util.box(comp, "int_leather", (0.20, 4.25, F + 0.008),
             (1.90, 3.70, 0.010), color=0.52)
    props.red_night_light(comp, (0.95, 6.12, F + 1.72), (0, -1, 0))
    # ---- captain's cabin (starboard forward) ----
    _single_bunk(comp, 3.05, 3.35, F, side=1, foot=-1)
    # desk and chair
    util.box(comp, "int_teak", (2.05, 2.55, F + 0.74), (0.68, 1.00, 0.05),
             bevel=0.01)
    for sx in (-1, 1):
        for sy in (-1, 1):
            util.cyl_pts(comp, "int_steel",
                         (2.05 + sx * 0.28, 2.55 + sy * 0.41, F),
                         (2.05 + sx * 0.28, 2.55 + sy * 0.41, F + 0.72),
                         0.018, 6, color=0.62)
    props.chair_simple(comp, (2.05, 3.14, F), (0, -1, 0), mat="int_leather")
    props.books(comp, (1.98, 2.20, F + 0.775), count=4, axis="x", size=0.9)
    props.papers(comp, (2.20, 2.70, F + 0.78), (0, 0, 1), (0, -1, 0), n=2)
    props.framed_photo(comp, (1.62, 2.72, F + 1.45), (1, 0, 0), (0, 0, 1))
    props.lamp(comp, (2.36, 2.32, F + 1.02), (0, 0, 1), (0, -1, 0),
               r=0.02, mat="int_brass")
    util.cyl(comp, "int_laminate", (2.36, 2.32, F + 1.10), 0.13, 0.10,
             axis=(0, 0, 1), seg=16, r2=0.04)
    util.cyl(comp, "int_emissive", (2.36, 2.32, F + 1.06), 0.10, 0.02,
             axis=(0, 0, 1), seg=16)
    # locker by the door
    props.locker(comp, (1.92, 4.18, F + 0.95), (1, 0, 0), (0, 0, 1),
                 w=0.60, d=0.36, h=1.86, doors=1, mat="int_teak")
    util.add_collider(comp, "capt_locker", (1.92, 4.18, F + 0.95),
                      (0.64, 0.40, 1.90), "furniture")
    util.add_collider(comp, "capt_bunk", (3.05, 3.35, F + 0.55),
                      (0.86, 2.10, 1.10), "furniture")
    util.add_collider(comp, "capt_desk", (2.05, 2.55, F + 0.55),
                      (0.76, 1.06, 1.10), "furniture")
    # ---- officer cabins (port) ----
    for idx, yc in enumerate((3.22, 5.10)):
        _single_bunk(comp, -3.05, yc, F, side=-1, foot=1)
        props.chair_simple(comp, (-2.10, yc + 0.15, F), (0, 1, 0),
                           mat="int_teak")
        props.locker(comp, (-1.90, yc - 0.62, F + 0.95), (1, 0, 0),
                     (0, 0, 1), w=0.50, d=0.34, h=1.84, doors=1,
                     mat="int_teak")
        # fold-down sink on the partition
        sx = -1.62
        props.sink_small(comp, (sx, yc + 0.45, F + 0.82), (1, 0, 0),
                         (0, 0, 1))
        props.mirror(comp, (sx, yc + 0.45, F + 1.38), (1, 0, 0), (0, 0, 1),
                     w=0.40, h=0.48)
        props.papers(comp, (-2.30, yc - 0.40, F + 0.80), (0, 0, 1),
                     (0, -1, 0), n=2)
        props.boots(comp, (-2.60, yc + 0.95, F + 0.02), 20)
        util.add_collider(comp, f"off_bunk_{idx}", (-3.05, yc, F + 0.55),
                          (0.86, 2.10, 1.10), "furniture")
        util.add_collider(comp, f"off_locker_{idx}", (-1.90, yc - 0.62, F + 0.95),
                          (0.54, 0.38, 1.90), "furniture")
    # ---- head (starboard aft) ----
    props.toilet(comp, (3.30, 5.82, F), yaw_deg=180)
    props.sink_small(comp, (1.63, 5.55, F + 0.95), (1, 0, 0), (0, 0, 1))
    props.mirror(comp, (1.63, 5.55, F + 1.42), (1, 0, 0), (0, 0, 1),
                 w=0.44, h=0.52)
    util.add_collider(comp, "head_toilet", (3.30, 5.80, F + 0.35),
                      (0.50, 0.62, 0.72), "furniture")
    # shower ring, curtain and drain
    util.torus(comp, "int_brass", (2.85, 5.05, F + 2.02), 0.42, 0.014,
               axis=(0, 0, 1), maj=28, minor=4)
    util.cyl_pts(comp, "int_brass", (2.85, 5.05, F + 2.02),
                 (2.85, 5.05, F + 2.50), 0.012, 6)
    for k in range(6):
        a = TAU * k / 6
        util.box(comp, "int_leather",
                 (2.85 + math.cos(a) * 0.40, 5.05 + math.sin(a) * 0.40,
                  F + 2.0 - 0.00),
                 (0.09, 0.02, 0.48), rot=(0, 0, a * 180 / math.pi),
                 color=0.68)
    util.cyl(comp, "int_steel", (2.85, 5.05, F + 0.012), 0.22, 0.012,
             axis=(0, 0, 1), seg=20, color=0.65)
    for k in range(5):
        util.box(comp, "int_black", (2.85, 5.05 - 0.12 + k * 0.06,
                                     F + 0.020), (0.34, 0.012, 0.006))
    # tiled wall patch behind the sink
    for i in range(3):
        for j in range(4):
            util.box(comp, "int_wall", (1.66, 5.34 + j * 0.14,
                                        F + 0.90 + i * 0.30),
                     (0.012, 0.13, 0.28), color=0.99)
    # towel rail
    util.cyl_pts(comp, "int_brass", (1.68, 6.00, F + 1.05),
                 (1.68, 6.00, F + 1.45), 0.012, 6)
    util.box(comp, "int_wall", (1.74, 6.00, F + 1.30), (0.10, 0.30, 0.44),
             bevel=0.02, color=0.98)
    # ---- hull-side porthole in the captain cabin ----
    props.framed_photo(comp, (3.98, 3.55, F + 1.35), (-1, 0, 0), (0, 0, 1))


def _single_bunk(comp, x, y, z, side=1, foot=-1):
    """A single bunk along Y, back panel outboard (side=+1 starboard)."""
    L = 1.92
    w = 0.74
    util.box(comp, "int_laminate", (x + side * (w * 0.5 + 0.02), y, z + 0.45),
             (0.04, L + 0.10, 0.90), color=0.92, bevel=0.01)
    for yy in (y - L * 0.5 + 0.06, y + L * 0.5 - 0.06):
        util.cyl_pts(comp, "int_steel", (x, yy, z + 0.10),
                     (x, yy, z + 1.36), 0.028, 6, color=0.62)
    util.box(comp, "int_steel", (x, y, z + 0.32), (w, L, 0.05), color=0.6)
    util.box(comp, "int_leather", (x, y, z + 0.39), (w - 0.05, L - 0.06, 0.12),
             bevel=0.03, segments=2, color=0.92)
    util.box(comp, "int_wall", (x, y + L * 0.34, z + 0.47),
             (w - 0.14, 0.34, 0.10), bevel=0.03, segments=2, color=1.0)
    util.box(comp, "int_leather", (x, y - L * 0.25, z + 0.46),
             (w - 0.08, 0.48, 0.055), bevel=0.015, color=0.8)
    # reading light on the outboard panel
    util.cyl_pts(comp, "int_brass",
                 (x + side * (w * 0.5 + 0.04), y - L * 0.40, z + 0.98),
                 (x + side * (w * 0.5 - 0.10), y - L * 0.40, z + 0.98),
                 0.012, 6)
    util.cyl(comp, "int_emissive",
             (x + side * (w * 0.5 - 0.12), y - L * 0.40, z + 0.93),
             0.045, 0.05, axis=(0, 0, 1), seg=10)
    # curtain folded at the head
    util.box(comp, "int_leather", (x - side * (w * 0.5 + 0.02), y - L * 0.32,
                                   z + 0.72), (0.02, 0.42, 0.55), color=0.7)
    # drawer under the bunk
    util.box(comp, "int_teak", (x, y + foot * 0.20, z + 0.14),
             (w - 0.10, 0.60, 0.22), bevel=0.01)
    for k in range(2):
        util.box(comp, "int_brass", (x - side * 0.20, y + foot * 0.20,
                                     z + 0.14 + (k - 0.5) * 0.08),
                 (0.10, 0.02, 0.02))


def build_upper_lighting(comp):
    for (x, y, drop) in ((-0.8, -4.2, 0.20), (2.2, -0.9, 0.22),
                         (1.9, 1.1, 0.22), (0.2, 4.4, 0.24)):
        props.cage_lamp(comp, (x, y, CEIL), drop=drop, r=0.14)
    for (x, y) in ((-2.1, -6.4), (0.5, -2.0), (2.6, 3.0), (-1.0, 5.2)):
        props.dome_light(comp, (x, y, CEIL), (0, 0, -1), r=0.13)
    props.red_night_light(comp, (-1.42, 4.25, F + 1.75), (1, 0, 0))
    # ventilation grilles in the partitions
    props.vent_grille(comp, (1.05, 6.14, F + 2.18), (0, -1, 0), (0, 0, 1),
                      w=0.50, h=0.16)
    # CO2 extinguisher by the galley
    props.fire_extinguisher(comp, (1.85, 2.20, F + 0.86), (0, -1, 0),
                            (0, 0, 1))
    props.sign_plate(comp, (1.85, 2.18, F + 1.42), (0, -1, 0), (0, 0, 1),
                     "FIRE", w=0.18, h=0.05, size=0.030, plate="int_red",
                     ink="int_paper")
    # magazines in the corridor
    for k in range(3):
        util.box(comp, ["int_paper", "int_red", "int_black"][k],
                 (-1.30, 4.30 + k * 0.16, F + 1.62),
                 (0.22, 0.14, 0.03), rot=(0, 0, 8 * k))


# ---------------------------------------------------------------------------
# Lower living: berths, mess, laundry
# ---------------------------------------------------------------------------
def build_berths(comp):
    # six two-tier alcoves: three per side, 12 crew total
    for side, x, pair_side in ((1, 1.92, 1), (-1, -1.92, -1)):
        for k, yc in enumerate((-5.72, -3.72, -1.72)):
            pair_id = (0 if side > 0 else 3) + k
            props.bunk_pair(comp, x, yc, side=pair_side, zbase=L,
                            pair_id=pair_id, collider=True)
    # central curtain rails and privacy curtains at the aisle sides
    for side in (-1, 1):
        x = side * 1.62
        util.cyl_pts(comp, "int_brass", (x, -6.75, L + 2.02),
                     (x, -0.65, L + 2.02), 0.012, 6)
        for yy in (-6.30, -4.30, -2.30, -0.95):
            util.box(comp, "int_leather", (x, yy, L + 1.58),
                     (0.03, 0.30, 0.86), bevel=0.02, color=0.68)
    # personal effects in the aisle lockers
    for k, (x, yy) in enumerate(((-1.15, -6.95), (1.15, -6.95),
                                 (-1.15, -0.60), (1.15, -0.60))):
        util.box(comp, "int_laminate", (x, yy, L + 0.36), (0.55, 0.30, 0.72),
                 bevel=0.01, color=0.95)
        util.box(comp, "int_black", (x, yy + 0.16, L + 0.36), (0.48, 0.02, 0.60))
        for j in range(2):
            util.box(comp, "int_brass", (x, yy + 0.18, L + 0.32 + j * 0.10),
                     (0.10, 0.02, 0.02))
    # guitar in a case by the forward bulkhead
    props.guitar_case(comp, (-1.65, -6.95, L + 0.20), (1, 0, 0), (0, 0, 1))
    # boots and a folded blanket corner
    props.boots(comp, (1.55, -0.90, L + 0.01), -18)
    props.boots(comp, (-1.55, -1.05, L + 0.01), 12)
    # wake-up lights over the aisle
    for yy in (-5.4, -3.4, -1.4):
        util.cyl(comp, "int_emissive", (0, yy, CEIL_LOW + 0.01), 0.055, 0.02,
                 axis=(0, 0, 1), seg=10, color=0.6)


def build_lower_mess(comp):
    # table and two benches, just aft of the berths
    props.table(comp, (0.30, 3.00, L), size=(1.00, 1.50, 0.07), top_z=0.84,
                face_dir=(0, 1, 0), material="int_teak", name="mess_table")
    props.bench(comp, (-0.48, 3.00, L), length=1.50, face_dir=(1, 0, 0),
                leather=True, name="mess_bench_port")
    props.bench(comp, (1.08, 3.00, L), length=1.50, face_dir=(-1, 0, 0),
                leather=True, name="mess_bench_stbd")
    top = L + 0.84
    util.box(comp, "int_wall", (0.30, 3.00, top + 0.006),
             (0.90, 1.38, 0.006), color=0.96)
    for (xx, yy) in ((0.0, 2.60), (0.6, 2.60), (0.0, 3.40), (0.6, 3.40)):
        util.cyl(comp, "int_wall", (xx, yy, top + 0.02), 0.11, 0.014,
                 axis=(0, 0, 1), seg=16, color=0.98)
        props.mug(comp, (xx + 0.14, yy + 0.08, top + 0.045), scale=0.8)
    # enamel jug and a tin
    util.cyl(comp, "int_wall", (0.30, 3.12, top + 0.10), 0.075, 0.20,
             axis=(0, 0, 1), seg=12, color=0.98)
    props.coffee_tin(comp, (0.62, 3.20, top + 0.02))
    # ceiling runner lamp
    util.cyl_pts(comp, "int_brass", (0.30, 3.00, CEIL_LOW),
                 (0.30, 3.00, L + 1.96), 0.012, 6)
    util.cyl(comp, "int_laminate", (0.30, 3.00, L + 1.90), 0.24, 0.08,
             axis=(0, 0, 1), seg=20, r2=0.08)
    util.cyl(comp, "int_emissive", (0.30, 3.00, L + 1.85), 0.13, 0.018,
             axis=(0, 0, 1), seg=18)
    # porthole shelf and curtain (porthole at y=2.55 starboard, z=-1.95)
    py, pz = 2.55, -1.95
    px = _wall_x(py, pz, 1, 0.02)
    util.box(comp, "int_teak", (px - 0.18, py, pz - 0.26),
             (0.30, 0.90, 0.04))
    util.cyl_pts(comp, "int_brass", (px - 0.14, py - 0.52, pz + 0.38),
                 (px - 0.14, py + 0.52, pz + 0.38), 0.011, 6)
    util.box(comp, "int_leather", (px - 0.12, py - 0.42, pz + 0.06),
             (0.04, 0.24, 0.58), bevel=0.02, color=0.72)
    # freezer: stainless upright on the port side, forward of the mess
    fx, fy = -1.94, 2.45
    util.box(comp, "int_steel", (fx, fy, L + 0.92), (0.86, 0.78, 1.84),
             bevel=0.02, segments=2, color=0.82)
    util.box(comp, "int_wall", (fx + 0.44, fy, L + 0.92), (0.03, 0.70, 1.72),
             color=0.98)
    util.box(comp, "int_black", (fx + 0.455, fy, L + 0.90), (0.008, 0.60, 1.60))
    util.cyl(comp, "int_brass", (fx + 0.50, fy + 0.26, L + 0.95), 0.020, 0.18,
             axis=(0, 0, 1), seg=8)
    for k in range(6):
        util.box(comp, "int_brass", (fx + 0.462, fy - 0.30 + k * 0.12,
                                     L + 1.06), (0.012, 0.16, 0.008))
    util.sphere(comp, "int_wall", (fx + 0.455, fy - 0.32, L + 0.10), 0.035,
                6, 3, scale=(1, 1, 0.8))
    props.sign_plate(comp, (fx + 0.47, fy, L + 1.95), (1, 0, 0), (0, 0, 1),
                     "FREEZER", w=0.30, h=0.07, size=0.036,
                     plate="int_red", ink="int_wall")
    util.add_collider(comp, "freezer", (fx, fy, L + 0.92),
                      (0.92, 0.84, 1.90), "furniture")
    # crates and stores in the starboard forward corner
    for k in range(3):
        util.box(comp, "int_laminate", (2.00, 1.20 + k * 0.05, L + 0.18),
                 (0.55, 0.42, 0.36), bevel=0.01, color=0.9)
        util.box(comp, "int_black", (2.00, 1.42 + k * 0.05, L + 0.20),
                 (0.42, 0.01, 0.16))
    util.add_collider(comp, "mess_crates", (2.00, 1.30, L + 0.20),
                      (0.60, 0.55, 0.45), "furniture")
    # lockers on the forward bulkhead
    for k, xx in enumerate((-1.65, -0.95, 0.95, 1.65)):
        util.box(comp, "int_laminate", (xx, -7.30, L + 0.60),
                 (0.56, 0.26, 1.10), bevel=0.01, color=0.96)
        for j in range(2):
            util.box(comp, "int_brass", (xx + (j - 0.5) * 0.18, -7.16,
                                         L + 0.60), (0.02, 0.02, 0.12))


def build_wet_room(comp):
    hw = util.half_width(4.85, L) + 0.05
    _xwall(comp, 4.85, -hw, hw, [(0.90, 0.72, 1.96)], L, CEIL_LOW)
    # washer and drying rack
    props.washer(comp, (1.95, 5.30, L), yaw_deg=90)
    util.add_collider(comp, "washer", (1.95, 5.30, L + 0.55),
                      (0.70, 0.68, 1.10), "furniture")
    props.drying_rack(comp, (1.90, 5.88, L), yaw_deg=90)
    util.add_collider(comp, "drying_rack", (1.90, 5.88, L + 0.95),
                      (0.50, 1.10, 1.95), "furniture")
    # deep sink and boot rack
    util.box(comp, "int_steel", (-1.85, 5.20, L + 0.82), (0.72, 0.62, 0.10),
             color=0.85)
    util.box(comp, "int_laminate", (-1.85, 5.20, L + 0.40), (0.66, 0.56, 0.78),
             color=0.94)
    util.box(comp, "int_black", (-1.85, 5.20, L + 0.88), (0.52, 0.42, 0.02))
    util.cyl(comp, "int_brass", (-1.85, 5.48, L + 0.96), 0.018, 0.20,
             axis=(0, 0, 1), seg=8)
    util.add_collider(comp, "wet_sink", (-1.85, 5.20, L + 0.45),
                      (0.76, 0.66, 0.90), "furniture")
    for k in range(3):
        util.box(comp, "int_steel", (-2.15 + k * 0.16, 5.85, L + 0.05),
                 (0.14, 0.26, 0.10), color=0.7)
    # ceiling hatch aligned with the galley dumbwaiter
    util.box(comp, "int_steel", (0.55, 1.92, CEIL_LOW - 0.025),
             (0.78, 0.62, 0.05), bevel=0.01, color=0.68)
    util.cyl(comp, "int_brass", (0.55, 1.92, CEIL_LOW - 0.06), 0.06, 0.012,
             axis=(0, 0, 1), seg=12)
    util.label(comp, "SERVICE", (0.55, 1.72, CEIL_LOW - 0.055), 0.028,
               (0, 0, -1), (0, -1, 0), mat="int_black")
    # towels and a warm light
    for k in range(3):
        util.box(comp, "int_wall", (-2.05 + k * 0.22, 4.90, L + 1.62),
                 (0.18, 0.04, 0.44), color=0.98)


def build_lower_lighting(comp):
    for (x, y) in ((-0.9, -5.6), (0.9, -3.5), (-0.9, -1.2),
                   (0.2, 2.5), (-1.2, 4.4), (1.4, 5.6)):
        props.dome_light(comp, (x, y, CEIL_LOW), (0, 0, -1), r=0.12)
    props.red_night_light(comp, (-1.52, 3.55, L + 1.58), (1, 0, 0))
    # cable conduit along the deckhead
    util.cyl_pts(comp, "int_steel", (-1.62, -7.30, CEIL_LOW - 0.08),
                 (-1.62, 6.05, CEIL_LOW - 0.08), 0.022, 8, color=0.7)
    for yy in (-6.8, -3.8, -0.8, 2.2, 5.2):
        util.box(comp, "int_steel", (-1.62, yy, CEIL_LOW - 0.05),
                 (0.10, 0.16, 0.10), color=0.65)
    # deck mats in the mess and at the bunks
    util.box(comp, "int_black", (0.3, 3.0, L + 0.006), (2.6, 2.4, 0.008),
             color=0.8)
    util.box(comp, "int_black", (0.0, -3.7, L + 0.006), (2.2, 5.4, 0.008),
             color=0.8)


# ---------------------------------------------------------------------------
# Entry
# ---------------------------------------------------------------------------
def build(comp):
    build_wardroom(comp)
    build_galley(comp)
    build_cabins(comp)
    build_upper_lighting(comp)
    build_berths(comp)
    build_lower_mess(comp)
    build_wet_room(comp)
    build_lower_lighting(comp)
