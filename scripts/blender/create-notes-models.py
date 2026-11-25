"""Generate high-detail ATMAN fragrance note 3D scenes (.blend and .glb) using Blender 5.x.

Usage (from the project root):
    blender --background --python scripts/blender/create-notes-models.py
    blender --background --python scripts/blender/create-notes-models.py -- --render-preview <dir>

Outputs:
    assets/blender/notes-top.blend      -> public/models/notes-top.glb
    assets/blender/notes-middle.blend   -> public/models/notes-middle.glb
    assets/blender/notes-base.blend     -> public/models/notes-base.glb
"""

from __future__ import annotations

import argparse
import math
import random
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
    create_lathe_mesh,
    create_pbr_material,
    create_tube_mesh,
    fbm_2d,
    smooth_object,
)

ROOT_DIR = SCRIPT_DIR.parents[1]
BLEND_OUT_DIR = ROOT_DIR / "assets" / "blender"
GLB_OUT_DIR = ROOT_DIR / "public" / "models"


def parse_args() -> argparse.Namespace:
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(add_help=False)
    parser.add_argument("--render-preview", type=str, default=None)
    return parser.parse_args(argv)


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def ensure_output_dirs() -> None:
    BLEND_OUT_DIR.mkdir(parents=True, exist_ok=True)
    GLB_OUT_DIR.mkdir(parents=True, exist_ok=True)


def make_empty(name: str) -> bpy.types.Object:
    empty = bpy.data.objects.new(name, None)
    empty.empty_display_type = "PLAIN_AXES"
    empty.empty_display_size = 0.22
    bpy.context.scene.collection.objects.link(empty)
    return empty


def add_studio_lighting() -> None:
    world = bpy.data.worlds.new("AtmanStudioWorld")
    bpy.context.scene.world = world
    if hasattr(world, "use_nodes") and not world.use_nodes:
        world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg is not None:
        bg.inputs["Color"].default_value = (0.855, 0.847, 0.784, 1.0)
        bg.inputs["Strength"].default_value = 0.65

    for name, loc, energy, size, col in [
        ("StudioKey", (-2.6, -2.9, 3.6), 190.0, 3.2, (1.0, 0.96, 0.88)),
        ("StudioRim", (2.8, 2.5, 2.1), 110.0, 2.4, (1.0, 1.0, 1.0)),
        ("StudioFill", (0.4, -3.4, 0.9), 65.0, 4.2, (0.98, 0.94, 0.88)),
    ]:
        ldata = bpy.data.lights.new(name=name, type="AREA")
        ldata.energy = energy
        ldata.size = size
        ldata.color = col
        lobj = bpy.data.objects.new(name=name, object_data=ldata)
        lobj.location = loc
        direction = Vector((0.0, 0.0, 0.0)) - lobj.location
        lobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        bpy.context.scene.collection.objects.link(lobj)


# ---------------------------------------------------------------------------
# Procedural NumPy PBR Material Builders (384x384 / 512x512 packed into .glb)
# ---------------------------------------------------------------------------

def mat_citrus_peel(name: str, col_a: tuple, col_b: tuple, seed: int, size: int = 384) -> bpy.types.Material:
    mottle = fbm_2d(size, 6, 4, seed)
    pores = cellular_pores_2d(size, 750, 3.2, seed + 19)
    micro = fbm_2d(size, 24, 3, seed + 41)

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    for c in range(3):
        base = col_a[c] * (1.0 - mottle) + col_b[c] * mottle
        albedo[..., c] = base * (1.0 - 0.14 * pores) + 0.04 * (micro - 0.5)

    height = np.clip(0.75 - 0.45 * pores + 0.15 * micro, 0.0, 1.0)
    roughness = np.clip(0.40 + 0.24 * pores + 0.08 * mottle, 0.28, 0.78)
    return create_pbr_material(name, albedo, roughness, height, normal_strength=3.4, normal_scale=1.1, coat=0.14)


def mat_lemon_pulp(name: str, size: int = 384) -> bpy.types.Material:
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32) / size - 0.5
    ang = np.arctan2(yy, xx)
    rad = np.sqrt(xx * xx + yy * yy) * 2.0
    vesicles = np.sin(rad * 42.0 + np.sin(ang * 24.0) * 1.4) * 0.5 + 0.5
    noise = fbm_2d(size, 18, 3, 211)
    pulse = np.clip(0.65 * vesicles + 0.35 * noise, 0.0, 1.0)

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    c_lo = np.array([0.85, 0.72, 0.18], dtype=np.float32)
    c_hi = np.array([0.97, 0.90, 0.44], dtype=np.float32)
    for c in range(3):
        albedo[..., c] = c_lo[c] + (c_hi[c] - c_lo[c]) * pulse

    height = np.clip(0.35 + 0.55 * pulse, 0.0, 1.0)
    roughness = np.clip(0.12 + 0.16 * (1.0 - pulse), 0.08, 0.32)
    return create_pbr_material(name, albedo, roughness, height, normal_strength=2.6, coat=0.35)


