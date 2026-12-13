"""Geometry accumulation helpers for the interior build.

Everything is accumulated into one mesh buffer per (compartment, material).
Objects keep world-space coordinates with an identity transform, so the five
exported GLBs share one origin and assemble without offsets.
"""
from __future__ import annotations

import math
import random
from collections import defaultdict

import bpy
import bmesh
from mathutils import Vector, Matrix, Euler, Quaternion

from . import config

TAU = math.pi * 2.0
D2R = math.pi / 180.0


# ---------------------------------------------------------------------------
# Scene / material helpers
# ---------------------------------------------------------------------------
def ensure_collection(name: str):
    coll = bpy.data.collections.get(name)
    if coll is None:
        coll = bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(coll)
    return coll


def clean_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    scene.render.fps = 30
    ensure_collection("INTERIOR")
    ensure_collection("TEMP")
    return scene


_MATS = {}


def material(name: str):
    if name in _MATS:
        return _MATS[name]
    spec = config.MATERIAL_SPECS[name]
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = False
    mat.diffuse_color = (*spec["color"], 1.0)
    mat.roughness = spec["rough"]
    mat.metallic = spec["metal"]
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if bsdf is None:
        bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
        out = nt.nodes.get("Material Output")
        nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    bsdf.inputs["Base Color"].default_value = (*spec["color"], 1.0)
    bsdf.inputs["Roughness"].default_value = spec["rough"]
    bsdf.inputs["Metallic"].default_value = spec["metal"]
    if "Emission Color" in bsdf.inputs:
        em = spec.get("emission")
        if em:
            bsdf.inputs["Emission Color"].default_value = (*em, 1.0)
            bsdf.inputs["Emission Strength"].default_value = spec.get("strength", 1.0)
        else:
            bsdf.inputs["Emission Strength"].default_value = 0.0
    if "Alpha" in bsdf.inputs:
        bsdf.inputs["Alpha"].default_value = 1.0
    mat["runtime"] = "interior"
    mat["int_name"] = name
    if name == "int_glass":
        mat["surface"] = "glass"
    elif name == "int_emissive":
        mat["surface"] = "emissive"
    else:
        mat["surface"] = "pbr"
    _MATS[name] = mat
    return mat


def materials_all():
    return {k: material(k) for k in config.MATERIAL_SPECS}


# ---------------------------------------------------------------------------
# Primitive generators: local space, return (verts, faces, smooth_flags)
# ---------------------------------------------------------------------------
def p_box(sx=1.0, sy=1.0, sz=1.0):
    x, y, z = sx * 0.5, sy * 0.5, sz * 0.5
    v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z),
         (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4),
         (2, 3, 7, 6), (0, 4, 7, 3), (1, 2, 6, 5)]
    return v, f, [False] * 6


def p_cyl(r=1.0, h=1.0, seg=16, r2=None, caps=True):
    if r2 is None:
        r2 = r
    seg = max(3, int(seg))
    verts = []
    for z, rad in ((-h * 0.5, r), (h * 0.5, r2)):
        for i in range(seg):
            a = TAU * i / seg
            verts.append((math.cos(a) * rad, math.sin(a) * rad, z))
    faces = []
    smooth = []
    for i in range(seg):
        j = (i + 1) % seg
        faces.append((i, j, seg + j, seg + i))
        smooth.append(True)
    if caps:
        base = len(verts)
        for z, rad, flip in ((-h * 0.5, r, True), (h * 0.5, r2, False)):
            cidx = len(verts)
            verts.append((0.0, 0.0, z))
            ring0 = len(verts)
            for i in range(seg):
                a = TAU * i / seg
                verts.append((math.cos(a) * rad, math.sin(a) * rad, z))
            for i in range(seg):
                j = (i + 1) % seg
                if flip:
                    faces.append((cidx, ring0 + j, ring0 + i))
                else:
                    faces.append((cidx, ring0 + i, ring0 + j))
                smooth.append(False)
    return verts, faces, smooth


