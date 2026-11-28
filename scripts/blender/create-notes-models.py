"""Generate single-hero ATMAN fragrance note 3D scenes (.blend and .glb) using Blender 5.x.

Outputs (origin at center (0,0,0), applied scale, Draco + WebP compressed):
    assets/blender/note-top.blend   -> public/models/note-top.glb   (Hero Bergamot)
    assets/blender/note-heart.blend -> public/models/note-heart.glb (Hero Ginger + Nutmeg)
    assets/blender/note-base.blend  -> public/models/note-base.glb  (Hero Amber Crystal)

Usage:
    blender --background --python scripts/blender/create-notes-models.py
"""

from __future__ import annotations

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
    cellular_pores_2d,
    create_pbr_material,
    create_tube_mesh,
    fbm_2d,
    smooth_object,
)

ROOT_DIR = SCRIPT_DIR.parents[1]
BLEND_OUT_DIR = ROOT_DIR / "assets" / "blender"
GLB_OUT_DIR = ROOT_DIR / "public" / "models"


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def add_studio_lighting() -> None:
    world = bpy.data.worlds.new("AtmanNoteWorld")
    bpy.context.scene.world = world
    if hasattr(world, "use_nodes") and not world.use_nodes:
        world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg is not None:
        bg.inputs["Color"].default_value = (0.855, 0.847, 0.784, 1.0)
        bg.inputs["Strength"].default_value = 0.65

    for name, loc, energy, size in [
        ("Key", (-2.6, -2.9, 3.6), 190.0, 3.2),
        ("Rim", (2.8, 2.5, 2.1), 110.0, 2.4),
    ]:
        ldata = bpy.data.lights.new(name=name, type="AREA")
        ldata.energy = energy
        ldata.size = size
        lobj = bpy.data.objects.new(name=name, object_data=ldata)
        lobj.location = loc
        direction = Vector((0.0, 0.0, 0.0)) - lobj.location
        lobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        bpy.context.scene.collection.objects.link(lobj)


def mat_citrus_peel(name: str, col_a: tuple, col_b: tuple, seed: int, size: int = 256) -> bpy.types.Material:
    mottle = fbm_2d(size, 6, 4, seed)
    pores = cellular_pores_2d(size, 420, 2.5, seed + 19)
    micro = fbm_2d(size, 20, 3, seed + 41)

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    for c in range(3):
        base = col_a[c] * (1.0 - mottle) + col_b[c] * mottle
        albedo[..., c] = base * (1.0 - 0.14 * pores) + 0.04 * (micro - 0.5)

    height = np.clip(0.75 - 0.45 * pores + 0.15 * micro, 0.0, 1.0)
    roughness = np.clip(0.40 + 0.24 * pores + 0.08 * mottle, 0.28, 0.78)
    return create_pbr_material(name, albedo, roughness, height, normal_strength=3.0, coat=0.14)


def mat_botanical_leaf(name: str, valley_rgb: tuple, vein_rgb: tuple, seed: int, size: int = 256) -> bpy.types.Material:
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32) / size
    u = xx - 0.5
    v = yy
    midrib = np.exp(-((u * 26.0) ** 2))
    lateral_coord = (v - np.abs(u) * 0.65) * 12.0
    veins = np.exp(-((np.sin(lateral_coord * math.pi) * 3.8) ** 2)) * np.clip(1.0 - np.abs(u) * 1.6, 0.0, 1.0)
    vein_mask = np.clip(np.maximum(midrib, veins * 0.78), 0.0, 1.0)
    micro = fbm_2d(size, 14, 3, seed)

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    for c in range(3):
        base = valley_rgb[c] * (0.85 + 0.30 * micro)
        albedo[..., c] = base * (1.0 - vein_mask) + vein_rgb[c] * vein_mask

    height = np.clip(0.40 + 0.45 * vein_mask + 0.12 * micro, 0.0, 1.0)
    roughness = np.clip(0.46 + 0.16 * (1.0 - vein_mask) + 0.08 * micro, 0.35, 0.74)
    return create_pbr_material(name, albedo, roughness, height, normal_strength=2.5, double_sided=True)


