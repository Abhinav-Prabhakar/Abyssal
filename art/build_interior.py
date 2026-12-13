"""Headless build of the RV Erebus two-deck interior.

Usage:
    blender --background --python art/build_interior.py
    blender --background --python art/build_interior.py -- --renders
    blender --background --python art/build_interior.py -- --out public/models

Outputs:
    public/models/interior_torpedo.glb
    public/models/interior_control.glb
    public/models/interior_living.glb
    public/models/interior_machinery.glb
    public/models/interior_aft.glb
    public/models/interior_collision.glb     (invisible debug proxies)
    public/models/manifest_interior.json
    art/renders/interior_*.png               (optional, --renders)

Every run rebuilds the five compartments, their shared structure, the station
anchors, the collision proxies and the manifest from scratch.
"""
from __future__ import annotations

import argparse
import json
import math
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = ROOT / "art" / "scripts"
if str(SCRIPTS) not in sys.path:
    sys.path.insert(0, str(SCRIPTS))

import bpy

from mathutils import Vector

from interior import (aft, checks as int_checks, config, control,
                      export_utils as ex, hull, living, machinery, torpedo,
                      util)


def parse_args():
    argv = sys.argv
    argv = argv[argv.index("--") + 1:] if "--" in argv else []
    parser = argparse.ArgumentParser(description="Build the RV Erebus interior")
    parser.add_argument("--renders", action="store_true",
                        help="also render five Cycles QA stills")
    parser.add_argument("--out", default=str(ROOT / "public" / "models"),
                        help="output directory for GLBs and manifest")
    parser.add_argument("--no-manifest", action="store_true",
                        help="skip writing manifest_interior.json")
    return parser.parse_args(argv)


def build_geometry():
    util.clean_scene()
    util.materials_all()
    util.seed(20261212)

    for comp in config.COMP_ORDER:
        hull.build_structure(comp)
    hull.build_bulkheads()
    hull.build_all_ladders()
    hull.build_portholes()

    control.build("control")
    living.build("living")
    machinery.build("machinery")
    torpedo.build("torpedo")
    aft.build("aft")

    for (name, comp, pos, look) in config.STATIONS:
        util.register_station(name, comp, pos, look)


def source_stats(objects):
    per_comp = {}
    for comp in config.COMP_ORDER:
        used = util.comp_materials(comp)
        per_comp[comp] = {
            "triangles": util.comp_tris(comp),
            "materials": used,
            "material_triangles": {
                mat: util.COMP_STATS[comp]["mats"].get(mat, 0)
                for mat in used
            },
            "colliders": sum(1 for c in util.COLLIDERS if c["comp"] == comp),
        }
    return {
        "total_triangles": util.total_tris(),
        "objects": len(objects),
        "stations": len(util.STATION_EMPTIES),
        "colliders": len(util.COLLIDERS),
        "walk_paths": len(config.WALK_PATHS),
        "compartments": per_comp,
    }


def expected_bbox_gltf(comp):
    bb = util.comp_bbox(comp)
    return {
        "min": [round(bb["min"][0], 4), round(bb["min"][2], 4),
                round(-bb["max"][1], 4)],
        "max": [round(bb["max"][0], 4), round(bb["max"][2], 4),
                round(-bb["min"][1], 4)],
    }


def verify_glb(comp, report, expected_tris, expected_mats):
    problems = []
    if report["triangles"] != expected_tris:
        problems.append(
            f"{comp}: GLB {report['triangles']} tris != source {expected_tris}")
    if set(report["materials"]) != set(expected_mats):
        problems.append(
            f"{comp}: GLB materials {sorted(report['materials'])} != "
            f"source {sorted(expected_mats)}")
    if report["color_primitives"] != report["primitives"]:
        problems.append(
            f"{comp}: COLOR_0 on {report['color_primitives']}/"
            f"{report['primitives']} primitives")
    if report["images"] or report["textures"] or report["samplers"]:
        problems.append(f"{comp}: unexpected texture data")
    if report["draco"]:
        problems.append(f"{comp}: Draco compression must stay off")
    if report["animations"] or report["cameras"] or report["skins"]:
        problems.append(f"{comp}: unexpected animation/camera/skin")
    want_bbox = expected_bbox_gltf(comp)
    for key in ("min", "max"):
        for a, b in zip(report["bbox_gltf"][key], want_bbox[key]):
            if abs(a - b) > 0.01:
                problems.append(
                    f"{comp}: bbox {key} {report['bbox_gltf'][key]} != "
                    f"{want_bbox[key]}")
                break
    want_stations = sorted(name for (name, c, _, _) in config.STATIONS
                           if c == comp)
    got_stations = sorted(report["station_nodes"])
    if got_stations != want_stations:
        problems.append(f"{comp}: station nodes {got_stations} != {want_stations}")
    return problems


