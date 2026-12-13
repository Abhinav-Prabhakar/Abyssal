"""LOD assembly, GLB export, validation and manifest for RV Erebus.

The source geometry is built once at full detail.  Each LOD is assembled from
that source by:

* filtering parts on their ``lod_min`` tier (0 = LOD0 only, 2 = every LOD),
* merging static geometry into one decimatable "big" mesh and one fittings mesh,
* merging moving geometry per pivot, re-based on the pivot origin and parented
  to an empty so the runtime can rotate it,
* decimating the big static mesh and the moving parts to the LOD budget.

The exported nodes are deliberately simple: one hull mesh, one fittings mesh,
one mesh per pivot, seven pivot empties and ten socket empties.  All material
names are baked into the meshes and available to the runtime shader.
"""
from __future__ import annotations

import json
import math
import os
import struct
from datetime import datetime, timezone
from pathlib import Path

import bpy
from mathutils import Matrix, Quaternion, Vector

from . import mesh_utils as mu
from .build_geometry import PIVOTS, SOCKETS, SOCKET_LABELS

# ---------------------------------------------------------------------------
# constants
# ---------------------------------------------------------------------------

EXPECTED_MATERIALS = [
    "hull_anechoic", "hull_paint", "safety_yellow", "black_rubber",
    "bronze", "stainless", "glass", "emissive_white", "red_oxide",
]

PIVOT_MESH = {
    "PIVOT_propeller": "Propeller",
    "PIVOT_rudder": "Rudder",
    "PIVOT_plane_port": "Plane_Port",
    "PIVOT_plane_stbd": "Plane_Stbd",
    "PIVOT_periscope": "Periscope",
    "PIVOT_mast_radar": "Radar",
    "PIVOT_manipulator": "Manipulator",
}

# big_target is the triangle budget for the merged static hull/casing/sail/etc.
# pivot_ratios are relative to the full-detail moving part triangle count.
LOD_SPECS = [
    {
        "level": 0, "label": "LOD0", "file": "sub_exterior.glb",
        "big_target": None, "pivot_ratios": {},
    },
    {
        "level": 1, "label": "LOD1", "file": "sub_exterior_lod1.glb",
        "big_target": 11200,
        "pivot_ratios": {
            "PIVOT_propeller": 0.40,
            "PIVOT_plane_port": 0.33,
            "PIVOT_plane_stbd": 0.33,
            "PIVOT_rudder": 0.37,
            "PIVOT_manipulator": 0.30,
        },
    },
    {
        "level": 2, "label": "LOD2", "file": "sub_exterior_lod2.glb",
        "big_target": 3450,
        "pivot_ratios": {
            "PIVOT_propeller": 0.127,
            "PIVOT_plane_port": 0.116,
            "PIVOT_plane_stbd": 0.116,
            "PIVOT_rudder": 0.13,
            "PIVOT_manipulator": 0.10,
        },
    },
]

# Blender -> glTF coordinate mapping: (x, y, z)_blender = (x, z, -y)_gltf.
def blender_to_gltf(p):
    return [round(float(p[0]), 4), round(float(p[2]), 4),
            round(float(-p[1]), 4)]


def _blender_axis_for_gltf(axis: str) -> str:
    return {"X": "x", "Y": "z", "Z": "y"}[axis]


def _material_objects(mats):
    return [mats[name] for name in EXPECTED_MATERIALS]


# ---------------------------------------------------------------------------
# scene helpers
# ---------------------------------------------------------------------------

def _set_active(obj):
    for ob in bpy.context.selected_objects:
        ob.select_set(False)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def _decimate(obj, ratio: float) -> None:
    """Apply a collapse decimation to obj and restore sharp edge marks."""
    ratio = max(0.01, min(1.0, ratio))
    if ratio >= 0.999:
        return
    mod = obj.modifiers.new(name="Decimate", type="DECIMATE")
    mod.decimate_type = "COLLAPSE"
    mod.ratio = ratio
    mod.use_collapse_triangulate = True
    _set_active(obj)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.select_set(False)
    # Decimation can leave a few invalid loops on merged, multi-material meshes.
    obj.data.validate(verbose=False)
    obj.data.update()
    mu.set_sharp_by_angle(obj.data, 38.0)