def mat_botanical_leaf(name: str, valley_rgb: tuple, vein_rgb: tuple, seed: int, size: int = 384) -> bpy.types.Material:
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32) / size
    u = xx - 0.5  # across width [-0.5, 0.5]
    v = yy        # base to tip [0, 1]
    midrib = np.exp(-((u * 26.0) ** 2))
    lateral_coord = (v - np.abs(u) * 0.65) * 12.0
    veins = np.exp(-((np.sin(lateral_coord * math.pi) * 3.8) ** 2)) * np.clip(1.0 - np.abs(u) * 1.6, 0.0, 1.0)
    vein_mask = np.clip(np.maximum(midrib, veins * 0.78), 0.0, 1.0)
    micro = fbm_2d(size, 16, 3, seed)

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    for c in range(3):
        base = valley_rgb[c] * (0.85 + 0.30 * micro)
        albedo[..., c] = base * (1.0 - vein_mask) + vein_rgb[c] * vein_mask

    height = np.clip(0.40 + 0.45 * vein_mask + 0.12 * micro, 0.0, 1.0)
    roughness = np.clip(0.46 + 0.16 * (1.0 - vein_mask) + 0.08 * micro, 0.35, 0.74)
    return create_pbr_material(name, albedo, roughness, height, normal_strength=2.8, double_sided=True)


def mat_wood_grain(name: str, light_rgb: tuple, dark_rgb: tuple, rough_lo: float, rough_hi: float, seed: int, size: int = 512) -> bpy.types.Material:
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32) / size
    warp = fbm_2d(size, 6, 4, seed)
    rings = np.sin((yy * 18.0 + warp * 3.6 + np.sin(xx * math.tau * 2.0) * 0.45) * math.pi) * 0.5 + 0.5
    fine = fbm_2d(size, 32, 3, seed + 53)
    grain = np.clip(rings * 0.72 + fine * 0.28, 0.0, 1.0)

    albedo = np.zeros((size, size, 3), dtype=np.float32)
    for c in range(3):
        albedo[..., c] = dark_rgb[c] + (light_rgb[c] - dark_rgb[c]) * grain

    height = np.clip(0.25 + 0.65 * grain, 0.0, 1.0)
    roughness = np.clip(rough_lo + (rough_hi - rough_lo) * (1.0 - grain * 0.6), rough_lo, rough_hi)
    return create_pbr_material(name, albedo, roughness, height, normal_strength=2.8)


def mat_crinkled_spice(name: str, col_a: tuple, col_b: tuple, rough_lo: float, rough_hi: float, seed: int, size: int = 384) -> bpy.types.Material:
    wrinkle = fbm_2d(size, 10, 5, seed)
    ridge = 1.0 - np.abs(wrinkle * 2.0 - 1.0)
    albedo = np.zeros((size, size, 3), dtype=np.float32)
    for c in range(3):
        albedo[..., c] = col_a[c] + (col_b[c] - col_a[c]) * ridge
    roughness = np.clip(rough_lo + (rough_hi - rough_lo) * (1.0 - ridge * 0.5), rough_lo, rough_hi)
    return create_pbr_material(name, albedo, roughness, ridge, normal_strength=3.6, coat=0.15)


def mat_petal_silk(name: str, size: int = 384) -> bpy.types.Material:
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32) / size
    stria = np.sin((xx - 0.5) * 48.0 + fbm_2d(size, 8, 3, 711) * 2.2) * 0.5 + 0.5
    base_warm = np.clip(1.0 - yy * 1.4, 0.0, 1.0) * 0.14
    albedo = np.zeros((size, size, 3), dtype=np.float32)
    albedo[..., 0] = np.clip(0.97 - base_warm * 0.2, 0.0, 1.0)
    albedo[..., 1] = np.clip(0.95 - base_warm * 0.45, 0.0, 1.0)
    albedo[..., 2] = np.clip(0.89 - base_warm * 1.1 + 0.03 * stria, 0.0, 1.0)

    height = 0.45 + 0.35 * stria
    roughness = np.clip(0.56 + 0.16 * (1.0 - stria), 0.45, 0.78)
    return create_pbr_material(name, albedo, roughness, height, normal_strength=1.4, double_sided=True)


# ---------------------------------------------------------------------------
# Sculpted Botanical BMesh Builders (with clean UVMaps)
# ---------------------------------------------------------------------------

