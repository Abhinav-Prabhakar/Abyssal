"""Pressure-hull interior structure, decks, bulkheads, doors, ladders and services."""
from __future__ import annotations

import math

import bpy
from mathutils import Vector, Matrix

from . import util
from . import config
from . import props

V = Vector
D2R = math.pi / 180.0
TAU = math.pi * 2.0


# ---------------------------------------------------------------------------
# Hull shell, frames, stringers
# ---------------------------------------------------------------------------
def _sections(y0, y1):
    """Longitudinal section stations, denser in taper regions."""
    ys = set()
    y = math.ceil(y0 / 0.75) * 0.75
    while y < y1:
        if y > y0 + 1e-6:
            ys.add(round(y, 4))
        y += 0.75
    ys.add(y0)
    ys.add(y1)
    # taper refinement
    for ya, yb in ((-29.5, -21.5), (23.0, 28.5)):
        a = max(y0, ya)
        b = min(y1, yb)
        if b > a:
            yy = a
            while yy < b:
                ys.add(round(yy, 4))
                yy += 0.30
            ys.add(round(b, 4))
    return sorted(ys)


def build_shell(comp):
    y0, y1 = config.COMPARTMENTS[comp]["range"]
    ys = _sections(y0, y1)
    rad = 64
    verts = []
    for y in ys:
        r = util.hull_radius(y)
        for i in range(rad):
            a = TAU * i / rad
            verts.append((r * math.cos(a), y, r * math.sin(a)))
    faces = []
    for j in range(len(ys) - 1):
        a0 = j * rad
        b0 = (j + 1) * rad
        for i in range(rad):
            i2 = (i + 1) % rad
            # inward facing
            faces.append((a0 + i, b0 + i, b0 + i2, a0 + i2))
    util.emit(comp, "int_wall", verts, faces, [True] * len(faces), None, 0.94, 0.03)
    # end caps at the extreme ends of the boat
    if abs(y0 + 29.5) < 0.01:
        _cap(comp, y0, +1, 0.96)
    if abs(y1 - 28.5) < 0.01:
        _cap(comp, y1, -1, 0.96)
    _frames(comp, y0, y1)
    _stringers(comp, y0, y1)


def _cap(comp, y, facing, color):
    r = util.hull_radius(y)
    n = 48
    verts = [(0, y, 0)]
    for i in range(n):
        a = TAU * i / n
        verts.append((r * math.cos(a), y, r * math.sin(a)))
    faces = []
    for i in range(n):
        j = (i + 1) % n
        if facing > 0:
            faces.append((0, i + 1, j + 1))
        else:
            faces.append((0, j + 1, i + 1))
    util.emit(comp, "int_wall", verts, faces, [False] * len(faces), None, color)
    # heavy ring around the cap
    util.emit(comp, "int_paint",
              *util.p_hull_ring(y + facing * 0.06, r,
                                [(-0.14, -0.05), (-0.01, -0.05), (-0.01, 0.05), (-0.14, 0.05)],
                                radial=48),
              None, 0.9)


def _frames(comp, y0, y1):
    y = math.ceil((y0 + 0.01) / config.HULL_FRAME) * config.HULL_FRAME
    while y < y1 - 0.02:
        r = util.hull_radius(y)
        prof = [(-0.13, -0.045), (-0.012, -0.045), (-0.012, 0.045), (-0.13, 0.045)]
        v, f, s = util.p_hull_ring(y, r, prof, radial=48)
        util.emit(comp, "int_paint", v, f, s, None, 0.88)
        # rivets on the frame, two per visible quadrant-ish
        for k in range(12):
            a = TAU * (k + 0.5) / 12
            p = (math.cos(a) * (r - 0.12), y + 0.055, math.sin(a) * (r - 0.12))
            util.sphere(comp, "int_paint", p, 0.018, 6, 3, scale=(1, 0.6, 1),
                        color=0.85)
        y += config.HULL_FRAME


def _stringers(comp, y0, y1):
    angles = [-78, -52, -26, 26, 52, 78, 108, 132, 156, 204, 228, 252]
    ys = _sections(y0, y1)
    for adeg in angles:
        a = adeg * D2R
        ca, sa = math.cos(a), math.sin(a)
        # 4-sided rectangular strip just proud of the shell
        verts = []
        for y in ys:
            r = util.hull_radius(y)
            base = V((r * ca, y, r * sa))
            radial = V((ca, 0, sa))
            tangent = V((-sa, 0, ca))
            for (dr, dt) in ((-0.085, -0.035), (-0.020, -0.035),
                             (-0.020, 0.035), (-0.085, 0.035)):
                p = base + radial * dr + tangent * dt
                verts.append((p.x, p.y, p.z))
        n = len(ys)
        faces = []
        for j in range(n - 1):
            for k in range(4):
                k2 = (k + 1) % 4
                faces.append((j * 4 + k, j * 4 + k2,
                              (j + 1) * 4 + k2, (j + 1) * 4 + k))
        util.emit(comp, "int_paint", verts, faces, [False] * len(faces), None, 0.9)


