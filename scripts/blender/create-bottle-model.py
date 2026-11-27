"""Generate ATMAN luxury minimalist perfume bottle (.blend, .glb, and WebP studio cards) in Blender 5.x.

Bottle specification (exact 5 mesh objects, origin at bottom center (0,0,0), applied scale):
  - Glass:  real wall thickness (~4mm), heavy crystal punt base, micro-bevelled edges
  - Liquid: follows inner glass wall shrunk ~0.5mm to avoid z-fighting, curved meniscus top
  - Cap:    bevelled cylinder with subtly convex top, separated from Collar for animation
  - Collar: machined brushed-gold neck ring, separated from Cap and Glass
  - Label:  curved plane hugging body (+0.3mm offset from glass) with clean [0..1] UVMap

Usage:
    blender --background --python scripts/blender/create-bottle-model.py
    blender --background --python scripts/blender/create-bottle-model.py -- --render-web-assets
"""

from __future__ import annotations

import argparse
import math
import sys
from pathlib import Path

import bpy
import bmesh
import numpy as np
from mathutils import Vector

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from pbr_utils import (
    create_lathe_mesh,
    create_pbr_material,
    fbm_2d,
    set_bsdf_input,
    smooth_object,
)

ROOT_DIR = SCRIPT_DIR.parents[1]
BLEND_OUT_DIR = ROOT_DIR / "assets" / "blender"
GLB_OUT_DIR = ROOT_DIR / "public" / "models"


def parse_args() -> argparse.Namespace:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(add_help=False)
    parser.add_argument("--render-web-assets", action="store_true")
    return parser.parse_args(argv)


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_glass_material(
    name: str,
    rgba: tuple[float, float, float, float],
    roughness: float,
    transmission: float,
    ior: float,
    coat: float = 0.0,
) -> bpy.types.Material:
    mat = bpy.data.materials.new(name=name)
    if hasattr(mat, "use_nodes") and not mat.use_nodes:
        mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf is not None:
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Roughness"].default_value = roughness
        set_bsdf_input(bsdf, ("IOR",), ior)
        set_bsdf_input(bsdf, ("Coat Weight", "Clearcoat"), coat)
        set_bsdf_input(bsdf, ("Transmission Weight", "Transmission"), transmission)
    if hasattr(mat, "use_raytrace_refraction"):
        mat.use_raytrace_refraction = True
    return mat


def mat_brushed_gold(name: str, size: int = 256) -> bpy.types.Material:
    yy, _ = np.mgrid[0:size, 0:size].astype(np.float32) / size
    lathe_rings = np.sin(yy * 120.0) * 0.5 + 0.5
    micro = fbm_2d(size, 24, 3, 701)
    streak = np.clip(lathe_rings * 0.65 + micro * 0.35, 0.0, 1.0)

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    c_lo = np.array([0.70, 0.60, 0.42], dtype=np.float32)
    c_hi = np.array([0.85, 0.76, 0.56], dtype=np.float32)
    for c in range(3):
        albedo[..., c] = c_lo[c] + (c_hi[c] - c_lo[c]) * streak

    roughness = np.clip(0.18 + 0.10 * (1.0 - streak), 0.16, 0.30)
    return create_pbr_material(name, albedo, roughness, streak, normal_strength=0.8, metallic=1.0)


def mat_black_gloss_cap(name: str, size: int = 256) -> bpy.types.Material:
    grain = fbm_2d(size, 32, 3, 733)
    albedo = np.zeros((size, size, 3), dtype=np.float32)
    c_lo = np.array([0.048, 0.046, 0.044], dtype=np.float32)
    c_hi = np.array([0.072, 0.070, 0.066], dtype=np.float32)
    for c in range(3):
        albedo[..., c] = c_lo[c] + (c_hi[c] - c_lo[c]) * grain

    roughness = np.clip(0.12 + 0.06 * (1.0 - grain), 0.10, 0.20)
    return create_pbr_material(name, albedo, roughness, grain, normal_strength=0.45, metallic=0.22, coat=1.0)