def create_sculpted_leaf(
    name: str,
    length: float,
    width: float,
    serration: float,
    cup: float,
    arch: float,
    quilt: float,
    material: bpy.types.Material,
    location: tuple[float, float, float],
    rotation: tuple[float, float, float],
    parent: bpy.types.Object | None = None,
) -> bpy.types.Object:
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    u_seg, v_seg = 28, 14
    grid: list[list[bmesh.types.BMVert]] = []

    for i in range(u_seg + 1):
        t = i / u_seg
        env = (math.sin(math.pi * t) ** 0.78) * (1.0 - 0.14 * t)
        tooth = 1.0 + serration * math.sin(t * math.pi * 16.0) * math.sin(math.pi * t)
        half_w = env * width * tooth
        z_arch = math.sin(math.pi * t) * arch - 0.035 * t * t
        row: list[bmesh.types.BMVert] = []
        for j in range(v_seg + 1):
            s = (j / v_seg) * 2.0 - 1.0
            x = s * half_w
            y = t * length
            midrib = -0.014 * (1.0 - min(1.0, abs(s) * 4.5))
            pinnate = quilt * math.sin((t - abs(s) * 0.45) * math.pi * 12.0) * math.sin(math.pi * t) * (1.0 - abs(s) * 0.3)
            z = z_arch + (s * s) * cup * math.sin(math.pi * t) + midrib + pinnate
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
    if parent is not None:
        obj.parent = parent
    return obj


# ---------------------------------------------------------------------------
# Note Layer Builders
# ---------------------------------------------------------------------------