def _triangles(obj) -> int:
    me = obj.data
    me.calc_loop_triangles()
    return len(me.loop_triangles)


def _bbox(objects):
    lo = Vector((math.inf, math.inf, math.inf))
    hi = Vector((-math.inf, -math.inf, -math.inf))
    for obj in objects:
        if obj.type != "MESH":
            continue
        mw = obj.matrix_world
        for corner in obj.bound_box:
            p = mw @ Vector(corner)
            lo.x = min(lo.x, p.x)
            lo.y = min(lo.y, p.y)
            lo.z = min(lo.z, p.z)
            hi.x = max(hi.x, p.x)
            hi.y = max(hi.y, p.y)
            hi.z = max(hi.z, p.z)
    return lo, hi


def _bbox_gltf(lo, hi):
    bmin = [round(lo.x, 4), round(lo.z, 4), round(-hi.y, 4)]
    bmax = [round(hi.x, 4), round(hi.z, 4), round(-lo.y, 4)]
    size = [round(bmax[i] - bmin[i], 4) for i in range(3)]
    return {"min": bmin, "max": bmax, "size": size}


# ---------------------------------------------------------------------------
# LOD assembly
# ---------------------------------------------------------------------------

def _free_node_name(name):
    """Rename an earlier LOD's empty so the next LOD can reuse the exact name.

    All three LODs are assembled in one Blender scene, so without this the
    second and third exports get ``PIVOT_propeller.001`` / ``.002`` (and
    Three.js strips the dot to ``PIVOT_propeller001``), which breaks runtime
    lookup by the manifest name.  Earlier GLBs are already written, so only
    the in-memory preview scene is affected.
    """
    existing = bpy.data.objects.get(name)
    if existing is not None:
        existing.name = f"{name}__prior"


def _create_pivot_empties(col):
    empties = {}
    for name, info in PIVOTS.items():
        _free_node_name(name)
        ob = bpy.data.objects.new(name, None)
        ob.empty_display_type = "PLAIN_AXES"
        ob.empty_display_size = 1.2
        ob.location = info["pos"]
        # Never use the bare extras key "pivot": Three.js GLTFLoader treats it
        # as the array written by Blender's own GLTFExporter and will replace
        # the node translation with NaN.
        ob["pivot_name"] = name
        ob["axis"] = info["gltf_axis"]
        ob["axis_gltf"] = info["gltf_axis"]
        ob["axis_blender"] = _blender_axis_for_gltf(info["gltf_axis"])
        ob["runtime"] = info["runtime"]
        col.objects.link(ob)
        empties[name] = ob
    return empties


def _create_socket_empties(col):
    empties = {}
    for name, pos in SOCKETS.items():
        _free_node_name(name)
        ob = bpy.data.objects.new(name, None)
        ob.empty_display_type = "SPHERE"
        ob.empty_display_size = 0.35
        ob.location = pos
        ob["socket_name"] = name
        ob["label"] = SOCKET_LABELS.get(name, "")
        col.objects.link(ob)
        empties[name] = ob
    return empties


