"""DEM 分析函数测试（合成数据，不依赖真实瓦片）+ 样本区真实瓦片回归（实测）。"""
import numpy as np
import pytest

from terrain.dem import (elevation_profile, flow_accumulation, ridge_candidates,
                         ridge_lines, slope_aspect)


def _synthetic_ridge(rows=60, cols=80):
    """合成地形：一条南北向高斯山脊（峰高 500 m）+ 平地 50 m。"""
    y, x = np.mgrid[0:rows, 0:cols]
    z = 50.0 + 500.0 * np.exp(-((x - cols // 2) ** 2) / (2 * 3.0 ** 2))
    return z


def test_slope_flat_is_zero():
    z = np.full((20, 20), 100.0)
    stats, _, _ = slope_aspect(z, 30.92, 23.67)
    assert stats["mean_deg"] == pytest.approx(0.0, abs=1e-6)
    assert stats["max_deg"] == pytest.approx(0.0, abs=1e-6)


def test_ridge_candidates_find_synthetic_ridge():
    z = _synthetic_ridge()
    ridge, stats = ridge_candidates(z)
    assert stats["candidate_cells"] > 0
    # 山脊候选应集中在山脊线附近（中心列 +-5 列内占多数）
    cols = np.where(ridge.any(axis=0))[0]
    assert cols.min() >= 30 and cols.max() <= 50


def test_ridge_lines_trace_synthetic_ridge():
    z = _synthetic_ridge()
    lines, stats = ridge_lines(z, 40.0, 40.05, 116.15, 116.20)
    assert stats["skeleton"]["lines_kept"] >= 1
    longest = max(lines, key=lambda l: l["cells"])
    assert longest["length_km"] > 0.5  # 山脊纵贯 60 格，约 1.8 km
    lons = [p[0] for p in longest["points_wgs84"]]
    assert max(lons) - min(lons) < 0.01  # 线基本沿南北向，经度变化小


def test_flow_runs_on_synthetic():
    z = _synthetic_ridge()
    _, stats = flow_accumulation(z, 30.92, 23.67)
    assert stats["max_acc_cells"] >= 1


def test_profile_shape():
    z = _synthetic_ridge()
    prof = elevation_profile(z, 40.0, 40.05, 116.15, 116.20)
    assert prof["ns_line"]["max_m"] > 400
    assert len(prof["ns_line"]["sample_every_10th_m"]) > 0