def build_top_notes() -> None:
    clear_scene()
    add_studio_lighting()

    m_bergamot = mat_citrus_peel("BergamotPeelPBR", (0.36, 0.47, 0.16), (0.64, 0.62, 0.22), seed=101)
    m_calyx = mat_crinkled_spice("BergamotCalyxPBR", (0.24, 0.27, 0.11), (0.34, 0.36, 0.16), 0.68, 0.86, seed=107)
    m_rind = mat_citrus_peel("LemonRindPBR", (0.82, 0.68, 0.14), (0.94, 0.82, 0.24), seed=203)
    m_pith = mat_crinkled_spice("LemonPithPBR", (0.93, 0.89, 0.76), (0.98, 0.96, 0.88), 0.72, 0.88, seed=209)
    m_pulp = mat_lemon_pulp("LemonPulpPBR")
    m_mint = mat_botanical_leaf("MintLeafPBR", (0.16, 0.34, 0.18), (0.34, 0.54, 0.33), seed=307)
    m_stem = mat_wood_grain("HerbStemPBR", (0.24, 0.40, 0.20), (0.15, 0.27, 0.13), 0.60, 0.78, seed=313, size=256)
    m_pepper = mat_crinkled_spice("PinkPepperPBR", (0.64, 0.17, 0.22), (0.86, 0.34, 0.38), 0.24, 0.46, seed=409)
    m_twig = mat_wood_grain("PepperTwigPBR", (0.42, 0.30, 0.22), (0.25, 0.17, 0.12), 0.74, 0.90, seed=419, size=256)

    # 1. BergamotFruit (back-left, pyriform citrus with subtle neck & calyx)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=48, radius=0.52, location=(-0.56, 0.14, 0.16))
    bergamot = bpy.context.active_object
    bergamot.name = "BergamotFruit"
    for v in bergamot.data.vertices:
        nz = v.co.z / 0.52
        taper = 1.0 - 0.19 * ((nz - 0.22) / 0.78) ** 1.45 if nz > 0.22 else 1.0 + 0.04 * (1.0 - nz * nz)
        crown_dip = -0.03 * math.exp(-((1.0 - nz) * 8.0) ** 2) if nz > 0.7 else 0.0
        dimple = 1.0 + 0.008 * math.sin(v.co.x * 28.0) * math.sin(v.co.y * 28.0) * math.sin(v.co.z * 28.0)
        v.co.x *= taper * dimple
        v.co.y *= taper * dimple
        v.co.z = v.co.z * 1.05 * dimple + crown_dip
    bergamot.data.materials.append(m_bergamot)
    smooth_object(bergamot)

    bpy.ops.mesh.primitive_cone_add(vertices=10, radius1=0.085, radius2=0.025, depth=0.07, location=(0.0, 0.0, 0.53))
    calyx = bpy.context.active_object
    calyx.name = "BergamotCalyx"
    for idx, v in enumerate(calyx.data.vertices):
        if v.co.z < 0.0 and idx % 2 == 0:
            v.co.x *= 1.35
            v.co.y *= 1.35
    calyx.data.materials.append(m_calyx)
    calyx.parent = bergamot

    create_tube_mesh("BergamotStem", [(0.0, 0.0, 0.54), (0.015, -0.01, 0.62), (0.04, -0.02, 0.69)], 0.026, 0.020, m_twig, radial_segments=10, subdivisions=8, parent=bergamot)

    # 2. LemonSlice (front-right, tilted toward viewer with 10 bevelled pulp wedges + pips)
    lemon_parent = make_empty("LemonSlice")
    lemon_parent.location = (0.48, -0.34, -0.18)
    lemon_parent.rotation_euler = (0.68, -0.18, -0.35)

    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=0.56, depth=0.11, location=(0.0, 0.0, 0.0))
    lemon_rind = bpy.context.active_object
    lemon_rind.name = "LemonRind"
    lemon_rind.data.materials.append(m_rind)
    smooth_object(lemon_rind)
    lemon_rind.parent = lemon_parent

    bpy.ops.mesh.primitive_cylinder_add(vertices=56, radius=0.50, depth=0.116, location=(0.0, 0.0, 0.0))
    lemon_pith = bpy.context.active_object
    lemon_pith.name = "LemonPith"
    lemon_pith.data.materials.append(m_pith)
    smooth_object(lemon_pith)
    lemon_pith.parent = lemon_parent

    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.058, depth=0.122, location=(0.0, 0.0, 0.0))
    lemon_core = bpy.context.active_object
    lemon_core.name = "LemonCore"
    lemon_core.data.materials.append(m_pith)
    smooth_object(lemon_core)
    lemon_core.parent = lemon_parent

    segments = 10
    for i in range(segments):
        a0 = (i / segments) * math.tau + 0.042
        a1 = ((i + 1) / segments) * math.tau - 0.042
        w_mesh = bpy.data.meshes.new(f"LemonWedge_{i + 1}")
        bm = bmesh.new()
        uv_layer = bm.loops.layers.uv.new("UVMap")
        arc_steps = 7
        inner_r, outer_r, half_h = 0.08, 0.455, 0.062
        top_verts, bot_verts = [], []
        for k in range(arc_steps + 1):
            a = a0 + (a1 - a0) * (k / arc_steps)
            top_verts.append(bm.verts.new((math.cos(a) * outer_r, math.sin(a) * outer_r, half_h)))
            bot_verts.append(bm.verts.new((math.cos(a) * outer_r, math.sin(a) * outer_r, -half_h)))
        top_in_0 = bm.verts.new((math.cos(a0) * inner_r, math.sin(a0) * inner_r, half_h))
        top_in_1 = bm.verts.new((math.cos(a1) * inner_r, math.sin(a1) * inner_r, half_h))
        bot_in_0 = bm.verts.new((math.cos(a0) * inner_r, math.sin(a0) * inner_r, -half_h))
        bot_in_1 = bm.verts.new((math.cos(a1) * inner_r, math.sin(a1) * inner_r, -half_h))

        faces = [
            bm.faces.new([top_in_0, *top_verts, top_in_1]),
            bm.faces.new([bot_in_1, *reversed(bot_verts), bot_in_0]),
            *[bm.faces.new((bot_verts[k], bot_verts[k + 1], top_verts[k + 1], top_verts[k])) for k in range(arc_steps)],
            bm.faces.new((bot_in_0, bot_verts[0], top_verts[0], top_in_0)),
            bm.faces.new((top_in_1, top_verts[-1], bot_verts[-1], bot_in_1)),
            bm.faces.new((bot_in_1, bot_in_0, top_in_0, top_in_1)),
        ]
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        for f in faces:
            for loop in f.loops:
                co = loop.vert.co
                loop[uv_layer].uv = (0.5 + co.x * 0.95, 0.5 + co.y * 0.95)
        bm.to_mesh(w_mesh)
        bm.free()

        w_obj = bpy.data.objects.new(f"LemonWedge_{i + 1}", w_mesh)
        bpy.context.scene.collection.objects.link(w_obj)
        w_obj.data.materials.append(m_pulp)
        bevel = w_obj.modifiers.new(name="Bevel", type="BEVEL")
        bevel.width = 0.009
        bevel.segments = 2
        smooth_object(w_obj)
        w_obj.parent = lemon_parent

    # 3. MintSprig (arching stem + 7 deeply quilted, serrated veined leaves)
    mint_parent = make_empty("MintSprig")
    mint_parent.location = (0.28, 0.26, 0.02)
    create_tube_mesh(
        "MintStem",
        [(0.0, 0.0, -0.25), (0.12, -0.10, 0.15), (0.28, -0.22, 0.55), (0.42, -0.32, 0.90)],
        0.024,
        0.015,
        m_stem,
        parent=mint_parent,
    )
    for idx, (loc, rot, sc) in enumerate(
        [
            ((0.06, -0.05, -0.02), (0.35, 0.25, -0.85), 0.94),
            ((0.08, -0.06, 0.02), (0.28, -0.22, 0.95), 0.90),
            ((0.18, -0.14, 0.28), (0.42, 0.30, -0.65), 1.02),
            ((0.21, -0.16, 0.32), (0.30, -0.20, 1.05), 0.98),
            ((0.30, -0.24, 0.58), (0.48, 0.22, -0.55), 0.80),
            ((0.32, -0.26, 0.62), (0.42, -0.18, 0.75), 0.78),
            ((0.41, -0.31, 0.86), (0.62, 0.05, 0.15), 0.64),
        ],
        start=1,
    ):
        create_sculpted_leaf(
            f"MintLeaf_{idx}",
            0.58 * sc,
            0.22 * sc,
            0.065,
            0.058,
            0.12,
            0.012,
            m_mint,
            loc,
            rot,
            parent=mint_parent,
        )

    # 4. PinkPepperCluster (front-left foreground, woody twigs + 12 crinkled coral-rose peppercorns)
    pepper_parent = make_empty("PinkPepperCluster")
    pepper_parent.location = (-0.22, -0.58, -0.24)
    create_tube_mesh("PinkPepperTwig", [(-0.55, 0.15, -0.08), (-0.18, 0.02, 0.02), (0.22, -0.06, 0.08), (0.48, -0.14, 0.18)], 0.016, 0.010, m_twig, parent=pepper_parent)
    create_tube_mesh("PinkPepperSubTwig_1", [(-0.18, 0.02, 0.02), (-0.08, 0.18, 0.14)], 0.011, 0.007, m_twig, parent=pepper_parent)
    create_tube_mesh("PinkPepperSubTwig_2", [(0.12, -0.03, 0.06), (0.25, 0.12, 0.18)], 0.011, 0.007, m_twig, parent=pepper_parent)

    rng = random.Random(401)
    for idx, loc in enumerate(
        [
            (-0.45, 0.21, -0.05), (-0.36, 0.08, -0.02), (-0.26, 0.16, 0.06),
            (-0.14, 0.22, 0.16), (-0.06, 0.11, 0.11), (-0.02, 0.06, -0.03),
            (0.08, -0.01, 0.14), (0.18, 0.14, 0.20), (0.28, 0.09, 0.15),
            (0.36, -0.12, 0.10), (0.46, -0.08, 0.22), (0.04, 0.19, 0.05),
        ],
        start=1,
    ):
        r = 0.064 + rng.uniform(0.0, 0.016)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=18, radius=r, location=loc)
        berry = bpy.context.active_object
        berry.name = f"PinkPeppercorn_{idx}"
        for v in berry.data.vertices:
            crinkle = 1.0 + 0.045 * math.sin(v.co.x * 48.0 + idx) * math.cos(v.co.y * 42.0)
            v.co *= crinkle
        berry.data.materials.append(m_pepper)
        smooth_object(berry)
        berry.parent = pepper_parent


