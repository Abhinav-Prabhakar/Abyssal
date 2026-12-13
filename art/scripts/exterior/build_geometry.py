"""All procedural geometry for the RV Erebus exterior.

The builder creates source objects with metadata; a later step clones the
appropriate subset for each LOD, merges by material and exports.  Source
geometry is always built at LOD0 resolution.
"""
from __future__ import annotations

import math
from math import cos, sin, pi, sqrt, atan

import bpy
from mathutils import Matrix, Vector

from . import mesh_utils as mu

# ---------------------------------------------------------------------------
# vessel constants
# ---------------------------------------------------------------------------

BOW_Y = -32.0
STERN_Y = 30.0
HULL_R = 4.2
MAST_Z = 13.4
KEEL_Z = -4.2

PIVOTS = {
    "PIVOT_propeller": {
        "pos": (0.0, 30.55, 0.0), "axis": "z", "gltf_axis": "Z",
        "runtime": "propeller",
    },
    "PIVOT_rudder": {
        "pos": (0.0, 31.24, 0.0), "axis": "y", "gltf_axis": "Y",
        "runtime": "rudder",
    },
    "PIVOT_plane_port": {
        "pos": (-1.75, 26.4, -0.2), "axis": "x", "gltf_axis": "X",
        "runtime": "plane_port",
    },
    "PIVOT_plane_stbd": {
        "pos": (1.75, 26.4, -0.2), "axis": "x", "gltf_axis": "X",
        "runtime": "plane_stbd",
    },
    "PIVOT_periscope": {
        "pos": (-0.35, -8.3, 6.08), "axis": "y", "gltf_axis": "Y",
        "runtime": "periscope",
    },
    "PIVOT_mast_radar": {
        "pos": (0.35, -7.2, 6.08), "axis": "y", "gltf_axis": "Y",
        "runtime": "radar",
    },
    "PIVOT_manipulator": {
        "pos": (2.20, -22.0, -3.55), "axis": "y", "gltf_axis": "Y",
        "runtime": "manipulator",
    },
}

# floodlight definition: id, base position, aim (world), mount
FLOODS = [
    ("1", (-1.22, -23.9, 4.86), (-0.10, -1.0, -0.38)),
    ("2", (1.22, -23.9, 4.86), (0.10, -1.0, -0.38)),
    ("3", (-1.02, -10.90, 5.62), (-0.18, -1.0, -0.45)),
    ("4", (1.02, -10.90, 5.62), (0.18, -1.0, -0.45)),
]

SOCKETS = {
    "SOCKET_floodlight_1": (-1.25, -24.18, 4.75),
    "SOCKET_floodlight_2": (1.25, -24.18, 4.75),
    "SOCKET_floodlight_3": (-1.07, -11.17, 5.50),
    "SOCKET_floodlight_4": (1.07, -11.17, 5.50),
    "SOCKET_nav_port": (-0.99, -10.7, 5.9),
    "SOCKET_nav_stbd": (0.99, -10.7, 5.9),
    "SOCKET_strobe": (0.35, -7.2, 10.38),
    "SOCKET_hatch_bridge": (0.28, -5.0, 6.36),
    "SOCKET_hatch_forward": (0.0, -27.0, 4.86),
    "SOCKET_docking": (0.0, 24.0, 4.45),
}

SOCKET_LABELS = {
    "SOCKET_floodlight_1": "port bow work flood",
    "SOCKET_floodlight_2": "starboard bow work flood",
    "SOCKET_floodlight_3": "port sail flood",
    "SOCKET_floodlight_4": "starboard sail flood",
    "SOCKET_nav_port": "red navigation light",
    "SOCKET_nav_stbd": "green navigation light",
    "SOCKET_strobe": "amber mast strobe",
    "SOCKET_hatch_bridge": "bridge / sail hatch",
    "SOCKET_hatch_forward": "forward escape hatch",
    "SOCKET_docking": "aft docking / ROV station",
}

# casing control points (y, half width, top z); bottom is fixed
CASING_PTS = [
    (-30.40, 0.10, 3.05), (-30.00, 0.45, 3.55), (-29.20, 0.85, 4.05),
    (-28.20, 1.15, 4.35), (-27.00, 1.38, 4.52), (-25.50, 1.55, 4.60),
    (-23.00, 1.67, 4.66), (-19.00, 1.76, 4.70), (-14.00, 1.80, 4.72),
    (-8.00, 1.80, 4.72), (-2.00, 1.80, 4.72), (4.00, 1.80, 4.72),
    (10.00, 1.79, 4.70), (14.00, 1.75, 4.66), (17.00, 1.68, 4.58),
    (20.00, 1.55, 4.48), (23.00, 1.36, 4.33), (25.50, 1.13, 4.16),
    (27.50, 0.88, 3.96), (29.00, 0.60, 3.72), (30.00, 0.28, 3.45),
]
CASING_ZBOT = 2.4

SAIL_PTS = [
    (3.40, -12.50, -4.35, 1.18, 0.38),
    (4.30, -12.38, -4.38, 1.10, 0.36),
    (5.10, -12.12, -4.42, 1.00, 0.34),
    (5.70, -11.88, -4.46, 0.92, 0.32),
    (6.10, -11.72, -4.50, 0.87, 0.30),
]
BRIDGE_Z0 = 6.10
BRIDGE_Z1 = 6.92
BRIDGE_OUT = (-11.55, -5.50, 0.84, 0.28)   # y0, y1, half width, corner radius
BRIDGE_IN = (-11.43, -5.62, 0.72, 0.20)


# ---------------------------------------------------------------------------
# profiles
# ---------------------------------------------------------------------------

def _smoothstep(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3.0 - 2.0 * t)


def smootherstep(t):
    t = max(0.0, min(1.0, t))
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0)


def hermite(points, x):
    """Smooth scalar/vector Catmull-Rom interpolation over (x, value...)."""
    if x <= points[0][0]:
        return points[0][1:]
    if x >= points[-1][0]:
        return points[-1][1:]
    for i in range(len(points) - 1):
        if points[i][0] <= x <= points[i + 1][0]:
            x0, x1 = points[i][0], points[i + 1][0]
            t = (x - x0) / (x1 - x0)
            v0 = points[i][1:]
            v1 = points[i + 1][1:]
            if i == 0:
                m0 = [(b - a) / (x1 - x0) for a, b in zip(v0, v1)]
            else:
                xp = points[i - 1][0]
                vp = points[i - 1][1:]
                m0 = [(b - a) / (x1 - xp) for a, b in zip(vp, v1)]
            if i + 2 >= len(points):
                m1 = [(b - a) / (x1 - x0) for a, b in zip(v0, v1)]
            else:
                xn = points[i + 2][0]
                vn = points[i + 2][1:]
                m1 = [(b - a) / (xn - x0) for a, b in zip(v0, vn)]
            h00 = 2 * t ** 3 - 3 * t ** 2 + 1
            h10 = t ** 3 - 2 * t ** 2 + t
            h01 = -2 * t ** 3 + 3 * t ** 2
            h11 = t ** 3 - t ** 2
            dt = x1 - x0
            out = [h00 * a + h10 * dt * ma + h01 * b + h11 * dt * mb
                   for a, b, ma, mb in zip(v0, v1, m0, m1)]
            return out
    return points[-1][1:]


def hull_w(y):
    if y <= -25.0:
        s = (y - BOW_Y) / 7.0
        s = max(0.0, min(1.0, s))
        val = 4.14 * sqrt(max(0.0, 1.0 - (1.0 - s) ** 2))
        return max(0.02, val)
    if y <= -20.0:
        t = (y + 25.0) / 5.0
        return 4.14 + 0.06 * _smoothstep(t)
    if y <= 16.0:
        return 4.2
    t = (y - 16.0) / 14.0
    t = max(0.0, min(1.0, t))
    return max(1.10, 4.2 - 3.1 * (t ** 1.13))


def hull_h(y):
    w = hull_w(y)
    if y > 16.0:
        return w * 1.04
    return w


def hull_n(y):
    if y < -20.0:
        t = (-20.0 - y) / 12.0
        return 2.45 - 0.45 * _smoothstep(t)
    if y > 16.0:
        t = (y - 16.0) / 14.0
        return 2.45 - 0.35 * _smoothstep(t)
    return 2.45


def hull_x(y, z):
    w = hull_w(y)
    h = hull_h(y)
    n = hull_n(y)
    if h <= 1e-8:
        return 0.0
    t = min(1.0, abs(z) / h)
    return w * (max(0.0, 1.0 - t ** n)) ** (1.0 / n)


def hull_point(y, z, side=1, offset=0.0):
    x = hull_x(y, z) * side
    eps = 0.05
    dfdy = (hull_x(y + eps, z) - hull_x(y - eps, z)) / (2 * eps)
    dfdz = (hull_x(y, z + eps) - hull_x(y, z - eps)) / (2 * eps)
    n = Vector((1.0, -dfdy, -dfdz)).normalized()
    n.x *= side
    p = Vector((x, y, z)) + n * offset
    return p, n


def hull_ring(y, seg, offset=0.0):
    w = hull_w(y)
    h = hull_h(y)
    n = hull_n(y)
    pts = []
    for i in range(seg):
        t = 2 * pi * i / seg
        c, s = cos(t), sin(t)
        x = w * math.copysign(abs(c) ** (2.0 / n), c)
        z = h * math.copysign(abs(s) ** (2.0 / n), s)
        if offset:
            x *= 1.0 + offset / max(w, 0.1)
            z *= 1.0 + offset / max(h, 0.1)
        pts.append((x, y, z))
    return pts


def casing_at(y):
    return hermite(CASING_PTS, y)


def casing_top(y):
    return casing_at(y)[1]


def sail_at(z):
    return hermite(SAIL_PTS, z)


# ---------------------------------------------------------------------------
# builder
# ---------------------------------------------------------------------------