def p_torus(R=1.0, r=0.1, maj=24, minor=8):
    maj = max(6, int(maj))
    minor = max(3, int(minor))
    verts = []
    for i in range(maj):
        u = TAU * i / maj
        cu, su = math.cos(u), math.sin(u)
        for j in range(minor):
            v = TAU * j / minor
            cv, sv = math.cos(v), math.sin(v)
            verts.append(((R + r * cv) * cu, (R + r * cv) * su, r * sv))
    faces = []
    for i in range(maj):
        i2 = (i + 1) % maj
        for j in range(minor):
            j2 = (j + 1) % minor
            faces.append((i * minor + j, i2 * minor + j,
                          i2 * minor + j2, i * minor + j2))
    return verts, faces, [True] * len(faces)


def p_sphere(r=1.0, seg=12, rings=8):
    seg = max(5, int(seg))
    rings = max(3, int(rings))
    verts = []
    for j in range(rings + 1):
        phi = math.pi * j / rings
        sp, cp = math.sin(phi), math.cos(phi)
        for i in range(seg):
            a = TAU * i / seg
            verts.append((r * sp * math.cos(a), r * sp * math.sin(a), r * cp))
    faces = []
    for j in range(rings):
        for i in range(seg):
            i2 = (i + 1) % seg
            a = j * seg + i
            b = j * seg + i2
            c = (j + 1) * seg + i2
            d = (j + 1) * seg + i
            if j == 0:
                faces.append((a, d, c))
            elif j == rings - 1:
                faces.append((a, b, d))
            else:
                faces.append((a, b, c, d))
    return verts, faces, [True] * len(faces)


def p_hemisphere(r=1.0, seg=12, rings=6):
    seg = max(5, int(seg))
    rings = max(2, int(rings))
    verts = []
    for j in range(rings + 1):
        phi = (math.pi / 2) * j / rings
        sp, cp = math.sin(phi), math.cos(phi)
        for i in range(seg):
            a = TAU * i / seg
            verts.append((r * sp * math.cos(a), r * sp * math.sin(a), r * cp))
    faces = []
    for j in range(rings):
        for i in range(seg):
            i2 = (i + 1) % seg
            a = j * seg + i
            b = j * seg + i2
            c = (j + 1) * seg + i2
            d = (j + 1) * seg + i
            faces.append((a, b, c, d) if j != 0 else (a, d, c))
    return verts, faces, [True] * len(faces)


def p_rounded_rect_path(w, h, radius, seg=5):
    """Closed CCW-ish path in the XZ plane, returns [(x,z)]."""
    hw, hh = w * 0.5, h * 0.5
    radius = min(radius, hw - 1e-4, hh - 1e-4)
    cx, cz = hw - radius, hh - radius
    pts = []
    # start right middle, go CCW in XZ (x right, z up)
    for (ccx, ccz, a0) in (
        (cx, -cz, -90.0), (cx, cz, 0.0), (-cx, cz, 90.0), (-cx, -cz, 180.0)
    ):
        for k in range(seg + 1):
            a = (a0 + 90.0 * k / seg) * D2R
            pts.append((ccx + radius * math.cos(a), ccz + radius * math.sin(a)))
    # remove duplicates at joins
    out = []
    for p in pts:
        if not out or (abs(p[0] - out[-1][0]) + abs(p[1] - out[-1][1]) > 1e-6):
            out.append(p)
    if abs(out[0][0] - out[-1][0]) + abs(out[0][1] - out[-1][1]) < 1e-6:
        out.pop()
    return out


def p_rounded_rect_prism(w, h, radius, depth, seg=5):
    path = p_rounded_rect_path(w, h, radius, seg)
    n = len(path)
    y0, y1 = -depth * 0.5, depth * 0.5
    verts = []
    for y in (y0, y1):
        for (x, z) in path:
            verts.append((x, y, z))
    # cap centres
    c0 = len(verts)
    verts.append((0.0, y0, 0.0))
    c1 = len(verts)
    verts.append((0.0, y1, 0.0))
    faces = []
    # back cap normal -Y: path is CCW in XZ -> normal -Y
    for i in range(n):
        j = (i + 1) % n
        faces.append((c0, i, j))
    # front cap normal +Y: reverse
    for i in range(n):
        j = (i + 1) % n
        faces.append((c1, n + j, n + i))
    # sides
    for i in range(n):
        j = (i + 1) % n
        faces.append((i, j, n + j, n + i))
    return verts, faces, [False] * len(faces)


