"""Shared NumPy PBR texture synthesis & Blender 5.x bmesh helpers for ATMAN."""

from __future__ import annotations

import math
import numpy as np
import bpy
import bmesh


def _smoothstep(t: np.ndarray) -> np.ndarray:
    return t * t * (3.0 - 2.0 * t)


def value_noise_2d(size: int, cells: int, seed: int) -> np.ndarray:
    """Generate a seamless tileable 2D value noise field in [0, 1]."""
    rng = np.random.default_rng(seed)
    grid = rng.random((cells, cells), dtype=np.float32)

    coords = np.linspace(0.0, float(cells), size, endpoint=False, dtype=np.float32)
    x0 = np.floor(coords).astype(np.int32) % cells
    x1 = (x0 + 1) % cells
    tx = _smoothstep(coords - np.floor(coords))

    tx_row = tx[None, :]
    ty_col = tx[:, None]

    v00 = grid[x0[:, None], x0[None, :]]
    v10 = grid[x0[:, None], x1[None, :]]
    v01 = grid[x1[:, None], x0[None, :]]
    v11 = grid[x1[:, None], x1[None, :]]

    top = v00 * (1.0 - tx_row) + v10 * tx_row
    bot = v01 * (1.0 - tx_row) + v11 * tx_row
    return top * (1.0 - ty_col) + bot * ty_col


def fbm_2d(size: int, base_cells: int = 8, octaves: int = 4, seed: int = 101) -> np.ndarray:
    """Seamless multi-octave fractal Brownian motion in [0, 1]."""
    total = np.zeros((size, size), dtype=np.float32)
    amp = 1.0
    norm = 0.0
    for idx in range(octaves):
        total += value_noise_2d(size, base_cells * (2 ** idx), seed + idx * 37) * amp
        norm += amp
        amp *= 0.5
    return np.clip(total / max(norm, 1e-6), 0.0, 1.0)


def cellular_pores_2d(size: int, count: int, radius_px: float, seed: int) -> np.ndarray:
    """Generate seamless dimpled oil-gland pore field in [0, 1]."""
    rng = np.random.default_rng(seed)
    pts_y = rng.uniform(0.0, size, count)
    pts_x = rng.uniform(0.0, size, count)
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    field = np.zeros((size, size), dtype=np.float32)
    inv_r2 = 1.0 / max(radius_px * radius_px, 1.0)

    for py, px in zip(pts_y, pts_x):
        dy = np.abs(yy - py)
        dy = np.minimum(dy, size - dy)
        dx = np.abs(xx - px)
        dx = np.minimum(dx, size - dx)
        d2 = (dx * dx + dy * dy) * inv_r2
        mask = d2 < 2.5
        if np.any(mask):
            field[mask] = np.maximum(field[mask], np.exp(-d2[mask] * 1.8))
    return np.clip(field, 0.0, 1.0)


def height_to_normal(height: np.ndarray, strength: float = 2.5) -> np.ndarray:
    """Convert a seamless [0, 1] heightmap into a tangent-space RGB normal map."""
    dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 0.5 * strength
    dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 0.5 * strength
    nx = -dx
    ny = -dy
    nz = np.ones_like(height, dtype=np.float32)
    length = np.sqrt(nx * nx + ny * ny + nz * nz)
    nx /= length
    ny /= length
    nz /= length
    rgb = np.stack([nx * 0.5 + 0.5, ny * 0.5 + 0.5, nz * 0.5 + 0.5], axis=-1)
    return np.clip(rgb, 0.0, 1.0)


def _pack_numpy_image(name: str, rgb_or_gray: np.ndarray, colorspace: str) -> bpy.types.Image:
    h, w = rgb_or_gray.shape[:2]
    if rgb_or_gray.ndim == 2:
        rgb = np.stack([rgb_or_gray, rgb_or_gray, rgb_or_gray], axis=-1)
    else:
        rgb = rgb_or_gray
    alpha = np.ones((h, w, 1), dtype=np.float32)
    rgba = np.concatenate([rgb.astype(np.float32), alpha], axis=-1)

    img = bpy.data.images.new(name=name, width=w, height=h, alpha=False)
    img.colorspace_settings.name = colorspace
    img.pixels.foreach_set(rgba.ravel())
    img.pack()
    return img


def set_bsdf_input(bsdf: bpy.types.Node, names: tuple[str, ...], value) -> None:
    for name in names:
        if name in bsdf.inputs:
            bsdf.inputs[name].default_value = value
            return


