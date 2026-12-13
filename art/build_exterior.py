"""Headless build of the RV Erebus exterior.

Usage:
    blender --background --python art/build_exterior.py
    blender --background --python art/build_exterior.py -- --renders

Outputs:
    public/models/sub_exterior.glb          (LOD0, ~65k tris)
    public/models/sub_exterior_lod1.glb     (LOD1, ~30k tris)
    public/models/sub_exterior_lod2.glb     (LOD2, ~8k tris)
    public/models/manifest_exterior.json
    art/renders/qa_*.png                    (optional, --renders)

The script is idempotent: every run rebuilds the source geometry, the three
LODs and the manifest from scratch.  No external assets are used.
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = ROOT / "art" / "scripts"
if str(SCRIPTS) not in sys.path:
    sys.path.insert(0, str(SCRIPTS))

import bpy

from exterior import build_geometry as bg
from exterior import export_utils as ex
from exterior import mesh_utils as mu
from exterior.materials import build_materials


def parse_args():
    argv = sys.argv
    argv = argv[argv.index("--") + 1:] if "--" in argv else []
    p = argparse.ArgumentParser(description="Build RV Erebus exterior GLBs")
    p.add_argument("--renders", action="store_true",
                   help="also render three QA stills into art/renders/")
    p.add_argument("--no-manifest", action="store_true",
                   help="skip writing public/models/manifest_exterior.json")
    p.add_argument("--out", default=str(ROOT / "public" / "models"),
                   help="output directory for GLBs (default public/models)")
    return p.parse_args(argv)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    scene.frame_set(1)
    return scene


def source_statistics(builder):
    tiers = {0: 0, 1: 0, 2: 0}
    for part in builder.parts:
        tiers[part["lod_min"]] += mu.tri_count(part["obj"])
    sources = {
        "triangles": sum(mu.tri_count(p["obj"]) for p in builder.parts),
        "objects": len(builder.parts),
        "tiers": tiers,
        "categories": dict(sorted(builder.cat_tris.items())),
    }
    return sources


def main():
    args = parse_args()
    started = time.time()
    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)

    reset_scene()
    mats = build_materials()
    source_col = mu.collection("SOURCE")
    builder = bg.Builder(mats, source_col)
    builder.build_all(0)
    source_stats = source_statistics(builder)
    print(f"source: {source_stats['triangles']} tris, "
          f"{source_stats['objects']} objects")
    print(f"tiers: {source_stats['tiers']}")

    reports = []
    assembled = []
    for spec in ex.LOD_SPECS:
        t0 = time.time()
        lod = ex.assemble_lod(builder.parts, mats, spec)
        path = out_dir / spec["file"]
        ex.export_glb(path, lod["objects"])
        report = ex.inspect_glb(path)
        ex.validate_report(report, ex.EXPECTED_MATERIALS)
        if report["triangles"] != lod["triangles"]:
            raise RuntimeError(
                f"{spec['label']}: GLB has {report['triangles']} tris, "
                f"assembled {lod['triangles']}")
        # compare gltf-space bbox computed in Blender with the parsed GLB
        for a, b in zip(lod["bbox_gltf"]["min"], report["bbox_gltf"]["min"]):
            if abs(a - b) > 0.02:
                raise RuntimeError(f"{spec['label']}: bbox min mismatch {a} vs {b}")
        for a, b in zip(lod["bbox_gltf"]["max"], report["bbox_gltf"]["max"]):
            if abs(a - b) > 0.02:
                raise RuntimeError(f"{spec['label']}: bbox max mismatch {a} vs {b}")
        print(f"{spec['label']}: {report['triangles']} tris, "
              f"{report['bytes'] / 1e6:.2f} MB, "
              f"bbox {report['bbox_gltf']['size']} m, "
              f"{len(report['pivots'])} pivots, {len(report['sockets'])} sockets, "
              f"{time.time() - t0:.1f}s")
        reports.append(report)
        assembled.append(lod)

    if not args.no_manifest:
        manifest = ex.build_manifest(reports, source_stats)
        mapath = out_dir / "manifest_exterior.json"
        ex.write_manifest(manifest, mapath)
        print(f"manifest: {mapath}")

    if args.renders:
        try:
            from exterior.qa_render import render_qa
            render_qa(assembled[0], ROOT / "art" / "renders")
            print("QA renders: art/renders/qa_*.png")
        except Exception as exc:  # renders are optional, never fail the build
            print(f"WARNING: QA renders failed: {exc}", file=sys.stderr)

    print(f"done in {time.time() - started:.1f}s")


if __name__ == "__main__":
    main()