def assemble_lod(parts, mats, spec, source_collection_name="SOURCE"):
    """Build the merged, decimated objects for one LOD.

    Returns a dict with the collection, exported objects, merged meshes and
    per-group triangle statistics.
    """
    level = spec["level"]
    label = spec["label"]
    col = mu.collection(f"EXPORT_{label}")
    material_objs = _material_objects(mats)
    pivots = _create_pivot_empties(col)
    sockets = _create_socket_empties(col)

    selected = [p for p in parts if p["lod_min"] >= level]
    static = [p for p in selected if not p.get("pivot")]
    big_objs = [p["obj"] for p in static if p["big"]]
    fit_objs = [p["obj"] for p in static if not p["big"]]

    meshes = []
    stats = {"static_big": 0, "static_fittings": 0, "moving": {}}

    big = None
    if big_objs:
        big = mu.merge_objects(f"Hull_{label}", big_objs, material_objs, col)
        raw = _triangles(big)
        if spec.get("big_target"):
            _decimate(big, spec["big_target"] / max(1, raw))
        stats["static_big"] = _triangles(big)
        meshes.append(big)

    fittings = None
    if fit_objs:
        fittings = mu.merge_objects(f"Fittings_{label}", fit_objs,
                                    material_objs, col)
        stats["static_fittings"] = _triangles(fittings)
        meshes.append(fittings)

    for pivot_name, info in PIVOTS.items():
        objs = [p["obj"] for p in selected if p.get("pivot") == pivot_name]
        if not objs:
            continue
        name = f"{PIVOT_MESH[pivot_name]}_{label}"
        merged = mu.merge_objects(name, objs, material_objs, col,
                                  origin=info["pos"])
        ratio = spec["pivot_ratios"].get(pivot_name, 1.0)
        if ratio < 0.999:
            _decimate(merged, ratio)
        merged.parent = pivots[pivot_name]
        stats["moving"][pivot_name] = _triangles(merged)
        meshes.append(merged)

    bpy.context.view_layer.update()
    lo, hi = _bbox(meshes)
    total = sum(_triangles(m) for m in meshes)

    all_objects = list(meshes) + list(pivots.values()) + list(sockets.values())
    return {
        "level": level,
        "label": label,
        "collection": col,
        "objects": all_objects,
        "meshes": meshes,
        "pivots": pivots,
        "sockets": sockets,
        "stats": stats,
        "triangles": total,
        "bbox_blender": (tuple(lo), tuple(hi)),
        "bbox_gltf": _bbox_gltf(lo, hi),
        "materials": sorted({s.material.name for ob in meshes
                             for s in ob.material_slots if s.material}),
    }


# ---------------------------------------------------------------------------
# export
# ---------------------------------------------------------------------------

def export_glb(path, objects):
    """Export the given objects as a single GLB, no Draco, no animation."""
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    for ob in bpy.context.selected_objects:
        ob.select_set(False)
    for ob in objects:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.context.view_layer.update()
    bpy.ops.export_scene.gltf(
        filepath=str(path),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_extras=True,
        export_animations=False,
        export_cameras=False,
        export_lights=False,
        export_draco_mesh_compression_enable=False,
        export_skins=False,
        export_morph=False,
        export_texcoords=False,
        export_normals=True,
        export_materials="EXPORT",
    )
    return path


# ---------------------------------------------------------------------------
# GLB validation
# ---------------------------------------------------------------------------

_MAGIC = 0x46546C67
_CHUNK_JSON = 0x4E4F534A
_CHUNK_BIN = 0x004E4942


def read_glb(path):
    data = Path(path).read_bytes()
    if len(data) < 20:
        raise ValueError(f"{path}: too short for a GLB")
    magic, version, length = struct.unpack_from("<III", data, 0)
    if magic != _MAGIC:
        raise ValueError(f"{path}: bad GLB magic 0x{magic:08x}")
    if version != 2:
        raise ValueError(f"{path}: unsupported GLB version {version}")
    if length != len(data):
        raise ValueError(f"{path}: header length {length} != file size {len(data)}")
    offset = 12
    doc = None
    binary = b""
    while offset < len(data):
        chunk_len, chunk_type = struct.unpack_from("<II", data, offset)
        offset += 8
        chunk = data[offset:offset + chunk_len]
        offset += chunk_len
        if chunk_type == _CHUNK_JSON:
            doc = json.loads(chunk.decode("utf-8"))
        elif chunk_type == _CHUNK_BIN:
            binary = chunk
    if doc is None:
        raise ValueError(f"{path}: no JSON chunk")
    return doc, binary


def _node_local(node):
    if "matrix" in node:
        m = node["matrix"]  # column-major
        return Matrix((
            (m[0], m[4], m[8], m[12]),
            (m[1], m[5], m[9], m[13]),
            (m[2], m[6], m[10], m[14]),
            (m[3], m[7], m[11], m[15]),
        ))
    t = node.get("translation", (0.0, 0.0, 0.0))
    r = node.get("rotation", (0.0, 0.0, 0.0, 1.0))
    s = node.get("scale", (1.0, 1.0, 1.0))
    m = Matrix.Translation(Vector(t))
    m = m @ Quaternion((r[3], r[0], r[1], r[2])).to_matrix().to_4x4()
    m = m @ Matrix.Diagonal((s[0], s[1], s[2], 1.0))
    return m


