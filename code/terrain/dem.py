"""Copernicus DEM GLO-30 地形分析（本地瓦片缓存 + GDAL/rasterio 提取）。

数据：Copernicus DEM GLO-30，30 米，WGS-84，AWS 公开桶直接拉，免账号，
免费含商用，需署名 DLR / Airbus（DRAGON_VEIN_MAP_PLAN.md §2.3）。
瓦片命名：Copernicus_DSM_COG_10_N{lat:02d}_00_E{lon:03d}_00_DEM，
1 度 x 1 度，3600x3600 格元。

缓存：terrain/cache/*.tif，30 天 TTL；DEM 原始大文件不进仓库（.gitignore）。
方法（不自写等高线算法，用 GDAL + numpy/scipy 成熟算子）：
- 坡度/坡向：Horn 算子，经度方向按 cos(纬度) 修正格网间距
- 山脊候选：TPI（地形位置指数，11x11 窗口约 330 m）> 20 m，再骨架化成线
- 水系候选：D8 单流向流量累积，阈值 1000 格元（约 0.9 km^2 集水面积）
- 高程剖面：过中心南北/东西线

精度红线：30 米 DEM 只看大势（山脉走向、分水岭），看不了小区级结穴；
本模块所有输出一律标“疑似”，须人工复核（review.py）后才进报告。
"""
import json
import math
import time
from pathlib import Path

import numpy as np

try:
    import rasterio
    from rasterio.windows import from_bounds
except ImportError as exc:  # pragma: no cover
    raise ImportError("dem.py 需要 rasterio（见 requirements.txt）") from exc
from scipy import ndimage

HERE = Path(__file__).resolve().parent
CACHE_DIR = HERE / "cache"
S3_BASE = "https://copernicus-dem-30m.s3.amazonaws.com"
TILE_TTL_DAYS = 30
CELL_M_NOMINAL = 30.0
TPI_WINDOW = 11          # 约 330 m
TPI_THRESHOLD_M = 20.0
FLOW_THRESHOLD_CELLS = 1000
MIN_RIDGE_LINE_CELLS = 5  # 短于约 150 m 的骨架段视为噪声，不成线


def tile_name_for(lat: float, lon: float) -> str:
    """经纬度 -> 瓦片名（取所在 1 度格的西南角整数度）。"""
    la, lo = math.floor(lat), math.floor(lon)
    ns = f"N{la:02d}" if la >= 0 else f"S{-la:02d}"
    ew = f"E{lo:03d}" if lo >= 0 else f"W{-lo:03d}"
    return f"Copernicus_DSM_COG_10_{ns}_00_{ew}_00_DEM"


def tile_url(tile_name: str) -> str:
    return f"{S3_BASE}/{tile_name}/{tile_name}.tif"


def fetch_tile(lat: float, lon: float, cache_dir: Path | None = None,
               max_age_days: int = TILE_TTL_DAYS) -> Path:
    """拉取瓦片到本地缓存（公开桶，免账号）。缓存 30 天内直接复用，不重复下载。"""
    import requests
    d = Path(cache_dir) if cache_dir else CACHE_DIR
    d.mkdir(parents=True, exist_ok=True)
    name = tile_name_for(lat, lon)
    path = d / f"{name}.tif"
    if path.exists() and (time.time() - path.stat().st_mtime) < max_age_days * 86400:
        return path
    resp = requests.get(tile_url(name), timeout=120)
    resp.raise_for_status()
    path.write_bytes(resp.content)
    return path


def crop_area(tile_path: Path, lat_min: float, lat_max: float,
              lon_min: float, lon_max: float) -> tuple[np.ndarray, dict]:
    """裁剪样本区。返回 (高程数组 float64, 元数据)。无效值（< -1000）记为 NaN。"""
    with rasterio.open(tile_path) as ds:
        win = from_bounds(lon_min, lat_min, lon_max, lat_max, ds.transform)
        z = ds.read(1, window=win).astype(np.float64)
    z = np.where(z > -1000, z, np.nan)
    rows, cols = z.shape
    lat_res_m = 111320.0 / 3600.0
    lon_res_m = 111320.0 * math.cos(math.radians((lat_min + lat_max) / 2)) / 3600.0
    meta = {"rows": rows, "cols": cols, "cells": int(rows * cols),
            "width_km": round(cols * lon_res_m / 1000, 2),
            "height_km": round(rows * lat_res_m / 1000, 2),
            "lat_res_m": round(lat_res_m, 2), "lon_res_m": round(lon_res_m, 2),
            "nodata_cells": int(np.isnan(z).sum())}
    return z, meta


