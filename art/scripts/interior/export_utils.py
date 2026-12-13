"""GLB export, inspection, reimport validation and interior manifest.

The five compartment GLBs are self-contained: each stores its share of the
pressure hull, decks, bulkheads and props in world space at the common origin.
The optional ``interior_collision.glb`` holds one invisible box mesh per
manifest collider and must never be rendered.
"""
from __future__ import annotations

import json
import math
import struct
from datetime import datetime, timezone
from pathlib import Path

import bpy
from mathutils import Matrix, Quaternion, Vector

from . import config, util

COMP_FILES = {
    "torpedo": "interior_torpedo.glb",
    "control": "interior_control.glb",
    "living": "interior_living.glb",
    "machinery": "interior_machinery.glb",
    "aft": "interior_aft.glb",
}
COLLISION_FILE = "interior_collision.glb"
MANIFEST_FILE = "manifest_interior.json"
ALL_MATERIALS = list(config.MATERIAL_SPECS)


# ---------------------------------------------------------------------------
# coordinate helpers
# ---------------------------------------------------------------------------
def blender_to_gltf(p):
    return [round(float(p[0]), 4), round(float(p[2]), 4),
            round(float(-p[1]), 4)]


def size_to_gltf(s):
    return [round(float(s[0]), 4), round(float(s[2]), 4),
            round(float(s[1]), 4)]


def _round_list(values, n=4):
    return [round(float(v), n) for v in values]


# ---------------------------------------------------------------------------
# export
# ---------------------------------------------------------------------------
def _export_selected(path, objects, vertex_colors=True, materials="EXPORT"):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    for ob in bpy.context.selected_objects:
        ob.select_set(False)
    for ob in objects:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.context.view_layer.update()
    kwargs = dict(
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
        export_materials=materials,
    )
    if vertex_colors:
        kwargs["export_vertex_color"] = "ACTIVE"
    try:
        bpy.ops.export_scene.gltf(**kwargs)
    except TypeError as exc:
        # Older exporters may not expose the vertex-colour selector.  Retry
        # without it; the GLB inspector will fail the build if COLOR_0 is gone.
        print(f"[warn] glTF vertex-colour option unavailable ({exc}); retrying")
        kwargs.pop("export_vertex_color", None)
        bpy.ops.export_scene.gltf(**kwargs)
    for ob in objects:
        ob.select_set(False)
    return path


def export_compartment(comp, objects, out_dir):
    filename = COMP_FILES[comp]
    return _export_selected(Path(out_dir) / filename, objects)


def export_collision_glyph(collision_col, objects, out_dir):
    """Export one flat-shaded box mesh per manifest collider."""
    return _export_selected(Path(out_dir) / COLLISION_FILE, objects,
                            vertex_colors=False)


# ---------------------------------------------------------------------------
# GLB JSON inspection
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
        m = node["matrix"]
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
    return m @ Matrix.Diagonal((s[0], s[1], s[2], 1.0))


def _primitive_bounds(doc, binary, prim):
    acc_index = prim["attributes"]["POSITION"]
    acc = doc["accessors"][acc_index]
    if "min" in acc and "max" in acc:
        return acc["min"], acc["max"]
    view = doc["bufferViews"][acc["bufferView"]]
    base = view.get("byteOffset", 0) + acc.get("byteOffset", 0)
    stride = view.get("byteStride") or 12
    values = [struct.unpack_from("<fff", binary, base + i * stride)
              for i in range(acc["count"])]
    if not values:
        return [0.0, 0.0, 0.0], [0.0, 0.0, 0.0]
    return ([min(v[i] for v in values) for i in range(3)],
            [max(v[i] for v in values) for i in range(3)])