# ---------------------------------------------------------------------------
# Decks
# ---------------------------------------------------------------------------
def _deck_cells(y0, y1, z, holes=None, step_y=0.75, step_x=1.0):
    holes = holes or []
    ys = {y0, y1}
    for h in holes:
        ys.add(max(y0, min(y1, h["y0"])))
        ys.add(max(y0, min(y1, h["y1"])))
    y = math.ceil((y0 + 1e-6) / step_y) * step_y
    while y < y1:
        ys.add(round(y, 4))
        y += step_y
    ys = sorted(y for y in ys if y0 - 1e-6 <= y <= y1 + 1e-6)
    cells = []
    for j in range(len(ys) - 1):
        ya, yb = ys[j], ys[j + 1]
        if yb - ya < 1e-4:
            continue
        w = min(util.half_width(ya, z), util.half_width(yb, z)) - 0.012
        if w < 0.05:
            continue
        xs = {-w, w}
        for h in holes:
            if h["y1"] <= ya or h["y0"] >= yb:
                continue
            for v in (h["x0"], h["x1"]):
                if -w < v < w:
                    xs.add(v)
        xs = sorted(xs)
        for i in range(len(xs) - 1):
            xa, xb = xs[i], xs[i + 1]
            if xb - xa < 1e-4:
                continue
            cx, cy = (xa + xb) * 0.5, (ya + yb) * 0.5
            in_hole = False
            for h in holes:
                if h["x0"] <= cx <= h["x1"] and h["y0"] <= cy <= h["y1"]:
                    in_hole = True
                    break
            if not in_hole:
                cells.append((xa, xb, ya, yb))
    return cells


def build_deck(comp, z, level, material=None, holes=None):
    y0, y1 = config.COMPARTMENTS[comp]["range"]
    if material is None:
        material = "int_floor"
        if comp in ("torpedo", "aft", "machinery"):
            material = "int_diamond"
    holes = holes or []
    cells = _deck_cells(y0, y1, z, holes)
    t = config.DECK_T
    for (xa, xb, ya, yb) in cells:
        # solid deck cell (top, bottom and side faces are all useful around holes)
        util.box(comp, material, ((xa + xb) * 0.5, (ya + yb) * 0.5, z - t * 0.5),
                 (xb - xa, yb - ya, t), color=0.95)
    # deck edge angle-iron at the hull join
    _deck_edge(comp, y0, y1, z, material)
    # athwartships girders beneath
    _deck_girders(comp, y0, y1, z)
    # hatch coamings (ladder openings only)
    for h in holes:
        if h.get("coaming"):
            _hatch_coaming(comp, h, z)
    _add_deck_colliders(comp, z, holes)
    return cells


def _deck_edge(comp, y0, y1, z, material):
    ys = _sections(y0, y1)
    for side in (-1, 1):
        verts = []
        for y in ys:
            hw = util.half_width(y, z) + 0.005
            # an L strip: down 0.10 and in 0.06
            pts = [(side * hw, y, z + 0.012),
                   (side * (hw - 0.055), y, z + 0.012),
                   (side * (hw - 0.055), y, z - 0.09),
                   (side * hw, y, z - 0.09)]
            verts.extend(pts)
        faces = []
        n = len(ys)
        for j in range(n - 1):
            for k in range(4):
                k2 = (k + 1) % 4
                faces.append((j * 4 + k, (j + 1) * 4 + k,
                              (j + 1) * 4 + k2, j * 4 + k2))
        # winding is not important for a closed-ish trim
        util.emit(comp, "int_paint", verts, faces, [False] * len(faces), None, 0.88)


def _deck_girders(comp, y0, y1, z):
    y = y0 + 0.8
    while y < y1 - 0.4:
        w = util.half_width(y, z) - 0.08
        util.box(comp, "int_paint", (0, y, z - 0.15), (2 * w, 0.10, 0.16),
                 color=0.88)
        # web stiffeners
        for x in (-w * 0.55, 0.0, w * 0.55):
            util.box(comp, "int_paint", (x, y, z - 0.14), (0.05, 0.12, 0.21),
                     color=0.82)
        y += 1.5