def p_tube(points, radius, sides=8, caps=True, radii=None):
    """Polyline tube with parallel transport frames."""
    pts = [Vector(p) for p in points]
    if len(pts) < 2:
        return [], [], []
    sides = max(4, int(sides))
    radii = radii or [radius] * len(pts)
    tangents = []
    for i in range(len(pts)):
        if i == 0:
            t = pts[1] - pts[0]
        elif i == len(pts) - 1:
            t = pts[-1] - pts[-2]
        else:
            t = (pts[i + 1] - pts[i - 1])
        if t.length < 1e-9:
            t = Vector((0, 0, 1))
        tangents.append(t.normalized())
    # initial frame
    ref = Vector((0, 0, 1))
    if abs(tangents[0].dot(ref)) > 0.95:
        ref = Vector((1, 0, 0))
    u = (ref - tangents[0] * ref.dot(tangents[0])).normalized()
    frames = []
    for t in tangents:
        u = (u - t * u.dot(t))
        if u.length < 1e-6:
            alt = Vector((1, 0, 0)) if abs(t.x) < 0.9 else Vector((0, 1, 0))
            u = (alt - t * alt.dot(t))
        u.normalize()
        v = t.cross(u)
        frames.append((u, v))
    verts = []
    for i, p in enumerate(pts):
        u, v = frames[i]
        r = radii[i]
        for k in range(sides):
            a = TAU * k / sides
            verts.append(tuple(p + u * (math.cos(a) * r) + v * (math.sin(a) * r)))
    faces = []
    for i in range(len(pts) - 1):
        a0 = i * sides
        b0 = (i + 1) * sides
        for k in range(sides):
            k2 = (k + 1) % sides
            faces.append((a0 + k, a0 + k2, b0 + k2, b0 + k))
    smooth = [True] * len(faces)
    if caps:
        # start cap (normal -tangent): reverse ring
        c = len(verts)
        verts.append(tuple(pts[0]))
        for k in range(sides):
            faces.append((c, (k + 1) % sides, k))
            smooth.append(False)
        c2 = len(verts)
        verts.append(tuple(pts[-1]))
        base = (len(pts) - 1) * sides
        for k in range(sides):
            faces.append((c2, base + k, base + (k + 1) % sides))
            smooth.append(False)
    return verts, faces, smooth


def p_hull_ring(y, radius, profile, radial=48):
    """Sweep a closed 2D profile around the Y axis.

    profile: [(dr, dy)] closed loop.  The ring is centred on the hull axis.
    Produces an inward/outward-facing closed torus-like solid.
    """
    radial = max(8, int(radial))
    n = len(profile)
    verts = []
    for i in range(radial):
        a = TAU * i / radial
        ca, sa = math.cos(a), math.sin(a)
        for (dr, dy) in profile:
            rr = radius + dr
            verts.append((rr * ca, y + dy, rr * sa))
    faces = []
    for i in range(radial):
        i2 = (i + 1) % radial
        for k in range(n):
            k2 = (k + 1) % n
            faces.append((i * n + k, i2 * n + k, i2 * n + k2, i * n + k2))
    return verts, faces, [False] * len(faces)


def p_beveled_box(size, bevel=0.02, segments=2):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= size[0]
        v.co.y *= size[1]
        v.co.z *= size[2]
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel,
                    segments=segments, profile=0.5, affect="EDGES",
                    clamp_overlap=True)
    bm.verts.ensure_lookup_table()
    bm.faces.ensure_lookup_table()
    verts = [tuple(v.co) for v in bm.verts]
    faces = [tuple(v.index for v in f.verts) for f in bm.faces]
    bm.free()
    return verts, faces, [False] * len(faces)