def inspect_glb(path):
    """Parse the GLB and return geometry, material, palette and extras stats."""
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

    mats = [m.get("name", "") for m in doc.get("materials", [])]
    material_tris = {name: 0 for name in mats}
    mesh_nodes = {}
    station_nodes = {}
    mesh_names = []
    used_meshes = set()
    triangles = 0
    primitive_count = 0
    color_primitives = 0
    uv_primitives = 0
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

    for i, node in enumerate(nodes):
        extras = node.get("extras") or {}
        name = node.get("name", "")
        if "station" in extras:
            m = world[i]
            station_nodes[extras["station"]] = {
                "node": name,
                "comp": extras.get("comp"),
                "position_gltf": _round_list(m.translation, 4),
                "look": _round_list(extras.get("look", []), 4),
            }
        if "mesh" not in node:
            continue
        mesh_index = node["mesh"]
        mesh = doc["meshes"][mesh_index]
        mesh_names.append(name)
        node_mats = set()
        node_tris = 0
        if mesh_index not in used_meshes:
            used_meshes.add(mesh_index)
            for prim in mesh.get("primitives", []):
                primitive_count += 1
                attrs = prim.get("attributes", {})
                if "COLOR_0" in attrs:
                    color_primitives += 1
                if "TEXCOORD_0" in attrs:
                    uv_primitives += 1
                if "indices" in prim:
                    tris = doc["accessors"][prim["indices"]]["count"] // 3
                else:
                    tris = doc["accessors"][attrs["POSITION"]]["count"] // 3
                triangles += tris
                node_tris += tris
                if "material" in prim:
                    mname = mats[prim["material"]]
                    node_mats.add(mname)
                    material_tris[mname] += tris
                expand(_primitive_bounds(doc, binary, prim), world[i])
        mesh_nodes[name] = {
            "triangles": node_tris,
            "materials": sorted(node_mats),
            "comp": extras.get("comp"),
            "material_key": extras.get("material_key"),
            "declared_triangles": extras.get("tri_count"),
        }

    bbox = {
        "min": _round_list(lo),
        "max": _round_list(hi),
        "size": [round(hi[k] - lo[k], 4) for k in range(3)],
    }
    extensions = doc.get("extensionsUsed", [])
    return {
        "file": Path(path).name,
        "bytes": Path(path).stat().st_size,
        "asset": doc.get("asset", {}),
        "nodes": [n.get("name", "") for n in nodes],
        "mesh_nodes": mesh_nodes,
        "mesh_names": mesh_names,
        "station_nodes": station_nodes,
        "materials": mats,
        "material_triangles": material_tris,
        "triangles": triangles,
        "primitives": primitive_count,
        "color_primitives": color_primitives,
        "uv_primitives": uv_primitives,
        "bbox_gltf": bbox,
        "extensions_used": extensions,
        "draco": "KHR_draco_mesh_compression" in extensions,
        "images": len(doc.get("images", [])),
        "textures": len(doc.get("textures", [])),
        "samplers": len(doc.get("samplers", [])),
        "animations": len(doc.get("animations", [])),
        "cameras": len(doc.get("cameras", [])),
        "skins": len(doc.get("skins", [])),
        "materials_with_textures": sum(
            1 for mtl in doc.get("materials", [])
            if any(isinstance(v, dict) and "index" in v
                   for v in mtl.values())
        ),
    }


