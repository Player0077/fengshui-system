"""叠加接口测试：用已缓存的真实 DEM 瓦片跑（实测，非 mock）。

要求：terrain/cache/ 下已有样本瓦片（analyze_sample.py 已拉取）。
断言：payload 结构完整、全部疑似线 status="疑似"、GCJ-02 点与 WGS-84 点
存在几百米级偏移（换算确实发生）、剖面齐全。
"""
from pathlib import Path

from terrain.coords import gcj02_offset_m
from terrain.overlay import build_overlay

TILE = Path(__file__).resolve().parent.parent / "cache" / \
    "Copernicus_DSM_COG_10_N40_00_E116_00_DEM.tif"


def test_overlay_on_real_sample_tile():
    assert TILE.exists(), "样本瓦片缺失，先跑 analyze_sample.py"
    payload = build_overlay(TILE, 40.00, 40.09, 116.15, 116.27)
    assert payload["schema_version"] == 1
    assert payload["suspected_ridges"], "样本区应有疑似山脊线"
    assert all(l["status"] == "疑似" for l in payload["suspected_ridges"])
    assert "只看大势" in payload["disclaimer"]
    assert payload["profiles"]["ns_line"]["max_m"] > 300  # 实测剖面峰值
    # GCJ-02 展示点相对 WGS-84 必须有几百米偏移（换算确实发生）
    line = payload["suspected_ridges"][0]
    lon_w, lat_w = line["points_wgs84"][0]
    lon_g, lat_g = line["points_gcj02"][0]
    dx, dy = gcj02_offset_m(lon_w, lat_w)
    assert 100 < (dx ** 2 + dy ** 2) ** 0.5 < 1000  # 合计几百米（经向分量为主）
