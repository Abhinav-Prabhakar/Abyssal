"""Procedural mesh helpers for the RV Erebus exterior build.

Everything is built in Blender's metric frame: forward = -Y, up = +Z,
starboard = +X, origin at hull centre on the centreline.

Meshes are constructed directly from vertex/face lists (no operators for the
bulk geometry) so the build is deterministic and fast.  Normals are unified
and sharp edges are written explicitly once a part is merged.
"""
from __future__ import annotations

import math
from math import cos, sin, pi, copysign

import bmesh
import bpy
from mathutils import Matrix, Vector


# ---------------------------------------------------------------------------
# object construction
# ---------------------------------------------------------------------------

def collection(name: str, parent: bpy.types.Collection | None = None) -> bpy.types.Collection:
    col = bpy.data.collections.new(name)
    if parent is not None:
        parent.children.link(col)
    else:
        bpy.context.scene.collection.children.link(col)
    return col


def make_object(name: str, verts, faces, mat, col: bpy.types.Collection,
                smooth: bool = True) -> bpy.types.Object:
    """Create an object from raw geometry.  Faces must be closed shells."""
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.validate(verbose=False)
    if mat is not None:
        me.materials.append(mat)
    for p in me.polygons:
        p.use_smooth = smooth
    ob = bpy.data.objects.new(name, me)
    col.objects.link(ob)
    return ob


def recalc_normals(me: bpy.types.Mesh) -> None:
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    me.update()


def set_sharp_by_angle(me: bpy.types.Mesh, angle_deg: float = 38.0) -> None:
    """Smooth shade everything, mark edges sharper than angle_deg as sharp."""
    for p in me.polygons:
        p.use_smooth = True
    bm = bmesh.new()
    bm.from_mesh(me)
    bm.normal_update()
    threshold = math.radians(angle_deg)
    for e in bm.edges:
        if len(e.link_faces) == 2:
            if e.calc_face_angle(0.0) > threshold:
                e.smooth = False
        else:
            e.smooth = False
    bm.to_mesh(me)
    bm.free()
    me.update()


def tri_count(ob: bpy.types.Object) -> int:
    return sum(max(0, len(p.vertices) - 2) for p in ob.data.polygons)


# ---------------------------------------------------------------------------
# merging
# ---------------------------------------------------------------------------

def merge_objects(name: str, objs, material_order, col: bpy.types.Collection,
                  origin=(0.0, 0.0, 0.0), sharp_angle: float = 38.0,
                  smooth: bool = True) -> bpy.types.Object:
    """Merge a list of single-material objects into one multi-material mesh.

    All source objects are expected to have identity transforms and world-space
    vertices.  Vertices are re-based on *origin* so the result can be parented
    to a pivot placed at that point.
    """
    ox, oy, oz = origin
    mat_index = {m.name: i for i, m in enumerate(material_order)}
    verts = []
    faces = []
    face_mats = []
    for ob in objs:
        me = ob.data
        base = len(verts)
        mw = ob.matrix_world
        for v in me.vertices:
            p = mw @ v.co
            verts.append((p.x - ox, p.y - oy, p.z - oz))
        slot_mats = [s.material for s in ob.material_slots]
        for p in me.polygons:
            faces.append(tuple(base + i for i in p.vertices))
            m = slot_mats[p.material_index] if slot_mats else material_order[0]
            face_mats.append(mat_index.get(m.name, 0))

    out_me = bpy.data.meshes.new(name)
    out_me.from_pydata(verts, [], faces)
    out_me.validate(verbose=False)
    for m in material_order:
        out_me.materials.append(m)
    for i, p in enumerate(out_me.polygons):
        p.material_index = face_mats[i]
    out = bpy.data.objects.new(name, out_me)
    col.objects.link(out)
    recalc_normals(out_me)
    if smooth:
        set_sharp_by_angle(out_me, sharp_angle)
    return out