def mat_crinkled_spice(name: str, col_a: tuple, col_b: tuple, rough_lo: float, rough_hi: float, seed: int, size: int = 256) -> bpy.types.Material:
    wrinkle = fbm_2d(size, 10, 4, seed)
    ridge = 1.0 - np.abs(wrinkle * 2.0 - 1.0)
    albedo = np.zeros((size, size, 3), dtype=np.float32)
    for c in range(3):
        albedo[..., c] = col_a[c] + (col_b[c] - col_a[c]) * ridge
    roughness = np.clip(rough_lo + (rough_hi - rough_lo) * (1.0 - ridge * 0.5), rough_lo, rough_hi)
    return create_pbr_material(name, albedo, roughness, ridge, normal_strength=3.2, coat=0.15)


def mat_wood_twig(name: str, light_rgb: tuple, dark_rgb: tuple, seed: int, size: int = 256) -> bpy.types.Material:
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32) / size
    warp = fbm_2d(size, 6, 3, seed)
    rings = np.sin((yy * 14.0 + warp * 3.0 + np.sin(xx * math.tau * 2.0) * 0.4) * math.pi) * 0.5 + 0.5
    albedo = np.zeros((size, size, 3), dtype=np.float32)
    for c in range(3):
        albedo[..., c] = dark_rgb[c] + (light_rgb[c] - dark_rgb[c]) * rings
    roughness = np.clip(0.70 + 0.18 * (1.0 - rings), 0.65, 0.90)
    return create_pbr_material(name, albedo, roughness, rings, normal_strength=2.4)


def create_sculpted_leaf(
    name: str,
    length: float,
    width: float,
    material: bpy.types.Material,
    location: tuple[float, float, float],
    rotation: tuple[float, float, float],
) -> bpy.types.Object:
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    u_seg, v_seg = 24, 12
    grid: list[list[bmesh.types.BMVert]] = []

    for i in range(u_seg + 1):
        t = i / u_seg
        env = (math.sin(math.pi * t) ** 0.78) * (1.0 - 0.14 * t)
        tooth = 1.0 + 0.045 * math.sin(t * math.pi * 16.0) * math.sin(math.pi * t)
        half_w = env * width * tooth
        z_arch = math.sin(math.pi * t) * 0.11 - 0.03 * t * t
        row: list[bmesh.types.BMVert] = []
        for j in range(v_seg + 1):
            s = (j / v_seg) * 2.0 - 1.0
            x = s * half_w
            y = t * length
            midrib = -0.012 * (1.0 - min(1.0, abs(s) * 4.5))
            pinnate = 0.009 * math.sin((t - abs(s) * 0.45) * math.pi * 12.0) * math.sin(math.pi * t) * (1.0 - abs(s) * 0.3)
            z = z_arch + (s * s) * 0.045 * math.sin(math.pi * t) + midrib + pinnate
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)

    for i in range(u_seg):
        for j in range(v_seg):
            f = bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
            uvs = [
                (j / v_seg, i / u_seg),
                (j / v_seg, (i + 1) / u_seg),
                ((j + 1) / v_seg, (i + 1) / u_seg),
                ((j + 1) / v_seg, i / u_seg),
            ]
            for loop, uv in zip(f.loops, uvs):
                loop[uv_layer].uv = uv

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    obj.location = location
    obj.rotation_euler = rotation
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(material)
    smooth_object(obj)
    return obj