def _hatch_coaming(comp, h, z):
    w = h["x1"] - h["x0"]
    d = h["y1"] - h["y0"]
    cx = (h["x0"] + h["x1"]) * 0.5
    cy = (h["y0"] + h["y1"]) * 0.5
    for (sx, sy, ox, oy) in (
        (w + 0.10, 0.05, 0, -d * 0.5 - 0.025),
        (w + 0.10, 0.05, 0, d * 0.5 + 0.025),
        (0.05, d + 0.10, -w * 0.5 - 0.025, 0),
        (0.05, d + 0.10, w * 0.5 + 0.025, 0),
    ):
        util.box(comp, "int_steel", (cx + ox, cy + oy, z + 0.055),
                 (sx, sy, 0.11), color=0.72)
        util.box(comp, "int_black", (cx + ox, cy + oy, z + 0.112),
                 (sx - 0.012, sy - 0.012, 0.008), color=0.5)
    # brass corners
    for sx in (-1, 1):
        for sy in (-1, 1):
            util.box(comp, "int_brass",
                     (cx + sx * w * 0.5, cy + sy * d * 0.5, z + 0.07),
                     (0.035, 0.035, 0.10))


def _add_deck_colliders(comp, z, holes):
    y0, y1 = config.COMPARTMENTS[comp]["range"]
    ys = {y0, y1}
    for h in holes:
        ys.add(max(y0, h["y0"]))
        ys.add(min(y1, h["y1"]))
    ys = sorted(ys)
    for j in range(len(ys) - 1):
        ya, yb = ys[j], ys[j + 1]
        mid = (ya + yb) * 0.5
        w = max(0.5, util.half_width(mid, z) - 0.02)
        hh = [h for h in holes if h["y0"] < mid < h["y1"]]
        # split the strip by all openings that overlap it
        cuts = {-w, w}
        for h in hh:
            cuts.add(max(-w, min(w, h["x0"])))
            cuts.add(max(-w, min(w, h["x1"])))
        cuts = sorted(cuts)
        for i in range(len(cuts) - 1):
            xa, xb = cuts[i], cuts[i + 1]
            if xb - xa < 0.03:
                continue
            cx = (xa + xb) * 0.5
            blocked = any(h["x0"] <= cx <= h["x1"] for h in hh)
            if not blocked:
                util.add_collider(comp, f"floor_{z:.2f}_{ya:.2f}_{i}",
                                  ((xa + xb) * 0.5, mid, z - config.DECK_T * 0.5),
                                  (xb - xa, yb - ya, config.DECK_T), "floor", False)
            else:
                for h in hh:
                    if h["x0"] <= cx <= h["x1"] and h.get("walk_floor"):
                        util.add_collider(comp, f"grate_{h.get('id','hole')}_{i}",
                                          ((xa + xb) * 0.5, mid, z - 0.035),
                                          (xb - xa, yb - ya, 0.07), "floor", False)
        # if a strip is entirely inside a ladder opening, there is no floor collider:
        # the ladder volume is the only way up.


# ---------------------------------------------------------------------------
# Ceiling / deckhead
# ---------------------------------------------------------------------------
def build_ceiling(comp, z, material="int_paint"):
    y0, y1 = config.COMPARTMENTS[comp]["range"]
    if comp == "aft":
        z = 1.15
    cells = _deck_cells(y0, y1, z, [], step_y=0.75, step_x=1.2)
    for (xa, xb, ya, yb) in cells:
        util.box(comp, material, ((xa + xb) * 0.5, (ya + yb) * 0.5, z + 0.035),
                 (xb - xa, yb - ya, 0.07), color=0.96)
    # insulation quilts / stiffeners
    if comp in ("control", "living"):
        y = y0 + 1.0
        while y < y1 - 0.5:
            w = util.half_width(y, z) - 0.15
            util.box(comp, "int_wall", (0, y, z - 0.012),
                     (2 * w, 0.62, 0.024), color=0.99)
            # stitched seams
            for x in (-w * 0.5, 0, w * 0.5):
                util.box(comp, "int_paint", (x, y, z - 0.026),
                         (0.018, 0.60, 0.006), color=0.8)
            y += 0.9
    # beams and edge trim
    if comp == "aft":
        # Keep the low deckhead clear over the centreline: longitudinal
        # stiffeners only, tucked outboard of the walking route.
        for xs in (-2.90, -1.45, 1.45, 2.90):
            util.box(comp, material,
                     (xs, (y0 + y1) * 0.5, z - 0.025),
                     (0.07, max(0.4, y1 - y0 - 0.5), 0.05), color=0.88)
    else:
        y = y0 + 1.0
        while y < y1 - 0.4:
            w = util.half_width(y, z) - 0.08
            util.box(comp, material, (0, y, z - 0.07), (2 * w, 0.09, 0.13),
                     color=0.88)
            y += 1.5
    # side trim at the hull junction
    ys = _sections(y0, y1)
    for side in (-1, 1):
        verts = []
        for y in ys:
            hw = util.half_width(y, z) + 0.01
            pts = [(side * hw, y, z - 0.02),
                   (side * (hw - 0.06), y, z - 0.02),
                   (side * (hw - 0.06), y, z - 0.10),
                   (side * hw, y, z - 0.10)]
            verts.extend(pts)
        faces = []
        for j in range(len(ys) - 1):
            for k in range(4):
                k2 = (k + 1) % 4
                faces.append((j * 4 + k, (j + 1) * 4 + k,
                              (j + 1) * 4 + k2, j * 4 + k2))
        util.emit(comp, material, verts, faces, [False] * len(faces), None, 0.9)