def create_pbr_material(
    name: str,
    albedo: np.ndarray,
    roughness: np.ndarray,
    height: np.ndarray | None = None,
    normal_strength: float = 2.0,
    normal_scale: float = 1.0,
    metallic: float = 0.0,
    coat: float = 0.0,
    transmission: float = 0.0,
    ior: float = 1.45,
    emission_rgba: tuple[float, float, float, float] | None = None,
    emission_strength: float = 0.0,
    double_sided: bool = False,
) -> bpy.types.Material:
    """Create a Principled BSDF material with packed Albedo, Roughness, and Normal maps."""
    mat = bpy.data.materials.new(name=name)
    if hasattr(mat, "use_nodes") and not mat.use_nodes:
        mat.use_nodes = True
    mat.use_backface_culling = not double_sided

    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = nodes.get("Principled BSDF")
    if bsdf is None:
        return mat

    bsdf.inputs["Metallic"].default_value = metallic
    set_bsdf_input(bsdf, ("IOR",), ior)
    set_bsdf_input(bsdf, ("Coat Weight", "Clearcoat"), coat)
    set_bsdf_input(bsdf, ("Transmission Weight", "Transmission"), transmission)
    if emission_rgba is not None and emission_strength > 0.0:
        set_bsdf_input(bsdf, ("Emission Color", "Emission"), emission_rgba)
        set_bsdf_input(bsdf, ("Emission Strength",), emission_strength)

    albedo_img = _pack_numpy_image(f"{name}_Albedo", albedo, "sRGB")
    tex_albedo = nodes.new("ShaderNodeTexImage")
    tex_albedo.image = albedo_img
    links.new(tex_albedo.outputs["Color"], bsdf.inputs["Base Color"])

    rough_img = _pack_numpy_image(f"{name}_Roughness", np.clip(roughness, 0.02, 0.99), "Non-Color")
    tex_rough = nodes.new("ShaderNodeTexImage")
    tex_rough.image = rough_img
    links.new(tex_rough.outputs["Color"], bsdf.inputs["Roughness"])

    if height is not None:
        normal_rgb = height_to_normal(height, strength=normal_strength)
        norm_img = _pack_numpy_image(f"{name}_Normal", normal_rgb, "Non-Color")
        tex_norm = nodes.new("ShaderNodeTexImage")
        tex_norm.image = norm_img
        norm_map = nodes.new("ShaderNodeNormalMap")
        norm_map.inputs["Strength"].default_value = normal_scale
        links.new(tex_norm.outputs["Color"], norm_map.inputs["Color"])
        links.new(norm_map.outputs["Normal"], bsdf.inputs["Normal"])

    return mat


def smooth_object(obj: bpy.types.Object) -> None:
    if obj.type != "MESH":
        return
    for poly in obj.data.polygons:
        poly.use_smooth = True


def catmull_rom_chain(points: list[tuple[float, float, float]], subdivisions: int = 18) -> list[tuple[float, float, float]]:
    """Interpolate a smooth 3D Catmull-Rom spline through control points."""
    pts = [np.array(p, dtype=np.float32) for p in points]
    if len(pts) < 2:
        return points
    padded = [pts[0] * 2.0 - pts[1], *pts, pts[-1] * 2.0 - pts[-2]]
    out: list[tuple[float, float, float]] = []
    segs = len(pts) - 1
    for i in range(segs):
        p0, p1, p2, p3 = padded[i], padded[i + 1], padded[i + 2], padded[i + 3]
        steps = subdivisions if i < segs - 1 else subdivisions + 1
        for k in range(steps):
            t = k / subdivisions
            t2 = t * t
            t3 = t2 * t
            pos = 0.5 * (
                (2.0 * p1)
                + (-p0 + p2) * t
                + (2.0 * p0 - 5.0 * p1 + 4.0 * p2 - p3) * t2
                + (-p0 + 3.0 * p1 - 3.0 * p2 + p3) * t3
            )
            out.append((float(pos[0]), float(pos[1]), float(pos[2])))
    return out


