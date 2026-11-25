"""Generate ATMAN luxury minimalist perfume bottle (.blend and .glb) with PBR textures in Blender 5.x.

Usage (from the project root):
    blender --background --python scripts/blender/create-bottle-model.py
    blender --background --python scripts/blender/create-bottle-model.py -- --render-preview <dir>

Outputs:
    assets/blender/atman-bottle.blend
    public/models/atman-bottle.glb
    public/models/atman-concept.glb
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
    create_tube_mesh,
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
    parser.add_argument("--render-preview", type=str, default=None)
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
    alpha: float = 1.0,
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
        set_bsdf_input(bsdf, ("Alpha",), alpha)
    if hasattr(mat, "use_raytrace_refraction"):
        mat.use_raytrace_refraction = True
    return mat


def mat_brushed_gold(name: str, size: int = 384) -> bpy.types.Material:
    yy, _ = np.mgrid[0:size, 0:size].astype(np.float32) / size
    lathe_rings = np.sin(yy * 140.0) * 0.5 + 0.5
    micro = fbm_2d(size, 28, 3, 701)
    streak = np.clip(lathe_rings * 0.65 + micro * 0.35, 0.0, 1.0)

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    c_lo = np.array([0.70, 0.60, 0.42], dtype=np.float32)
    c_hi = np.array([0.85, 0.76, 0.56], dtype=np.float32)
    for c in range(3):
        albedo[..., c] = c_lo[c] + (c_hi[c] - c_lo[c]) * streak

    roughness = np.clip(0.17 + 0.11 * (1.0 - streak), 0.14, 0.30)
    return create_pbr_material(name, albedo, roughness, streak, normal_strength=0.9, metallic=0.92)


def mat_anodized_cap(name: str, size: int = 384) -> bpy.types.Material:
    grain = fbm_2d(size, 40, 3, 733)
    albedo = np.zeros((size, size, 3), dtype=np.float32)
    c_lo = np.array([0.072, 0.070, 0.066], dtype=np.float32)
    c_hi = np.array([0.098, 0.095, 0.088], dtype=np.float32)
    for c in range(3):
        albedo[..., c] = c_lo[c] + (c_hi[c] - c_lo[c]) * grain

    roughness = np.clip(0.21 + 0.08 * (1.0 - grain), 0.18, 0.32)
    return create_pbr_material(name, albedo, roughness, grain, normal_strength=0.65, metallic=0.42, coat=0.35)


def mat_laid_cotton_paper(name: str, size: int = 512) -> bpy.types.Material:
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    laid_lines = np.sin((yy / size) * 260.0) * 0.5 + 0.5
    fiber = fbm_2d(size, 24, 4, 809)
    paper_height = np.clip(0.55 * laid_lines + 0.45 * fiber, 0.0, 1.0)

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    albedo[..., 0] = 0.945 - 0.020 * (1.0 - paper_height)
    albedo[..., 1] = 0.905 - 0.022 * (1.0 - paper_height)
    albedo[..., 2] = 0.840 - 0.024 * (1.0 - paper_height)

    # Crisp inset hairline border
    margin = 22
    bw = 2
    border_h = (yy >= margin) & (yy < size - margin) & (((xx >= margin) & (xx < margin + bw)) | ((xx >= size - margin - bw) & (xx < size - margin)))
    border_v = (xx >= margin) & (xx < size - margin) & (((yy >= margin) & (yy < margin + bw)) | ((yy >= size - margin - bw) & (yy < size - margin)))
    border = border_h | border_v
    albedo[border] = np.array([0.18, 0.16, 0.14], dtype=np.float32)

    roughness = np.clip(0.86 + 0.08 * (1.0 - paper_height), 0.82, 0.96)
    mat = create_pbr_material(name, albedo, roughness, paper_height, normal_strength=1.25)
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
    u_seg, v_seg = 44, 10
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
        ("KeyStripLeft", (-3.0, -2.5, 1.4), 230.0, 2.2),
        ("RimStripRight", (2.8, 1.6, 1.2), 170.0, 2.0),
        ("TopSoft", (0.0, -1.2, 4.2), 185.0, 3.2),
    ]:
        ldata = bpy.data.lights.new(name=name, type="AREA")
        ldata.energy = energy
        ldata.size = size
        ldata.color = (1.0, 0.97, 0.92)
        lobj = bpy.data.objects.new(name=name, object_data=ldata)
        lobj.location = loc
        direction = Vector((0.0, 0.0, 0.2)) - lobj.location
        lobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        bpy.context.scene.collection.objects.link(lobj)


def build_bottle() -> None:
    clear_scene()
    add_studio_lighting()

    # Keep exact cylindrical apothecary silhouette with thick crystal punt base
    glass_profile = [
        (0.0, -1.42),
        (0.67, -1.42),
        (0.77, -1.39),
        (0.82, -1.32),
        (0.825, -1.22),
        (0.825, 0.66),
        (0.820, 0.75),
        (0.805, 0.84),
        (0.775, 0.92),
        (0.725, 0.99),
        (0.645, 1.05),
        (0.530, 1.10),
        (0.395, 1.15),
        (0.295, 1.195),
        (0.275, 1.235),
        (0.275, 1.41),
        (0.205, 1.41),
        (0.205, 1.23),
        (0.295, 1.18),
        (0.415, 1.13),
        (0.535, 1.08),
        (0.625, 1.02),
        (0.690, 0.95),
        (0.735, 0.86),
        (0.752, 0.75),
        (0.755, 0.64),
        (0.755, -1.04),
        (0.715, -1.10),
        (0.610, -1.135),
        (0.350, -1.120),
        (0.0, -1.095),
    ]
    mat_glass = make_glass_material("CrystalFlaconGlass", (0.980, 0.957, 0.914, 1.0), roughness=0.04, transmission=0.92, ior=1.50, coat=0.55)
    create_lathe_mesh("BottleGlass", glass_profile, 72, mat_glass)

    # Richer citrus-woody golden-amber liquid with concave meniscus
    liquid_profile = [
        (0.0, -1.075),
        (0.59, -1.105),
        (0.70, -1.075),
        (0.735, -0.99),
        (0.735, 0.49),
        (0.728, 0.565),
        (0.680, 0.542),
        (0.460, 0.530),
        (0.0, 0.526),
    ]
    mat_liquid = make_glass_material("CitrusWoodyLiquid", (0.74, 0.44, 0.12, 1.0), roughness=0.09, transmission=0.76, ior=1.34)
    create_lathe_mesh("BottleLiquid", liquid_profile, 64, mat_liquid)

    # Subtle curved internal dip tube + inner atomizer crimp sleeve
    mat_tube = make_glass_material("DipTube", (0.96, 0.93, 0.87, 1.0), roughness=0.18, transmission=0.65, ior=1.45, alpha=0.45)
    create_tube_mesh(
        "BottleDipTube",
        [(0.0, 0.0, 1.24), (0.04, 0.02, 0.55), (0.16, 0.08, -0.25), (0.34, 0.14, -1.03)],
        0.020,
        0.018,
        mat_tube,
        radial_segments=12,
        subdivisions=14,
    )

    mat_gold = mat_brushed_gold("BrushedChampagneGoldPBR")
    crimp_profile = [(0.0, 1.13), (0.175, 1.13), (0.190, 1.23), (0.0, 1.23)]
    crimp_obj = create_lathe_mesh("BottleInnerCrimp", crimp_profile, 48, mat_gold)

    # Machined stepped brushed-champagne-gold collar
    collar_profile = [
        (0.0, 1.22),
        (0.305, 1.22),
        (0.312, 1.24),
        (0.312, 1.32),
        (0.296, 1.335),
        (0.296, 1.41),
        (0.278, 1.428),
        (0.278, 1.455),
        (0.0, 1.455),
    ]
    collar_obj = create_lathe_mesh("BottleCollar", collar_profile, 64, mat_gold)
    crimp_obj.parent = collar_obj

    # Weighted satin-anodized obsidian cap with double-stepped top chamfer & gold base ring
    cap_profile = [
        (0.0, 1.445),
        (0.375, 1.445),
        (0.402, 1.465),
        (0.404, 1.962),
        (0.390, 1.988),
        (0.382, 2.002),
        (0.354, 2.020),
        (0.0, 2.020),
    ]
    mat_cap = mat_anodized_cap("SatinObsidianCapPBR")
    cap_obj = create_lathe_mesh("BottleCap", cap_profile, 64, mat_cap)

    ring_profile = [
        (0.368, 1.442),
        (0.405, 1.442),
        (0.405, 1.462),
        (0.368, 1.462),
    ]
    ring_obj = create_lathe_mesh("BottleCapGoldRing", ring_profile, 64, mat_gold)
    ring_obj.parent = cap_obj

    # Tactile laid cotton-paper label + crisp typography
    mat_label = mat_laid_cotton_paper("BottleLaidCottonPaperPBR")
    label_obj = create_curved_label("BottleLabel", radius=0.834, height=0.94, z_center=-0.20, arc_span=1.34, material=mat_label)

    mat_ink = make_glass_material("LabelInk", (0.04, 0.04, 0.04, 1.0), roughness=0.82, transmission=0.0, ior=1.45)
    font_path = ROOT_DIR / "public" / "fonts" / "montserrat-latin-500-normal.woff"
    loaded_font = None
    if font_path.exists():
        try:
            loaded_font = bpy.data.fonts.load(str(font_path))
        except Exception:
            loaded_font = None

    for t_name, body, size, z_pos in [
        ("BottleLabelText", "ATMAN", 0.20, -0.09),
        ("BottleLabelSubtext", "CITRUS · WOODY", 0.056, -0.27),
        ("BottleLabelFooter", "PREVIEW • CONCEPT", 0.045, -0.45),
    ]:
        text_data = bpy.data.curves.new(name=f"{t_name}_Curve", type="FONT")
        text_data.body = body
        text_data.align_x = "CENTER"
        text_data.align_y = "CENTER"
        text_data.size = size
        text_data.space_character = 1.18
        text_data.extrude = 0.0018
        if loaded_font is not None:
            text_data.font = loaded_font
        text_obj = bpy.data.objects.new(t_name, text_data)
        text_obj.location = (0.0, -0.837, z_pos)
        text_obj.rotation_euler = (math.pi * 0.5, 0.0, 0.0)
        bpy.context.scene.collection.objects.link(text_obj)
        text_obj.data.materials.append(mat_ink)
        text_obj.parent = label_obj


def render_preview_png(preview_dir: Path) -> None:
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 8
    scene.cycles.transmission_bounces = 6

    cam_data = bpy.data.cameras.new("BottlePreviewCamera")
    cam_data.lens = 58.0
    cam_obj = bpy.data.objects.new("BottlePreviewCamera", cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.location = (0.85, -6.4, 0.85)
    direction = Vector((0.0, 0.0, 0.22)) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_obj

    scene.render.resolution_x = 560
    scene.render.resolution_y = 1000
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.filepath = str(preview_dir / "atman-bottle-preview.png")
    bpy.ops.render.render(write_still=True)

    bpy.data.objects.remove(cam_obj, do_unlink=True)
    bpy.data.cameras.remove(cam_data)


def render_web_assets() -> None:
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 64
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 8
    scene.cycles.transmission_bounces = 6

    renders_dir = ROOT_DIR / "public" / "images" / "renders"
    renders_dir.mkdir(parents=True, exist_ok=True)

    # 1. Transparent bottle card WebP (560x1000) for homepage collection
    cam_data = bpy.data.cameras.new("BottleWebCardCamera")
    cam_data.lens = 58.0
    cam_obj = bpy.data.objects.new("BottleWebCardCamera", cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.location = (0.85, -6.4, 0.85)
    direction = Vector((0.0, 0.0, 0.22)) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_obj

    scene.render.resolution_x = 560
    scene.render.resolution_y = 1000
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.quality = 92
    scene.render.filepath = str(renders_dir / "atman-preview-bottle.webp")
    bpy.ops.render.render(write_still=True)

    # 2. Studio gallery poster WebP (1200x1000) for /products/atman
    bpy.ops.mesh.primitive_plane_add(size=40.0, location=(0.0, 0.0, -1.425))
    floor = bpy.context.active_object
    floor.name = "StudioFloor"
    floor_mat = make_glass_material("StudioFloorMat", (0.914, 0.875, 0.820, 1.0), roughness=0.90, transmission=0.0, ior=1.45)
    floor.data.materials.append(floor_mat)

    cam_data.lens = 54.0
    cam_obj.location = (1.55, -7.8, 1.35)
    direction = Vector((0.0, 0.0, 0.28)) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()

    scene.render.resolution_x = 1200
    scene.render.resolution_y = 1000
    scene.render.film_transparent = False
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.quality = 92
    scene.render.filepath = str(renders_dir / "atman.webp")
    bpy.ops.render.render(write_still=True)

    bpy.data.objects.remove(floor, do_unlink=True)
    bpy.data.objects.remove(cam_obj, do_unlink=True)
    bpy.data.cameras.remove(cam_data)


def main() -> None:
    args = parse_args()
    BLEND_OUT_DIR.mkdir(parents=True, exist_ok=True)
    GLB_OUT_DIR.mkdir(parents=True, exist_ok=True)

    build_bottle()
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_OUT_DIR / "atman-bottle.blend"))
    for filename in ("atman-bottle.glb", "atman-concept.glb"):
        bpy.ops.export_scene.gltf(
            filepath=str(GLB_OUT_DIR / filename),
            export_format="GLB",
            export_image_format="AUTO",
            use_selection=False,
            export_apply=True,
            export_lights=False,
            export_cameras=False,
            export_materials="EXPORT",
        )
        print(f"Exported {filename}")

    if args.render_preview:
        preview_dir = Path(args.render_preview)
        preview_dir.mkdir(parents=True, exist_ok=True)
        render_preview_png(preview_dir)

    if args.render_web_assets:
        render_web_assets()


if __name__ == "__main__":
    main()