# ---------------------------------------------------------------------------
# Transform helpers
# ---------------------------------------------------------------------------
def basis_matrix(normal=(0, 0, 1), up_hint=None):
    n = Vector(normal)
    if n.length < 1e-9:
        n = Vector((0, 0, 1))
    n.normalize()
    if up_hint is None:
        up_hint = Vector((0, 0, 1))
        if abs(n.dot(up_hint)) > 0.95:
            up_hint = Vector((0, 1, 0))
    up_hint = Vector(up_hint)
    if abs(n.dot(up_hint.normalized())) > 0.999:
        up_hint = Vector((0, 1, 0))
    right = up_hint.cross(n)
    if right.length < 1e-6:
        right = Vector((1, 0, 0))
    right.normalize()
    up = n.cross(right).normalized()
    m = Matrix((
        (right.x, up.x, n.x, 0.0),
        (right.y, up.y, n.y, 0.0),
        (right.z, up.z, n.z, 0.0),
        (0.0, 0.0, 0.0, 1.0),
    ))
    return m, right, up, n


def xform(loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    return (Matrix.Translation(Vector(loc)) @
            Euler(rot, "XYZ").to_matrix().to_4x4() @
            Matrix.Diagonal((scale[0], scale[1], scale[2], 1.0)))


def make_transform(loc, normal=(0, 0, 1), up=None, extra_rot=None, scale=(1, 1, 1)):
    b, right, upv, n = basis_matrix(normal, up)
    b.translation = Vector(loc)
    if extra_rot is not None:
        b = b @ Euler(extra_rot, "XYZ").to_matrix().to_4x4()
    if scale != (1, 1, 1):
        b = b @ Matrix.Diagonal((*scale, 1.0))
    return b


def cyl_between_matrix(p1, p2):
    p1 = Vector(p1)
    p2 = Vector(p2)
    d = p2 - p1
    L = d.length
    if L < 1e-9:
        L = 1e-6
    q = Vector((0, 0, 1)).rotation_difference(d.normalized())
    m = Matrix.Translation((p1 + p2) * 0.5) @ q.to_matrix().to_4x4()
    return m, L


# ---------------------------------------------------------------------------
# Accumulator
# ---------------------------------------------------------------------------
class MeshBuf:
    __slots__ = ("comp", "mat", "verts", "faces", "smooth", "colors", "tris")

    def __init__(self, comp, mat):
        self.comp = comp
        self.mat = mat
        self.verts = []
        self.faces = []
        self.smooth = []
        self.colors = []
        self.tris = 0


BUF = {}
COMP_STATS = defaultdict(lambda: {"tris": 0, "verts": 0, "mats": defaultdict(int)})
BBOX = {}
COLLIDERS = []
STATION_EMPTIES = []
_RNG = random.Random(41717)


def seed(s):
    global _RNG
    _RNG = random.Random(s)


def tint_at(p, base=1.0, amp=0.035):
    # deterministic grime variation from position
    h = math.sin(p[0] * 12.9898 + p[1] * 78.233 + p[2] * 37.719) * 43758.5453
    f = (h - math.floor(h)) * 2.0 - 1.0
    return max(0.55, min(1.0, base + f * amp))


def emit(comp, mat, verts, faces, smooth=None, matrix=None, color=1.0, tint_amp=0.04):
    """Append a primitive to the compartment/material accumulator."""
    if not verts or not faces:
        return
    remap = config.MATERIAL_REMAP.get(comp)
    if remap:
        mat = remap.get(mat, mat)
    key = (comp, mat)
    buf = BUF.get(key)
    if buf is None:
        buf = MeshBuf(comp, mat)
        BUF[key] = buf
    base = len(buf.verts)
    if matrix is not None:
        for v in verts:
            p = matrix @ Vector(v)
            buf.verts.append((p.x, p.y, p.z))
    else:
        buf.verts.extend((float(v[0]), float(v[1]), float(v[2])) for v in verts)
    if smooth is None:
        smooth = [False] * len(faces)
    ntris = 0
    for f, sm in zip(faces, smooth):
        buf.faces.append(tuple(base + i for i in f))
        buf.smooth.append(bool(sm))
        n = max(0, len(f) - 2)
        buf.tris += n
        ntris += n
    if isinstance(color, (int, float)):
        colbase = float(color)
        for i in range(base, len(buf.verts)):
            p = buf.verts[i]
            c = tint_at(p, colbase, tint_amp)
            buf.colors.append((c, c, c))
    else:
        c = tuple(color)
        for _ in range(len(verts)):
            buf.colors.append(c)
    # bbox
    bb = BBOX.get(comp)
    if bb is None:
        bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]
        BBOX[comp] = bb
    for p in buf.verts[base:]:
        if p[0] < bb[0]: bb[0] = p[0]
        if p[1] < bb[1]: bb[1] = p[1]
        if p[2] < bb[2]: bb[2] = p[2]
        if p[0] > bb[3]: bb[3] = p[0]
        if p[1] > bb[4]: bb[4] = p[1]
        if p[2] > bb[5]: bb[5] = p[2]
    st = COMP_STATS[comp]
    st["tris"] += ntris
    st["verts"] += len(verts)
    st["mats"][mat] += ntris