def _node_is_identity(node):
    """True if the node has no local translation/rotation/scale/matrix."""
    if "matrix" in node:
        identity = (1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1)
        return all(abs(a - b) < 1e-6 for a, b in zip(node["matrix"], identity))
    t = node.get("translation", (0.0, 0.0, 0.0))
    r = node.get("rotation", (0.0, 0.0, 0.0, 1.0))
    s = node.get("scale", (1.0, 1.0, 1.0))
    return (all(abs(v) < 1e-6 for v in t)
            and abs(r[3] - 1.0) < 1e-6
            and all(abs(v) < 1e-6 for v in r[:3])
            and all(abs(v - 1.0) < 1e-6 for v in s))


def _accessor_values(doc, binary, index):
    acc = doc["accessors"][index]
    if acc.get("componentType") != 5126 or acc.get("type") != "VEC3":
        raise ValueError("POSITION accessor is not float VEC3")
    view = doc["bufferViews"][acc["bufferView"]]
    base = view.get("byteOffset", 0) + acc.get("byteOffset", 0)
    stride = view.get("byteStride") or 12
    return [struct.unpack_from("<fff", binary, base + i * stride)
            for i in range(acc["count"])]


def _primitive_bounds(doc, binary, prim):
    acc_index = prim["attributes"]["POSITION"]
    acc = doc["accessors"][acc_index]
    if "min" in acc and "max" in acc:
        return acc["min"], acc["max"]
    values = _accessor_values(doc, binary, acc_index)
    if not values:
        return [0.0, 0.0, 0.0], [0.0, 0.0, 0.0]
    lo = [min(v[i] for v in values) for i in range(3)]
    hi = [max(v[i] for v in values) for i in range(3)]
    return lo, hi