def elevation_stats(z: np.ndarray) -> dict:
    return {"elev_min_m": round(float(np.nanmin(z)), 1),
            "elev_max_m": round(float(np.nanmax(z)), 1),
            "elev_mean_m": round(float(np.nanmean(z)), 1),
            "elev_median_m": round(float(np.nanmedian(z)), 1),
            "elev_std_m": round(float(np.nanstd(z)), 1),
            "relief_m": round(float(np.nanmax(z) - np.nanmin(z)), 1)}


def slope_aspect(z: np.ndarray, lat_res_m: float, lon_res_m: float) -> tuple[dict, np.ndarray, np.ndarray]:
    """Horn 算子坡度/坡向。返回 (统计, slope_deg, aspect_deg)。"""
    dzdx = ndimage.sobel(z, axis=1) / (8.0 * lon_res_m)
    dzdy = ndimage.sobel(z, axis=0) / (8.0 * lat_res_m)
    slope = np.degrees(np.arctan(np.hypot(dzdx, dzdy)))
    aspect = (np.degrees(np.arctan2(dzdx, -dzdy)) + 360.0) % 360.0
    stats = {"mean_deg": round(float(np.nanmean(slope)), 2),
             "median_deg": round(float(np.nanmedian(slope)), 2),
             "p90_deg": round(float(np.nanpercentile(slope, 90)), 2),
             "max_deg": round(float(np.nanmax(slope)), 2),
             "pct_gt_15deg": round(float((slope > 15).mean() * 100), 1),
             "pct_gt_30deg": round(float((slope > 30).mean() * 100), 1),
             "pct_lt_5deg": round(float((slope < 5).mean() * 100), 1)}
    return stats, slope, aspect


def ridge_candidates(z: np.ndarray) -> tuple[np.ndarray, dict]:
    """TPI 山脊候选掩膜 + 统计（未骨架化的面状候选）。"""
    focal = ndimage.uniform_filter(z, size=TPI_WINDOW, mode="nearest")
    tpi = z - focal
    valid = ~np.isnan(z)
    ridge = (tpi > TPI_THRESHOLD_M) & valid
    lab, n = ndimage.label(ridge)
    sizes = sorted((int(s) for s in ndimage.sum_labels(
        ridge, lab, index=np.arange(1, n + 1))) if n else [], reverse=True)
    stats = {"method": f"TPI = z - {TPI_WINDOW}x{TPI_WINDOW} focal mean (~330 m), threshold > {TPI_THRESHOLD_M} m",
             "candidate_cells": int(ridge.sum()),
             "pct_of_area": round(float(ridge.mean() * 100), 2),
             "components": int(n), "largest_components_cells_top5": sizes[:5],
             "tpi_std_m": round(float(np.nanstd(tpi)), 2)}
    return ridge, stats


def _trace_component(pixels: set, shape: tuple[int, int]) -> list[list[tuple[int, int]]]:
    """把一个骨架连通分量的像素走成折线段（端点起走，分叉处断开，闭合环单独成段）。"""
    nbr8 = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]

    def neighbors(p):
        r, c = p
        return [(r + dr, c + dc) for dr, dc in nbr8
                if (r + dr, c + dc) in pixels]

    visited: set = set()
    segments: list[list[tuple[int, int]]] = []
    endpoints = [p for p in pixels if len(neighbors(p)) == 1]
    starts = endpoints + [p for p in pixels if len(neighbors(p)) > 2]
    for start in starts:
        for nb in neighbors(start):
            if (start, nb) in visited or (nb, start) in visited:
                continue
            seg = [start, nb]
            visited.add((start, nb))
            prev, cur = start, nb
            while True:
                nxts = [q for q in neighbors(cur) if q != prev and (cur, q) not in visited
                        and (q, cur) not in visited]
                if not nxts:
                    break
                nxt = nxts[0]
                visited.add((cur, nxt))
                seg.append(nxt)
                prev, cur = cur, nxt
                if len(neighbors(cur)) != 2:
                    break
            if len(seg) >= 2:
                segments.append(seg)
    # 闭合环（无端点、无分叉）：剩下的未走像素单独成环
    remaining = {p for p in pixels if not any(p in s for s in segments)}
    while remaining:
        start = remaining.pop()
        seg = [start]
        prev, cur = None, start
        while True:
            nxts = [q for q in neighbors(cur) if q != prev and q in remaining]
            if not nxts:
                break
            nxt = nxts[0]
            remaining.discard(nxt)
            seg.append(nxt)
            prev, cur = cur, nxt
            if nxt == start:
                break
        if len(seg) >= 2:
            segments.append(seg)
    return segments