def box(comp, mat, center, size, rot=(0, 0, 0), color=1.0, bevel=0.0,
        segments=1, matrix=None):
    if bevel and bevel > 0:
        v, f, s = p_beveled_box(size, min(bevel, min(size) * 0.45), segments)
    else:
        v, f, s = p_box(*size)
    m = matrix if matrix is not None else xform(center, rot)
    emit(comp, mat, v, f, s, m, color)


def obox(comp, mat, center, dims, normal=(0, 0, 1), up=None, color=1.0,
         bevel=0.0, extra_rot=None, segments=1):
    """Oriented box: dims=(width along right, height along up, thickness along normal)."""
    m = make_transform(center, normal, up, extra_rot)
    if bevel and bevel > 0:
        v, f, s = p_beveled_box(dims, min(bevel, min(dims) * 0.45), segments)
    else:
        v, f, s = p_box(*dims)
    emit(comp, mat, v, f, s, m, color)


def cyl(comp, mat, center, r, h, axis=(0, 0, 1), seg=16, r2=None,
        color=1.0, caps=True, extra_rot=None):
    v, f, s = p_cyl(r, h, seg, r2=r2, caps=caps)
    q = Vector((0, 0, 1)).rotation_difference(Vector(axis).normalized())
    m = Matrix.Translation(Vector(center)) @ q.to_matrix().to_4x4()
    if extra_rot is not None:
        m = m @ Euler(extra_rot, "XYZ").to_matrix().to_4x4()
    emit(comp, mat, v, f, s, m, color)


def cyl_pts(comp, mat, p1, p2, r, seg=12, r2=None, color=1.0, caps=True):
    m, L = cyl_between_matrix(p1, p2)
    v, f, s = p_cyl(r, L, seg, r2=r2, caps=caps)
    emit(comp, mat, v, f, s, m, color)


def torus(comp, mat, center, R, r, axis=(0, 0, 1), maj=20, minor=7,
          color=1.0, extra_rot=None):
    v, f, s = p_torus(R, r, maj, minor)
    q = Vector((0, 0, 1)).rotation_difference(Vector(axis).normalized())
    m = Matrix.Translation(Vector(center)) @ q.to_matrix().to_4x4()
    if extra_rot is not None:
        m = m @ Euler(extra_rot, "XYZ").to_matrix().to_4x4()
    emit(comp, mat, v, f, s, m, color)


def sphere(comp, mat, center, r, seg=10, rings=6, color=1.0, scale=(1, 1, 1)):
    v, f, s = p_sphere(r, seg, rings)
    m = xform(center, (0, 0, 0), scale)
    emit(comp, mat, v, f, s, m, color)


def hemi(comp, mat, center, r, normal=(0, 0, 1), seg=12, rings=4, color=1.0):
    v, f, s = p_hemisphere(r, seg, rings)
    m = make_transform(center, normal)
    emit(comp, mat, v, f, s, m, color)


def tube(comp, mat, points, r, sides=8, caps=True, color=1.0, radii=None):
    v, f, s = p_tube(points, r, sides, caps, radii)
    emit(comp, mat, v, f, s, None, color)