def inspect_glb(path):
    """Parse the GLB JSON chunk and return names, counts and glTF-space bbox."""
    doc, binary = read_glb(path)
    nodes = doc.get("nodes", [])
    parent = {}
    for i, node in enumerate(nodes):
        for child in node.get("children", []):
            parent[child] = i
    world = {}

    def world_matrix(i):
        if i in world:
            return world[i]
        local = _node_local(nodes[i])
        if i in parent:
            m = world_matrix(parent[i]) @ local
        else:
            m = local
        world[i] = m
        return m

    for i in range(len(nodes)):
        world_matrix(i)

    materials = [m.get("name", "") for m in doc.get("materials", [])]
    node_names = [n.get("name", "") for n in nodes]
    pivot_nodes = {}
    socket_nodes = {}
    mesh_nodes = {}
    used_meshes = set()
    triangles = 0
    lo = [math.inf, math.inf, math.inf]
    hi = [-math.inf, -math.inf, -math.inf]

    def expand(bounds, matrix):
        nonlocal lo, hi
        bmin, bmax = bounds
        for ix in (bmin[0], bmax[0]):
            for iy in (bmin[1], bmax[1]):
                for iz in (bmin[2], bmax[2]):
                    p = matrix @ Vector((ix, iy, iz))
                    for k in range(3):
                        lo[k] = min(lo[k], p[k])
                        hi[k] = max(hi[k], p[k])

    bad_extras = []
    for i, node in enumerate(nodes):
        extras = node.get("extras") or {}
        if "pivot" in extras:
            bad_extras.append(node.get("name", ""))
        if "pivot_name" in extras:
            m = world[i]
            child_indices = node.get("children", [])
            pivot_nodes[extras["pivot_name"]] = {
                "node": node.get("name"),
                "position_gltf": [round(m.translation[k], 4) for k in range(3)],
                "axis_gltf": extras.get("axis_gltf"),
                "axis_blender": extras.get("axis_blender"),
                "runtime": extras.get("runtime"),
                "children": [nodes[c].get("name", "") for c in child_indices],
                "child_local_identity": all(
                    _node_is_identity(nodes[c]) for c in child_indices),
            }
        if "socket" in extras:
            bad_extras.append(node.get("name", ""))
        if "socket_name" in extras:
            m = world[i]
            socket_nodes[extras["socket_name"]] = {
                "node": node.get("name"),
                "position_gltf": [round(m.translation[k], 4) for k in range(3)],
                "label": extras.get("label", ""),
            }
        if "mesh" not in node:
            continue
        mesh_index = node["mesh"]
        mesh = doc["meshes"][mesh_index]
        mesh_nodes[node.get("name", "")] = {
            "mesh_index": mesh_index,
            "primitives": len(mesh.get("primitives", [])),
        }
        if mesh_index not in used_meshes:
            used_meshes.add(mesh_index)
            for prim in mesh.get("primitives", []):
                if "indices" in prim:
                    triangles += doc["accessors"][prim["indices"]]["count"] // 3
                else:
                    triangles += doc["accessors"][
                        prim["attributes"]["POSITION"]]["count"] // 3
                expand(_primitive_bounds(doc, binary, prim), world[i])

    bbox = {
        "min": [round(v, 4) for v in lo],
        "max": [round(v, 4) for v in hi],
        "size": [round(hi[k] - lo[k], 4) for k in range(3)],
    }
    extensions = doc.get("extensionsUsed", [])
    return {
        "file": Path(path).name,
        "bytes": Path(path).stat().st_size,
        "asset": doc.get("asset", {}),
        "nodes": node_names,
        "mesh_nodes": mesh_nodes,
        "pivots": pivot_nodes,
        "sockets": socket_nodes,
        "bad_transform_extras": bad_extras,
        "materials": materials,
        "triangles": triangles,
        "bbox_gltf": bbox,
        "extensions_used": extensions,
        "draco": "KHR_draco_mesh_compression" in extensions,
        "animations": len(doc.get("animations", [])),
        "cameras": len(doc.get("cameras", [])),
    }


def validate_report(report, expected_materials=None):
    """Raise if the GLB report breaks the exterior contract."""
    expected_materials = expected_materials or EXPECTED_MATERIALS
    problems = []
    if report.get("bad_transform_extras"):
        problems.append(
            "legacy extras key 'pivot'/'socket' present on "
            + ", ".join(report["bad_transform_extras"])
            + " (Three.js reads extras.pivot as an array)")
    for name, pivot in report.get("pivots", {}).items():
        if not all(math.isfinite(v) for v in pivot["position_gltf"]):
            problems.append(f"pivot {name} has non-finite translation")
    for name, socket in report.get("sockets", {}).items():
        if not all(math.isfinite(v) for v in socket["position_gltf"]):
            problems.append(f"socket {name} has non-finite translation")
    got = set(report["materials"])
    want = set(expected_materials)
    if got != want:
        missing = sorted(want - got)
        extra = sorted(got - want)
        problems.append(f"materials mismatch: missing={missing} extra={extra}")
    if report["draco"]:
        problems.append("Draco compression must be off")
    if report["animations"]:
        problems.append("unexpected animations")
    for name in PIVOTS:
        pivot = report["pivots"].get(name)
        if pivot is None:
            problems.append(f"missing pivot empty {name}")
            continue
        if not pivot.get("children"):
            problems.append(f"pivot {name} has no mesh child")
        elif not pivot.get("child_local_identity", False):
            problems.append(f"pivot {name} child has a local transform")
    for name in SOCKETS:
        if name not in report["sockets"]:
            problems.append(f"missing socket empty {name}")
    lo, hi = report["bbox_gltf"]["min"], report["bbox_gltf"]["max"]
    size = report["bbox_gltf"]["size"]
    if size[2] < 63.5 or size[2] > 64.5:
        problems.append(f"length along glTF Z is {size[2]:.3f}, expected ~64")
    if size[1] < 17.0 or size[1] > 18.0:
        problems.append(f"height along glTF Y is {size[1]:.3f}, expected ~17.6")
    if size[0] < 10.5 or size[0] > 11.1:
        problems.append(f"width along glTF X is {size[0]:.3f}, expected ~10.8")
    if hi[2] < 31.5:
        problems.append(f"bow is not at glTF +Z (max z {hi[2]:.3f})")
    if problems:
        raise RuntimeError("; ".join(problems))
    return True