def verify_material_budget():
    problems = []
    for comp in config.COMP_ORDER:
        used = set(util.comp_materials(comp))
        allowed = set(config.MATERIALS_BY_COMP[comp])
        outside = used - allowed
        if outside:
            problems.append(f"{comp}: materials outside budget {sorted(outside)}")
        if len(used) > 12:
            problems.append(f"{comp}: {len(used)} materials (target <= 12)")
    return problems


def print_checks(checks):
    for row in checks["walk_paths"]:
        print(f"walk {row['name']}: {row['blocked_samples']} blocked / "
              f"{row['samples']} samples, authored headroom "
              f"{row['authored_min_headroom_m']} m")
        for hit in row["blocked"][:6]:
            print("   ", hit)
    for row in checks["stations"]:
        print(f"station {row['name']}: {'clear' if row['clear'] else 'BLOCKED'}"
              + ("" if row["clear"] else f" {row['blocked_by']}"))
    for row in checks["ladders"]:
        print(f"ladder {row['id']}: top "
              f"{'clear' if row['top']['clear'] else 'BLOCKED'}, bottom "
              f"{'clear' if row['bottom']['clear'] else 'BLOCKED'}")
    for row in checks["doors"]:
        print(f"door {row['id']}: "
              f"{'clear' if row['clear'] else 'BLOCKED'}")
    geo = checks["geometry"]
    print(f"rays: floor misses {geo['floor_miss_count']}, "
          f"ceiling misses {geo['ceiling_miss_count']}, "
          f"side misses {geo['side_miss_count']}, "
          f"low overhead {geo['overhead_low_count']}")
    for row in geo["walk_rays"]:
        print(f"   {row['name']}: floor {row['floor_hits']}/"
              f"{row['floor_samples']}, clear overhead "
              f"{row['min_clear_overhead_m']} m, door aperture "
              f"{row['min_door_overhead_m']} m, low "
              f"{row['low_overhead_samples']}")