class Builder:
    def __init__(self, mats, col):
        self.mats = mats
        self.col = col
        self.parts = []  # dict per source object
        self.cat_tris = {}
        self._cat = "misc"

    def category(self, name):
        self._cat = name

    def add(self, ob, lod_min=2, pivot=None, big=False, cat=None):
        self.parts.append({
            "obj": ob, "lod_min": lod_min, "pivot": pivot, "big": big,
        })
        name = cat or self._cat
        self.cat_tris[name] = self.cat_tris.get(name, 0) + mu.tri_count(ob)
        return ob

    # -- simple convenience wrappers ---------------------------------------
    def box(self, name, center, size, mat, bevel=0.0, rot=(0, 0, 0),
            lod=2, pivot=None, big=False, cat=None):
        ob = mu.box(name, center, size, mat, self.col, bevel=bevel,
                    rotation=rot)
        return self.add(ob, lod, pivot, big, cat)

    def box_dir(self, name, center, size, zdir, mat, bevel=0.0,
                lod=2, pivot=None, big=False, cat=None):
        ob = mu.box_dir(name, center, size, zdir, mat, self.col, bevel=bevel)
        return self.add(ob, lod, pivot, big, cat)

    def cyl(self, name, p1, p2, r1, mat, r2=None, seg=10, lod=2,
            pivot=None, big=False, cat=None):
        ob = mu.cylinder_between(name, p1, p2, r1,
                                 r1 if r2 is None else r2, seg, mat, self.col)
        return self.add(ob, lod, pivot, big, cat)

    def torus(self, name, center, axis, R, r, mat, seg=16, mseg=6,
              lod=2, pivot=None, cat=None):
        ob = mu.torus(name, center, axis, R, r, seg, mseg, mat, self.col)
        return self.add(ob, lod, pivot, False, cat)

    # -- hull ---------------------------------------------------------------
    def build_hull(self, q):
        ys = {
            0: [-32.0, -31.8, -31.5, -31.1, -30.6, -30.0, -29.3, -28.5,
                -27.5, -26.4, -25.0, -23.5, -22.0, -20.0, -18.0, -15.0,
                -12.0, -9.0, -6.0, -3.0, 0.0, 3.0, 6.0, 9.0, 12.0, 14.0,
                16.0, 18.0, 20.0, 22.0, 23.5, 25.0, 26.0, 27.0, 28.0,
                29.0, 29.5, 29.8, 30.0],
            1: [-32.0, -31.5, -30.6, -29.3, -27.5, -25.0, -22.0, -18.0,
                -14.0, -10.0, -6.0, -2.0, 2.0, 6.0, 10.0, 14.0, 17.0,
                20.0, 23.0, 25.5, 27.5, 29.0, 30.0],
            2: [-32.0, -31.3, -30.0, -28.3, -26.0, -23.0, -19.0, -14.0,
                -8.0, -2.0, 4.0, 10.0, 15.0, 19.0, 23.0, 26.5, 29.0, 30.0],
        }[q]
        seg = {0: 80, 1: 36, 2: 20}[q]
        if q == 0:
            ys = ys[:-1] + [y + 0.0 for y in (-31.65, -30.8, -29.9, -29.0,
                                              -27.9, -26.9, -25.7, -24.2,
                                              -21.0, -19.0, -16.5, -13.5,
                                              -10.5, -7.5, -4.5, -1.5,
                                              1.5, 4.5, 7.5, 10.5, 13.0,
                                              15.0, 17.0, 19.0, 21.0,
                                              22.75, 24.25, 25.5, 26.5,
                                              27.5, 28.5, 29.25, 29.65,
                                              29.9)] + [30.0]
            ys = sorted(set(round(y, 4) for y in ys))
        rings = [hull_ring(y, seg) for y in ys]
        self.category("hull")
        ob = mu.loft("Hull_Loft", rings, self.mats["hull_anechoic"],
                     self.col, cap_start=True, cap_end=True)
        self.add(ob, 2, None, True)

        # longitudinal knuckle / weld beads (LOD0 only)
        if q == 0:
            bead_ys = [-28.0 + i * 1.0 for i in range(53)]
            for ang in (0.58, 1.02, 2.12, 2.56):
                pts = []
                for y in bead_ys:
                    w = hull_w(y)
                    h = hull_h(y)
                    n = hull_n(y)
                    c, s = cos(pi * ang), sin(pi * ang)
                    x = w * math.copysign(abs(c) ** (2.0 / n), c) * 1.006
                    z = h * math.copysign(abs(s) ** (2.0 / n), s) * 1.006
                    pts.append((x, y, z))
                ob = mu.tube_path("Hull_Knuckle", pts, 0.018,
                                  self.mats["hull_paint"], self.col, sides=8)
                self.add(ob, 0, None, False, "hull_detail")

            # circumferential weld bands; 64 segments keep the band proud of
            # the loft all the way round instead of breaking into dashes
            for y in (-24.0, -18.0, -10.0, -2.0, 6.0, 14.0, 21.0):
                r1 = hull_ring(y - 0.023, 64, 0.0)
                r2 = hull_ring(y + 0.023, 64, 0.0)
                ro1 = hull_ring(y - 0.023, 64, 0.018)
                ro2 = hull_ring(y + 0.023, 64, 0.018)
                rings_b = [ro1, ro2, r2, r1]
                verts = []
                for rr in rings_b:
                    verts.extend(rr)
                n = 64
                faces = []
                for layer in range(4):
                    a0 = layer * n
                    a1 = ((layer + 1) % 4) * n
                    for j in range(n):
                        a = a0 + j
                        b = a0 + (j + 1) % n
                        c = a1 + (j + 1) % n
                        d = a1 + j
                        faces.append((a, b, c, d))
                ob = mu.make_object("Hull_Weld", verts, faces,
                                    self.mats["hull_paint"], self.col)
                self.add(ob, 0, None, False, "hull_detail")

    # -- casing -------------------------------------------------------------
    def build_casing(self, q):
        nst = {0: 38, 1: 16, 2: 10}[q]
        cseg = {0: 6, 1: 3, 2: 2}[q]
        y0, y1 = CASING_PTS[0][0], CASING_PTS[-1][0]
        rings = []
        for i in range(nst):
            t = i / (nst - 1)
            # bias stations toward the ends for curvature
            tt = t
            y = y0 + (y1 - y0) * tt
            w, zt = casing_at(y)
            r = min(0.32, w * 0.5, (zt - CASING_ZBOT) * 0.35)
            rings.append(mu.rounded_rect_ring_xz(y, max(0.02, w),
                                                 CASING_ZBOT, zt,
                                                 max(0.015, r), cseg))
        self.category("casing")
        ob = mu.loft("Casing", rings, self.mats["hull_paint"], self.col)
        self.add(ob, 2, None, True)

        # deck tread strips and walkway edges
        if q == 0:
            for yy in [y0 + 1.6 + i * 2.0 for i in range(26)]:
                if yy > 20.5:
                    break
                w, zt = casing_at(yy)
                half = max(0.15, w - 0.32)
                ob = mu.box("Deck_Seam", (0, yy, zt + 0.004),
                            (half * 2.0, 0.028, 0.012),
                            self.mats["black_rubber"], self.col)
                self.add(ob, 0, None, False, "deck_detail")
            for yy in (-23.0, -12.0, 2.0, 14.0, 20.0):
                w, zt = casing_at(yy)
                half = max(0.2, w - 0.34)
                for sx in (-1, 1):
                    ob = mu.box("Deck_Edge", (sx * half, yy, zt + 0.012),
                                (0.055, 3.6, 0.014),
                                self.mats["safety_yellow"], self.col)
                    self.add(ob, 0, None, False, "deck_detail")

    # -- sail & bridge ------------------------------------------------------
    def build_sail(self, q):
        zs = {0: [3.4, 3.9, 4.3, 4.7, 5.1, 5.4, 5.7, 5.9, 6.0, 6.10,
                  4.5, 5.25, 5.55, 5.8, 5.95],
              1: [3.4, 4.2, 5.0, 5.6, 6.10],
              2: [3.4, 4.6, 5.5, 6.10]}[q]
        if q == 0:
            zs = sorted(set(zs))
        cseg = {0: 6, 1: 3, 2: 2}[q]
        rings = []
        for z in zs:
            y0, y1, w, r = sail_at(z)
            rings.append(mu.rounded_rect_ring_xy(z, y0, y1, w, r, cseg))
        self.category("sail")
        ob = mu.loft("Sail_Shell", rings, self.mats["hull_paint"], self.col)
        self.add(ob, 2, None, True)

        # bridge tub: hollow rounded coaming
        self.category("bridge")
        ob = self._coaming()
        self.add(ob, 2, None, False)  # keep coaming detailed at all LODs

        # bridge floor
        y0i, y1i, wi, _ = BRIDGE_IN
        floor = mu.box("Bridge_Floor", (0, (y0i + y1i) / 2, 6.075),
                       (wi * 2 - 0.03, (y1i - y0i) - 0.03, 0.06),
                       self.mats["black_rubber"], self.col, bevel=0.02)
        self.add(floor, 2, None, False)

        # windscreen
        self.category("bridge_detail")
        ws = mu.box("Windscreen", (0, -11.29, 6.52), (1.14, 0.035, 0.66),
                    self.mats["glass"], self.col, bevel=0.01,
                    rotation=(-0.34, 0, 0))
        self.add(ws, 2, None, False)
        for sx, wd in ((-1, 0.045), (1, 0.045), (0, 0.035)):
            bar = mu.box("Windscreen_Bar", (sx * 0.55, -11.27, 6.52),
                         (wd, 0.06, 0.7), self.mats["stainless"], self.col,
                         bevel=0.01, rotation=(-0.34, 0, 0))
            self.add(bar, 1, None, False)
        top = mu.box("Windscreen_Top", (0, -11.11, 6.83), (1.18, 0.09, 0.075),
                     self.mats["stainless"], self.col, bevel=0.015,
                     rotation=(-0.34, 0, 0))
        self.add(top, 1, None, False)
        # side screen wings
        for sx in (-1, 1):
            wg = mu.box("Windscreen_Wing", (sx * 0.72, -10.95, 6.5),
                        (0.02, 0.5, 0.55), self.mats["glass"], self.col,
                        bevel=0.008, rotation=(0, 0, sx * 0.48))
            self.add(wg, 1, None, False)

        # console and chart case
        con = mu.box("Bridge_Console", (0.30, -5.95, 6.28),
                     (0.9, 0.24, 0.34), self.mats["black_rubber"], self.col,
                     bevel=0.03)
        self.add(con, 1, None, False)
        for i in range(3):
            gauge = mu.cylinder("Gauge", (0.06 + i * 0.23, -5.82, 6.36),
                                (0, 1, 0), 0.055, 0.02, 12,
                                self.mats["glass"], self.col)
            self.add(gauge, 1, None, False)
        case = mu.box("Chart_Case", (-0.28, -5.94, 6.48),
                      (0.36, 0.3, 0.025), self.mats["stainless"], self.col,
                      bevel=0.008)
        self.add(case, 1, None, False)

        # non-slip treads
        for yy in (-10.7, -9.3, -7.9, -6.5):
            tr = mu.box("Bridge_Tread", (0, yy, 6.11),
                        (1.3, 0.18, 0.012), self.mats["black_rubber"], self.col)
            self.add(tr, 1, None, False)
        # drains
        for sx, yy in ((-0.55, -11.05), (0.55, -11.05),
                       (-0.55, -5.85), (0.55, -5.85)):
            dr = mu.cylinder("Bridge_Drain", (sx, yy, 6.106), (0, 0, 1),
                             0.038, 0.008, 8, self.mats["stainless"], self.col)
            self.add(dr, 0, None, False, "bridge_detail")

        # coaming grab rail
        for sx in (-1, 1):
            pts = []
            for i in range(9):
                yy = -11.3 + i * (5.6 / 8)
                pts.append((sx * 0.88, yy, 6.98))
            rail = mu.tube_path("Bridge_Rail", pts, 0.022,
                                self.mats["stainless"], self.col, sides=8)
            self.add(rail, 1, None, False)

        # periscope / radar wells
        for px, py in ((-0.35, -8.3), (0.35, -7.2)):
            well = mu.torus("Mast_Well", (px, py, 6.1), (0, 0, 1),
                            0.155, 0.03, 16, 5, self.mats["stainless"],
                            self.col)
            self.add(well, 1, None, False)

        # bridge hatch on aft deck
        self._hatch("Hatch_Bridge", (0.28, -5.0, 6.10), r=0.31, wheel=True,
                    lod=1, cat="hatch")

        # external ladder up the aft face of the sail
        self._ladder("Sail_Ladder", -0.35, -4.47, 4.72, 6.02,
                     half_width=0.22, lod=1)

        # sail panel seam bands
        for z in (4.55, 5.35):
            y0, y1, w, r = sail_at(z)
            rings_b = []
            for dz, off in ((-0.015, 0.0), (-0.015, 0.014),
                            (0.015, 0.014), (0.015, 0.0)):
                rings_b.append(mu.rounded_rect_ring_xy(
                    z + dz, y0 - off, y1 + off, w + off, r + off, 4))
            n = len(rings_b[0])
            verts = []
            for rr in rings_b:
                verts.extend(rr)
            faces = []
            for layer in range(4):
                a0 = layer * n
                a1 = ((layer + 1) % 4) * n
                for j in range(n):
                    faces.append((a0 + j, a1 + j, a1 + (j + 1) % n,
                                  a0 + (j + 1) % n))
            ob = mu.make_object("Sail_Seam", verts, faces,
                                self.mats["hull_paint"], self.col)
            self.add(ob, 0, None, False, "sail_detail")

        # name boards
        self._name_text("Name_Port", -1.018, -8.5, 5.06, 0.36, port=True)
        self._name_text("Name_Stbd", 1.018, -8.5, 5.06, 0.36, port=False)
        for sx in (-1, 1):
            plate = mu.box("Name_Plate", (sx * 1.012, -8.5, 5.06),
                           (0.016, 2.35, 0.42), self.mats["hull_paint"],
                           self.col, bevel=0.01)
            self.add(plate, 2, None, False, "name")

        # whip antennas (define the 17.6 m overall height)
        for sx in (-0.58, 0.58):
            base = (sx, -4.66, 6.10)
            tip = (sx * 1.08, -4.45, MAST_Z)
            ant = mu.cylinder_between("Whip_Antenna", base, tip,
                                      0.028, 0.005, 6,
                                      self.mats["stainless"], self.col)
            self.add(ant, 2, None, False)
            spring = mu.cylinder("Antenna_Spring", (sx, -4.66, 6.08),
                                 (0, 0, 1), 0.055, 0.12, 10,
                                 self.mats["black_rubber"], self.col)
            self.add(spring, 1, None, False)

        # snorkel on the aft deck
        pts = [(-0.30, -4.88, 6.1), (-0.30, -4.88, 7.15),
               (-0.30, -4.58, 7.3), (-0.30, -4.28, 7.26)]
        sn = mu.tube_path("Snorkel", pts, 0.055,
                          self.mats["hull_paint"], self.col, sides=10)
        self.add(sn, 1, None, False)
        snh = mu.box("Snorkel_Head", (-0.30, -4.28, 7.22),
                     (0.16, 0.28, 0.14), self.mats["black_rubber"],
                     self.col, bevel=0.03)
        self.add(snh, 1, None, False)

        # sail-side cables
        for sx in (-1, 1):
            pts = [(sx * 0.74, -4.55, 4.7), (sx * 0.78, -4.7, 5.4),
                   (sx * 0.80, -5.2, 5.95)]
            cb = mu.tube_path("Sail_Cable", pts, 0.024,
                              self.mats["black_rubber"], self.col, sides=6)
            self.add(cb, 1, None, False)

    def _coaming(self):
        y0o, y1o, wo, ro = BRIDGE_OUT
        y0i, y1i, wi, ri = BRIDGE_IN
        cseg = 4
        rings = []
        for z, shrink in ((BRIDGE_Z0 - 0.02, 0.0), (BRIDGE_Z1, 0.0)):
            rings.append(mu.rounded_rect_ring_xy(z, y0o, y1o, wo, ro, cseg))
        for z, shrink in ((BRIDGE_Z0 - 0.02, 0.0), (BRIDGE_Z1, 0.0)):
            rings.append(mu.rounded_rect_ring_xy(z, y0i, y1i, wi, ri, cseg))
        n = len(rings[0])
        verts = []
        for rr in rings:
            verts.extend(rr)
        faces = []
        # 0 outer bottom, 1 outer top, 2 inner bottom, 3 inner top
        # outer wall
        for j in range(n):
            faces.append((0 * n + j, 0 * n + (j + 1) % n,
                          1 * n + (j + 1) % n, 1 * n + j))
        # inner wall (reverse orientation)
        for j in range(n):
            faces.append((2 * n + j, 3 * n + j,
                          3 * n + (j + 1) % n, 2 * n + (j + 1) % n))
        # top rim
        for j in range(n):
            faces.append((1 * n + j, 1 * n + (j + 1) % n,
                          3 * n + (j + 1) % n, 3 * n + j))
        # bottom rim
        for j in range(n):
            faces.append((0 * n + j, 2 * n + j,
                          2 * n + (j + 1) % n, 0 * n + (j + 1) % n))
        return mu.make_object("Bridge_Coaming", verts, faces,
                              self.mats["hull_paint"], self.col)

    def _name_text(self, name, x, y, z, size, port):
        cu = bpy.data.curves.new(name, 'FONT')
        cu.body = "EREBUS"
        cu.align_x = 'CENTER'
        cu.align_y = 'CENTER'
        cu.size = size
        cu.extrude = 0.018
        cu.bevel_depth = 0.003
        cu.bevel_resolution = 1
        cu.resolution_u = 2
        ob = bpy.data.objects.new(name, cu)
        self.col.objects.link(ob)
        bpy.context.view_layer.objects.active = ob
        ob.select_set(True)
        bpy.ops.object.convert(target='MESH')
        ob = bpy.context.object
        if port:
            M = Matrix(((0, 0, -1, x), (-1, 0, 0, y), (0, 1, 0, z),
                        (0, 0, 0, 1)))
        else:
            M = Matrix(((0, 0, 1, x), (1, 0, 0, y), (0, 1, 0, z),
                        (0, 0, 0, 1)))
        ob.matrix_world = M
        self.add(ob, 0, None, False, "name")
        ob.select_set(False)

    def _hatch(self, name, center, r=0.36, wheel=True, lod=1, cat="hatch",
               wheel_mat=None):
        cx, cy, cz = center
        wheel_mat = wheel_mat or self.mats["safety_yellow"]
        # coaming
        co = mu.cylinder(name + "_Coaming", (cx, cy, cz - 0.04), (0, 0, 1),
                         r + 0.06, 0.13, 24, self.mats["hull_paint"], self.col)
        self.add(co, 2, None, False, cat)
        # lid
        lid = mu.cylinder(name + "_Lid", (cx, cy, cz + 0.09), (0, 0, 1),
                          r, 0.075, 24, self.mats["hull_paint"], self.col)
        self.add(lid, 2, None, False, cat)
        rim = mu.torus(name + "_Rim", (cx, cy, cz + 0.13), (0, 0, 1),
                       r - 0.02, 0.028, 20, 5, self.mats["stainless"], self.col)
        self.add(rim, 1, None, False, cat)
        if wheel:
            w = mu.torus(name + "_Wheel", (cx, cy, cz + 0.24), (0, 0, 1),
                         r * 0.62, 0.024, 20, 5, wheel_mat, self.col)
            self.add(w, 1, None, False, cat)
            hub = mu.cylinder(name + "_Hub", (cx, cy, cz + 0.225), (0, 0, 1),
                              0.05, 0.06, 10, wheel_mat, self.col)
            self.add(hub, 1, None, False, cat)
            for i in range(3):
                a = 2 * pi * i / 3 + 0.3
                p0 = (cx + r * 0.18 * cos(a), cy + r * 0.18 * sin(a), cz + 0.24)
                p1 = (cx + r * 0.58 * cos(a), cy + r * 0.58 * sin(a), cz + 0.24)
                sp = mu.cylinder_between(name + "_Spoke", p0, p1, 0.014, 0.014,
                                         6, wheel_mat, self.col)
                self.add(sp, 1, None, False, cat)
        # hinges and dogs
        for a in (0.0, pi):
            hx = cx + (r + 0.035) * cos(a)
            hy = cy + (r + 0.035) * sin(a)
            hg = mu.cylinder(name + "_Hinge", (hx, hy, cz + 0.01),
                             (0, 0, 1), 0.045, 0.11, 8,
                             self.mats["stainless"], self.col)
            self.add(hg, 0, None, False, cat)
        for a in (pi / 2, 3 * pi / 2):
            dx = cx + (r + 0.03) * cos(a)
            dy = cy + (r + 0.03) * sin(a)
            dog = mu.cylinder(name + "_Dog", (dx, dy, cz + 0.1),
                              (0, 0, 1), 0.025, 0.09, 6,
                              self.mats["bronze"], self.col)
            self.add(dog, 0, None, False, cat)

    def _ladder(self, name, x, y, z0, z1, half_width=0.22, lod=1):
        for sx in (-1, 1):
            p0 = (x + sx * half_width, y, z0)
            p1 = (x + sx * half_width, y, z1)
            rail = mu.cylinder_between(name + "_Rail", p0, p1, 0.023, 0.023,
                                       8, self.mats["stainless"], self.col)
            self.add(rail, lod, None, False, "fittings")
        n = 6
        for i in range(n):
            z = z0 + (z1 - z0) * (0.12 + 0.76 * i / (n - 1))
            rung = mu.cylinder_between(name + "_Rung",
                                       (x - half_width, y, z),
                                       (x + half_width, y, z),
                                       0.016, 0.016, 6,
                                       self.mats["stainless"], self.col)
            self.add(rung, lod, None, False, "fittings")

    # -- deck fittings ------------------------------------------------------
    def build_deck_fittings(self, q):
        self.category("deck_fittings")
        # handrails along casing (top rail LOD0/1, lower rail LOD0 only)
        ys = []
        y = -24.0
        while y <= 20.0:
            ys.append(y)
            y += 1.7
        for sx in (-1, 1):
            for level, rad, zoff, lod in ((0, 0.021, 0.62, 1),
                                          (1, 0.017, 0.32, 0)):
                pts = []
                for yy in ys:
                    pts.append((sx * 1.32, yy, casing_top(yy) + zoff))
                rail = mu.tube_path("Deck_Rail", pts, rad,
                                    self.mats["stainless"], self.col,
                                    sides=8)
                self.add(rail, lod, None, False, "rails")
            for yy in ys:
                st = mu.cylinder_between(
                    "Rail_Stanchion",
                    (sx * 1.32, yy, casing_top(yy) - 0.02),
                    (sx * 1.32, yy, casing_top(yy) + 0.64),
                    0.018, 0.018, 6, self.mats["stainless"], self.col)
                self.add(st, 1, None, False, "rails")
        # bow pulpit rails
        for sx in (-1, 1):
            pts = [(sx * 0.95, -28.8, casing_top(-28.8) + 0.55),
                   (sx * 0.95, -28.0, casing_top(-28.0) + 0.58),
                   (sx * 0.98, -26.5, casing_top(-26.5) + 0.6),
                   (sx * 1.05, -25.0, casing_top(-25.0) + 0.62)]
            rail = mu.tube_path("Bow_Rail", pts, 0.02,
                                self.mats["stainless"], self.col, sides=8)
            self.add(rail, 1, None, False, "rails")
            for yy in (-28.6, -27.0, -25.4):
                xx = 0.96
                st = mu.cylinder_between(
                    "Bow_Rail_Post", (sx * xx, yy, casing_top(yy) - 0.02),
                    (sx * xx, yy, casing_top(yy) + 0.6),
                    0.017, 0.017, 6, self.mats["stainless"], self.col)
                self.add(st, 1, None, False, "rails")
        # stern rail across the aft deck
        yy = 20.4
        zt = casing_top(yy) + 0.6
        rail = mu.cylinder_between("Stern_Rail", (-1.25, yy, zt),
                                   (1.25, yy, zt), 0.02, 0.02, 8,
                                   self.mats["stainless"], self.col)
        self.add(rail, 1, None, False, "rails")
        for sx in (-1, 1):
            st = mu.cylinder_between("Stern_Rail_Post",
                                     (sx * 1.25, yy, casing_top(yy) - 0.02),
                                     (sx * 1.25, yy, zt),
                                     0.018, 0.018, 6,
                                     self.mats["stainless"], self.col)
            self.add(st, 1, None, False, "rails")

        # cleats
        for (cx, cy) in ((-1.0, -25.8), (1.0, -25.8), (-1.0, -2.0),
                         (1.0, -2.0), (-0.95, 19.5), (0.95, 19.5)):
            zt = casing_top(cy)
            base = mu.box("Cleat_Base", (cx, cy, zt + 0.035),
                          (0.28, 0.38, 0.07), self.mats["hull_paint"],
                          self.col, bevel=0.015)
            self.add(base, 0, None, False, "deck_fittings")
            for dy in (-0.13, 0.13):
                post = mu.cylinder("Cleat_Post", (cx, cy + dy, zt + 0.04),
                                   (0, 0, 1), 0.052, 0.13, 8,
                                   self.mats["stainless"], self.col)
                self.add(post, 0, None, False, "deck_fittings")
            bar = mu.cylinder_between("Cleat_Bar",
                                      (cx, cy - 0.28, zt + 0.18),
                                      (cx, cy + 0.28, zt + 0.18),
                                      0.045, 0.045, 8,
                                      self.mats["stainless"], self.col)
            self.add(bar, 0, None, False, "deck_fittings")
            for dy in (-0.28, 0.28):
                horn = mu.uv_sphere("Cleat_Horn", (cx, cy + dy, zt + 0.18),
                                    0.06, 8, 5, self.mats["stainless"],
                                    self.col)
                self.add(horn, 0, None, False, "deck_fittings")

        # lifting eyes
        for (ex, ey) in ((-0.95, -18.0), (0.95, -18.0),
                         (-0.95, 2.5), (0.95, 2.5)):
            zt = casing_top(ey)
            for dy in (-0.09, 0.09):
                leg = mu.cylinder("Lift_Leg", (ex, ey + dy, zt),
                                  (0, 0, 1), 0.03, 0.14, 6,
                                  self.mats["stainless"], self.col)
                self.add(leg, 0, None, False, "deck_fittings")
            bar = mu.cylinder_between("Lift_Bar", (ex, ey - 0.09, zt + 0.14),
                                      (ex, ey + 0.09, zt + 0.14),
                                      0.032, 0.032, 6,
                                      self.mats["stainless"], self.col)
            self.add(bar, 0, None, False, "deck_fittings")

        # towing padeyes at the bow
        for sx in (-1, 1):
            zt = casing_top(-28.7)
            base = mu.box("Tow_Base", (sx * 0.72, -28.7, zt + 0.02),
                          (0.3, 0.36, 0.05), self.mats["hull_paint"],
                          self.col, bevel=0.012)
            self.add(base, 1, None, False, "deck_fittings")
            ring = mu.torus("Tow_Ring", (sx * 0.72, -28.7, zt + 0.11),
                            (1, 0, 0), 0.12, 0.032, 12, 5,
                            self.mats["stainless"], self.col)
            self.add(ring, 1, None, False, "deck_fittings")

        # life raft canisters
        for (rx, ry) in ((-1.10, 8.6), (1.10, 11.8)):
            zt = casing_top(ry)
            can = mu.cylinder("Life_Raft", (rx, ry - 0.75, zt + 0.26),
                              (0, 1, 0), 0.22, 1.5, 16,
                              self.mats["safety_yellow"], self.col)
            self.add(can, 2, None, False, "deck_fittings")
            for dy in (-0.7, 0.7):
                br = mu.box("Raft_Bracket", (rx, ry + dy, zt + 0.1),
                            (0.3, 0.08, 0.3), self.mats["black_rubber"],
                            self.col, bevel=0.015)
                self.add(br, 0, None, False, "deck_fittings")
            band = mu.torus("Raft_Band", (rx, ry - 0.1, zt + 0.26),
                            (0, 1, 0), 0.225, 0.018, 14, 4,
                            self.mats["black_rubber"], self.col)
            self.add(band, 0, None, False, "deck_fittings")

        # emergency tow line bag on the aft deck
        zt = casing_top(16.6)
        bag = mu.uv_sphere("Tow_Bag", (-1.02, 16.6, zt + 0.20), 0.42, 12, 6,
                           self.mats["hull_paint"], self.col,
                           scale=(0.9, 1.25, 0.62))
        self.add(bag, 1, None, False, "deck_fittings")
        strap = mu.torus("Tow_Bag_Strap", (-1.02, 16.6, zt + 0.20),
                         (0, 1, 0), 0.36, 0.025, 14, 4,
                         self.mats["black_rubber"], self.col)
        self.add(strap, 0, None, False, "deck_fittings")

        # small bollards aft
        for sx in (-1, 1):
            by = 23.0
            bz = casing_top(by)
            post = mu.cylinder("Bollard", (sx * 0.85, by, bz), (0, 0, 1),
                               0.09, 0.28, 10, self.mats["stainless"],
                               self.col)
            self.add(post, 1, None, False, "deck_fittings")
            cap = mu.cylinder("Bollard_Cap", (sx * 0.85, by, bz + 0.28),
                              (0, 0, 1), 0.14, 0.05, 10,
                              self.mats["stainless"], self.col)
            self.add(cap, 1, None, False, "deck_fittings")

        # deck cargo hatches
        self._deck_hatch("Hatch_Deck_Fwd", (0.72, -15.0, casing_top(-15.0)),
                         0.78, 0.62)
        self._deck_hatch("Hatch_Deck_Aft", (-0.72, 6.0, casing_top(6.0)),
                         0.82, 0.66)

        # engine casing vents
        for yy in (18.2, 21.6):
            zt = casing_top(yy)
            pan = mu.box("Vent_Pan", (0, yy, zt + 0.012),
                         (0.8, 1.05, 0.03), self.mats["black_rubber"],
                         self.col, bevel=0.01)
            self.add(pan, 1, None, False, "vent")
            for i in range(5):
                slat = mu.box("Vent_Slat", (0, yy - 0.38 + i * 0.19,
                                             zt + 0.04),
                              (0.74, 0.11, 0.022),
                              self.mats["hull_paint"], self.col, bevel=0.006)
                self.add(slat, 0, None, False, "vent")
        # side louvres on the engine casing
        for sx in (-1, 1):
            for yy in (19.0, 22.5):
                w, zt = casing_at(yy)
                pan = mu.box("Side_Louvre", (sx * (w + 0.005), yy, 4.14),
                             (0.03, 0.9, 0.28),
                             self.mats["black_rubber"], self.col,
                             bevel=0.008)
                self.add(pan, 0, None, False, "vent")

        # casing limber holes just below the deck edge
        for sx in (-1, 1):
            for yy in [(-14.5 + i * 2.3) for i in range(14)]:
                w, zt = casing_at(yy)
                hole = mu.cylinder("Limber_Hole", (sx * w, yy, 4.18),
                                   (sx, 0, 0), 0.05, 0.02, 8,
                                   self.mats["black_rubber"], self.col)
                self.add(hole, 0, None, False, "casing_detail")

        # cable runs on deck, clamps and sail drops
        for sx in (-1, 1):
            pts = []
            for yy in (-22.0, -18.0, -14.0, -10.0, -6.0, -2.0, 2.0, 6.0,
                       10.0, 14.0, 18.0):
                pts.append((sx * 1.16, yy, casing_top(yy) + 0.035))
            cb = mu.tube_path("Deck_Cable", pts, 0.032,
                              self.mats["black_rubber"], self.col, sides=6)
            self.add(cb, 1, None, False, "cables")
            for yy in (-22.0, -14.0, -6.0, 2.0, 10.0, 18.0):
                clamp = mu.box("Cable_Clamp", (sx * 1.16, yy,
                                               casing_top(yy) + 0.045),
                               (0.1, 0.16, 0.05),
                               self.mats["stainless"], self.col, bevel=0.008)
                self.add(clamp, 0, None, False, "cables")

        # draft marks and hull name plate
        for sx in (-1, 1):
            for i, z in enumerate((-1.2, -0.7, -0.2, 0.3, 0.8)):
                p, n = hull_point(-26.9, z, sx, 0.006)
                mark = mu.box("Draft_Mark", p - n * 0.006,
                              (0.018, 0.34 if i % 2 == 0 else 0.2, 0.035),
                              self.mats["hull_paint"], self.col)
                self.add(mark, 0, None, False, "hull_detail")

    def _deck_hatch(self, name, center, w, h):
        cx, cy, zt = center
        base = mu.box(name + "_Frame", (cx, cy, zt + 0.02),
                      (w + 0.12, h + 0.12, 0.045),
                      self.mats["hull_paint"], self.col, bevel=0.015)
        self.add(base, 1, None, False, "hatch")
        lid = mu.box(name + "_Lid", (cx, cy, zt + 0.06),
                     (w, h, 0.05), self.mats["hull_paint"], self.col,
                     bevel=0.015)
        self.add(lid, 2, None, False, "hatch")
        for dy in (-h / 2, h / 2):
            dog = mu.box(name + "_Dog", (cx, cy + dy, zt + 0.1),
                         (0.16, 0.05, 0.05), self.mats["stainless"],
                         self.col, bevel=0.008)
            self.add(dog, 0, None, False, "hatch")
        hinge = mu.box(name + "_Hinge", (cx - w / 2, cy, zt + 0.07),
                       (0.08, h * 0.7, 0.06), self.mats["stainless"],
                       self.col, bevel=0.01)
        self.add(hinge, 0, None, False, "hatch")

    # -- openings and hull details -----------------------------------------
    def build_hull_details(self, q):
        self.category("portholes")
        # viewports, 5 per side
        for sx in (-1, 1):
            for yy in (-14.0, -8.0, -2.0, 4.0, 10.0):
                p, n = hull_point(yy, 1.65, sx, 0.0)
                self._porthole("Porthole", p, n, detailed=True)
        # simple LOD2 porthole discs
        for sx in (-1, 1):
            for yy in (-14.0, -8.0, -2.0, 4.0, 10.0):
                p, n = hull_point(yy, 1.65, sx, 0.012)
                disc = mu.cylinder("Porthole_Simple", p, n, 0.24,
                                   0.018, 12, self.mats["glass"],
                                   self.col)
                self.add(disc, 2, None, False, "portholes")

        self.category("doors")
        # torpedo door outlines, two per side
        for sx in (-1, 1):
            for cy in (-22.4, -19.9):
                self._torpedo_door(sx, cy, 0.85)

        self.category("sonar")
        # sonar blister under the forefoot
        self._sonar(q)

        self.category("hull_openings")
        # flood ports
        for sx in (-1, 1):
            for yy, zz in ((-23.0, -1.7), (21.5, -1.2)):
                p, n = hull_point(yy, zz, sx, 0.0)
                ring = mu.cylinder("Flood_Port_Ring", p, n, 0.28, 0.055,
                                   16, self.mats["stainless"], self.col)
                self.add(ring, 1, None, False)
                hole = mu.cylinder("Flood_Port", p + n * 0.04, n, 0.23,
                                   0.02, 16, self.mats["black_rubber"],
                                   self.col)
                self.add(hole, 2, None, False)

        # ballast tank vent grilles
        for sx in (-1, 1):
            for yy in (-10.0, 0.0, 10.0):
                self._hull_grille(sx, yy, -2.55)

        # keel strip, skids, bilge keels
        self.category("keel")
        keel = mu.box("Keel_Strip", (0, 2.0, -4.14), (1.15, 32.0, 0.14),
                      self.mats["hull_paint"], self.col, bevel=0.05,
                      bevel_seg=3)
        self.add(keel, 2, None, True)
        for yy in (-12.0, -4.0, 4.0, 12.0):
            for sx in (-1, 1):
                pad = mu.box("Keel_Pad", (sx * 0.43, yy, -4.16),
                             (0.35, 1.4, 0.12), self.mats["black_rubber"],
                             self.col, bevel=0.03)
                self.add(pad, 2, None, True)
        for sx in (-1, 1):
            fin = mu.box("Bilge_Keel", (sx * 4.155, 1.5, -0.55),
                         (0.07, 27.0, 0.3), self.mats["hull_paint"],
                         self.col, bevel=0.025)
            self.add(fin, 1, None, False)
        # echo sounder transducers
        for sx in (-1, 1):
            tr = mu.cylinder("Transducer", (sx * 0.4, -20.5, -4.02),
                             (0, 0, -1), 0.13, 0.14, 10,
                             self.mats["black_rubber"], self.col)
            self.add(tr, 1, None, False)

        self.category("anodes")
        # cathodic protection anodes
        anode_pts = [
            (12.0, -3.2, 1), (12.0, -3.2, -1), (18.0, -2.6, 1),
            (18.0, -2.6, -1), (24.0, -1.8, 1), (24.0, -1.8, -1),
            (-18.0, -3.35, 1), (-18.0, -3.35, -1),
            (-27.0, -3.25, 1), (-27.0, -3.25, -1),
            (6.0, -3.5, 1), (6.0, -3.5, -1),
            (-8.0, -3.85, 1), (-8.0, -3.85, -1),
        ]
        for (yy, zz, sx) in anode_pts:
            p, n = hull_point(yy, zz, sx, 0.0)
            an = mu.box_dir("Anode", p + n * 0.06, (0.42, 0.22, 0.14),
                            n, self.mats["bronze"], self.col, bevel=0.03)
            self.add(an, 0, None, False)
            for off in (-0.12, 0.12):
                tan = Vector((0, 1, 0))
                bolt = mu.cylinder("Anode_Bolt",
                                   p + n * 0.13 + tan * off, n, 0.028, 0.03,
                                   6, self.mats["stainless"], self.col)
                self.add(bolt, 0, None, False)

        # stowed bow plane roots, flush against the forward shoulders
        for sx in (-1, 1):
            root = mu.box("Bow_Plane_Root", (sx * 4.05, -20.0, 0.35),
                          (0.35, 1.6, 0.62), self.mats["hull_paint"],
                          self.col, bevel=0.15, bevel_seg=3)
            self.add(root, 1, None, False)
            hinge = mu.cylinder("Bow_Plane_Hinge", (sx * 4.15, -20.0, 0.35),
                                (0, 1, 0), 0.11, 1.5, 10,
                                self.mats["black_rubber"], self.col)
            self.add(hinge, 1, None, False)

        # bow stem bar
        stem = mu.tube_path("Bow_Stem", [(0.0, -31.96, -3.35),
                                         (0.0, -32.0, -2.2),
                                         (0.0, -32.0, -0.8),
                                         (0.0, -31.99, 0.6),
                                         (0.0, -31.94, 2.0),
                                         (0.0, -31.82, 3.2)],
                            0.035, self.mats["stainless"], self.col, sides=6)
        self.add(stem, 1, None, False)

        # sediment sampler rack on the starboard lower hull
        self.category("research")
        rack = mu.box("Sampler_Rack", (3.22, 10.0, -3.2),
                      (0.16, 1.6, 0.55), self.mats["hull_paint"],
                      self.col, bevel=0.03)
        self.add(rack, 1, None, False)
        for dy in (-0.45, 0.0, 0.45):
            tube = mu.cylinder("Sampler_Tube", (3.32, 9.3 + dy, -3.32),
                               (0, 1, 0), 0.075, 1.25, 10,
                               self.mats["stainless"], self.col)
            self.add(tube, 1, None, False)

        # docking collar: rubber bumper band around the forward hull
        self.category("docking")
        y = -16.0
        rings_b = [hull_ring(y - 0.10, 32, 0.055),
                   hull_ring(y + 0.10, 32, 0.055),
                   hull_ring(y + 0.10, 32, 0.0),
                   hull_ring(y - 0.10, 32, 0.0)]
        verts = []
        for rr in rings_b:
            verts.extend(rr)
        faces = []
        n = 32
        for layer in range(4):
            a0 = layer * n
            a1 = ((layer + 1) % 4) * n
            for j in range(n):
                faces.append((a0 + j, a1 + j, a1 + (j + 1) % n,
                              a0 + (j + 1) % n))
        ob = mu.make_object("Docking_Collar", verts, faces,
                            self.mats["black_rubber"], self.col)
        self.add(ob, 1, None, False)

    def _porthole(self, name, p, n, detailed=True):
        axis = n
        start = p - axis * 0.02
        collar = mu.cylinder(name + "_Collar", start, axis, 0.30, 0.085, 16,
                             self.mats["bronze"], self.col)
        self.add(collar, 0, None, False)
        glass = mu.cylinder(name + "_Glass", p + axis * 0.055, axis, 0.245,
                            0.03, 16, self.mats["glass"], self.col)
        self.add(glass, 0, None, False)
        rim = mu.torus(name + "_Rim", p + axis * 0.078, axis, 0.268, 0.032,
                       16, 5, self.mats["bronze"], self.col)
        self.add(rim, 0, None, False)
        if detailed:
            # brass dog clamps around the rim
            tangent = Vector((0, 1, 0))
            for i in range(3):
                a = 2 * pi * i / 3 + 0.5
                radial = (n.cross(tangent)).normalized()
                base = p + axis * 0.06 + radial * 0.33 * cos(a) + tangent * 0.33 * sin(a)
                stud = mu.cylinder(name + "_DogStud", base, axis, 0.02, 0.06,
                                   6, self.mats["bronze"], self.col)
                self.add(stud, 0, None, False)
                bar = mu.cylinder_between(name + "_DogBar",
                                          base + axis * 0.06 - tangent * 0.06,
                                          base + axis * 0.06 + tangent * 0.06,
                                          0.014, 0.014, 6,
                                          self.mats["bronze"], self.col)
                self.add(bar, 0, None, False)

    def _torpedo_door(self, sx, yc, zc):
        # plain door plate survives to LOD2
        simple = self._patch_slab("Torpedo_Door_Simple", sx, yc - 0.6,
                                  yc + 0.6, zc - 0.44, zc + 0.44,
                                  0.012, -0.02,
                                  self.mats["black_rubber"], 3, 3)
        self.add(simple, 2, None, False)
        # primer red oxide frame visible around the door at every LOD
        frame_simple = self._patch_slab("Torpedo_Frame_Simple", sx,
                                        yc - 0.68, yc + 0.68,
                                        zc - 0.52, zc + 0.52,
                                        0.006, -0.034,
                                        self.mats["red_oxide"], 3, 3)
        self.add(frame_simple, 2, None, False)
        # detailed raised door plate
        door = self._patch_slab("Torpedo_Door", sx, yc - 0.62, yc + 0.62,
                                zc - 0.45, zc + 0.45, 0.03, 0.0,
                                self.mats["black_rubber"], 4, 4)
        self.add(door, 1, None, False)
        # raised frame strips
        strips = [
            (yc - 0.74, yc + 0.74, zc + 0.45, zc + 0.56, 4, 1),
            (yc - 0.74, yc + 0.74, zc - 0.56, zc - 0.45, 4, 1),
            (yc - 0.74, yc - 0.62, zc - 0.45, zc + 0.45, 1, 4),
            (yc + 0.62, yc + 0.74, zc - 0.45, zc + 0.45, 1, 4),
        ]
        for (y0, y1, z0, z1, nu, nv) in strips:
            strip = self._patch_slab("Torpedo_Frame", sx, y0, y1, z0, z1,
                                     0.045, 0.016,
                                     self.mats["red_oxide"], nu, nv)
            self.add(strip, 1, None, False)
        # hinge lugs on the forward edge, dogs on the aft edge
        for zz in (zc - 0.24, zc + 0.24):
            p, n = hull_point(yc + 0.66, zz, sx, 0.045)
            hinge = mu.cylinder("Door_Hinge", p, n, 0.045, 0.08, 6,
                                self.mats["bronze"], self.col)
            self.add(hinge, 0, None, False)
        for zz in (zc - 0.2, zc + 0.2):
            p, n = hull_point(yc - 0.68, zz, sx, 0.05)
            wheel = mu.torus("Door_Dog", p + n * 0.04, n, 0.06, 0.015,
                             10, 4, self.mats["stainless"], self.col)
            self.add(wheel, 0, None, False)

    def _patch_slab(self, name, side, y0, y1, z0, z1, off_front, off_back,
                    mat, nu=4, nv=4):
        verts_front = []
        verts_back = []
        for j in range(nv + 1):
            z = z0 + (z1 - z0) * j / nv
            for i in range(nu + 1):
                y = y0 + (y1 - y0) * i / nu
                pf, nf = hull_point(y, z, side, off_front)
                pb, nb = hull_point(y, z, side, off_back)
                verts_front.append(tuple(pf))
                verts_back.append(tuple(pb))
        verts = verts_front + verts_back
        stride = (nu + 1) * (nv + 1)
        faces = []
        for j in range(nv):
            for i in range(nu):
                a = j * (nu + 1) + i
                b = a + 1
                c = a + (nu + 2)
                d = a + (nu + 1)
                f = (a, b, c, d)
                if side < 0:
                    f = tuple(reversed(f))
                faces.append(f)
                fb = tuple(stride + k for k in reversed(f))
                faces.append(fb)
        # borders
        border = []
        border.append([j * (nu + 1) for j in range(nv + 1)])            # i=0
        border.append([j * (nu + 1) + nu for j in range(nv + 1)])       # i=nu
        border.append([i for i in range(nu + 1)])                       # j=0
        border.append([nv * (nu + 1) + i for i in range(nu + 1)])       # j=nv
        for edge in border:
            for k in range(len(edge) - 1):
                a = edge[k]
                b = edge[k + 1]
                fa = (a, b, stride + b, stride + a)
                faces.append(fa if side < 0 else tuple(reversed(fa)))
        return mu.make_object(name, verts, faces, mat, self.col)

    def _sonar(self, q):
        big = q <= 1
        seg, rings = (28, 14) if big else (12, 6)
        # Chin-mounted sonar blister: it hangs below the forefoot so the
        # silhouette shows a distinct bulge rather than a buried sphere.
        dome_c = (0.0, -27.4, -3.0)
        dome = mu.uv_sphere("Sonar_Dome", dome_c, 1.55, seg,
                            rings, self.mats["black_rubber"], self.col,
                            scale=(1.0, 1.65, 0.76))
        self.add(dome, 2, None, True)
        # forward transducer aperture on the nose of the blister
        yf = -29.86
        zf = -3.18
        ap_axis = Vector((0.0, -1.0, -0.08)).normalized()
        ap_ring = mu.torus("Sonar_Aperture_Ring", (0.0, yf, zf),
                           ap_axis, 0.50, 0.06, 20, 6,
                           self.mats["bronze"], self.col)
        self.add(ap_ring, 1, None, False)
        ap_disc = mu.cylinder("Sonar_Aperture", (0.0, yf + 0.015, zf),
                              ap_axis, 0.44, 0.03, 20,
                              self.mats["glass"], self.col)
        self.add(ap_disc, 2, None, False)
        if big:
            for i in range(8):
                a = 2 * pi * i / 8
                bp = (0.50 * cos(a), yf + 0.02, zf + 0.50 * sin(a))
                bolt = mu.cylinder("Sonar_Bolt", bp, ap_axis, 0.024,
                                   0.035, 6, self.mats["stainless"], self.col)
                self.add(bolt, 0, None, False)
            # a few inspection plates around the blister
            for sx in (-1, 1):
                p, n = hull_point(-24.4, -3.35, sx, 0.0)
                plate = mu.box_dir("Sonar_Plate", p + n * 0.02,
                                   (0.36, 0.26, 0.04), n,
                                   self.mats["stainless"], self.col,
                                   bevel=0.012)
                self.add(plate, 0, None, False)

    def _hull_grille(self, sx, yc, zc):
        # recessed dark patch with three ribs
        plate = self._patch_slab("Vent_Grille", sx, yc - 0.55, yc + 0.55,
                                 zc - 0.3, zc + 0.3, 0.006, -0.03,
                                 self.mats["black_rubber"], 5, 4)
        self.add(plate, 0, None, False)
        for i in range(3):
            z = zc - 0.18 + i * 0.18
            rib = self._patch_slab("Vent_Rib", sx, yc - 0.5, yc + 0.5,
                                   z - 0.02, z + 0.02, 0.022, 0.006,
                                   self.mats["stainless"], 4, 1)
            self.add(rib, 0, None, False)

    # -- stern gear ---------------------------------------------------------
    def build_stern(self, q):
        self.category("propeller")
        # duct / ring guard
        if q == 0:
            prof = [(2.30, 29.75), (2.36, 29.72), (2.62, 29.78),
                    (2.70, 29.95), (2.72, 30.45), (2.70, 30.98),
                    (2.62, 31.15), (2.36, 31.20), (2.30, 31.17),
                    (2.33, 30.45)]
            seg = 56
        elif q == 1:
            prof = [(2.30, 29.75), (2.62, 29.80), (2.71, 30.45),
                    (2.62, 31.15), (2.30, 31.18), (2.33, 30.45)]
            seg = 32
        else:
            prof = [(2.30, 29.78), (2.70, 30.0), (2.70, 30.98),
                    (2.30, 31.17), (2.33, 30.45)]
            seg = 20
        duct = mu.revolve_y("Prop_Duct", (0, 0, 0), prof, seg,
                            self.mats["hull_paint"], self.col)
        self.add(duct, 2, None, True)

        # shaft, stuffing box and duct struts
        shaft = mu.cylinder("Shaft", (0, 29.80, 0), (0, 1, 0), 0.14, 1.0,
                            16, self.mats["stainless"], self.col)
        self.add(shaft, 2, None, False)
        box = mu.cylinder("Stuffing_Box", (0, 29.70, 0), (0, 1, 0), 0.34,
                          0.28, 16, self.mats["hull_paint"], self.col)
        self.add(box, 1, None, False)
        brake = mu.cylinder("Shaft_Brake", (0.0, 30.12, 0.0), (0, 1, 0),
                            0.28, 0.12, 14, self.mats["black_rubber"],
                            self.col)
        self.add(brake, 1, None, False)
        brake_arm = mu.box("Shaft_Brake_Arm", (0.28, 30.12, 0.15),
                           (0.5, 0.12, 0.1), self.mats["hull_paint"],
                           self.col, bevel=0.02)
        self.add(brake_arm, 1, None, False)
        # four struts (upstream of the blades)
        strut_data = [
            ((0, 29.90, 1.0), (0, 29.90, 2.62), (0.16, 0.5, 1.7)),
            ((0, 29.90, -1.0), (0, 29.90, -2.62), (0.16, 0.5, 1.7)),
            ((-1.0, 29.90, 0.0), (-2.6, 29.90, 0.0), (1.7, 0.5, 0.16)),
            ((1.0, 29.90, 0.0), (2.6, 29.90, 0.0), (1.7, 0.5, 0.16)),
        ]
        for p0, p1, size in strut_data:
            c = tuple((a + b) / 2 for a, b in zip(p0, p1))
            if abs(p1[2] - p0[2]) > 1:
                ob = mu.box("Duct_Strut", c, size, self.mats["hull_paint"],
                            self.col, bevel=0.06, bevel_seg=2)
            else:
                ob = mu.box("Duct_Strut", c, size, self.mats["hull_paint"],
                            self.col, bevel=0.06, bevel_seg=2)
            self.add(ob, 2, None, True)

        # propeller: hub, spinner, seven skewed blades
        prop_pivot = PIVOTS["PIVOT_propeller"]["pos"]
        self.category("propeller")
        hub = mu.uv_sphere("Prop_Hub", (0, 30.55, 0), 0.48, 18, 9,
                           self.mats["bronze"], self.col,
                           scale=(1.0, 1.32, 1.0))
        self.add(hub, 2, "PIVOT_propeller", False)
        spinner = mu.cylinder("Prop_Spinner", (0, 31.10, 0), (0, 1, 0), 0.34,
                              0.14, 16, self.mats["bronze"], self.col,
                              r2=0.0)
        self.add(spinner, 2, "PIVOT_propeller", False)
        # hub bolts
        for i in range(8):
            a = 2 * pi * i / 8
            p = (0.33 * cos(a), 30.43, 0.33 * sin(a))
            bolt = mu.cylinder("Prop_Bolt", p, (0, -1, 0), 0.035, 0.04, 6,
                               self.mats["stainless"], self.col)
            self.add(bolt, 0, "PIVOT_propeller", False)

        nrad = {0: 18, 1: 10, 2: 6}[q]
        nloop = {0: 11, 1: 6, 2: 4}[q]
        for blade in range(7):
            theta = 2 * pi * blade / 7
            ob = self._prop_blade(theta, nrad, nloop)
            self.add(ob, 2, "PIVOT_propeller", False)

        # rudder
        self.category("rudder")
        r_pivot = PIVOTS["PIVOT_rudder"]["pos"]
        nr = {0: 12, 1: 6, 2: 4}[q]
        nl = {0: 13, 1: 7, 2: 5}[q]
        for rob in self._rudder(nr, nl):
            self.add(rob, 2, "PIVOT_rudder", False)
        # top bearing post / skeg
        bearing = mu.box("Rudder_Bearing", (0, 31.24, 2.62),
                         (0.28, 0.34, 0.24), self.mats["hull_paint"],
                         self.col, bevel=0.05)
        self.add(bearing, 2, None, True)
        bracket = mu.box("Rudder_Bracket", (0, 30.90, 2.6),
                         (0.22, 0.7, 0.18), self.mats["hull_paint"],
                         self.col, bevel=0.04)
        self.add(bracket, 1, None, False)
        # rudder hydraulic actuator above the duct
        ra0 = (0.42, 30.62, 2.48)
        ra1 = (0.40, 31.16, 2.37)
        ract = mu.cylinder_between("Rudder_Actuator", ra0, ra1, 0.085, 0.085,
                                   10, self.mats["hull_paint"], self.col)
        self.add(ract, 1, None, False)
        rrod = mu.cylinder_between("Rudder_Rod", ra1,
                                   (0.25, 31.30, 2.22), 0.035, 0.035, 8,
                                   self.mats["stainless"], self.col)
        self.add(rrod, 1, None, False)
        if q == 0:
            rhose = mu.tube_path("Rudder_Hose",
                                 [(0.48, 30.55, 2.32), (0.52, 30.8, 2.2),
                                  (0.5, 31.0, 2.12)], 0.022,
                                 self.mats["black_rubber"], self.col, sides=6)
            self.add(rhose, 0, None, False)

        # stern planes
        self.category("planes")
        ns = {0: 18, 1: 8, 2: 5}[q]
        np_ = {0: 13, 1: 7, 2: 5}[q]
        for sx, pname in ((-1, "PIVOT_plane_port"), (1, "PIVOT_plane_stbd")):
            # four stern planes: a long lower fin and a shorter upper fin per
            # side, both carried by the same side pivot
            plane = self._plane(sx, ns, np_)
            self.add(plane, 2, pname, False)
            upper = self._plane(sx, max(5, ns - 4), max(4, np_ - 3),
                                span=2.95, chord0=1.42, chord1=0.86,
                                zoff=1.28)
            self.add(upper, 2, pname, False)
            # root fairings
            px, py, pz = PIVOTS[pname]["pos"]
            fair = mu.box("Plane_Root", (px * 0.92, py, pz),
                          (0.65, 2.2, 0.5), self.mats["hull_paint"],
                          self.col, bevel=0.1, bevel_seg=3)
            self.add(fair, 2, None, False)
            fair_up = mu.box("Plane_Root_Upper", (px * 0.92, py, pz + 1.28),
                             (0.52, 1.65, 0.4), self.mats["hull_paint"],
                             self.col, bevel=0.08, bevel_seg=2)
            self.add(fair_up, 2, None, False)
            # hydraulic actuator and hoses
            a0 = (sx * 1.35, py - 1.5, pz + 0.55)
            a1 = (sx * 2.55, py - 1.15, pz + 0.5)
            act = mu.cylinder_between("Plane_Actuator", a0, a1, 0.1, 0.1, 10,
                                      self.mats["hull_paint"], self.col)
            self.add(act, 1, None, False)
            rod = mu.cylinder_between("Plane_Rod", a1,
                                      (sx * 3.15, py - 0.85, pz + 0.35),
                                      0.045, 0.045, 8,
                                      self.mats["stainless"], self.col)
            self.add(rod, 1, None, False)
            # upper-plane actuator rod
            ua0 = (sx * 1.5, py - 1.2, pz + 1.62)
            ua1 = (sx * 2.35, py - 0.95, pz + 1.55)
            uact = mu.cylinder_between("Plane_Upper_Rod", ua0, ua1,
                                       0.045, 0.045, 8,
                                       self.mats["stainless"], self.col)
            self.add(uact, 1, None, False)
            if q == 0:
                hose_pts = [(sx * 1.6, py - 1.7, pz + 0.62),
                            (sx * 2.0, py - 1.45, pz + 0.72),
                            (sx * 2.4, py - 1.2, pz + 0.6),
                            (sx * 2.9, py - 0.95, pz + 0.42)]
                hose = mu.tube_path("Plane_Hose", hose_pts, 0.026,
                                    self.mats["black_rubber"], self.col,
                                    sides=6)
                self.add(hose, 0, None, False)

        # stern light and flagstaff
        self.category("stern_details")
        zt = casing_top(23.6)
        staff = mu.cylinder("Flagstaff", (0, 23.6, zt), (0, 0, 1), 0.035,
                            1.55, 8, self.mats["stainless"], self.col)
        self.add(staff, 1, None, False)
        flag = mu.box("Flag", (0, 23.6 + 0.4, zt + 1.3),
                      (0.02, 0.8, 0.36), self.mats["hull_paint"], self.col,
                      bevel=0.008)
        self.add(flag, 1, None, False)
        lamp = mu.cylinder("Stern_Light", (0, 23.3, zt + 0.5), (0, 1, 0),
                           0.07, 0.1, 10, self.mats["black_rubber"], self.col)
        self.add(lamp, 1, None, False)
        lens = mu.cylinder("Stern_Light_Lens", (0, 23.4, zt + 0.5), (0, 1, 0),
                           0.055, 0.02, 10, self.mats["emissive_white"],
                           self.col)
        self.add(lens, 1, None, False)

    def _prop_blade(self, theta, nrad, nloop):
        u = Vector((cos(theta), 0.0, sin(theta)))
        v = Vector((-sin(theta), 0.0, cos(theta)))
        rings = []
        for i in range(nrad):
            t = i / (nrad - 1)
            r = 0.36 + (2.22 - 0.36) * t
            chord = (0.55 + 0.5 * (sin(pi * t) ** 0.8)) * (1.0 - 0.38 * t ** 3)
            thick_ratio = 0.14 * (1.0 - t) + 0.035 * t
            beta = atan(0.82 / max(r, 0.2))
            skew = 0.28 * (r / 2.22) ** 2
            rake = 0.10 * t
            loop = mu.naca_loop(nloop, thick_ratio)
            ring = []
            for (xf, yh) in loop:
                a = (xf - 0.5) * chord
                th = yh * chord
                at = a * cos(beta) - th * sin(beta) + rake
                tt = a * sin(beta) + th * cos(beta) + skew
                p = u * r + Vector((0.0, 1.0, 0.0)) * (at + 30.55) + v * tt
                ring.append(tuple(p))
            rings.append(ring)
        ob = mu.loft("Prop_Blade", rings, self.mats["bronze"], self.col,
                     cap_start=True, cap_end=True)
        return ob

    def _rudder(self, nz, nloop):
        pivot = Vector(PIVOTS["PIVOT_rudder"]["pos"])
        rings = []
        for i in range(nz):
            t = i / (nz - 1)
            z = -1.7 + 3.4 * t
            chord = 0.66 + 0.10 * sin(pi * t)
            thick = 0.17 * chord * (0.75 + 0.25 * sin(pi * t))
            loop = mu.naca_loop(nloop, thick / chord)
            ring = []
            for (xf, yh) in loop:
                y = (1.0 - xf) * chord
                zz = yh * chord
                p = Vector((0.0, y, z + zz)) + pivot
                ring.append(tuple(p))
            rings.append(ring)
        ob = mu.loft("Rudder_Blade", rings, self.mats["bronze"], self.col,
                     cap_start=True, cap_end=True)
        post = mu.cylinder("Rudder_Stock", (pivot.x, pivot.y + 0.03, -1.72),
                           (0, 0, 1), 0.085, 4.3, 12,
                           self.mats["bronze"], self.col)
        return (ob, post)

    def _plane(self, sx, ns, nloop, span=3.65, chord0=1.8, chord1=1.0,
               zoff=0.0, thick0=0.18, thick1=0.06):
        px, py, pz = PIVOTS["PIVOT_plane_stbd" if sx > 0 else "PIVOT_plane_port"]["pos"]
        rings = []
        for i in range(ns):
            t = i / (ns - 1)
            x = (span * t) * sx
            chord = chord0 - (chord0 - chord1) * t
            thick = (thick0 - (thick0 - thick1) * t) * chord
            loop = mu.naca_loop(nloop, thick / chord)
            ring = []
            for (xf, yh) in loop:
                y = (xf - 0.5) * chord
                z = yh * chord
                ring.append((px + x, py + y, pz + zoff + z))
            rings.append(ring)
        ob = mu.loft("Stern_Plane", rings, self.mats["black_rubber"],
                     self.col, cap_start=True, cap_end=True)
        return ob

    # -- masts and manipulator ---------------------------------------------
    def build_masts(self, q):
        self.category("masts")
        # periscope
        ppos = PIVOTS["PIVOT_periscope"]["pos"]
        post = mu.cylinder("Periscope_Post", ppos, (0, 0, 1), 0.075, 3.25,
                           12, self.mats["stainless"], self.col)
        self.add(post, 2, "PIVOT_periscope", False)
        collar = mu.cylinder("Periscope_Collar", (ppos[0], ppos[1],
                                                  ppos[2] + 0.08),
                             (0, 0, 1), 0.115, 0.28, 12,
                             self.mats["black_rubber"], self.col)
        self.add(collar, 1, "PIVOT_periscope", False)
        head = mu.box("Periscope_Head", (ppos[0], ppos[1] - 0.20,
                                         ppos[2] + 3.20),
                      (0.17, 0.48, 0.16), self.mats["black_rubber"],
                      self.col, bevel=0.03)
        self.add(head, 1, "PIVOT_periscope", False)
        win = mu.box("Periscope_Window", (ppos[0], ppos[1] - 0.43,
                                          ppos[2] + 3.20),
                     (0.12, 0.02, 0.08), self.mats["glass"], self.col,
                     bevel=0.005)
        self.add(win, 1, "PIVOT_periscope", False)
        # small antenna on the periscope
        ant = mu.cylinder("Periscope_Antenna", (ppos[0] + 0.10, ppos[1],
                                                ppos[2] + 0.3),
                          (0, 0, 1), 0.012, 2.7, 5,
                          self.mats["stainless"], self.col)
        self.add(ant, 0, "PIVOT_periscope", False)

        # radar mast
        rpos = PIVOTS["PIVOT_mast_radar"]["pos"]
        rpost = mu.cylinder("Radar_Post", rpos, (0, 0, 1), 0.062, 4.0, 12,
                            self.mats["stainless"], self.col)
        self.add(rpost, 2, "PIVOT_mast_radar", False)
        drum = mu.cylinder("Radar_Drum", (rpos[0], rpos[1], rpos[2] + 3.25),
                           (0, 0, 1), 0.14, 0.2, 12,
                           self.mats["black_rubber"], self.col)
        self.add(drum, 1, "PIVOT_mast_radar", False)
        # open array
        zc = rpos[2] + 3.95
        for dz in (-0.11, 0.11):
            bar = mu.box("Radar_Bar", (rpos[0], rpos[1], zc + dz),
                         (1.55, 0.075, 0.05), self.mats["stainless"],
                         self.col, bevel=0.012)
            self.add(bar, 1, "PIVOT_mast_radar", False)
        for dx in (-0.65, -0.33, 0.0, 0.33, 0.65):
            slat = mu.box("Radar_Slat", (rpos[0] + dx, rpos[1], zc),
                          (0.045, 0.06, 0.3), self.mats["stainless"],
                          self.col, bevel=0.008)
            self.add(slat, 0, "PIVOT_mast_radar", False)
        brace = mu.cylinder_between("Radar_Brace",
                                    (rpos[0], rpos[1], rpos[2] + 3.35),
                                    (rpos[0], rpos[1], zc - 0.13),
                                    0.02, 0.02, 6,
                                    self.mats["stainless"], self.col)
        self.add(brace, 0, "PIVOT_mast_radar", False)
        # masthead strobe (child of rotating mast)
        strobe = mu.cylinder("Strobe_Body", (rpos[0], rpos[1], zc + 0.16),
                             (0, 0, 1), 0.055, 0.16, 8,
                             self.mats["black_rubber"], self.col)
        self.add(strobe, 1, "PIVOT_mast_radar", False)
        slens = mu.uv_sphere("Strobe_Lens", (rpos[0], rpos[1], zc + 0.35),
                             0.055, 8, 5, self.mats["emissive_white"],
                             self.col)
        self.add(slens, 1, "PIVOT_mast_radar", False)

        # manipulator arm
        self.category("manipulator")
        mpos = PIVOTS["PIVOT_manipulator"]["pos"]
        mx, my, mz = mpos
        base = mu.cylinder("Manip_Base", (mx, my, mz - 0.18), (0, 0, 1),
                           0.26, 0.38, 16, self.mats["hull_paint"], self.col)
        self.add(base, 2, "PIVOT_manipulator", False)
        flange = mu.torus("Manip_Flange", (mx, my, mz + 0.17), (0, 0, 1),
                          0.27, 0.045, 16, 5, self.mats["stainless"],
                          self.col)
        self.add(flange, 1, "PIVOT_manipulator", False)
        shoulder = mu.uv_sphere("Manip_Shoulder", (mx, my, mz + 0.12),
                                0.19, 12, 6, self.mats["bronze"], self.col)
        self.add(shoulder, 1, "PIVOT_manipulator", False)
        # upper arm reaches forward and down
        e0 = Vector((mx + 0.03, my - 0.05, mz + 0.10))
        e1 = Vector((mx + 0.12, my - 2.55, mz - 0.06))
        upper = mu.cylinder_between("Manip_Upper", e0, e1, 0.15, 0.12, 12,
                                    self.mats["safety_yellow"], self.col)
        self.add(upper, 2, "PIVOT_manipulator", False)
        # upper hydraulic ram
        h0 = e0 + Vector((0.0, -0.25, 0.32))
        h1 = e1 + Vector((0.0, 0.25, 0.28))
        ram = mu.cylinder_between("Manip_Ram", h0, h1, 0.07, 0.07, 8,
                                  self.mats["hull_paint"], self.col)
        self.add(ram, 1, "PIVOT_manipulator", False)
        rod = mu.cylinder_between("Manip_Rod", h1 - Vector((0, 0.1, 0.05)),
                                  e1 + Vector((0, 0.3, 0.2)), 0.035, 0.035,
                                  6, self.mats["stainless"], self.col)
        self.add(rod, 1, "PIVOT_manipulator", False)
        elbow = mu.uv_sphere("Manip_Elbow", tuple(e1), 0.17, 12, 5,
                             self.mats["bronze"], self.col)
        self.add(elbow, 1, "PIVOT_manipulator", False)
        # forearm
        e2 = Vector((mx + 0.22, my - 4.55, mz - 0.18))
        fore = mu.cylinder_between("Manip_Forearm", e1, e2, 0.125, 0.10, 12,
                                   self.mats["safety_yellow"], self.col)
        self.add(fore, 2, "PIVOT_manipulator", False)
        # wrist and gripper
        wrist = mu.cylinder_between("Manip_Wrist", e2,
                                    e2 + Vector((0, -0.28, 0)),
                                    0.095, 0.085, 10,
                                    self.mats["hull_paint"], self.col)
        self.add(wrist, 1, "PIVOT_manipulator", False)
        jaw0 = e2 + Vector((0, -0.24, 0))
        for sx in (-1, 1):
            jaw = mu.box("Manip_Jaw",
                         (jaw0.x + sx * 0.13, jaw0.y - 0.22, jaw0.z - 0.02),
                         (0.07, 0.5, 0.13), self.mats["stainless"],
                         self.col, bevel=0.02,
                         rotation=(0, 0, sx * -0.16))
            self.add(jaw, 2, "PIVOT_manipulator", False)
            for k in range(3):
                tooth = mu.box("Manip_Tooth",
                               (jaw0.x + sx * 0.13 - sx * 0.06,
                                jaw0.y - 0.30 - k * 0.08, jaw0.z - 0.02),
                               (0.06, 0.035, 0.09),
                               self.mats["black_rubber"], self.col)
                self.add(tooth, 0, "PIVOT_manipulator", False)
        # wrist light
        wl = mu.cylinder("Manip_Light", (e2.x + 0.18, e2.y + 0.05, e2.z + 0.12),
                         (0, -1, -0.1), 0.05, 0.09, 8,
                         self.mats["black_rubber"], self.col)
        self.add(wl, 1, "PIVOT_manipulator", False)
        wlens = mu.cylinder("Manip_Light_Lens", (e2.x + 0.18, e2.y - 0.04,
                                                 e2.z + 0.11),
                            (0, -1, -0.1), 0.04, 0.015, 8,
                            self.mats["emissive_white"], self.col)
        self.add(wlens, 1, "PIVOT_manipulator", False)
        # hoses along the arm
        hpts = [tuple(e0 + Vector((0.16, 0, 0.14))),
                tuple(e1 + Vector((0.13, 0, 0.13))),
                tuple(e2 + Vector((0.10, 0.2, 0.10)))]
        hose = mu.tube_path("Manip_Hose", hpts, 0.024,
                            self.mats["black_rubber"], self.col, sides=6)
        self.add(hose, 0, "PIVOT_manipulator", False)

    # -- external lights ----------------------------------------------------
    def build_lights(self, q):
        self.category("lights")
        for fid, base, aim in FLOODS:
            b = Vector(base)
            a = Vector(aim).normalized()
            # bracket back to the deck / sail
            if fid in ("1", "2"):
                mount = Vector((base[0] * 0.72, base[1] - 0.05,
                                casing_top(base[1]) + 0.05))
            else:
                mount = Vector((base[0] * 0.82, base[1] + 0.15, base[2] - 0.12))
            br = mu.cylinder_between("Flood_Bracket", mount,
                                     b - a * 0.13, 0.035, 0.035, 6,
                                     self.mats["stainless"], self.col)
            self.add(br, 1, None, False)
            body = mu.cylinder("Flood_Body", b - a * 0.02, a, 0.115, 0.3,
                               14, self.mats["black_rubber"], self.col)
            self.add(body, 2, None, False)
            hood = mu.torus("Flood_Hood", b + a * 0.285, a, 0.12, 0.028,
                            14, 5, self.mats["stainless"], self.col)
            self.add(hood, 1, None, False)
            lens = mu.cylinder("Flood_Lens", b + a * 0.265, a, 0.095, 0.02,
                               14, self.mats["emissive_white"], self.col)
            self.add(lens, 2, None, False)
            cable = mu.tube_path(
                "Flood_Cable",
                [tuple(mount), tuple(b - a * 0.08 + Vector((0, 0, 0.18)))],
                0.02, self.mats["black_rubber"], self.col, sides=6)
            self.add(cable, 0, None, False)

        # navigation lights on the sail shoulders
        for sx in (-1, 1):
            x = sx * 0.93
            body = mu.box("Nav_Light_Body", (x, -10.7, 5.9),
                          (0.11, 0.22, 0.16), self.mats["black_rubber"],
                          self.col, bevel=0.03)
            self.add(body, 2, None, False)
            lens = mu.cylinder("Nav_Lens", (x + sx * 0.05, -10.7, 5.9),
                               (sx, 0, 0), 0.06, 0.04, 10,
                               self.mats["emissive_white"], self.col)
            self.add(lens, 2, None, False)
            visor = mu.box("Nav_Visor", (x, -10.7, 6.0),
                           (0.17, 0.3, 0.025), self.mats["black_rubber"],
                           self.col, bevel=0.008,
                           rotation=(0, 0, 0))
            self.add(visor, 1, None, False)

    # -- aggregate ----------------------------------------------------------
    def build_all(self, q=0):
        self.build_hull(q)
        self.build_casing(q)
        self.build_sail(q)
        self.build_deck_fittings(q)
        self.build_hull_details(q)
        self.build_stern(q)
        self.build_masts(q)
        self.build_lights(q)
        return self.parts