# ---------------------------------------------------------------------------
# Bulkheads and doors
# ---------------------------------------------------------------------------
def _door_cutters(doors, y_center):
    out = []
    for d in doors:
        v, f, s = util.p_rounded_rect_prism(config.DOOR_W, config.DOOR_H,
                                            config.DOOR_R, 0.7, seg=5)
        m = Matrix.Translation(V((d["x"], y_center, d["z"])))
        out.append((v, f, m))
    return out


def build_bulkhead_side(comp, y_face, y_center, doors, r, main=True, visible_side=1):
    """A half-thickness bulkhead clipped to the hull circle, with door cuts.

    All temp geometry is baked into world coordinates and the objects sit at
    the origin; this avoids object-transform ambiguity in exact booleans.
    """
    yc = y_center
    # wall slab in world coords
    v, f, s = util.p_box(2 * r + 0.3, 0.10, 2 * r + 0.3)
    v = [(p[0], p[1] + yc, p[2]) for p in v]
    wall = util.make_temp_obj(f"BH_{comp}_{y_face:.2f}", v, f)
    # clip cylinder along Y, world coords
    cv, cf, cs = util.p_cyl(r + 0.006, 0.7, 64)
    q = V((0, 0, 1)).rotation_difference(V((0, 1, 0)))
    m = Matrix.Translation(V((0, yc, 0))) @ q.to_matrix().to_4x4()
    cv = [tuple(m @ V(p)) for p in cv]
    clip = util.make_temp_obj(f"BHclip_{comp}_{y_face:.2f}", cv, cf)
    util.apply_boolean(wall, clip, "INTERSECT")
    util.delete_obj(clip)
    # door cutters, world coords
    for (vv, ff, mm) in _door_cutters(doors, yc):
        vv = [tuple(mm @ V(p)) for p in vv]
        ob = util.make_temp_obj(f"BHcut_{comp}_{y_face:.2f}", vv, ff)
        util.apply_boolean(wall, ob, "DIFFERENCE")
        util.delete_obj(ob)
    util.emit_object(comp, "int_wall", wall, color=0.98)
    util.delete_obj(wall)
    # frames and dogs on the visible face
    for d in doors:
        add_door_hardware(comp, y_face, d, side=visible_side, leaf=False)
        add_door_colliders(comp, y_face, d)
    if main:
        # painted lower band and an inspection plate
        _bulk_trim(comp, y_face, doors, r)


def _bulk_trim(comp, y_face, doors, r):
    # lower paint band (3 segments avoiding doors)
    z0, z1 = config.LOWER_Z + 0.05, config.LOWER_Z + 0.32
    spans = [(-r + 0.1, r - 0.1)]
    for d in doors:
        if abs(d["z"] - config.DOOR_Z_LOWER) < 0.6:
            a, b = d["x"] - config.DOOR_W * 0.5, d["x"] + config.DOOR_W * 0.5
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
    for (s0, s1) in spans:
        if s1 - s0 > 0.05:
            util.box(comp, "int_paint", ((s0 + s1) * 0.5, y_face, (z0 + z1) * 0.5),
                     (s1 - s0, 0.018, z1 - z0), color=0.9)


def _round_rect_ring(comp, y, x, z, w, h, r, depth, mat, color=1.0):
    path_o = util.p_rounded_rect_path(w + 0.12, h + 0.12, r + 0.06, 5)
    path_i = util.p_rounded_rect_path(w, h, r, 5)
    n = min(len(path_o), len(path_i))
    verts = []
    for yy in (y - depth * 0.5, y + depth * 0.5):
        for (px, pz) in path_o[:n]:
            verts.append((x + px, yy, z + pz))
        for (px, pz) in path_i[:n]:
            verts.append((x + px, yy, z + pz))
    faces = []
    for i in range(n):
        j = (i + 1) % n
        # outer and inner walls
        faces.append((i, j, n + j, n + i))                    # front ring face? (outer front)
        faces.append((2 * n + i, 2 * n + j, 3 * n + j, 3 * n + i))
        faces.append((i, 2 * n + i, 2 * n + j, j))
        faces.append((n + i, n + j, 3 * n + j, 3 * n + i))
    # the above is a closed-ish ring; normals may be mixed but it reads.
    util.emit(comp, mat, verts, faces, [False] * len(faces), None, color)