def disk(comp, mat, center, r, normal=(0, 0, 1), seg=20, color=1.0, up=None):
    """Flat disk facing normal (two-sided via thin cylinder)."""
    cyl(comp, mat, center, r, 0.006, axis=normal, seg=seg, color=color)


def label(comp, body, loc, size, normal=(0, -1, 0), up=(0, 0, 1),
          mat="int_black", color=1.0, extrude=0.0015, spacing=1.0):
    """Text converted to mesh using Blender's built-in font (no external asset)."""
    name = f"TXT_{comp}_{abs(hash((body, tuple(loc)))) % 10000000}"
    cu = bpy.data.curves.new(name, "FONT")
    cu.body = body
    cu.size = float(size)
    cu.extrude = float(extrude)
    cu.align_x = "CENTER"
    cu.align_y = "CENTER"
    cu.resolution_u = 2
    cu.space_character = spacing
    obj = bpy.data.objects.new(name, cu)
    temp = bpy.data.collections["TEMP"]
    temp.objects.link(obj)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(obj.evaluated_get(dg))
    verts = [tuple(v.co) for v in me.vertices]
    faces = [tuple(p.vertices) for p in me.polygons]
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.curves.remove(cu)
    bpy.data.meshes.remove(me)
    b, right, upv, n = basis_matrix(normal, up)
    m = Matrix((
        (right.x, upv.x, n.x, loc[0]),
        (right.y, upv.y, n.y, loc[1]),
        (right.z, upv.z, n.z, loc[2]),
        (0, 0, 0, 1),
    ))
    emit(comp, mat, verts, faces, [False] * len(faces), m, color)


# ---------------------------------------------------------------------------
# Structural helpers
# ---------------------------------------------------------------------------
def hull_radius(y):
    prof = config.RADIUS_PROFILE
    if y <= prof[0][0]:
        return prof[0][1]
    if y >= prof[-1][0]:
        return prof[-1][1]
    for i in range(len(prof) - 1):
        y0, r0 = prof[i]
        y1, r1 = prof[i + 1]
        if y0 <= y <= y1:
            t = (y - y0) / (y1 - y0) if y1 != y0 else 0.0
            # cosine blend for a fair hull
            t2 = (1.0 - math.cos(math.pi * t)) * 0.5
            return r0 + (r1 - r0) * t2
    return HULL_R_FALLBACK


HULL_R_FALLBACK = config.HULL_R


def half_width(y, z):
    r = hull_radius(y)
    v = r * r - z * z
    return math.sqrt(v) if v > 0 else 0.0


def comp_center_y(comp):
    a, b = config.COMPARTMENTS[comp]["range"]
    return (a + b) * 0.5


def add_collider(comp, name, center, size, kind="furniture", walk_block=True):
    COLLIDERS.append({
        "comp": comp,
        "name": name,
        "kind": kind,
        "center": [float(center[0]), float(center[1]), float(center[2])],
        "size": [float(abs(size[0])), float(abs(size[1])), float(abs(size[2]))],
        "walk_block": bool(walk_block),
    })


def collider_obj(comp, name, center, size, kind="furniture"):
    """Collider that matches a mesh box exactly (center/size full extents)."""
    add_collider(comp, name, center, size, kind, True)


def register_station(name, comp, pos, look):
    STATION_EMPTIES.append({
        "name": name,
        "comp": comp,
        "pos": [float(pos[0]), float(pos[1]), float(pos[2])],
        "look": [float(look[0]), float(look[1]), float(look[2])],
    })