# ---------------------------------------------------------------------------
# rings, lofts, lathes
# ---------------------------------------------------------------------------

def superellipse_ring(y: float, w: float, h: float, n: float, seg: int,
                      zc: float = 0.0) -> list[tuple[float, float, float]]:
    pts = []
    for i in range(seg):
        t = 2.0 * pi * i / seg
        c, s = cos(t), sin(t)
        x = w * copysign(abs(c) ** (2.0 / n), c)
        z = zc + h * copysign(abs(s) ** (2.0 / n), s)
        pts.append((x, y, z))
    return pts


def loft(name, rings, mat, col, cap_start=True, cap_end=True,
         smooth=True) -> bpy.types.Object:
    seg = len(rings[0])
    verts = []
    for r in rings:
        verts.extend(r)
    faces = []
    for i in range(len(rings) - 1):
        for j in range(seg):
            a = i * seg + j
            b = i * seg + (j + 1) % seg
            c = (i + 1) * seg + (j + 1) % seg
            d = (i + 1) * seg + j
            faces.append((a, d, c, b))
    if cap_start:
        faces.append(tuple(range(seg - 1, -1, -1)))
    if cap_end:
        off = (len(rings) - 1) * seg
        faces.append(tuple(off + j for j in range(seg)))
    return make_object(name, verts, faces, mat, col, smooth=smooth)


def _dedupe_closed(pts, tol=1e-7):
    out = []
    for p in pts:
        if not out or (Vector(p) - Vector(out[-1])).length > tol:
            out.append(p)
    while len(out) > 1 and (Vector(out[0]) - Vector(out[-1])).length <= tol:
        out.pop()
    return out


def rounded_rect_ring_xz(y, half_w, z_bot, z_top, r, seg_corner=4):
    """Closed outline in the XZ plane, flat deck on top.  Winding is fixed
    later by normal recalculation."""
    r = min(r, half_w * 0.9, (z_top - z_bot) * 0.45)
    pts = []
    # start at bottom-right of the flat bottom, walk left along bottom
    pts.append((half_w - r, y, z_bot))
    pts.append((-half_w + r, y, z_bot))
    # bottom-left corner: bottom -> left
    cx, cz = -half_w + r, z_bot + r
    for i in range(seg_corner + 1):
        a = -pi / 2 - (pi / 2) * i / seg_corner
        pts.append((cx + r * cos(a), y, cz + r * sin(a)))
    # left edge
    pts.append((-half_w, y, z_top - r))
    # top-left corner: left -> top
    cx, cz = -half_w + r, z_top - r
    for i in range(seg_corner + 1):
        a = pi + (pi / 2) * i / seg_corner
        pts.append((cx + r * cos(a), y, cz + r * sin(a)))
    # top edge
    pts.append((half_w - r, y, z_top))
    # top-right corner: top -> right
    cx, cz = half_w - r, z_top - r
    for i in range(seg_corner + 1):
        a = pi / 2 - (pi / 2) * i / seg_corner
        pts.append((cx + r * cos(a), y, cz + r * sin(a)))
    # right edge down to the bottom-right corner
    pts.append((half_w, y, z_bot + r))
    cx, cz = half_w - r, z_bot + r
    for i in range(seg_corner + 1):
        a = 0 - (pi / 2) * i / seg_corner
        pts.append((cx + r * cos(a), y, cz + r * sin(a)))
    return _dedupe_closed(pts)