def add_door_hardware(comp, y_face, d, side=1, leaf=False):
    x, z = d["x"], d["z"]
    # rim on this side
    y = y_face + side * 0.055
    _round_rect_ring(comp, y, x, z, config.DOOR_W, config.DOOR_H,
                     config.DOOR_R, 0.055, "int_steel", 0.78)
    # inner brass trim
    _round_rect_ring(comp, y + side * 0.005, x, z,
                     config.DOOR_W - 0.045, config.DOOR_H - 0.045,
                     config.DOOR_R - 0.02, 0.022, "int_brass", 0.9)
    # 8 dog latches around the rim
    for k in range(8):
        if k < 3:
            px = x - config.DOOR_W * 0.5 - 0.06
            pz = z - 0.30 + k * 0.30
        elif k < 5:
            px = x - 0.30 + (k - 3) * 0.60
            pz = z + config.DOOR_H * 0.5 + 0.07
        elif k < 7:
            px = x + config.DOOR_W * 0.5 + 0.06
            pz = z + 0.30 - (k - 5) * 0.30
        else:
            px = x
            pz = z - config.DOOR_H * 0.5 - 0.07
        util.box(comp, "int_steel", (px, y + side * 0.015, pz),
                 (0.075, 0.045, 0.06), color=0.72)
        util.cyl(comp, "int_brass", (px, y + side * 0.04, pz),
                 0.020, 0.035, axis=(0, side, 0), seg=8)
        # dog handle lever
        util.box(comp, "int_brass", (px, y + side * 0.06, pz + 0.035),
                 (0.028, 0.028, 0.10), rot=(0, 0, 20 if k % 2 else -20))
    # threshold strip
    util.box(comp, "int_black",
             (x, y_face, z - config.DOOR_H * 0.5 - 0.01),
             (config.DOOR_W, 0.24, 0.02), color=0.7)
    # open leaf flat against the wall on this side
    if leaf:
        lx = x - (config.DOOR_W * 0.5 + 0.78)
        ly = y_face + side * 0.10
        # only if it does not collide with another door
        clash = False
        for other in ():
            pass
        w = config.DOOR_W - 0.10
        h = config.DOOR_H - 0.08
        util.box(comp, "int_paint", (lx, ly, z), (w, 0.055, h),
                 color=0.9)
        # hinge blocks
        for sx in (-1, 1):
            util.box(comp, "int_steel",
                     (lx + sx * w * 0.5, ly, z), (0.06, 0.08, 0.10),
                     color=0.7)
        # porthole in the leaf
        util.cyl(comp, "int_brass", (lx, ly + side * 0.031, z + 0.1),
                 0.11, 0.014, axis=(0, 1, 0), seg=18)
        util.cyl(comp, "int_glass", (lx, ly + side * 0.038, z + 0.1),
                 0.085, 0.01, axis=(0, 1, 0), seg=18)
        # dog wheel
        props.handwheel(comp, (lx + 0.55, ly + side * 0.05, z - 0.25),
                        (0, 1, 0), r=0.075, mat="int_brass", spokes=3)


def add_door_colliders(comp, y_face, d):
    x, z = d["x"], d["z"]
    w = config.DOOR_W
    h = config.DOOR_H
    # left and right within the door's vertical band
    z_lo, z_hi = z - h * 0.5 - 0.06, z + h * 0.5 + 0.06
    for side in (-1, 1):
        x0 = -4.3 if side < 0 else x + w * 0.5
        x1 = x - w * 0.5 if side < 0 else 4.3
        if x1 - x0 > 0.05:
            util.add_collider(comp, f"bulk_{y_face:.1f}_{d.get('id','door')}_{side}",
                              ((x0 + x1) * 0.5, y_face, (z_lo + z_hi) * 0.5),
                              (x1 - x0, 0.16, z_hi - z_lo), "wall", True)
    # lintel
    ztop = 1.8
    lo = z + h * 0.5
    if ztop > lo:
        util.add_collider(comp, f"bulk_lintel_{y_face:.1f}_{d.get('id','door')}",
                          (x, y_face, (lo + ztop) * 0.5),
                          (w, 0.16, ztop - lo), "wall", True)
    # below the opening (hidden under floor or lower wall)
    zbot = -4.18
    lo2 = z - h * 0.5
    if lo2 > zbot + 0.01:
        util.add_collider(comp, f"bulk_sill_{y_face:.1f}_{d.get('id','door')}",
                          (x, y_face, (zbot + lo2) * 0.5),
                          (w, 0.16, lo2 - zbot), "wall", True)