def mat_laid_cotton_paper(name: str, size: int = 512) -> bpy.types.Material:
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    laid_lines = np.sin((yy / size) * 260.0) * 0.5 + 0.5
    fiber = fbm_2d(size, 24, 4, 809)
    paper_height = np.clip(0.55 * laid_lines + 0.45 * fiber, 0.0, 1.0)

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    albedo[..., 0] = 0.945 - 0.018 * (1.0 - paper_height)
    albedo[..., 1] = 0.905 - 0.020 * (1.0 - paper_height)
    albedo[..., 2] = 0.840 - 0.022 * (1.0 - paper_height)

    margin = 22
    bw = 2
    border_h = (yy >= margin) & (yy < size - margin) & (((xx >= margin) & (xx < margin + bw)) | ((xx >= size - margin - bw) & (xx < size - margin)))
    border_v = (xx >= margin) & (xx < size - margin) & (((yy >= margin) & (yy < margin + bw)) | ((yy >= size - margin - bw) & (yy < size - margin)))
    albedo[border_h | border_v] = np.array([0.16, 0.15, 0.13], dtype=np.float32)

    roughness = np.clip(0.86 + 0.08 * (1.0 - paper_height), 0.82, 0.96)
    mat = create_pbr_material(name, albedo, roughness, paper_height, normal_strength=1.1)
    mat.use_backface_culling = True
    return mat


def create_curved_label(
    name: str,
    radius: float,
    height: float,
    z_center: float,
    arc_span: float,
    material: bpy.types.Material,
) -> bpy.types.Object:
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    u_seg, v_seg = 48, 12
    grid: list[list[bmesh.types.BMVert]] = []

    for i in range(u_seg + 1):
        u = i / u_seg
        ang = -math.pi * 0.5 + (u - 0.5) * arc_span
        x = math.cos(ang) * radius
        y = math.sin(ang) * radius
        row = []
        for j in range(v_seg + 1):
            v = j / v_seg
            z = z_center + (v - 0.5) * height
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)

    for i in range(u_seg):
        for j in range(v_seg):
            f = bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
            uvs = [
                (i / u_seg, j / v_seg),
                ((i + 1) / u_seg, j / v_seg),
                ((i + 1) / u_seg, (j + 1) / v_seg),
                (i / u_seg, (j + 1) / v_seg),
            ]
            for loop, uv in zip(f.loops, uvs):
                loop[uv_layer].uv = uv

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(material)
    smooth_object(obj)
    return obj


def add_studio_lighting() -> None:
    world = bpy.data.worlds.new("AtmanBottleWorld")
    bpy.context.scene.world = world
    if hasattr(world, "use_nodes") and not world.use_nodes:
        world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg is not None:
        bg.inputs["Color"].default_value = (0.949, 0.914, 0.871, 1.0)
        bg.inputs["Strength"].default_value = 0.72

    for name, loc, energy, size in [
        ("KeyStripLeft", (-3.0, -2.5, 2.8), 235.0, 2.2),
        ("RimStripRight", (2.8, 1.6, 2.6), 175.0, 2.0),
        ("TopSoft", (0.0, -1.2, 5.4), 190.0, 3.2),
    ]:
        ldata = bpy.data.lights.new(name=name, type="AREA")
        ldata.energy = energy
        ldata.size = size
        ldata.color = (1.0, 0.97, 0.92)
        lobj = bpy.data.objects.new(name=name, object_data=ldata)
        lobj.location = loc
        direction = Vector((0.0, 0.0, 1.55)) - lobj.location
        lobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        bpy.context.scene.collection.objects.link(lobj)