def ridge_lines(z: np.ndarray, lat_min: float, lat_max: float,
                lon_min: float, lon_max: float) -> tuple[list[dict], dict]:
    """山脊候选 -> 骨架化 -> 折线（WGS-84 坐标）。短于约 150 m 的段舍去。

    返回 (lines, stats)。lines 每条 {"points_wgs84": [[lon, lat], ...],
    "length_km": float, "cells": int}。骨架化需 scikit-image；未安装时
    退化为返回空线 + 统计，并注明原因（不静默编造线）。
    """
    ridge, stats = ridge_candidates(z)
    try:
        from skimage.morphology import skeletonize
    except ImportError:
        stats["skeleton"] = "scikit-image 未安装，未骨架化，lines 为空"
        return [], stats
    skel = skeletonize(ridge)
    lab, n = ndimage.label(skel, structure=np.ones((3, 3)))
    rows, cols = z.shape
    lines: list[dict] = []
    for i in range(1, n + 1):
        ys, xs = np.where(lab == i)
        pixels = set(zip((int(y) for y in ys), (int(x) for x in xs)))
        for seg in _trace_component(pixels, (rows, cols)):
            if len(seg) < MIN_RIDGE_LINE_CELLS:
                continue
            pts = [[round(lon_min + (c + 0.5) * (lon_max - lon_min) / cols, 6),
                    round(lat_max - (r + 0.5) * (lat_max - lat_min) / rows, 6)]
                   for r, c in seg]
            lines.append({"points_wgs84": pts,
                          "length_km": round((len(seg) - 1) * CELL_M_NOMINAL / 1000, 2),
                          "cells": len(seg)})
    lines.sort(key=lambda l: l["cells"], reverse=True)
    stats["skeleton"] = {"skeleton_cells": int(skel.sum()),
                         "components": int(n),
                         "lines_kept": len(lines),
                         "total_length_km": round(sum(l["length_km"] for l in lines), 2),
                         "longest_line_km": lines[0]["length_km"] if lines else 0.0}
    return lines, stats


def flow_accumulation(z: np.ndarray, lat_res_m: float, lon_res_m: float) -> tuple[np.ndarray, dict]:
    """D8 单流向流量累积（3 轮简易洼地填充）。返回 (acc_array, stats)。"""
    filled = z.copy()
    for _ in range(3):
        neigh_min = ndimage.minimum_filter(filled, size=3, mode="nearest")
        filled = np.maximum(filled, neigh_min)
    acc = np.ones_like(filled)
    order = np.argsort(-filled, axis=None, kind="stable")
    flat_z, flat_acc = filled.ravel(), acc.ravel()
    rows, cols = filled.shape
    nbrs = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]
    dist = [math.hypot(dr * lat_res_m, dc * lon_res_m) for dr, dc in nbrs]
    for idx in order:
        r, c = divmod(int(idx), cols)
        if not np.isfinite(flat_z[idx]):
            continue
        best, best_drop = -1, 0.0
        for k, (dr, dc) in enumerate(nbrs):
            rr, cc = r + dr, c + dc
            if 0 <= rr < rows and 0 <= cc < cols:
                j = rr * cols + cc
                drop = (flat_z[idx] - flat_z[j]) / dist[k]
                if drop > best_drop:
                    best_drop, best = drop, j
        if best >= 0:
            flat_acc[best] += flat_acc[idx]
    acc = flat_acc.reshape(rows, cols)
    stream = (acc > FLOW_THRESHOLD_CELLS) & ~np.isnan(z)
    lab, n = ndimage.label(stream)
    sizes = sorted((int(s) for s in ndimage.sum_labels(
        stream, lab, index=np.arange(1, n + 1))) if n else [], reverse=True)
    stats = {"method": f"D8 single-flow, 3-pass depression fill, threshold acc > {FLOW_THRESHOLD_CELLS} cells",
             "stream_cells": int(stream.sum()),
             "pct_of_area": round(float(stream.mean() * 100), 2),
             "approx_length_km": round(float(stream.sum()) * CELL_M_NOMINAL / 1000, 2),
             "components": int(n), "largest_components_cells_top5": sizes[:5],
             "max_acc_cells": int(np.nanmax(acc)),
             "max_acc_km2": round(float(np.nanmax(acc)) * CELL_M_NOMINAL ** 2 / 1e6, 2)}
    return acc, stats