def build_middle_notes() -> None:
    clear_scene()
    add_studio_lighting()

    m_cedar = mat_wood_grain("DryCedarPBR", (0.64, 0.45, 0.28), (0.40, 0.25, 0.15), 0.78, 0.92, seed=501)
    m_ginger_skin = mat_crinkled_spice("GingerSkinPBR", (0.58, 0.44, 0.26), (0.78, 0.64, 0.42), 0.68, 0.86, seed=511)
    m_ginger_flesh = mat_citrus_peel("GingerFleshPBR", (0.82, 0.68, 0.26), (0.94, 0.84, 0.44), seed=521)
    m_nutmeg = mat_crinkled_spice("NutmegPBR", (0.24, 0.13, 0.07), (0.46, 0.29, 0.18), 0.48, 0.70, seed=531)
    m_mace = mat_crinkled_spice("NutmegMacePBR", (0.48, 0.12, 0.08), (0.72, 0.22, 0.15), 0.44, 0.64, seed=541)
    m_petal = mat_petal_silk("JasminePetalPBR")
    m_stamen = mat_crinkled_spice("JasmineStamenPBR", (0.76, 0.56, 0.16), (0.90, 0.74, 0.30), 0.42, 0.60, seed=557, size=256)
    m_leaf = mat_botanical_leaf("JasmineLeafPBR", (0.11, 0.22, 0.11), (0.24, 0.38, 0.21), seed=563)

    # 1. DryCedarSlat
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(-0.04, 0.04, -0.34), rotation=(0.06, -0.05, 0.34))
    slat = bpy.context.active_object
    slat.name = "DryCedarSlat"
    slat.scale = (1.85, 0.48, 0.24)
    slat.data.materials.append(m_cedar)
    bevel = slat.modifiers.new(name="Bevel", type="BEVEL")
    bevel.width = 0.032
    bevel.segments = 3
    smooth_object(slat)

    # 2. GingerRhizome (parent Empty + multi-knobbled ringed rhizome + 2 angled cut slices)
    ginger_parent = make_empty("GingerRhizome")
    ginger_parent.location = (-0.46, 0.14, 0.05)
    for name, loc, rot, sc in [
        ("GingerMainLobe", (0.0, 0.0, 0.0), (0.1, 1.35, -0.25), (0.28, 0.56, 0.25)),
        ("GingerKnob_1", (0.28, 0.08, 0.14), (0.25, 0.65, -0.45), (0.20, 0.36, 0.19)),
        ("GingerKnob_2", (-0.24, -0.10, 0.18), (-0.2, -0.55, -0.15), (0.18, 0.32, 0.17)),
        ("GingerKnob_3", (0.08, 0.22, -0.08), (0.95, 0.1, 0.2), (0.16, 0.28, 0.15)),
    ]:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=44, ring_count=32, radius=1.0, location=loc, rotation=rot)
        lobe = bpy.context.active_object
        lobe.name = name
        lobe.scale = sc
        for v in lobe.data.vertices:
            ring = 1.0 + 0.045 * math.sin(v.co.y * 18.0) + 0.015 * math.sin(v.co.x * 12.0)
            v.co.x *= ring
            v.co.z *= ring
        lobe.data.materials.append(m_ginger_skin)
        smooth_object(lobe)
        lobe.parent = ginger_parent

    for s_idx, (s_loc, s_rot, s_rad) in enumerate(
        [((0.56, -0.22, -0.24), (0.55, -0.15, 0.35), 0.22), ((0.38, -0.34, -0.27), (0.72, 0.10, -0.20), 0.19)],
        start=1,
    ):
        bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=s_rad, depth=0.075, location=s_loc, rotation=s_rot)
        g_rim = bpy.context.active_object
        g_rim.name = f"GingerSliceRim_{s_idx}"
        g_rim.data.materials.append(m_ginger_skin)
        smooth_object(g_rim)
        g_rim.parent = ginger_parent

        bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=s_rad * 0.90, depth=0.082, location=s_loc, rotation=s_rot)
        g_slice = bpy.context.active_object
        g_slice.name = f"GingerCutFace_{s_idx}"
        g_slice.data.materials.append(m_ginger_flesh)
        smooth_object(g_slice)
        g_slice.parent = ginger_parent

    # 3. NutmegAndMace (deeply furrowed nutmeg seed + 4 curling crimson mace arils)
    nutmeg_parent = make_empty("NutmegAndMace")
    nutmeg_parent.location = (0.56, 0.12, -0.02)
    nutmeg_parent.rotation_euler = (0.28, 0.25, -0.45)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=36, radius=0.24, location=(0.0, 0.0, 0.0))
    nutmeg = bpy.context.active_object
    nutmeg.name = "NutmegSeed"
    for v in nutmeg.data.vertices:
        ang = math.atan2(v.co.y, v.co.x)
        furrow = 1.0 + 0.04 * math.sin(ang * 11.0 + v.co.z * 8.0) + 0.015 * math.sin(v.co.z * 22.0)
        v.co.x *= furrow
        v.co.y *= furrow
        v.co.z *= 1.24
    nutmeg.data.materials.append(m_nutmeg)
    smooth_object(nutmeg)
    nutmeg.parent = nutmeg_parent

    for k in range(4):
        a = k * math.pi * 0.5 + 0.25
        pts = [
            (math.cos(a) * 0.14, math.sin(a) * 0.14, -0.26),
            (math.cos(a + 0.35) * 0.265, math.sin(a + 0.35) * 0.265, -0.04),
            (math.cos(a + 0.70) * 0.255, math.sin(a + 0.70) * 0.255, 0.14),
            (math.cos(a + 0.95) * 0.13, math.sin(a + 0.95) * 0.13, 0.26),
        ]
        create_tube_mesh(f"NutmegMace_{k + 1}", pts, 0.024, 0.014, m_mace, parent=nutmeg_parent)

    # 4. JasmineBlossoms (3 cupped 6-petal flowers + unopened buds + 4 veined dark leaves)
    jasmine_parent = make_empty("JasmineBlossoms")
    jasmine_parent.location = (0.18, -0.20, 0.22)
    for f_idx, (loc, rot, sc) in enumerate(
        [
            ((0.0, 0.02, 0.14), (0.32, -0.10, 0.10), 1.08),
            ((-0.46, -0.22, 0.24), (0.42, 0.18, 0.75), 0.88),
            ((0.46, -0.18, 0.18), (0.28, -0.22, -0.65), 0.92),
        ],
        start=1,
    ):
        for p_idx in range(6):
            angle = (p_idx * math.tau) / 6.0
            create_sculpted_leaf(
                f"JasminePetal_{f_idx}_{p_idx + 1}",
                0.35 * sc,
                0.095 * sc,
                0.0,
                0.030,
                0.13,
                0.004,
                m_petal,
                loc,
                (rot[0], rot[1] + 0.08 * ((p_idx % 2) * 2 - 1), rot[2] + angle),
                parent=jasmine_parent,
            )
        bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=12, radius=0.056 * sc, location=(loc[0], loc[1], loc[2] + 0.045))
        center = bpy.context.active_object
        center.name = f"JasmineCenter_{f_idx}"
        center.scale = (1.0, 1.0, 0.65)
        center.data.materials.append(m_stamen)
        smooth_object(center)
        center.parent = jasmine_parent

    for b_idx, (loc, rot) in enumerate(
        [((-0.24, -0.12, 0.08), (0.4, 0.2, 0.6)), ((0.30, -0.30, 0.04), (0.5, -0.3, -0.4))],
        start=1,
    ):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=16, radius=0.065, location=loc, rotation=rot)
        bud = bpy.context.active_object
        bud.name = f"JasmineBud_{b_idx}"
        bud.scale = (0.72, 0.72, 1.85)
        bud.data.materials.append(m_petal)
        smooth_object(bud)
        bud.parent = jasmine_parent

    for idx, (loc, rot, sc) in enumerate(
        [
            ((-0.10, -0.12, -0.06), (0.25, 0.15, -2.2), 0.96),
            ((0.20, -0.14, -0.02), (0.22, -0.12, 2.3), 0.92),
            ((0.02, -0.26, 0.04), (0.32, 0.05, 3.05), 0.86),
            ((-0.34, -0.24, -0.04), (0.28, 0.18, -1.5), 0.84),
        ],
        start=1,
    ):
        create_sculpted_leaf(f"JasmineLeaf_{idx}", 0.62 * sc, 0.18 * sc, 0.01, 0.035, 0.09, 0.008, m_leaf, loc, rot, parent=jasmine_parent)