def build_bottle(
    glass_rgba: tuple[float, float, float, float] = (0.985, 0.965, 0.928, 1.0),
    liquid_rgba: tuple[float, float, float, float] = (0.74, 0.44, 0.12, 1.0),
) -> dict[str, bpy.types.Object]:
    """Build exact 5 bottle objects with origin at (0,0,0) bottom center."""
    clear_scene()
    add_studio_lighting()

    # Bottle bottom sits exactly at z = 0.0 (shifted +1.42 vs old centered profile)
    z0 = 1.42

    # 1. Glass — real ~4mm wall thickness, heavy crystal punt base, micro-bevelled edges
    glass_profile = [
        (0.0, 0.0),
        (0.65, 0.0),
        (0.75, 0.018),
        (0.80, 0.055),
        (0.822, 0.120),
        (0.825, 0.210),
        (0.825, z0 + 0.66),
        (0.820, z0 + 0.75),
        (0.805, z0 + 0.84),
        (0.775, z0 + 0.92),
        (0.725, z0 + 0.99),
        (0.645, z0 + 1.05),
        (0.530, z0 + 1.10),
        (0.395, z0 + 1.15),
        (0.295, z0 + 1.195),
        (0.278, z0 + 1.230),
        (0.278, z0 + 1.390),
        (0.265, z0 + 1.410),
        (0.218, z0 + 1.410),
        (0.206, z0 + 1.390),
        (0.206, z0 + 1.230),
        (0.295, z0 + 1.180),
        (0.415, z0 + 1.130),
        (0.535, z0 + 1.080),
        (0.625, z0 + 1.020),
        (0.690, z0 + 0.950),
        (0.735, z0 + 0.860),
        (0.752, z0 + 0.750),
        (0.755, z0 + 0.640),
        (0.755, 0.380),
        (0.715, 0.320),
        (0.610, 0.285),
        (0.350, 0.300),
        (0.0, 0.325),
    ]
    mat_glass = make_glass_material("GlassMat", glass_rgba, roughness=0.04, transmission=1.0, ior=1.50, coat=1.0)
    glass_obj = create_lathe_mesh("Glass", glass_profile, 72, mat_glass)

    # 2. Liquid — follows inner wall shrunk ~0.5mm (0.008) inward, flat top + curved meniscus
    liquid_profile = [
        (0.0, 0.335),
        (0.595, 0.302),
        (0.705, 0.332),
        (0.744, 0.410),
        (0.745, z0 + 0.490),
        (0.740, z0 + 0.562),
        (0.715, z0 + 0.542),
        (0.640, z0 + 0.532),
        (0.450, z0 + 0.528),
        (0.0, z0 + 0.528),
    ]
    mat_liquid = make_glass_material("LiquidMat", liquid_rgba, roughness=0.08, transmission=0.72, ior=1.34)
    liquid_obj = create_lathe_mesh("Liquid", liquid_profile, 72, mat_liquid)

    # 3. Collar — separate machined brushed-gold neck ring
    collar_profile = [
        (0.0, z0 + 1.220),
        (0.304, z0 + 1.220),
        (0.312, z0 + 1.238),
        (0.312, z0 + 1.320),
        (0.296, z0 + 1.335),
        (0.296, z0 + 1.408),
        (0.282, z0 + 1.425),
        (0.282, z0 + 1.448),
        (0.0, z0 + 1.448),
    ]
    mat_gold = mat_brushed_gold("CollarGoldMat")
    collar_obj = create_lathe_mesh("Collar", collar_profile, 64, mat_gold)

    # 4. Cap — bevelled cylinder with subtly convex top, separated from Collar
    cap_profile = [
        (0.0, z0 + 1.448),
        (0.378, z0 + 1.448),
        (0.402, z0 + 1.466),
        (0.404, z0 + 1.958),
        (0.392, z0 + 1.988),
        (0.365, z0 + 2.008),
        (0.260, z0 + 2.020),
        (0.130, z0 + 2.027),
        (0.0, z0 + 2.030),
    ]
    mat_cap = mat_black_gloss_cap("CapBlackGlossMat")
    cap_obj = create_lathe_mesh("Cap", cap_profile, 64, mat_cap)

    # 5. Label — curved plane hugging body (+0.3mm offset from glass r=0.825 -> 0.829), clean UVMap
    mat_label = mat_laid_cotton_paper("LabelPaperMat")
    label_obj = create_curved_label("Label", radius=0.829, height=0.94, z_center=z0 - 0.20, arc_span=1.34, material=mat_label)

    return {
        "Glass": glass_obj,
        "Liquid": liquid_obj,
        "Collar": collar_obj,
        "Cap": cap_obj,
        "Label": label_obj,
    }


def add_render_only_typography(label_obj: bpy.types.Object, title: str, subtitle: str) -> list[bpy.types.Object]:
    """Add crisp typography strictly for offline Cycles WebP studio renders (not exported into .glb)."""
    z0 = 1.42
    mat_ink = make_glass_material("RenderLabelInk", (0.04, 0.04, 0.04, 1.0), roughness=0.84, transmission=0.0, ior=1.45)
    font_path = ROOT_DIR / "public" / "fonts" / "montserrat-latin-500-normal.woff"
    loaded_font = None
    if font_path.exists():
        try:
            loaded_font = bpy.data.fonts.load(str(font_path))
        except Exception:
            loaded_font = None

    created = []
    for t_name, body, size, z_pos in [
        ("RenderTitle", title, 0.19, z0 - 0.11),
        ("RenderSubtitle", subtitle, 0.056, z0 - 0.29),
    ]:
        text_data = bpy.data.curves.new(name=f"{t_name}_Curve", type="FONT")
        text_data.body = body
        text_data.align_x = "CENTER"
        text_data.align_y = "CENTER"
        text_data.size = size
        text_data.space_character = 1.18
        text_data.extrude = 0.0015
        if loaded_font is not None:
            text_data.font = loaded_font
        text_obj = bpy.data.objects.new(t_name, text_data)
        text_obj.location = (0.0, -0.832, z_pos)
        text_obj.rotation_euler = (math.pi * 0.5, 0.0, 0.0)
        bpy.context.scene.collection.objects.link(text_obj)
        text_obj.data.materials.append(mat_ink)
        text_obj.parent = label_obj
        created.append(text_obj)
    return created