def elevation_profile(z: np.ndarray, lat_min: float, lat_max: float,
                      lon_min: float, lon_max: float) -> dict:
    """过中心南北/东西两条高程剖面（采样点每 1/20 边长一个）。"""
    rows, cols = z.shape
    cr, cc = rows // 2, cols // 2
    ns, ew = z[:, cc], z[cr, :]
    step_r, step_c = max(1, rows // 20), max(1, cols // 20)
    return {
        "ns_line": {"lon": round(lon_min + (cc + 0.5) * (lon_max - lon_min) / cols, 4),
                    "lat_from": lat_min, "lat_to": lat_max,
                    "min_m": round(float(np.nanmin(ns)), 1), "max_m": round(float(np.nanmax(ns)), 1),
                    "sample_every_10th_m": [round(float(v), 1) for v in ns[::step_r]]},
        "ew_line": {"lat": round(lat_max - (cr + 0.5) * (lat_max - lat_min) / rows, 4),
                    "lon_from": lon_min, "lon_to": lon_max,
                    "min_m": round(float(np.nanmin(ew)), 1), "max_m": round(float(np.nanmax(ew)), 1),
                    "sample_every_10th_m": [round(float(v), 1) for v in ew[::step_c]]}}


def analyze_area(tile_path: Path, lat_min: float, lat_max: float,
                 lon_min: float, lon_max: float) -> dict:
    """对一个矩形区做完整地形分析（裁剪 -> 统计 -> 坡度 -> 山脊线 -> 水系 -> 剖面）。"""
    t0 = time.perf_counter()
    z, meta = crop_area(tile_path, lat_min, lat_max, lon_min, lon_max)
    timings: dict[str, float] = {}
    t = time.perf_counter()
    slope_stats, _, _ = slope_aspect(z, meta["lat_res_m"], meta["lon_res_m"])
    timings["slope_aspect_s"] = round(time.perf_counter() - t, 3)
    t = time.perf_counter()
    lines, ridge_stats = ridge_lines(z, lat_min, lat_max, lon_min, lon_max)
    timings["ridge_s"] = round(time.perf_counter() - t, 3)
    t = time.perf_counter()
    _, flow_stats = flow_accumulation(z, meta["lat_res_m"], meta["lon_res_m"])
    timings["flow_s"] = round(time.perf_counter() - t, 3)
    return {"bbox_wgs84": {"lat_min": lat_min, "lat_max": lat_max,
                           "lon_min": lon_min, "lon_max": lon_max},
            "grid": meta, "elevation": elevation_stats(z),
            "slope": slope_stats, "ridge": ridge_stats,
            "ridge_lines": lines, "flow": flow_stats,
            "profiles": elevation_profile(z, lat_min, lat_max, lon_min, lon_max),
            "timings_s": {**timings, "total_s": round(time.perf_counter() - t0, 3)},
            "attribution": "DEM: Copernicus DEM GLO-30 (DLR/Airbus, ESA), via AWS open bucket",
            "status": "疑似（须人工复核，未复核不进正式报告）"}