def main():
    args = parse_args()
    started = time.time()
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    print("building geometry ...")
    build_geometry()
    objects = util.finalise_meshes()
    empties = util.make_station_empties()
    stats = source_stats(objects)
    print(f"source: {stats['total_triangles']} tris, {len(objects)} mesh "
          f"objects, {len(empties)} station empties, "
          f"{len(util.COLLIDERS)} colliders")

    budget_problems = verify_material_budget()
    if budget_problems:
        raise RuntimeError("; ".join(budget_problems))
    if not (350_000 <= stats["total_triangles"] <= 500_000):
        raise RuntimeError(f"total triangles {stats['total_triangles']} "
                           f"outside 350k-500k budget")

    print("checking walkability and enclosure ...")
    t0 = time.time()
    check_results = int_checks.run_all(objects)
    print_checks(check_results)
    print(f"checks done in {time.time() - t0:.1f}s")

    early = []
    for row in check_results["walk_paths"]:
        if row["blocked_samples"]:
            early.append(f"walk {row['name']} blocked")
    for row in check_results["stations"]:
        if not row["clear"]:
            early.append(f"station {row['name']} blocked")
    for row in check_results["ladders"]:
        if not (row["top"]["clear"] and row["bottom"]["clear"]):
            early.append(f"ladder {row['id']} blocked")
    for row in check_results["doors"]:
        if not row["clear"]:
            early.append(f"door {row['id']} blocked")
    if early:
        raise RuntimeError("; ".join(early))

    print("exporting compartments ...")
    reports = {}
    for comp in config.COMP_ORDER:
        comp_objects = [ob for ob in objects if ob["comp"] == comp]
        comp_objects += [ob for ob in empties if ob["comp"] == comp]
        t0 = time.time()
        path = ex.export_compartment(comp, comp_objects, out_dir)
        report = ex.inspect_glb(path)
        reports[comp] = report
        problems = verify_glb(comp, report, util.comp_tris(comp),
                              util.comp_materials(comp))
        if problems:
            raise RuntimeError("; ".join(problems))
        print(f"  {path.name}: {report['triangles']} tris, "
              f"{len(report['materials'])} materials, "
              f"{report['bytes'] / 1e6:.2f} MB, "
              f"{len(report['station_nodes'])} stations, "
              f"{time.time() - t0:.1f}s")

    renders = []
    if args.renders:
        try:
            from interior.qa_render import render_qa
            t0 = time.time()
            renders = render_qa(ROOT / "art" / "renders")
            print(f"QA renders: {len(renders)} images in "
                  f"{time.time() - t0:.1f}s")
        except Exception as exc:  # renders are optional
            print(f"WARNING: QA renders failed: {exc}", file=sys.stderr)

    print("exporting collision proxies ...")
    collision_objects = ex.build_collision_objects()
    collision_path = ex.export_collision_glyph(
        util.ensure_collection("INTERIOR_COLLISION"), collision_objects, out_dir)
    collision_report = ex.inspect_glb(collision_path)
    expected_collision_tris = len(util.COLLIDERS) * 12
    if collision_report["triangles"] != expected_collision_tris:
        raise RuntimeError(f"collision GLB has {collision_report['triangles']} "
                           f"tris, expected {expected_collision_tris}")
    if len(collision_report["mesh_names"]) != len(util.COLLIDERS):
        raise RuntimeError("collision GLB node count does not match colliders")
    print(f"  {collision_path.name}: {collision_report['triangles']} tris, "
          f"{len(collision_report['mesh_names'])} boxes, "
          f"{collision_report['bytes'] / 1e6:.2f} MB")

    total_bytes = (sum(r["bytes"] for r in reports.values())
                   + collision_report["bytes"])
    print(f"GLBs: {stats['total_triangles']} tris, "
          f"{total_bytes / 1e6:.2f} MB total")
    if total_bytes > 40 * 1024 * 1024:
        raise RuntimeError("interior GLBs exceed the 40 MB ceiling")

    print("reimporting GLBs for round-trip validation ...")
    t0 = time.time()
    reimported = {}
    for comp in config.COMP_ORDER:
        reimported[comp] = ex.reimport_one(
            out_dir / ex.COMP_FILES[comp], {"comp": comp})
    collision_reimport = ex.reimport_one(collision_path, {"comp": None})
    roundtrip_problems = ex.compare_reimport(reimported, reports, check_results)
    if collision_reimport["triangles"] != expected_collision_tris:
        roundtrip_problems.append(
            f"collision reimport {collision_reimport['triangles']} tris")
    print(f"reimport done in {time.time() - t0:.1f}s")
    if roundtrip_problems:
        for problem in roundtrip_problems:
            print("  FAIL:", problem)
        raise RuntimeError(f"{len(roundtrip_problems)} round-trip problems")

    if not args.no_manifest:
        print("writing manifest ...")
        stats["elapsed_build_s"] = round(time.time() - started, 1)
        manifest = ex.build_manifest(
            reports, check_results, collision_report, reimported, stats,
            renders=renders)
        manifest["qa"]["reimport_collision"] = collision_reimport
        manifest_path = ex.write_manifest(
            manifest, out_dir / ex.MANIFEST_FILE)
        print(f"  {manifest_path.name}: {manifest_path.stat().st_size / 1024:.0f} KB")
        problems = manifest["qa"]["reimport_problems"]
        if problems:
            raise RuntimeError("; ".join(problems))

    print(f"done in {time.time() - started:.1f}s")
    print(json.dumps({
        "total_triangles": stats["total_triangles"],
        "total_bytes": total_bytes,
        "compartments": {c: reports[c]["triangles"] for c in config.COMP_ORDER},
        "renders": renders,
    }, indent=2))


if __name__ == "__main__":
    main()