def build_bulkheads():
    # One half-wall per side of each internal boundary.
    for b in config.BULKHEADS:
        y = b["y"]
        a, c = b["between"]
        doors = b["doors"]
        for comp, off, vs in ((a, -0.06, +1), (c, +0.06, -1)):
            yface = y + off
            r = util.hull_radius(y) + 0.02
            build_bulkhead_side(comp, yface, yface, doors, r, main=False,
                                visible_side=vs)
            # door leaves flat against the aft wall
            for d in doors:
                if comp == c:
                    _door_leaf_flat(comp, yface, d)
    # forward torpedo room wall (solid, tube muzzles and sonar hatch live here)
    y = -27.5
    r = util.hull_radius(y) + 0.02
    build_bulkhead_side("torpedo", y + 0.06, y + 0.06, [], r, main=False,
                        visible_side=+1)
    # aft tail cap is the hull cap; add a reinforced frame + porthole elsewhere


def _door_leaf_flat(comp, y_face, d):
    x, z = d["x"], d["z"]
    side = 1
    lx = x - (config.DOOR_W * 0.5 + 0.78)
    ly = y_face + side * 0.10
    w = config.DOOR_W - 0.10
    h = config.DOOR_H - 0.08
    util.box(comp, "int_paint", (lx, ly, z), (w, 0.055, h), color=0.9)
    for sx in (-1, 1):
        util.box(comp, "int_steel", (lx + sx * w * 0.5, ly, z),
                 (0.06, 0.08, 0.10), color=0.7)
    util.cyl(comp, "int_brass", (lx, ly + side * 0.031, z + 0.1),
             0.11, 0.014, axis=(0, 1, 0), seg=18)
    util.cyl(comp, "int_glass", (lx, ly + side * 0.038, z + 0.1),
             0.085, 0.01, axis=(0, 1, 0), seg=18)
    props.handwheel(comp, (lx + 0.55, ly + side * 0.05, z - 0.25),
                    (0, 1, 0), r=0.075, mat="int_brass", spokes=3)


# ---------------------------------------------------------------------------
# Ladders
# ---------------------------------------------------------------------------
def build_ladder(l):
    comp = l["comp"]
    x, yt, yb = l["x"], l["y_top"], l["y_bottom"]
    zt, zb = l["z_top"], l["z_bottom"]
    w = l["width"]
    n = l["rungs"]
    top = V((x, yt, zt))
    bot = V((x, yb, zb))
    d = (top - bot)
    L = d.length
    dirn = d.normalized()
    # slight inward lean? keep straight 68 degrees as specified
    # side rails (rectangular steel)
    for sx in (-1, 1):
        p0 = bot + V((sx * w * 0.5, 0, 0))
        p1 = top + V((sx * w * 0.5, 0, 0)) + V((0, 0, 0.10))
        util.cyl_pts(comp, "int_steel", p0, p1, 0.032, 8, color=0.72)
    # rungs
    for i in range(n):
        t = (i + 0.5) / n
        p = bot.lerp(top, t)
        util.cyl_pts(comp, "int_steel", p + V((-w * 0.5, 0, 0)),
                     p + V((w * 0.5, 0, 0)), 0.025, 8, color=0.68)
        # yellow nosings on the first and last rung
        if i in (0, n - 1):
            util.box(comp, "int_emissive", (x, p.y, p.z + 0.03),
                     (w * 0.9, 0.035, 0.012), color=0.5)
    # central stringer behind the rungs
    util.cyl_pts(comp, "int_steel", bot + V((0, 0.06, 0)),
                 top + V((0, 0.06, 0.08)), 0.035, 6, color=0.65)
    # handrails above the top landing
    for sx in (-1, 1):
        base = top + V((sx * w * 0.5, 0, 0))
        util.cyl_pts(comp, "int_brass", base,
                     base + V((0, 0, 0.92)), 0.022, 8, color=0.95)
        util.cyl_pts(comp, "int_brass",
                     base + V((0, 0, 0.92)),
                     base + V((0, 0.55, 0.92)), 0.022, 8, color=0.95)
    # grab handle at the bottom
    util.cyl_pts(comp, "int_brass", bot + V((-w * 0.5 - 0.10, 0, 0.9)),
                 bot + V((-w * 0.5 - 0.10, 0, 1.25)), 0.018, 8)
    # landing wear pads (diamond plate only where the material budget allows)
    pad = "int_diamond" if comp in ("machinery", "torpedo", "aft") else "int_steel"
    util.box(comp, pad, (x, yt, zt + 0.006), (w + 0.40, 0.70, 0.012), color=0.8)
    util.box(comp, pad, (x, yb, zb + 0.006), (w + 0.40, 0.70, 0.012), color=0.8)
    # manifest colliders: sides only, do not block the climb
    util.add_collider(comp, f"ladder_side_{l['id']}",
                      (x, (yt + yb) * 0.5, (zt + zb) * 0.5),
                      (0.12, abs(yb - yt) + 0.05, abs(zt - zb)),
                      "ladder", False)


def build_all_ladders():
    for l in config.LADDERS:
        build_ladder(l)