def build_base_notes() -> None:
    clear_scene()
    add_studio_lighting()

    m_sandal = mat_wood_grain("SandalwoodPBR", (0.84, 0.72, 0.54), (0.62, 0.48, 0.32), 0.60, 0.78, seed=601)
    m_curl = mat_wood_grain("SandalwoodCurlPBR", (0.88, 0.78, 0.60), (0.72, 0.58, 0.41), 0.56, 0.72, seed=607, size=384)
    m_curl.use_backface_culling = False
    m_cedar = mat_wood_grain("CedarBlockPBR", (0.52, 0.31, 0.19), (0.26, 0.14, 0.08), 0.72, 0.88, seed=613)
    m_amber = mat_crinkled_spice("AmberCrystalPBR", (0.58, 0.25, 0.04), (0.86, 0.52, 0.12), 0.07, 0.17, seed=619)
    # Enhance amber optical qualities
    bsdf_a = m_amber.node_tree.nodes.get("Principled BSDF")
    if bsdf_a is not None:
        if "Transmission Weight" in bsdf_a.inputs:
            bsdf_a.inputs["Transmission Weight"].default_value = 0.50
        if "Coat Weight" in bsdf_a.inputs:
            bsdf_a.inputs["Coat Weight"].default_value = 0.85
        if "IOR" in bsdf_a.inputs:
            bsdf_a.inputs["IOR"].default_value = 1.54
        if "Emission Color" in bsdf_a.inputs:
            bsdf_a.inputs["Emission Color"].default_value = (0.48, 0.22, 0.03, 1.0)
        if "Emission Strength" in bsdf_a.inputs:
            bsdf_a.inputs["Emission Strength"].default_value = 0.16

    m_labdanum = mat_crinkled_spice("LabdanumResinPBR", (0.11, 0.04, 0.02), (0.24, 0.10, 0.05), 0.08, 0.16, seed=631, size=256)
    bsdf_l = m_labdanum.node_tree.nodes.get("Principled BSDF")
    if bsdf_l is not None and "Coat Weight" in bsdf_l.inputs:
        bsdf_l.inputs["Coat Weight"].default_value = 0.95

    m_vetiver = mat_wood_grain("VetiverRootPBR", (0.50, 0.42, 0.30), (0.28, 0.22, 0.14), 0.82, 0.94, seed=641, size=256)

    # 1. Sandalwood (2 heartwood logs + 2 spiral wood shavings)
    sandal_parent = make_empty("Sandalwood")
    bpy.ops.mesh.primitive_cylinder_add(vertices=44, radius=0.20, depth=1.50, location=(-0.18, -0.04, 0.08), rotation=(0.06, math.pi * 0.5 - 0.10, 0.24))
    s1 = bpy.context.active_object
    s1.name = "SandalwoodLog_1"
    s1.data.materials.append(m_sandal)
    smooth_object(s1)
    s1.parent = sandal_parent

    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=0.16, depth=1.22, location=(-0.22, 0.26, -0.14), rotation=(-0.08, math.pi * 0.5 + 0.18, -0.28))
    s2 = bpy.context.active_object
    s2.name = "SandalwoodLog_2"
    s2.data.materials.append(m_sandal)
    smooth_object(s2)
    s2.parent = sandal_parent

    for c_idx, (ox, oy, oz, rot_z) in enumerate([(-0.66, -0.36, -0.20, 0.0), (0.58, 0.32, -0.18, 1.4)], start=1):
        curl_mesh = bpy.data.meshes.new(f"SandalwoodCurl_{c_idx}")
        bm = bmesh.new()
        uv_layer = bm.loops.layers.uv.new("UVMap")
        u_seg, v_seg = 44, 6
        grid = []
        for i in range(u_seg + 1):
            t = i / u_seg
            ang = t * math.pi * 3.1 + rot_z
            rad = 0.24 * (1.0 - 0.52 * t)
            cx = math.cos(ang) * rad + ox
            cy = math.sin(ang) * rad + oy
            row = []
            for j in range(v_seg + 1):
                s = j / v_seg - 0.5
                row.append(bm.verts.new((cx + math.cos(ang) * s * 0.02, cy + math.sin(ang) * s * 0.02, oz + s * 0.16 + t * 0.10)))
            grid.append(row)
        for i in range(u_seg):
            for j in range(v_seg):
                f = bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
                for loop, uv in zip(f.loops, [(i / u_seg, j / v_seg), ((i + 1) / u_seg, j / v_seg), ((i + 1) / u_seg, (j + 1) / v_seg), (i / u_seg, (j + 1) / v_seg)]):
                    loop[uv_layer].uv = uv
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(curl_mesh)
        bm.free()
        curl_obj = bpy.data.objects.new(f"SandalwoodCurl_{c_idx}", curl_mesh)
        bpy.context.scene.collection.objects.link(curl_obj)
        curl_obj.data.materials.append(m_curl)
        smooth_object(curl_obj)
        curl_obj.parent = sandal_parent

    # 2. CedarBlock
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.14, -0.28, -0.26), rotation=(0.06, 0.04, -0.46))
    cedar = bpy.context.active_object
    cedar.name = "CedarBlock"
    cedar.scale = (1.46, 0.44, 0.26)
    cedar.data.materials.append(m_cedar)
    bevel = cedar.modifiers.new(name="Bevel", type="BEVEL")
    bevel.width = 0.036
    bevel.segments = 3
    smooth_object(cedar)

    # 3. AmberCrystal (faceted irregular honey-amber resin with conchoidal ripples)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.40, location=(0.36, 0.16, 0.34), rotation=(0.22, -0.18, 0.45))
    amber = bpy.context.active_object
    amber.name = "AmberCrystal"
    for v in amber.data.vertices:
        warp = 1.0 + 0.15 * math.sin(v.co.x * 4.4 + 1.1) * math.cos(v.co.y * 4.0)
        v.co.x *= warp * 1.10
        v.co.y *= 0.88 * warp
        v.co.z *= 1.18 * (1.0 + 0.09 * math.sin(v.co.y * 5.2))
    amber.data.materials.append(m_amber)

    # 4. LabdanumDrop_1..3 (glossy pooled resin droplets)
    teardrop_profile = [
        (0.0, 0.0),
        (0.125, 0.015),
        (0.138, 0.065),
        (0.100, 0.145),
        (0.038, 0.220),
        (0.0, 0.255),
    ]
    for idx, (loc, rot, sc) in enumerate(
        [
            ((0.02, -0.58, -0.18), (0.12, -0.08, 0.0), 1.08),
            ((0.25, -0.62, -0.22), (0.06, 0.12, 0.35), 0.84),
            ((-0.24, -0.56, -0.24), (0.08, -0.05, -0.25), 0.76),
        ],
        start=1,
    ):
        drop = create_lathe_mesh(f"LabdanumDrop_{idx}", teardrop_profile, 32, m_labdanum, loc, rot)
        drop.scale = (sc, sc, sc)

    # 5. VetiverRoots (18 slender tapering tangled dried strands weaving under the wood)
    vetiver_parent = make_empty("VetiverRoots")
    rng = random.Random(907)
    for idx in range(18):
        angle = (idx / 18.0) * math.pi * 1.8 - 0.9
        pts = []
        for s in range(5):
            t = s / 4.0
            spread = 0.42 + t * 0.95
            x = -0.45 + t * 1.38 + rng.uniform(-0.14, 0.14)
            y = -0.35 + math.sin(angle + t * 1.45) * spread * 0.56 + rng.uniform(-0.08, 0.08)
            z = -0.42 + math.sin(t * math.pi + idx) * 0.09 + rng.uniform(-0.025, 0.025)
            pts.append((x, y, z))
        create_tube_mesh(f"VetiverStrand_{idx + 1}", pts, 0.019, 0.008, m_vetiver, radial_segments=8, subdivisions=10, parent=vetiver_parent)


