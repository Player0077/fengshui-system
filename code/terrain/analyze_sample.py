#!/usr/bin/env python3
"""DEM 样本区实测脚本（Copernicus DEM GLO-30，30 米）——实测记录脚本。

样本区：北纬 40.00-40.09，东经 116.15-116.27（北京西山北段山地，
约 10.0 km x 10.2 km），落在单张 1 度瓦片 N40/E116 内。
选择理由：① 山地起伏大，山脊/分水岭特征明显，能检验“看大势”；
② 在国内，GCJ-02/WGS-84 叠加偏差问题真实存在；③ 单瓦片，
下载与复现成本最低；④ 不涉及具体山名/穴位，不编地形事实。

分析逻辑在 dem.py（analyze_area）；本脚本只定样本区、跑分析、
补坡向分布、写 analysis/sample_analysis.json。两次运行结果须一致。
用法：.venv/bin/python analyze_sample.py
"""
import json
import time
from pathlib import Path

import numpy as np

from dem import (analyze_area, crop_area, fetch_tile, slope_aspect,
                 tile_name_for)

HERE = Path(__file__).resolve().parent
OUT = HERE / "analysis" / "sample_analysis.json"

LAT_MIN, LAT_MAX = 40.00, 40.09
LON_MIN, LON_MAX = 116.15, 116.27


def main() -> dict:
    tile = fetch_tile((LAT_MIN + LAT_MAX) / 2, (LON_MIN + LON_MAX) / 2)
    t0 = time.perf_counter()
    result = analyze_area(tile, LAT_MIN, LAT_MAX, LON_MIN, LON_MAX)
    # 坡向分布（analyze_area 只返回坡度统计，坡向分布在此补算）
    z, meta = crop_area(tile, LAT_MIN, LAT_MAX, LON_MIN, LON_MAX)
    _, _, aspect = slope_aspect(z, meta["lat_res_m"], meta["lon_res_m"])
    hist, _ = np.histogram(aspect[~np.isnan(aspect)], bins=np.arange(0, 361, 45))
    dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]
    result["aspect_pct"] = {d: round(float(h / hist.sum() * 100), 1)
                            for d, h in zip(dirs, hist)}
    result["sample_area"] = {
        "lat_min": LAT_MIN, "lat_max": LAT_MAX, "lon_min": LON_MIN, "lon_max": LON_MAX,
        "crs": "WGS-84 (EPSG:4326)", "tile": tile_name_for(40.045, 116.21),
        "tile_size_mb": 45, "cell_m_nominal": 30,
        "cell_lat_m": meta["lat_res_m"], "cell_lon_m_at_40N": meta["lon_res_m"]}
    result["timings_s"]["wall_total_s"] = round(time.perf_counter() - t0, 3)
    result["note"] = ("全部数字为本次实测输出；山名/水名/结穴一律不写，"
                      "山脊与水系候选均为算法输出，须人工复核后才可用。")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return result


if __name__ == "__main__":
    main()