def render_web_assets() -> None:
    renders_dir = ROOT_DIR / "public" / "images" / "renders"
    renders_dir.mkdir(parents=True, exist_ok=True)

    variants = [
        ("atman-preview-bottle.webp", "ATMAN", "CITRUS · WOODY", (0.985, 0.965, 0.928, 1.0), (0.74, 0.44, 0.12, 1.0)),
        ("fajar-preview-bottle.webp", "FAJAR", "FLORAL · SOFT", (0.985, 0.948, 0.942, 1.0), (0.83, 0.53, 0.46, 1.0)),
        ("teduh-preview-bottle.webp", "TEDUH", "WOODY · EARTHY", (0.972, 0.946, 0.910, 1.0), (0.48, 0.24, 0.09, 1.0)),
    ]

    for filename, title, subtitle, glass_rgba, liquid_rgba in variants:
        objs = build_bottle(glass_rgba=glass_rgba, liquid_rgba=liquid_rgba)
        add_render_only_typography(objs["Label"], title, subtitle)

        scene = bpy.context.scene
        scene.render.engine = "CYCLES"
        scene.cycles.samples = 56
        scene.cycles.use_denoising = True
        scene.cycles.max_bounces = 8
        scene.cycles.transmission_bounces = 6

        cam_data = bpy.data.cameras.new("BottleWebCardCamera")
        cam_data.lens = 58.0
        cam_obj = bpy.data.objects.new("BottleWebCardCamera", cam_data)
        scene.collection.objects.link(cam_obj)
        cam_obj.location = (0.92, -6.5, 2.28)
        direction = Vector((0.0, 0.0, 1.66)) - cam_obj.location
        cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        scene.camera = cam_obj

        scene.render.resolution_x = 560
        scene.render.resolution_y = 1000
        scene.render.film_transparent = True
        scene.render.image_settings.file_format = "WEBP"
        scene.render.image_settings.color_mode = "RGBA"
        scene.render.image_settings.quality = 90
        scene.render.filepath = str(renders_dir / filename)
        bpy.ops.render.render(write_still=True)

        if filename == "atman-preview-bottle.webp":
            bpy.ops.mesh.primitive_plane_add(size=40.0, location=(0.0, 0.0, -0.004))
            floor = bpy.context.active_object
            floor.name = "StudioFloor"
            floor_mat = make_glass_material("StudioFloorMat", (0.914, 0.875, 0.820, 1.0), roughness=0.90, transmission=0.0, ior=1.45)
            floor.data.materials.append(floor_mat)

            cam_data.lens = 54.0
            cam_obj.location = (1.55, -7.8, 2.75)
            direction = Vector((0.0, 0.0, 1.68)) - cam_obj.location
            cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()

            scene.render.resolution_x = 1200
            scene.render.resolution_y = 1000
            scene.render.film_transparent = False
            scene.render.image_settings.file_format = "WEBP"
            scene.render.image_settings.color_mode = "RGB"
            scene.render.image_settings.quality = 90
            scene.render.filepath = str(renders_dir / "atman.webp")
            bpy.ops.render.render(write_still=True)


def main() -> None:
    args = parse_args()
    BLEND_OUT_DIR.mkdir(parents=True, exist_ok=True)
    GLB_OUT_DIR.mkdir(parents=True, exist_ok=True)

    build_bottle()
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_OUT_DIR / "atman-bottle.blend"))
    bpy.ops.export_scene.gltf(
        filepath=str(GLB_OUT_DIR / "atman-bottle.glb"),
        export_format="GLB",
        export_image_format="WEBP",
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        use_selection=False,
        export_apply=True,
        export_lights=False,
        export_cameras=False,
        export_materials="EXPORT",
    )
    print("Exported atman-bottle.glb (exact 5 nodes: Glass, Liquid, Cap, Collar, Label)")

    if args.render_web_assets:
        render_web_assets()


if __name__ == "__main__":
    main()
