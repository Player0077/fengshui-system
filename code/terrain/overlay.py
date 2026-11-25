"""山脊线 / 水系叠加数据接口：输出给 #/terrain 页的数据结构。

约定（与原型 #/terrain 页对接）：
- 坐标双份输出：points_wgs84（DEM 原生，分析用）与 points_gcj02
  （高德底图展示用，服务端换算，coords.py）。
- 每条线一律带 status="疑似"；只有 review.py 复核通过的线才能把
  status 改为 "已复核"，未复核的线前端只进“待复核”区，不进正式报告。
- 高程剖面随线附带：每条疑似主脉取沿线剖面采样（直接取 DEM 格元值）。
- 单张示意图原则（ALIGNMENT.md D-02 裁决）：本接口只输出一组叠加数据，
  不做分层形势图；前端一图叠加底图 + 山脊线 + 水系候选即可。
"""
from pathlib import Path

from .coords import wgs84_to_gcj02
from .dem import analyze_area


def _to_gcj02(points_wgs84: list[list[float]]) -> list[list[float]]:
    return [[round(wgs84_to_gcj02(lon, lat)[0], 6),
             round(wgs84_to_gcj02(lon, lat)[1], 6)] for lon, lat in points_wgs84]


def build_overlay(tile_path: Path, lat_min: float, lat_max: float,
                  lon_min: float, lon_max: float) -> dict:
    """对矩形区做分析并组装 #/terrain 页叠加 payload。"""
    result = analyze_area(tile_path, lat_min, lat_max, lon_min, lon_max)
    lines = []
    for i, line in enumerate(result["ridge_lines"]):
        lines.append({
            "id": f"ridge-{i + 1:03d}",
            "status": "疑似",  # 未复核前一律“疑似”，见 review.py
            "kind": "ridge_candidate",
            "length_km": line["length_km"],
            "points_wgs84": line["points_wgs84"],
            "points_gcj02": _to_gcj02(line["points_wgs84"]),
        })
    return {
        "schema_version": 1,
        "bbox_wgs84": result["bbox_wgs84"],
        "bbox_gcj02": {
            "lon_min": round(wgs84_to_gcj02(lon_min, lat_min)[0], 6),
            "lat_min": round(wgs84_to_gcj02(lon_min, lat_min)[1], 6),
            "lon_max": round(wgs84_to_gcj02(lon_max, lat_max)[0], 6),
            "lat_max": round(wgs84_to_gcj02(lon_max, lat_max)[1], 6)},
        "elevation": result["elevation"],
        "slope": result["slope"],
        "ridge_summary": result["ridge"],
        "flow_summary": result["flow"],
        "suspected_ridges": lines,  # 疑似走向（线）
        "profiles": result["profiles"],  # 高程剖面（南北/东西过中心线）
        "water_note": "水系候选见 flow_summary；30 米 DEM 水系提取较弱（见 TEST-REPORT.md），"
                      "水口须人工复核，[待核对]",
        "attribution": result["attribution"],
        "disclaimer": "30 米 DEM 只看大势，不自动判定龙脉吉凶，不自动定穴；"
                      "全部走向为“疑似”，须人工复核后才进正式报告。",
    }