def rounded_rect_ring_xy(z, y0, y1, half_w, r, seg_corner=4):
    """Closed outline in the XY plane for sail lofts.  y0 = forward edge."""
    r = min(r, half_w * 0.9, (y1 - y0) * 0.45)
    pts = []
    # start on the starboard side, forward corner, run aft
    pts.append((half_w, y0 + r, z))
    pts.append((half_w, y1 - r, z))
    # aft-starboard corner: right -> aft
    cx, cy = half_w - r, y1 - r
    for i in range(seg_corner + 1):
        a = 0 + (pi / 2) * i / seg_corner
        pts.append((cx + r * cos(a), cy + r * sin(a), z))
    # aft edge
    pts.append((-half_w + r, y1, z))
    # aft-port corner: aft -> left
    cx, cy = -half_w + r, y1 - r
    for i in range(seg_corner + 1):
        a = pi / 2 + (pi / 2) * i / seg_corner
        pts.append((cx + r * cos(a), cy + r * sin(a), z))
    # port side forward
    pts.append((-half_w, y0 + r, z))
    # forward-port corner: left -> forward
    cx, cy = -half_w + r, y0 + r
    for i in range(seg_corner + 1):
        a = pi + (pi / 2) * i / seg_corner
        pts.append((cx + r * cos(a), cy + r * sin(a), z))
    # forward edge
    pts.append((half_w - r, y0, z))
    # forward-starboard corner: forward -> right
    cx, cy = half_w - r, y0 + r
    for i in range(seg_corner + 1):
        a = 3 * pi / 2 + (pi / 2) * i / seg_corner
        pts.append((cx + r * cos(a), cy + r * sin(a), z))
    return _dedupe_closed(pts)


def align_z(direction) -> Matrix:
    d = Vector(direction)
    if d.length < 1e-9:
        return Matrix.Identity(4)
    q = Vector((0.0, 0.0, 1.0)).rotation_difference(d.normalized())
    return q.to_matrix().to_4x4()


# ---------------------------------------------------------------------------
# primitives
# ---------------------------------------------------------------------------

def cylinder(name, center, axis, radius, length, seg, mat, col,
             r2=None, smooth=True) -> bpy.types.Object:
    d = Vector(axis)
    if d.length < 1e-9:
        d = Vector((0, 0, 1))
    L = float(length)
    d = d.normalized()
    r2 = radius if r2 is None else r2
    rings = []
    for z, rr in ((0.0, radius), (L, r2)):
        ring = []
        for i in range(seg):
            a = 2 * pi * i / seg
            ring.append((rr * cos(a), rr * sin(a), z))
        rings.append(ring)
    verts = []
    for r in rings:
        verts.extend(r)
    faces = []
    for j in range(seg):
        a = j
        b = (j + 1) % seg
        c = seg + (j + 1) % seg
        d2 = seg + j
        faces.append((a, b, c, d2))
    faces.append(tuple(range(seg - 1, -1, -1)))
    faces.append(tuple(seg + j for j in range(seg)))
    R = align_z(d)
    T = Matrix.Translation(Vector(center))
    M = T @ R
    verts = [tuple(M @ Vector(v)) for v in verts]
    return make_object(name, verts, faces, mat, col, smooth=smooth)


def cylinder_between(name, p1, p2, r1, r2, seg, mat, col, smooth=True):
    a, b = Vector(p1), Vector(p2)
    return cylinder(name, a, b - a, r1, (b - a).length, seg, mat, col,
                    r2=r2, smooth=smooth)


def box(name, center, size, mat, col, bevel=0.0, bevel_seg=2,
        rotation=(0, 0, 0), smooth=True) -> bpy.types.Object:
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(size[0], size[1], size[2]), verts=bm.verts)
    if bevel > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel,
                        offset_type='OFFSET', segments=bevel_seg,
                        profile=0.5, affect='EDGES', clamp_overlap=True)
    M = (Matrix.Translation(Vector(center)) @
         Matrix.Rotation(rotation[2], 4, 'Z') @
         Matrix.Rotation(rotation[1], 4, 'Y') @
         Matrix.Rotation(rotation[0], 4, 'X'))
    bmesh.ops.transform(bm, matrix=M, verts=bm.verts)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    for p in me.polygons:
        p.use_smooth = smooth
    ob = bpy.data.objects.new(name, me)
    col.objects.link(ob)
    return ob