# ---------------------------------------------------------------------------
# Portholes
# ---------------------------------------------------------------------------
def build_portholes():
    for (y, z, comp) in config.PORTHOLES:
        props.porthole(comp, y, z, side=1)
        props.porthole(comp, y, z, side=-1)
        # inner trim shelf and a couple of drips
        for side in (-1, 1):
            rr = util.hull_radius(y)
            hw = math.sqrt(max(rr * rr - z * z, 0.01))
            util.box(comp, "int_brass",
                     (side * (hw - 0.04), y, z - config.PORT_R - 0.07),
                     (0.04, 0.46, 0.03), color=0.9)


# ---------------------------------------------------------------------------
# Overhead services: pipes, cable trays, ducts
# ---------------------------------------------------------------------------
def _pipe_run(comp, pts, r=0.035, mat="int_steel", flanges=None,
              valve_at=None, wheel="int_red"):
    util.tube(comp, mat, pts, r, sides=8, color=0.82)
    n = len(pts)
    for i in (flanges or []):
        if 0 <= i < n - 1:
            p = V(pts[i])
            q = V(pts[i + 1])
            t = (q - p).normalized()
            util.cyl_pts(comp, "int_steel", p - t * 0.03, p + t * 0.03,
                         r * 1.55, 12, color=0.7)
    if valve_at is not None:
        i, axis = valve_at
        props.valve(comp, pts[i], axis, r=r * 1.1, wheel=wheel,
                    wheel_r=max(0.055, r * 2.4))


def build_services(comp):
    y0, y1 = config.COMPARTMENTS[comp]["range"]
    ymid = (y0 + y1) * 0.5
    zc = 1.52 if comp != "aft" else 1.00
    # longitudinal pipes along the port and starboard shoulders
    for side in (-1, 1):
        for k, (dx, zoff, mat, rr) in enumerate((
            (-2.95, 0.02, "int_steel", 0.030),
            (-2.78, 0.07, "int_steel", 0.022),
            (-2.62, 0.01, "int_brass", 0.018),
        )):
            x = side * abs(dx) if side > 0 else -abs(dx)
            # mirror using distance from hull edge
            hw = util.half_width(ymid, -0.9) - 1.05
            x = side * (hw + dx + 3.95 - 1.0)
            pts = []
            yy = y0 + 0.6
            while yy < y1 - 0.4:
                pts.append((side * (util.half_width(yy, 0.4) - 0.95 + dx * 0.2),
                            yy, zc + zoff))
                yy += 1.5
            _pipe_run(comp, pts, rr, mat,
                      flanges=list(range(1, len(pts) - 1, 2)) if mat == "int_steel" else None)
            # brackets
            for i in range(1, len(pts) - 1, 2):
                p = V(pts[i])
                util.box(comp, "int_steel", (p.x, p.y, p.z + 0.035),
                         (0.035, 0.10, 0.09), color=0.65)
                # hanger to ceiling
                hz = 1.70 if comp != "aft" else 1.12
                util.cyl_pts(comp, "int_steel",
                             (p.x, p.y, p.z + 0.05), (p.x, p.y, hz),
                             0.010, 5, color=0.6)
    # cable trays along both sides, slightly inboard
    tray_z = 1.60 if comp != "aft" else 1.04
    for side in (-1, 1):
        _cable_tray(comp, side, y0 + 0.8, y1 - 0.8, tray_z)
    # central overhead duct (not in control where the periscope is)
    if comp in ("living", "machinery", "torpedo"):
        _duct(comp, y0 + 0.8, y1 - 0.8, 0.65, 1.58)
    # vertical runs at bulkheads
    for yy in (y0 + 0.22, y1 - 0.22):
        hw = util.half_width(yy, 0.0) - 0.55
        for side in (-1, 1):
            util.tube(comp, "int_steel",
                      [(side * hw, yy, 1.45), (side * hw, yy, 0.5),
                       (side * (hw - 0.25), yy, -0.75)], 0.035, 8, color=0.8)
            props.valve(comp, (side * hw, yy, 0.62), (0, 1, 0), r=0.045,
                        wheel_r=0.08)
    # fire main: red pipe with a hose reel in control/living/machinery
    if comp in ("control", "living", "machinery"):
        _fire_main(comp, side=1, y=y0 + 1.4)
        _fire_main(comp, side=-1, y=y1 - 1.4)