# ---------------------------------------------------------------------------
# manifest
# ---------------------------------------------------------------------------

def build_manifest(model_reports, source_stats, output_dir="public/models"):
    """Create the runtime-facing manifest from validated GLB reports."""
    models = []
    for spec, report in zip(LOD_SPECS, model_reports):
        models.append({
            "lod": spec["level"],
            "label": spec["label"],
            "file": spec["file"],
            "triangles": report["triangles"],
            "bytes": report["bytes"],
            "bbox_gltf": report["bbox_gltf"],
            "nodes": report["nodes"],
            "mesh_nodes": report["mesh_nodes"],
            "pivot_children": {
                name: info.get("children", [])
                for name, info in report["pivots"].items()
            },
            "materials": report["materials"],
            "extensions_used": report["extensions_used"],
        })

    pivots = []
    for name, info in PIVOTS.items():
        pivots.append({
            "name": name,
            "runtime": info["runtime"],
            "position_blender": list(info["pos"]),
            "position_gltf": blender_to_gltf(info["pos"]),
            "axis_gltf": info["gltf_axis"],
            "axis_blender": _blender_axis_for_gltf(info["gltf_axis"]),
        })

    sockets = []
    for name, pos in SOCKETS.items():
        sockets.append({
            "name": name,
            "label": SOCKET_LABELS.get(name, ""),
            "position_blender": list(pos),
            "position_gltf": blender_to_gltf(pos),
        })

    lod0 = model_reports[0]
    return {
        "schema": "submarine.exterior/1",
        "generated_utc": datetime.now(timezone.utc).isoformat(
            timespec="seconds").replace("+00:00", "Z"),
        "vessel": {
            "name": "RV Erebus",
            "class": "research submarine",
            "loa_m": 64.0,
            "hull_length_m": 58.0,
            "hull_diameter_m": 8.4,
        },
        "units": "metres",
        "convention": {
            "blender": {"forward": "-Y", "up": "+Z", "starboard": "+X"},
            "gltf": {"forward": "+Z", "up": "+Y", "starboard": "+X"},
            "origin": "hull centre, centreline, mid-length",
            "up_axis_note": "export_yup=True; bow maps to glTF +Z",
            "node_extras": {
                "pivot_name": "pivot identity on PIVOT_* empty nodes",
                "axis": "runtime rotation axis on PIVOT_* nodes",
                "runtime": "runtime role on PIVOT_* nodes",
                "socket_name": "socket identity on SOCKET_* empty nodes",
            },
        },
        "materials": EXPECTED_MATERIALS,
        "source_triangles": source_stats,
        "models": models,
        "pivots": pivots,
        "sockets": sockets,
        "coverage": {
            "modelled": [
                "pressure hull loft with bow sonar blister",
                "engine casing, low sail, open bridge and windscreen",
                "bridge and forward escape hatches with dogs and hinges",
                "portholes, torpedo door outlines, flood ports, anodes",
                "7-blade skewback propeller in a ring guard",
                "4 stern control planes, rudder, actuators",
                "periscope, radar mast, whip antennas, snorkel",
                "deck rails, cleats, life rafts, floodlights, nav lights",
                "manipulator arm with jaws and wrist light",
            ],
            "approximate": [
                "anechoic tile detail is supplied by the runtime shader",
                "hull weld seams are geometric beads, not true plate seams",
                "text and decals are extruded geometry, not textures",
                "interior, ballast detail and prop wash are out of scope",
            ],
        },
        "qa": {
            "bbox_gltf_lod0": lod0["bbox_gltf"],
            "triangles_lod0": lod0["triangles"],
            "render_dir": "art/renders",
        },
    }


def write_manifest(manifest, path):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    return path