def box_dir(name, center, size, zdir, mat, col, bevel=0.0, bevel_seg=2,
            smooth=True):
    """Beveled box whose local +Z is aligned to zdir (e.g. surface normal)."""
    ob = box(name, (0, 0, 0), size, mat, col, bevel=bevel,
             bevel_seg=bevel_seg, smooth=smooth)
    d = Vector(zdir)
    if d.length < 1e-9:
        d = Vector((0, 0, 1))
    q = d.normalized().to_track_quat('Z', 'Y')
    ob.matrix_world = Matrix.Translation(Vector(center)) @ q.to_matrix().to_4x4()
    return ob


def uv_sphere(name, center, radius, seg, rings, mat, col,
              scale=(1, 1, 1), rotation=(0, 0, 0), smooth=True):
    verts = []
    faces = []
    verts.append((0.0, 0.0, radius))
    for i in range(1, rings):
        phi = pi * i / rings
        z = radius * cos(phi)
        rr = radius * sin(phi)
        for j in range(seg):
            a = 2 * pi * j / seg
            verts.append((rr * cos(a), rr * sin(a), z))
    verts.append((0.0, 0.0, -radius))
    for j in range(seg):
        faces.append((0, 1 + j, 1 + (j + 1) % seg))
    for i in range(rings - 2):
        row = 1 + i * seg
        nxt = row + seg
        for j in range(seg):
            a = row + j
            b = row + (j + 1) % seg
            c = nxt + (j + 1) % seg
            d = nxt + j
            faces.append((a, b, c, d))
    last = 1 + (rings - 2) * seg
    bottom = len(verts) - 1
    for j in range(seg):
        faces.append((last + j, bottom, last + (j + 1) % seg))
    # orient faces outward-ish, recalc later in merge
    M = (Matrix.Translation(Vector(center)) @
         Matrix.Rotation(rotation[2], 4, 'Z') @
         Matrix.Rotation(rotation[1], 4, 'Y') @
         Matrix.Rotation(rotation[0], 4, 'X') @
         Matrix.Diagonal((*scale, 1.0)))
    verts = [tuple(M @ Vector(v)) for v in verts]
    return make_object(name, verts, faces, mat, col, smooth=smooth)


def torus(name, center, axis, major_r, minor_r, major_seg, minor_seg, mat, col,
          smooth=True):
    verts = []
    faces = []
    for i in range(major_seg):
        u = 2 * pi * i / major_seg
        cu, su = cos(u), sin(u)
        for j in range(minor_seg):
            v = 2 * pi * j / minor_seg
            rr = major_r + minor_r * cos(v)
            verts.append((rr * cu, rr * su, minor_r * sin(v)))
    for i in range(major_seg):
        for j in range(minor_seg):
            a = i * minor_seg + j
            b = ((i + 1) % major_seg) * minor_seg + j
            c = ((i + 1) % major_seg) * minor_seg + (j + 1) % minor_seg
            d = i * minor_seg + (j + 1) % minor_seg
            faces.append((a, b, c, d))
    M = Matrix.Translation(Vector(center)) @ align_z(Vector(axis))
    verts = [tuple(M @ Vector(v)) for v in verts]
    return make_object(name, verts, faces, mat, col, smooth=smooth)


def revolve_y(name, center, profile, seg, mat, col, smooth=True):
    """Revolve a closed (radius, y) profile around the Y axis."""
    verts = []
    cx, cy, cz = center
    n = len(profile)
    for i in range(seg):
        a = 2 * pi * i / seg
        ca, sa = cos(a), sin(a)
        for r, y in profile:
            verts.append((cx + r * ca, cy + y, cz + r * sa))
    faces = []
    for i in range(seg):
        for j in range(n):
            a = i * n + j
            b = ((i + 1) % seg) * n + j
            c = ((i + 1) % seg) * n + (j + 1) % n
            d = i * n + (j + 1) % n
            faces.append((a, b, c, d))
    return make_object(name, verts, faces, mat, col, smooth=smooth)