def create_tube_mesh(
    name: str,
    points: list[tuple[float, float, float]],
    radius_start: float,
    radius_end: float,
    material: bpy.types.Material,
    radial_segments: int = 10,
    subdivisions: int = 16,
    parent: bpy.types.Object | None = None,
) -> bpy.types.Object:
    """Create a smooth tapered tubular bmesh with clean UV coordinates."""
    sampled = catmull_rom_chain(points, subdivisions=subdivisions)
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")

    rings: list[list[bmesh.types.BMVert]] = []
    n_pts = len(sampled)
    prev_up = np.array([0.0, 0.0, 1.0], dtype=np.float32)

    for idx, pt in enumerate(sampled):
        p = np.array(pt, dtype=np.float32)
        if idx == 0:
            tan = np.array(sampled[1], dtype=np.float32) - p
        elif idx == n_pts - 1:
            tan = p - np.array(sampled[-2], dtype=np.float32)
        else:
            tan = np.array(sampled[idx + 1], dtype=np.float32) - np.array(sampled[idx - 1], dtype=np.float32)
        t_len = float(np.linalg.norm(tan))
        tan = tan / max(t_len, 1e-6)
        if abs(float(np.dot(tan, prev_up))) > 0.94:
            prev_up = np.array([1.0, 0.0, 0.0], dtype=np.float32)
        side = np.cross(tan, prev_up)
        side /= max(float(np.linalg.norm(side)), 1e-6)
        up = np.cross(side, tan)
        prev_up = up

        t_frac = idx / max(n_pts - 1, 1)
        r = radius_start * (1.0 - t_frac) + radius_end * t_frac
        ring = []
        for s in range(radial_segments):
            ang = (s / radial_segments) * math.tau
            offset = (math.cos(ang) * side + math.sin(ang) * up) * r
            ring.append(bm.verts.new(tuple(p + offset)))
        rings.append(ring)

    for i in range(len(rings) - 1):
        u0 = i / max(len(rings) - 1, 1)
        u1 = (i + 1) / max(len(rings) - 1, 1)
        for s in range(radial_segments):
            sn = (s + 1) % radial_segments
            v0 = s / radial_segments
            v1 = (s + 1) / radial_segments
            f = bm.faces.new((rings[i][s], rings[i + 1][s], rings[i + 1][sn], rings[i][sn]))
            for loop, uv in zip(f.loops, [(v0, u0), (v0, u1), (v1, u1), (v1, u0)]):
                loop[uv_layer].uv = uv

    # Cap ends cleanly
    if rings:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.data.materials.append(material)
    smooth_object(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def create_lathe_mesh(
    name: str,
    profile: list[tuple[float, float]],
    segments: int,
    material: bpy.types.Material,
    location: tuple[float, float, float] = (0.0, 0.0, 0.0),
    rotation: tuple[float, float, float] = (0.0, 0.0, 0.0),
    parent: bpy.types.Object | None = None,
) -> bpy.types.Object:
    """Create a revolved bmesh with cylindrical UV coordinates."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    rings: list[tuple[float, list[bmesh.types.BMVert]]] = []
    bottom_center = None
    top_center = None
    n_prof = max(len(profile) - 1, 1)

    for idx, (r, z) in enumerate(profile):
        v_coord = idx / n_prof
        if idx == 0 and r <= 1e-5:
            bottom_center = bm.verts.new((0.0, 0.0, z))
            continue
        if idx == len(profile) - 1 and r <= 1e-5:
            top_center = bm.verts.new((0.0, 0.0, z))
            continue
        ring = []
        for s in range(segments):
            ang = (s / segments) * math.tau
            ring.append(bm.verts.new((math.cos(ang) * r, math.sin(ang) * r, z)))
        rings.append((v_coord, ring))

    if bottom_center is not None and rings:
        v0, r0 = rings[0]
        for s in range(segments):
            sn = (s + 1) % segments
            f = bm.faces.new((bottom_center, r0[sn], r0[s]))
            for loop, uv in zip(f.loops, [(0.5, 0.0), ((s + 1) / segments, v0), (s / segments, v0)]):
                loop[uv_layer].uv = uv
    for i in range(len(rings) - 1):
        va, ra = rings[i]
        vb, rb = rings[i + 1]
        for s in range(segments):
            sn = (s + 1) % segments
            u0, u1 = s / segments, (s + 1) / segments
            f = bm.faces.new((ra[s], ra[sn], rb[sn], rb[s]))
            for loop, uv in zip(f.loops, [(u0, va), (u1, va), (u1, vb), (u0, vb)]):
                loop[uv_layer].uv = uv
    if top_center is not None and rings:
        vl, rl = rings[-1]
        for s in range(segments):
            sn = (s + 1) % segments
            f = bm.faces.new((rl[s], rl[sn], top_center))
            for loop, uv in zip(f.loops, [(s / segments, vl), ((s + 1) / segments, vl), (0.5, 1.0)]):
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