def build_hero_top() -> None:
    """Single hero Bergamot fruit with calyx, woody stem, and one serrated leaf, centered at (0,0,0)."""
    clear_scene()
    add_studio_lighting()

    m_bergamot = mat_citrus_peel("BergamotPeelPBR", (0.76, 0.72, 0.12), (0.95, 0.84, 0.20), seed=101)
    m_calyx = mat_crinkled_spice("BergamotCalyxPBR", (0.30, 0.32, 0.12), (0.40, 0.42, 0.17), 0.68, 0.86, seed=107)
    m_twig = mat_wood_twig("BergamotTwigPBR", (0.42, 0.30, 0.22), (0.25, 0.17, 0.12), seed=419)
    m_leaf = mat_botanical_leaf("BergamotLeafPBR", (0.20, 0.36, 0.14), (0.40, 0.54, 0.26), seed=307)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=56, ring_count=40, radius=0.62, location=(0.0, 0.0, -0.04))
    bergamot = bpy.context.active_object
    bergamot.name = "HeroBergamot"
    for v in bergamot.data.vertices:
        nz = v.co.z / 0.62
        taper = 1.0 - 0.19 * ((nz - 0.22) / 0.78) ** 1.45 if nz > 0.22 else 1.0 + 0.04 * (1.0 - nz * nz)
        crown_dip = -0.035 * math.exp(-((1.0 - nz) * 8.0) ** 2) if nz > 0.7 else 0.0
        dimple = 1.0 + 0.016 * math.sin(v.co.x * 36.0) * math.sin(v.co.y * 36.0) * math.sin(v.co.z * 36.0)
        v.co.x *= taper * dimple
        v.co.y *= taper * dimple
        v.co.z = v.co.z * 1.05 * dimple + crown_dip
    bergamot.data.materials.append(m_bergamot)
    smooth_object(bergamot)

    bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=0.095, radius2=0.028, depth=0.075, location=(0.0, 0.0, 0.59))
    calyx = bpy.context.active_object
    calyx.name = "HeroBergamotCalyx"
    for idx, v in enumerate(calyx.data.vertices):
        if v.co.z < 0.0 and idx % 2 == 0:
            v.co.x *= 1.35
            v.co.y *= 1.35
    calyx.data.materials.append(m_calyx)

    create_tube_mesh("HeroBergamotStem", [(0.0, 0.0, 0.60), (0.02, -0.01, 0.70), (0.05, -0.02, 0.78)], 0.028, 0.020, m_twig, radial_segments=10, subdivisions=8)
    create_sculpted_leaf("HeroBergamotLeaf", 0.68, 0.24, m_leaf, (0.03, -0.01, 0.64), (0.36, -0.22, -0.85))

    # Small halved citrus slice nestled beside the whole Bergamot
    m_pith = mat_crinkled_spice("BergamotPithPBR", (0.94, 0.90, 0.76), (0.98, 0.96, 0.86), 0.72, 0.86, seed=131)
    m_flesh = mat_citrus_peel("BergamotFleshPBR", (0.93, 0.80, 0.22), (0.98, 0.89, 0.36), seed=149)
    slice_loc = (0.56, -0.20, -0.32)
    slice_rot = (0.55, -0.45, 0.25)

    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.30, depth=0.075, location=slice_loc, rotation=slice_rot)
    s_rind = bpy.context.active_object
    s_rind.name = "HeroBergamotSliceRind"
    s_rind.data.materials.append(m_bergamot)
    smooth_object(s_rind)

    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.275, depth=0.078, location=slice_loc, rotation=slice_rot)
    s_pith = bpy.context.active_object
    s_pith.name = "HeroBergamotSlicePith"
    s_pith.data.materials.append(m_pith)
    smooth_object(s_pith)

    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.25, depth=0.082, location=slice_loc, rotation=slice_rot)
    s_flesh = bpy.context.active_object
    s_flesh.name = "HeroBergamotSliceFlesh"
    s_flesh.data.materials.append(m_flesh)
    smooth_object(s_flesh)