# ---------------------------------------------------------------------------
# Mesh finalisation / export preparation
# ---------------------------------------------------------------------------
def finalise_meshes():
    scene = bpy.context.scene
    coll = bpy.data.collections["INTERIOR"]
    created = []
    for (comp, matname), buf in BUF.items():
        if not buf.faces:
            continue
        name = f"INT_{comp}_{matname}"
        me = bpy.data.meshes.new(name)
        me.from_pydata(buf.verts, [], buf.faces)
        me.validate(verbose=False)
        me.update(calc_edges=True)
        if len(me.polygons) != len(buf.faces):
            print(f"[warn] {name}: polygon count changed on validate "
                  f"{len(buf.faces)} -> {len(me.polygons)}")
        # flat / smooth flags
        if len(me.polygons) == len(buf.smooth):
            me.polygons.foreach_set("use_smooth", buf.smooth)
        # vertex colour attribute (white + grime tint)
        try:
            ca = me.color_attributes.new(name="Col", type="BYTE_COLOR", domain="CORNER")
            loop_cols = []
            for poly in me.polygons:
                for li in poly.loop_indices:
                    vi = me.loops[li].vertex_index
                    c = buf.colors[vi] if vi < len(buf.colors) else (1.0, 1.0, 1.0)
                    loop_cols.extend((c[0], c[1], c[2], 1.0))
            ca.data.foreach_set("color", loop_cols)
            me.color_attributes.active_color = ca
            me.color_attributes.render_color_index = 0
        except Exception as e:
            print(f"[warn] vertex colours failed on {name}: {e}")
        # trivial UV set so the GLB always carries UVs
        try:
            uvl = me.uv_layers.new(name="UVMap")
            uvl.data.foreach_set("uv", [0.0] * (len(me.loops) * 2))
        except Exception as e:
            print(f"[warn] UV failed on {name}: {e}")
        me.materials.append(material(matname))
        ob = bpy.data.objects.new(name, me)
        coll.objects.link(ob)
        ob["comp"] = comp
        ob["tri_count"] = int(buf.tris)
        ob["material_key"] = matname
        created.append(ob)
    return created


def make_station_empties():
    coll = bpy.data.collections["INTERIOR"]
    out = []
    for st in STATION_EMPTIES:
        name = "STATION_" + st["name"]
        ob = bpy.data.objects.new(name, None)
        ob.empty_display_type = "PLAIN_AXES"
        ob.empty_display_size = 0.18
        ob.location = Vector(st["pos"])
        ob["station"] = st["name"]
        ob["comp"] = st["comp"]
        ob["look"] = st["look"]
        coll.objects.link(ob)
        out.append(ob)
    return out


def total_tris():
    return sum(b.tris for b in BUF.values())


def comp_tris(comp):
    return sum(b.tris for b in BUF.values() if b.comp == comp)


def comp_materials(comp):
    return sorted({b.mat for b in BUF.values() if b.comp == comp and b.faces})


def comp_bbox(comp):
    bb = BBOX.get(comp)
    if bb is None or bb[0] > bb[3]:
        return None
    return {"min": [bb[0], bb[1], bb[2]], "max": [bb[3], bb[4], bb[5]]}


# ---------------------------------------------------------------------------
# Boolean helpers for bulkheads
# ---------------------------------------------------------------------------
def make_temp_obj(name, verts, faces, mat="int_wall"):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.validate()
    me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.data.collections["TEMP"].objects.link(ob)
    return ob


def bmesh_from_faces(verts, faces):
    bm = bmesh.new()
    bvs = [bm.verts.new(v) for v in verts]
    bm.verts.ensure_lookup_table()
    for f in faces:
        try:
            bm.faces.new([bvs[i] for i in f])
        except ValueError:
            pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def apply_boolean(target, cutter, op="DIFFERENCE"):
    bpy.context.view_layer.objects.active = target
    target.select_set(True)
    mod = target.modifiers.new("bool", "BOOLEAN")
    mod.operation = op
    mod.solver = "EXACT"
    mod.object = cutter
    try:
        bpy.ops.object.modifier_apply(modifier=mod.name)
    except Exception as e:
        print(f"[warn] boolean {op} failed on {target.name}: {e}")
        target.modifiers.remove(mod)
    target.select_set(False)


def emit_object(comp, mat, obj, color=1.0):
    me = obj.data
    mw = obj.matrix_world.copy()
    verts = [tuple(mw @ v.co) for v in me.vertices]
    faces = [tuple(p.vertices) for p in me.polygons]
    emit(comp, mat, verts, faces, [False] * len(faces), None, color)


def delete_obj(ob):
    me = ob.data
    bpy.data.objects.remove(ob, do_unlink=True)
    if me and me.users == 0:
        bpy.data.meshes.remove(me)