# ---------------------------------------------------------------------------
# Reimport validation
# ---------------------------------------------------------------------------
def reimport_one(path, expected):
    """Fresh-scene glTF import used as the round-trip check.

    Destroys the current scene: call this only after renders and exports.
    """
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(path))
    meshes = [ob for ob in bpy.context.scene.objects if ob.type == "MESH"]
    empties = [ob for ob in bpy.context.scene.objects if ob.type == "EMPTY"]
    lo = Vector((math.inf, math.inf, math.inf))
    hi = Vector((-math.inf, -math.inf, -math.inf))
    mats = set()
    tris = 0
    colored = 0
    color_min = 1.0
    color_max = -1.0
    bad_comp = []
    station_names = []
    for ob in meshes:
        mw = ob.matrix_world
        ob.data.calc_loop_triangles()
        tris += len(ob.data.loop_triangles)
        for slot in ob.material_slots:
            if slot.material:
                mats.add(slot.material.name)
        if len(ob.data.color_attributes):
            colored += 1
            attr = ob.data.color_attributes.active_color or ob.data.color_attributes[0]
            for i in range(min(16, len(attr.data))):
                c = attr.data[i].color
                color_min = min(color_min, c[0], c[1], c[2])
                color_max = max(color_max, c[0], c[1], c[2])
        if expected.get("comp") and ob.get("comp") != expected["comp"]:
            bad_comp.append(ob.name)
        for v in ob.data.vertices:
            p = mw @ v.co
            lo.x = min(lo.x, p.x)
            lo.y = min(lo.y, p.y)
            lo.z = min(lo.z, p.z)
            hi.x = max(hi.x, p.x)
            hi.y = max(hi.y, p.y)
            hi.z = max(hi.z, p.z)
    for ob in empties:
        if "station" in ob:
            station_names.append(ob["station"])
    bbox_blender = {
        "min": _round_list(lo, 4),
        "max": _round_list(hi, 4),
    }
    bbox_gltf = {
        "min": [round(lo.x, 4), round(lo.z, 4), round(-hi.y, 4)],
        "max": [round(hi.x, 4), round(hi.z, 4), round(-lo.y, 4)],
    }
    bbox_gltf["size"] = [round(bbox_gltf["max"][i] - bbox_gltf["min"][i], 4)
                         for i in range(3)]
    return {
        "file": Path(path).name,
        "meshes": len(meshes),
        "triangles": tris,
        "materials": sorted(mats),
        "station_nodes": sorted(station_names),
        "mesh_color_attributes": colored,
        "color_min_sampled": round(color_min, 4),
        "color_max_sampled": round(color_max, 4),
        "bbox_blender": bbox_blender,
        "bbox_gltf": bbox_gltf,
        "bad_comp_extras": bad_comp,
        "cameras": len([o for o in bpy.context.scene.objects if o.type == "CAMERA"]),
        "lights": len([o for o in bpy.context.scene.objects if o.type == "LIGHT"]),
    }


def compare_reimport(reimported, spec_reports, checks):
    """Turn reimports into pass/fail findings."""
    problems = []
    for comp in config.COMP_ORDER:
        rep = reimported.get(comp)
        if rep is None:
            problems.append(f"{comp}: no reimport report")
            continue
        want = spec_reports[comp]
        if rep["triangles"] != want["triangles"]:
            problems.append(
                f"{comp}: reimport has {rep['triangles']} tris, "
                f"GLB parser {want['triangles']}")
        if set(rep["materials"]) != set(want["materials"]):
            problems.append(f"{comp}: reimport material names differ")
        if rep["meshes"] != len(want["mesh_nodes"]):
            problems.append(f"{comp}: reimport {rep['meshes']} meshes, "
                            f"expected {len(want['mesh_nodes'])}")
        if rep["mesh_color_attributes"] != rep["meshes"]:
            problems.append(f"{comp}: only {rep['mesh_color_attributes']}/"
                            f"{rep['meshes']} meshes have colour attributes")
        for key in ("min", "max"):
            for a, b in zip(rep["bbox_gltf"][key], want["bbox_gltf"][key]):
                if abs(a - b) > 0.006:
                    problems.append(f"{comp}: reimport bbox {key} mismatch "
                                    f"{rep['bbox_gltf'][key]} vs {want['bbox_gltf'][key]}")
                    break
        if rep["bad_comp_extras"]:
            problems.append(f"{comp}: bad comp extras on {rep['bad_comp_extras'][:3]}")
        if rep["cameras"] or rep["lights"]:
            problems.append(f"{comp}: stray cameras/lights imported")
    for path in checks["walk_paths"]:
        if path["blocked_samples"]:
            problems.append(f"walk {path['name']}: {path['blocked_samples']} blocked")
    for station in checks["stations"]:
        if not station["clear"]:
            problems.append(f"station {station['name']} blocked")
    for ladder in checks["ladders"]:
        for end in ("top", "bottom"):
            if not ladder[end]["clear"]:
                problems.append(f"ladder {ladder['id']} {end} blocked")
    for door in checks["doors"]:
        if not door["clear"]:
            problems.append(f"door {door['id']} blocked")
    geo = checks["geometry"]
    if geo["floor_miss_count"]:
        problems.append(f"{geo['floor_miss_count']} walk floor ray misses")
    if geo["ceiling_miss_count"]:
        problems.append(f"{geo['ceiling_miss_count']} ceiling ray misses")
    if geo["side_miss_count"]:
        problems.append(f"{geo['side_miss_count']} side enclosure ray misses")
    if geo["overhead_low_count"]:
        problems.append(f"{geo['overhead_low_count']} low-overhead samples")
    return problems