def build_hero_heart() -> None:
    """Clean Ginger + Nutmeg sculptural duo centered at (0,0,0)."""
    clear_scene()
    add_studio_lighting()

    m_ginger_skin = mat_crinkled_spice("GingerSkinPBR", (0.58, 0.44, 0.26), (0.78, 0.64, 0.42), 0.68, 0.86, seed=511)
    m_ginger_flesh = mat_citrus_peel("GingerFleshPBR", (0.82, 0.68, 0.26), (0.94, 0.84, 0.44), seed=521)
    m_nutmeg = mat_crinkled_spice("NutmegPBR", (0.24, 0.13, 0.07), (0.46, 0.29, 0.18), 0.48, 0.70, seed=531)
    m_mace = mat_crinkled_spice("NutmegMacePBR", (0.48, 0.12, 0.08), (0.72, 0.22, 0.15), 0.44, 0.64, seed=541)

    for name, loc, rot, sc in [
        ("HeroGingerBody", (-0.22, 0.0, 0.0), (0.1, 1.32, -0.25), (0.26, 0.52, 0.24)),
        ("HeroGingerKnob1", (0.04, 0.08, 0.16), (0.25, 0.65, -0.45), (0.18, 0.34, 0.17)),
        ("HeroGingerKnob2", (-0.44, -0.08, 0.15), (-0.2, -0.55, -0.15), (0.16, 0.28, 0.15)),
    ]:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=28, radius=1.0, location=loc, rotation=rot)
        lobe = bpy.context.active_object
        lobe.name = name
        lobe.scale = sc
        for v in lobe.data.vertices:
            ring = 1.0 + 0.042 * math.sin(v.co.y * 18.0) + 0.014 * math.sin(v.co.x * 12.0)
            v.co.x *= ring
            v.co.z *= ring
        lobe.data.materials.append(m_ginger_skin)
        smooth_object(lobe)
        bpy.context.view_layer.objects.active = lobe
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)

    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.22, depth=0.07, location=(0.28, -0.14, -0.18), rotation=(0.62, -0.18, 0.32))
    g_rim = bpy.context.active_object
    g_rim.name = "HeroGingerSliceRim"
    g_rim.data.materials.append(m_ginger_skin)
    smooth_object(g_rim)

    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.20, depth=0.076, location=(0.28, -0.14, -0.18), rotation=(0.62, -0.18, 0.32))
    g_face = bpy.context.active_object
    g_face.name = "HeroGingerCutFace"
    g_face.data.materials.append(m_ginger_flesh)
    smooth_object(g_face)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=44, ring_count=32, radius=0.25, location=(0.46, 0.10, 0.06), rotation=(0.28, 0.25, -0.45))
    nutmeg = bpy.context.active_object
    nutmeg.name = "HeroNutmegSeed"
    for v in nutmeg.data.vertices:
        ang = math.atan2(v.co.y, v.co.x)
        furrow = 1.0 + 0.04 * math.sin(ang * 11.0 + v.co.z * 8.0)
        v.co.x *= furrow
        v.co.y *= furrow
        v.co.z *= 1.24
    nutmeg.data.materials.append(m_nutmeg)
    smooth_object(nutmeg)

    for k in range(3):
        a = k * (math.tau / 3.0) + 0.2
        pts = [
            (0.46 + math.cos(a) * 0.14, 0.10 + math.sin(a) * 0.14, -0.22),
            (0.46 + math.cos(a + 0.35) * 0.27, 0.10 + math.sin(a + 0.35) * 0.27, 0.04),
            (0.46 + math.cos(a + 0.70) * 0.24, 0.10 + math.sin(a + 0.70) * 0.24, 0.22),
            (0.46 + math.cos(a + 0.95) * 0.13, 0.10 + math.sin(a + 0.95) * 0.13, 0.34),
        ]
        create_tube_mesh(f"HeroNutmegMace_{k + 1}", pts, 0.024, 0.013, m_mace, radial_segments=8, subdivisions=10)

    # Delicate 5-petal white Jasmine blossom alongside Ginger & Nutmeg
    m_petal = mat_crinkled_spice("JasminePetalPBR", (0.94, 0.93, 0.89), (0.99, 0.99, 0.97), 0.34, 0.48, seed=571)
    m_center = mat_citrus_peel("JasmineCenterPBR", (0.86, 0.68, 0.18), (0.96, 0.82, 0.30), seed=587)
    jasmine_center = (-0.06, -0.28, 0.32)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=14, radius=0.055, location=jasmine_center)
    j_core = bpy.context.active_object
    j_core.name = "HeroJasmineCenter"
    j_core.data.materials.append(m_center)
    smooth_object(j_core)

    for p in range(5):
        ang = p * (math.tau / 5.0)
        px = jasmine_center[0] + math.cos(ang) * 0.14
        py = jasmine_center[1] + math.sin(ang) * 0.06
        pz = jasmine_center[2] + math.sin(ang) * 0.14
        create_sculpted_leaf(f"HeroJasminePetal_{p + 1}", 0.26, 0.11, m_petal, (px, py, pz), (1.15, 0.0, ang))