def lathe_x(name, center, profile, seg, mat, col, smooth=True):
    """Revolve a closed (radius, x) profile around the X axis."""
    verts = []
    cx, cy, cz = center
    n = len(profile)
    for i in range(seg):
        a = 2 * pi * i / seg
        ca, sa = cos(a), sin(a)
        for r, x in profile:
            verts.append((cx + x, cy + r * ca, cz + r * sa))
    faces = []
    for i in range(seg):
        for j in range(n):
            a = i * n + j
            b = ((i + 1) % seg) * n + j
            c = ((i + 1) % seg) * n + (j + 1) % n
            d = i * n + (j + 1) % n
            faces.append((a, b, c, d))
    return make_object(name, verts, faces, mat, col, smooth=smooth)


def tube_path(name, pts, radius, mat, col, sides=8, cap=True, smooth=True):
    """Round tube through a polyline with parallel-transported frames."""
    pts = [Vector(p) for p in pts]
    if len(pts) < 2:
        raise ValueError("tube needs 2 points")
    tangents = []
    for i in range(len(pts)):
        if i == 0:
            t = pts[1] - pts[0]
        elif i == len(pts) - 1:
            t = pts[-1] - pts[-2]
        else:
            t = (pts[i + 1] - pts[i - 1])
        tangents.append(t.normalized())
    ref = Vector((0, 0, 1))
    if abs(tangents[0].dot(ref)) > 0.95:
        ref = Vector((0, 1, 0))
    normal = (ref - tangents[0] * ref.dot(tangents[0])).normalized()
    verts = []
    frames = []
    for i, (p, t) in enumerate(zip(pts, tangents)):
        if i > 0:
            normal = (normal - t * normal.dot(t))
            if normal.length < 1e-6:
                a = Vector((0, 1, 0)) if abs(t.z) > 0.9 else Vector((0, 0, 1))
                normal = (a - t * a.dot(t)).normalized()
            else:
                normal.normalize()
        binormal = t.cross(normal).normalized()
        frames.append((p, normal, binormal))
    for (p, nrm, b) in frames:
        for j in range(sides):
            a = 2 * pi * j / sides
            v = p + (nrm * cos(a) + b * sin(a)) * radius
            verts.append(tuple(v))
    faces = []
    for i in range(len(pts) - 1):
        for j in range(sides):
            a = i * sides + j
            b = i * sides + (j + 1) % sides
            c = (i + 1) * sides + (j + 1) % sides
            d = (i + 1) * sides + j
            faces.append((a, b, c, d))
    if cap:
        faces.append(tuple(range(sides - 1, -1, -1)))
        off = (len(pts) - 1) * sides
        faces.append(tuple(off + j for j in range(sides)))
    return make_object(name, verts, faces, mat, col, smooth=smooth)


# ---------------------------------------------------------------------------
# airfoils
# ---------------------------------------------------------------------------

def naca_loop(n: int = 10, thickness: float = 0.12) -> list[tuple[float, float]]:
    """Closed NACA 00xx loop. x: chord fraction 0..1, y: half-thickness."""
    # cosine spacing
    xs = [0.5 * (1.0 - cos(pi * i / (n - 1))) for i in range(n)]
    # upper surface trailing edge -> leading edge
    up = []
    for x in reversed(xs):
        yt = 5.0 * thickness * (0.2969 * math.sqrt(x) - 0.1260 * x
                                - 0.3516 * x * x + 0.2843 * x ** 3
                                - 0.1015 * x ** 4)
        up.append((x, yt))
    # lower surface leading edge -> trailing edge, skip duplicated ends
    lo = []
    for x in xs[1:-1]:
        yt = 5.0 * thickness * (0.2969 * math.sqrt(x) - 0.1260 * x
                                - 0.3516 * x * x + 0.2843 * x ** 3
                                - 0.1015 * x ** 4)
        lo.append((x, -yt))
    # up goes from TE to LE; then lo LE+ -> TE-
    return up + lo