# ---------------------------------------------------------------------------
# collision GLB
# ---------------------------------------------------------------------------
def build_collision_objects():
    coll = util.ensure_collection("INTERIOR_COLLISION")
    objects = []
    for c in util.COLLIDERS:
        verts, faces, _ = util.p_box(*c["size"])
        cx, cy, cz = c["center"]
        me = bpy.data.meshes.new(f"COL_{c['comp']}_{c['name']}")
        me.from_pydata([(vx + cx, vy + cy, vz + cz) for vx, vy, vz in verts],
                       [], faces)
        me.validate()
        me.update()
        ob = bpy.data.objects.new(f"COL_{c['comp']}_{c['name']}", me)
        coll.objects.link(ob)
        ob["comp"] = c["comp"]
        ob["collider"] = c["name"]
        ob["kind"] = c["kind"]
        ob["walk_block"] = bool(c["walk_block"])
        ob["runtime"] = "collision"
        ob["invisible"] = True
        objects.append(ob)
    return objects


# ---------------------------------------------------------------------------
# manifest
# ---------------------------------------------------------------------------
def _station_manifest(checks):
    by_comp = {}
    for row in checks["stations"]:
        by_comp.setdefault(row["comp"], []).append(row["name"])
    return by_comp


def build_manifest(reports, checks, collision_report, reimported, stats,
                   renders=None):
    now = datetime.now(timezone.utc).isoformat(timespec="seconds")
    now = now.replace("+00:00", "Z")
    stations_by_comp = _station_manifest(checks)

    path_points = {p["name"]: p["points"] for p in config.WALK_PATHS}
    compartments = []
    for comp in config.COMP_ORDER:
        report = reports[comp]
        spec = config.COMPARTMENTS[comp]
        a, b = spec["range"]
        comp_stations = [s for s in checks["stations"] if s["comp"] == comp]
        compartments.append({
            "id": comp,
            "name": spec["name"],
            "file": report["file"],
            "bytes": report["bytes"],
            "triangles": report["triangles"],
            "range_blender_y": [round(a, 4), round(b, 4)],
            "range_gltf_z": [round(-b, 4), round(-a, 4)],
            "decks": list(spec["decks"]),
            "floor_z_blender": spec["floor"],
            "floor_y_gltf": spec["floor"],
            "ceiling_z_blender": spec["ceiling"],
            "ceiling_y_gltf": spec["ceiling"],
            "bbox_gltf": report["bbox_gltf"],
            "materials": report["materials"],
            "material_triangles": report["material_triangles"],
            "mesh_nodes": report["mesh_names"],
            "station_nodes": sorted(report["station_nodes"].keys()),
            "stations": [s["name"] for s in comp_stations],
            "walk_paths": [w["name"] for w in checks["walk_paths"]
                           if any(comp_at_y(y) == comp
                                  for _, y in path_points[w["name"]])],
            "vertex_colors": report["color_primitives"] == report["primitives"],
            "ao_baked": False,
        })

    ladders = []
    for row in checks["ladders"]:
        ladders.append({
            "id": row["id"],
            "comp": row["comp"],
            "x": row["x"],
            "width_m": row["width_m"],
            "rungs": row["rungs"],
            "top": {
                "deck": "upper",
                "y": row["top"]["y"],
                "z": row["top"]["z"],
                "position_blender": [row["x"], row["top"]["y"], row["top"]["z"]],
                "position_gltf": blender_to_gltf(
                    (row["x"], row["top"]["y"], row["top"]["z"])),
                "clear": row["top"]["clear"],
            },
            "bottom": {
                "deck": "lower",
                "y": row["bottom"]["y"],
                "z": row["bottom"]["z"],
                "position_blender": [row["x"], row["bottom"]["y"],
                                     row["bottom"]["z"]],
                "position_gltf": blender_to_gltf(
                    (row["x"], row["bottom"]["y"], row["bottom"]["z"])),
                "clear": row["bottom"]["clear"],
            },
        })

    doors = []
    for row in checks["doors"]:
        if row["type"] == "bulkhead":
            center = [row["x"], row["y"], row["z"]]
            size = [row["width_m"], config.BULK_T * 2.0 + 0.04, row["height_m"]]
            doors.append({
                "id": row["id"],
                "type": "bulkhead",
                "between": row["between"],
                "deck": row["deck"],
                "center_blender": _round_list(center),
                "center_gltf": blender_to_gltf(center),
                "size_blender": _round_list(size),
                "size_gltf": size_to_gltf(size),
                "width_m": row["width_m"],
                "height_m": row["height_m"],
                "sill_z_blender": row["sill_m"],
                "sill_y_gltf": row["sill_m"],
                "clear": row["clear"],
                "aperture_blocked": row["aperture_blocked"],
            })
        else:
            center = [row["x"], row["y"], row["z"]]
            size = [row["width_m"], 0.14, row["height_m"]]
            doors.append({
                "id": row["id"],
                "type": "interior",
                "comp": row["comp"],
                "center_blender": _round_list(center),
                "center_gltf": blender_to_gltf(center),
                "size_blender": _round_list(size),
                "size_gltf": size_to_gltf(size),
                "width_m": row["width_m"],
                "height_m": row["height_m"],
                "sill_z_blender": row["sill_m"],
                "sill_y_gltf": row["sill_m"],
                "clear": row["clear"],
                "aperture_blocked": row["aperture_blocked"],
            })

    stations = []
    for row in checks["stations"]:
        stations.append({
            "name": row["name"],
            "node": "STATION_" + row["name"],
            "comp": row["comp"],
            "deck": row["deck"],
            "position_blender": row["position_blender"],
            "position_gltf": blender_to_gltf(row["position_blender"]),
            "look_blender": row["look_blender"],
            "look_gltf": blender_to_gltf(row["look_blender"]),
            "eye_height_m": 1.62,
            "clear": row["clear"],
        })

    colliders = []
    for c in util.COLLIDERS:
        center = c["center"]
        size = c["size"]
        colliders.append({
            "comp": c["comp"],
            "name": c["name"],
            "kind": c["kind"],
            "walk_block": c["walk_block"],
            "center_blender": _round_list(center),
            "center_gltf": blender_to_gltf(center),
            "size_blender": _round_list(size),
            "size_gltf": size_to_gltf(size),
            "half_extents_gltf": [round(size[0] * 0.5, 4),
                                  round(size[2] * 0.5, 4),
                                  round(size[1] * 0.5, 4)],
        })

    walkways = []
    for row in checks["walk_paths"]:
        geo = next((g for g in checks["geometry"]["walk_rays"]
                    if g["name"] == row["name"]), {})
        path = next(p for p in config.WALK_PATHS if p["name"] == row["name"])
        deck_z = config.UPPER_Z if row["deck"] == "upper" else config.LOWER_Z
        walkways.append({
            "name": row["name"],
            "deck": row["deck"],
            "points_blender": [[round(x, 3), round(y, 3), deck_z]
                               for x, y in path["points"]],
            "points_gltf": [[round(x, 3), deck_z, round(-y, 3)]
                            for x, y in path["points"]],
            "samples": row["samples"],
            "blocked_samples": row["blocked_samples"],
            "authored_min_headroom_m": row["authored_min_headroom_m"],
            "ray_floor_samples": geo.get("floor_samples"),
            "ray_floor_hits": geo.get("floor_hits"),
            "ray_min_clear_overhead_m": geo.get("min_clear_overhead_m"),
            "ray_door_overhead_m": geo.get("min_door_overhead_m"),
            "ray_low_overhead_samples": geo.get("low_overhead_samples", 0),
        })

    total_tris = sum(r["triangles"] for r in reports.values())
    total_bytes = sum(r["bytes"] for r in reports.values())
    geo = checks["geometry"]
    all_clear = all(w["blocked_samples"] == 0 for w in checks["walk_paths"])
    gaps_pass = (geo["floor_miss_count"] == 0
                 and geo["ceiling_miss_count"] == 0
                 and geo["side_miss_count"] == 0)
    qa_problems = compare_reimport(reimported, reports, checks)
    return {
        "schema": "submarine.interior/1",
        "generated_utc": now,
        "vessel": {
            "name": "RV Erebus",
            "class": "research submarine",
            "interior": "two-deck pressure-hull interior",
            "units": "metres",
        },
        "convention": {
            "blender": {"forward": "-Y", "up": "+Z", "starboard": "+X"},
            "gltf": {"forward": "+Z", "up": "+Y", "starboard": "+X"},
            "origin": "hull centre, centreline, mid-length",
            "export_yup": True,
            "mapping": "gltf (x, y, z) = blender (x, z, -y)",
            "node_extras": {
                "comp": "compartment id on mesh and station nodes",
                "material_key": "interior material on mesh nodes",
                "tri_count": "declared triangle count on mesh nodes",
                "station": "station id on STATION_* empties",
                "look": "authored look direction on STATION_* empties",
            },
        },
        "decks": {
            "upper": {
                "walking_surface_z_blender": config.UPPER_Z,
                "walking_surface_y_gltf": config.UPPER_Z,
                "deckhead_z_blender": config.CEIL_UPPER,
                "deckhead_y_gltf": config.CEIL_UPPER,
                "headroom_m": round(config.CEIL_UPPER - config.UPPER_Z, 3),
            },
            "lower": {
                "walking_surface_z_blender": config.LOWER_Z,
                "walking_surface_y_gltf": config.LOWER_Z,
                "deckhead_z_blender": config.CEIL_LOWER,
                "deckhead_y_gltf": config.CEIL_LOWER,
                "headroom_m": round(config.CEIL_LOWER - config.LOWER_Z, 3),
            },
            "aft_override": {
                "walking_surface_z_blender": config.UPPER_Z,
                "deckhead_z_blender": 1.15,
                "headroom_m": round(1.15 - config.UPPER_Z, 3),
            },
        },
        "materials": ALL_MATERIALS,
        "compartments": compartments,
        "ladders": ladders,
        "doors": doors,
        "stations": stations,
        "colliders": colliders,
        "collision": {
            "file": collision_report["file"] if collision_report else None,
            "boxes": len(colliders),
            "walk_blocking": sum(1 for c in util.COLLIDERS if c["walk_block"]),
            "triangles": collision_report["triangles"] if collision_report else 0,
            "bytes": collision_report["bytes"] if collision_report else 0,
            "note": ("Debug/kinematic proxy only. Do not render; the manifest "
                     "boxes are authoritative for gameplay collision."),
        },
        "walkways": walkways,
        "qa": {
            "total_triangles": total_tris,
            "total_bytes": total_bytes,
            "triangle_budget": [350_000, 500_000],
            "per_compartment": {
                comp: {
                    "triangles": reports[comp]["triangles"],
                    "materials": len(reports[comp]["materials"]),
                    "bytes": reports[comp]["bytes"],
                    "bbox_gltf": reports[comp]["bbox_gltf"],
                }
                for comp in config.COMP_ORDER
            },
            "walk_paths_clear": all_clear,
            "stations_clear": all(s["clear"] for s in checks["stations"]),
            "ladders_clear": all(
                l["top"]["clear"] and l["bottom"]["clear"]
                for l in checks["ladders"]),
            "doors_clear": all(d["clear"] for d in checks["doors"]),
            "gap_checks": {
                "floor_ray_misses": geo["floor_miss_count"],
                "ceiling_ray_misses": geo["ceiling_miss_count"],
                "side_enclosure_misses": geo["side_miss_count"],
                "low_overhead_samples": geo["overhead_low_count"],
                "details": geo,
                "pass": gaps_pass,
            },
            "doors_note": ("Bulkhead doors are 1.55 x 1.05 m duck-through "
                           "watertight openings; ladder landings, paths and "
                           "stations outside the door sills retain 2.0 m "
                           "clear headroom."),
            "vertex_colors": True,
            "vertex_color_note": (
                "COLOR_0 carries procedural grime/tint per vertex. No Cycles "
                "AO bake was performed (ao_baked=false)."),
            "ao_baked": False,
            "textures": False,
            "draco": False,
            "reimport": {
                comp: reimported.get(comp) for comp in config.COMP_ORDER
            },
            "reimport_pass": not qa_problems,
            "reimport_problems": qa_problems,
            "source": stats,
            "renders": renders or [],
        },
    }


def comp_at_y(y):
    for comp, spec in config.COMPARTMENTS.items():
        a, b = spec["range"]
        if a - 0.001 <= y <= b + 0.001:
            return comp
    return None


def write_manifest(manifest, path):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    return path