def build_hero_base() -> None:
    """Single hero irregular translucent honey Amber resin chunk + small Cedarwood piece."""
    clear_scene()
    add_studio_lighting()

    m_amber = mat_crinkled_spice("HeroAmberCrystalPBR", (0.92, 0.56, 0.08), (0.99, 0.74, 0.18), 0.12, 0.24, seed=619)
    bsdf = m_amber.node_tree.nodes.get("Principled BSDF")
    if bsdf is not None:
        if "Transmission Weight" in bsdf.inputs:
            bsdf.inputs["Transmission Weight"].default_value = 0.82
        if "Coat Weight" in bsdf.inputs:
            bsdf.inputs["Coat Weight"].default_value = 0.72
        if "IOR" in bsdf.inputs:
            bsdf.inputs["IOR"].default_value = 1.54
        if "Subsurface Weight" in bsdf.inputs:
            bsdf.inputs["Subsurface Weight"].default_value = 0.35
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (0.85, 0.44, 0.05, 1.0)
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = 0.14

    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=0.58, location=(0.08, 0.0, 0.04), rotation=(0.14, -0.22, 0.42))
    amber = bpy.context.active_object
    amber.name = "HeroAmberCrystal"
    for v in amber.data.vertices:
        # Sculpt natural asymmetrical resin chunk (pinched waist, sloped cleavage, organic lobes)
        x, y, z = v.co.x, v.co.y, v.co.z
        lobe = 1.0 + 0.22 * math.sin(x * 3.1 + 0.7) * math.cos(z * 2.6 - 0.4)
        pinch = 1.0 - 0.16 * math.exp(-((z + 0.12) * 3.2) ** 2)
        cleave = -0.09 * max(0.0, x * 0.85 + y * 0.55)
        undulate = 1.0 + 0.06 * math.sin(y * 5.2 + z * 3.1)
        v.co.x = (x * 1.24 * lobe * pinch + cleave) * undulate
        v.co.y = y * 0.76 * lobe * undulate
        v.co.z = z * 1.14 * (1.0 + 0.14 * math.sin(x * 2.2 - 0.5))
    amber.data.materials.append(m_amber)
    smooth_object(amber)

    # Small rustic Cedarwood piece tucked below-left of the raw Amber resin chunk
    m_cedar = mat_wood_twig("HeroCedarWoodPBR", (0.48, 0.26, 0.14), (0.30, 0.15, 0.08), seed=643)
    bpy.ops.mesh.primitive_cylinder_add(vertices=18, radius=0.14, depth=0.56, location=(-0.54, 0.18, -0.34), rotation=(0.95, 0.35, -0.52))
    cedar = bpy.context.active_object
    cedar.name = "HeroCedarWood"
    for v in cedar.data.vertices:
        grain = 1.0 + 0.07 * math.sin(v.co.z * 11.0 + v.co.x * 6.0)
        v.co.x *= 1.15 * grain
        v.co.y *= 0.68 * grain
    cedar.data.materials.append(m_cedar)
    smooth_object(cedar)


def save_and_export(stem: str) -> None:
    blend_path = BLEND_OUT_DIR / f"{stem}.blend"
    glb_path = GLB_OUT_DIR / f"{stem}.glb"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
    bpy.ops.export_scene.gltf(
        filepath=str(glb_path),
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
    print(f"Exported {stem}.blend and {stem}.glb")


def main() -> None:
    BLEND_OUT_DIR.mkdir(parents=True, exist_ok=True)
    GLB_OUT_DIR.mkdir(parents=True, exist_ok=True)

    builders = {
        "note-top": build_hero_top,
        "note-heart": build_hero_heart,
        "note-base": build_hero_base,
    }
    for stem, builder in builders.items():
        builder()
        save_and_export(stem)


if __name__ == "__main__":
    main()