def render_preview_png(stem: str, preview_dir: Path) -> None:
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 32
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 6

    cam_data = bpy.data.cameras.new("PreviewCamera")
    cam_data.lens = 48.0
    cam_obj = bpy.data.objects.new("PreviewCamera", cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.location = (0.0, -4.10, 1.35)
    direction = Vector((0.0, 0.0, 0.02)) - cam_obj.location
    cam_obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam_obj

    scene.render.resolution_x = 640
    scene.render.resolution_y = 640
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = str(preview_dir / f"{stem}-preview.png")
    bpy.ops.render.render(write_still=True)

    bpy.data.objects.remove(cam_obj, do_unlink=True)
    bpy.data.cameras.remove(cam_data)


def save_and_export(stem: str, preview_dir: Path | None) -> None:
    blend_path = BLEND_OUT_DIR / f"{stem}.blend"
    glb_path = GLB_OUT_DIR / f"{stem}.glb"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
    bpy.ops.export_scene.gltf(
        filepath=str(glb_path),
        export_format="GLB",
        export_image_format="AUTO",
        use_selection=False,
        export_apply=True,
        export_lights=False,
        export_cameras=False,
        export_materials="EXPORT",
    )
    if preview_dir is not None:
        preview_dir.mkdir(parents=True, exist_ok=True)
        render_preview_png(stem, preview_dir)


def main() -> None:
    args = parse_args()
    preview_dir = Path(args.render_preview) if args.render_preview else None
    ensure_output_dirs()
    builders = {
        "notes-top": build_top_notes,
        "notes-middle": build_middle_notes,
        "notes-base": build_base_notes,
    }
    for stem, builder in builders.items():
        builder()
        save_and_export(stem, preview_dir)
        print(f"Exported {stem}.blend and {stem}.glb")


if __name__ == "__main__":
    main()