def _cable_tray(comp, side, y0, y1, z):
    w = 0.24
    x = side * (util.half_width((y0 + y1) * 0.5, z) - 0.30)
    y = y0
    while y < y1:
        seg = min(2.0, y1 - y)
        # bottom + sides
        util.box(comp, "int_steel", (x, y + seg * 0.5, z - 0.035),
                 (w, seg, 0.012), color=0.68)
        for sx in (-1, 1):
            util.box(comp, "int_steel", (x + sx * w * 0.5, y + seg * 0.5, z),
                     (0.012, seg, 0.07), color=0.68)
        # cables
        for k, col in enumerate(("int_black", "int_red", "int_black")):
            util.cyl_pts(comp, col,
                         (x + (k - 1) * 0.06, y, z + 0.005),
                         (x + (k - 1) * 0.06, y + seg, z + 0.005),
                         0.014, 6)
        # rungs
        for k in range(4):
            yy = y + (k + 0.5) * seg / 4
            util.box(comp, "int_steel", (x, yy, z - 0.04),
                     (w, 0.018, 0.016), color=0.6)
        # bracket to ceiling
        util.cyl_pts(comp, "int_steel", (x, y + 0.15, z + 0.04),
                     (x, y + 0.15, z + 0.12), 0.01, 5, color=0.6)
        y += 2.0


def _duct(comp, y0, y1, x, z):
    w, h = 0.34, 0.24
    for yy in range(0, max(1, int((y1 - y0) / 2.0))):
        ya = y0 + yy * 2.0
        yb = min(y1, ya + 1.9)
        util.box(comp, "int_steel", (x, (ya + yb) * 0.5, z),
                 (w, yb - ya, h), color=0.86)
        # flanges
        for e in (ya, yb):
            util.box(comp, "int_steel", (x, e, z), (w + 0.05, 0.04, h + 0.05),
                     color=0.7)
        # grilles
        util.box(comp, "int_black", (x - w * 0.5 - 0.004, (ya + yb) * 0.5, z),
                 (0.006, min(0.6, yb - ya - 0.2), h * 0.65))
        for k in range(5):
            util.box(comp, "int_steel",
                     (x - w * 0.5 - 0.010, (ya + yb) * 0.5,
                      z + (k - 2) * 0.026), (0.008, 0.34, 0.008), color=0.7)


def _fire_main(comp, side, y):
    z = 1.40
    x0 = side * (util.half_width(y, z) - 0.35)
    # red fire main with a hose reel
    util.cyl_pts(comp, "int_red", (side * (x0 - 0.5), y, z),
                 (side * (x0 + 0.5), y, z), 0.030, 8)
    util.torus(comp, "int_red", (x0, y + 0.28, z), 0.16, 0.035,
               axis=(0, 1, 0), maj=18, minor=6)
    util.cyl(comp, "int_brass", (x0, y + 0.28, z), 0.055, 0.12,
             axis=(0, 1, 0), seg=12)
    util.box(comp, "int_red", (x0, y + 0.28, z - 0.03),
             (0.24, 0.10, 0.06))
    util.label(comp, "FIRE", (x0 + side * 0.02, y + 0.28, z + 0.20), 0.035,
               (side, 0, 0), (0, 0, 1), mat="int_black")
    # CO2 placard
    util.box(comp, "int_red", (side * (x0 - 0.15), y + 0.6, 0.9),
             (0.03, 0.22, 0.16), rot=(0, 0, 0))
    util.label(comp, "CO2", (side * (x0 - 0.17), y + 0.6, 0.9), 0.03,
               (side, 0, 0), (0, 0, 1), mat="int_paper")


# ---------------------------------------------------------------------------
# Side wall colliders
# ---------------------------------------------------------------------------
def add_hull_colliders(comp):
    y0, y1 = config.COMPARTMENTS[comp]["range"]
    for level, z in (("lower", config.LOWER_Z), ("upper", config.UPPER_Z)):
        if level == "lower" and "lower" not in config.COMPARTMENTS[comp]["decks"]:
            continue
        n = max(1, int(math.ceil((y1 - y0) / 2.0)))
        for i in range(n):
            ya = y0 + (y1 - y0) * i / n
            yb = y0 + (y1 - y0) * (i + 1) / n
            ym = (ya + yb) * 0.5
            hw = util.half_width(ym, z) - 0.02
            if hw < 0.3:
                continue
            for side in (-1, 1):
                util.add_collider(comp, f"hull_{level}_{side}_{i}",
                                  (side * (hw + 0.10), ym, z + 1.15),
                                  (0.20, yb - ya, 2.30), "wall", True)


def build_structure(comp):
    build_shell(comp)
    holes = []
    for h in config.LADDER_HATCHES:
        if h["comp"] == comp:
            holes.append(h)
    if comp in config.LOWER_HOLES:
        for h in config.LOWER_HOLES[comp]:
            hh = dict(h)
            hh["kind"] = "shaft" if h["id"] == "shaft_trench" else "floor"
            holes_lower = [hh]
    else:
        holes_lower = []
    build_deck(comp, config.UPPER_Z, "upper", holes=holes)
    if "lower" in config.COMPARTMENTS[comp]["decks"]:
        build_deck(comp, config.LOWER_Z, "lower", holes=holes_lower)
    ceil = config.CEIL_UPPER if comp != "aft" else 1.15
    build_ceiling(comp, ceil)
    build_services(comp)
    add_hull_colliders(comp)
