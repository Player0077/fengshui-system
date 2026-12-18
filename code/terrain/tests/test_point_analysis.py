"""点位地形分析测试（不真实联网：合成网格注入 + mock 客户端）。

真实采样 fixture 来源：CEO 实测值（2026-12-18）——
(40.04, 116.21) -> 53 米，(40.05, 116.22) -> 49 米（OpenTopoData srtm30m）。
fixture 小网格只把这两个实测值放在中心与东北格，其余格为占位填充
（等于中心值），不是实测数据，断言也只针对实测值所在格与由其推出的量。
"""
import json
import math

import pytest

from terrain.cache import TerrainCache
from terrain.elevation_client import ElevationError, OpenTopoDataClient
from terrain.point_analysis import analyze_point, direction_name

LAT, LNG = 40.04, 116.21


def peak_grid():
    """5×5：中心 110，东北角 200（最高），西南角 50（最低），其余 100。"""
    g = [[100.0] * 5 for _ in range(5)]
    g[2][2] = 110.0
    g[0][4] = 200.0
    g[4][0] = 50.0
    return g


def test_direction_name_sectors():
    assert direction_name(0) == "北" and direction_name(22.4) == "北"
    assert direction_name(22.5) == "东北" and direction_name(90) == "东"
    assert direction_name(180) == "南" and direction_name(270) == "西"
    assert direction_name(359) == "北"


def test_peak_stats_highest_lowest():
    r = analyze_point(LAT, LNG, radius_km=1, grid=peak_grid())
    assert r["source"] == "injected-grid" and r["spacing_m"] == 500.0
    assert r["center_elevation"] == 110.0
    assert r["max"] == 200.0 and r["min"] == 50.0 and r["relief"] == 150.0
    assert r["mean"] == pytest.approx((22 * 100 + 110 + 200 + 50) / 25)
    assert r["highest"]["azimuth_deg"] == 45.0
    assert r["highest"]["direction"] == "东北"
    assert r["highest"]["elevation"] == 200.0
    # 角点偏移 (1000, 1000) 米，haversine 距离约 1414 米
    assert r["highest"]["distance_m"] == pytest.approx(1414, abs=5)
    assert r["lowest"]["azimuth_deg"] == 225.0
    assert r["lowest"]["direction"] == "西南"
    json.dumps(r, ensure_ascii=False)  # JSON 可序列化


def test_octants_means_and_relation():
    r = analyze_point(LAT, LNG, radius_km=1, grid=peak_grid())
    octs = r["octants"]
    assert sum(o["count"] for o in octs.values()) == 24  # 非中心格全部分入
    # 5×5：正方位扇区 2 格，斜方位扇区 4 格
    assert octs["N"]["count"] == 2 and octs["NE"]["count"] == 4
    assert octs["NE"]["mean_elevation"] == 125.0  # (100+200+100+100)/4
    assert octs["NE"]["delta_vs_center"] == 15.0
    assert octs["NE"]["relation"] == "高于中心"
    assert octs["SW"]["mean_elevation"] == 87.5  # (100+50+100+100)/4
    assert octs["SW"]["relation"] == "低于中心"
    assert octs["N"]["mean_elevation"] == 100.0
    assert octs["N"]["delta_vs_center"] == -10.0


def test_four_symbols_default_and_rotated():
    r = analyze_point(LAT, LNG, radius_km=1, grid=peak_grid())
    fs = r["four_symbols"]  # 默认坐北向南
    assert (fs["xuanwu"]["name"], fs["xuanwu"]["direction"]) == ("玄武", "北")
    assert (fs["zhuque"]["name"], fs["zhuque"]["direction"]) == ("朱雀", "南")
    assert (fs["qinglong"]["name"], fs["qinglong"]["direction"]) == ("青龙", "东")
    assert (fs["baihu"]["name"], fs["baihu"]["direction"]) == ("白虎", "西")
    assert fs["xuanwu"]["mean_elevation"] == r["octants"]["N"]["mean_elevation"]
    # 坐东向西（坐向 90）：玄武在东、朱雀在西、青龙在南（左）、白虎在北（右）
    r2 = analyze_point(LAT, LNG, radius_km=1, grid=peak_grid(),
                       sitting_azimuth_deg=90)
    fs2 = r2["four_symbols"]
    assert fs2["xuanwu"]["direction"] == "东" and fs2["zhuque"]["direction"] == "西"
    assert fs2["qinglong"]["direction"] == "南" and fs2["baihu"]["direction"] == "北"


def test_slope_aspect_center_difference():
    # 向东升高的平面：每格 +10 米，间距 500 米 -> 梯度 0.02，下坡朝西
    east_up = [[100.0 + (c - 2) * 10 for c in range(5)] for _ in range(5)]
    r = analyze_point(LAT, LNG, radius_km=1, grid=east_up)
    assert r["slope_deg"] == pytest.approx(math.degrees(math.atan(0.02)), abs=0.001)
    assert r["aspect_deg"] == 270.0
    # 向北升高的平面 -> 下坡朝南
    north_up = [[100.0 + (2 - row) * 10 for _ in range(5)] for row in range(5)]
    r = analyze_point(LAT, LNG, radius_km=1, grid=north_up)
    assert r["aspect_deg"] == 180.0
    assert r["highest"]["direction"] == "西北"  # 最高行并列，取行优先第一个


def test_flat_grid():
    r = analyze_point(LAT, LNG, radius_km=3, grid=[[80.0] * 9 for _ in range(9)])
    assert r["relief"] == 0.0 and r["slope_deg"] == 0.0
    assert r["aspect_deg"] is None and r["ridge_azimuth_deg"] is None
    assert r["highest"]["direction"] == "西北"  # 全并列取行优先第一个
    assert all(o["relation"] == "与中心接近" for o in r["octants"].values())


def test_ridge_azimuth_diagonal_and_cardinal():
    # 东北—西南对角脊（r+c=8 为脊线）-> 主轴约 45°
    diag = [[100.0 + max(0.0, 40 - 10 * abs(row + c - 8))
             for c in range(9)] for row in range(9)]
    r = analyze_point(LAT, LNG, radius_km=3, grid=diag)
    assert r["ridge_azimuth_deg"] == pytest.approx(45.0, abs=2.0)
    # 东西向脊（中间行最高）-> 主轴约 90°
    ew = [[100.0 + max(0.0, 40 - 10 * abs(row - 4))
           for _ in range(9)] for row in range(9)]
    r = analyze_point(LAT, LNG, radius_km=3, grid=ew)
    assert r["ridge_azimuth_deg"] == pytest.approx(90.0, abs=2.0)
    # 南北向脊（中间列最高）-> 主轴约 0°（归一 [0,180)）
    ns = [[100.0 + max(0.0, 40 - 10 * abs(c - 4))
           for c in range(9)] for _ in range(9)]
    r = analyze_point(LAT, LNG, radius_km=3, grid=ns)
    assert min(r["ridge_azimuth_deg"], 180 - r["ridge_azimuth_deg"]) < 2.0


class FakeClient:
    """mock 批量客户端：记录每次请求的点数，返回 100+全局序号。"""

    def __init__(self, exc=None, short=False):
        self.calls = []
        self.exc = exc
        self.short = short
        self._n = 0

    def batch_elevations(self, points):
        self.calls.append(list(points))
        if self.exc is not None:
            raise self.exc
        out = []
        for lat, lon in points:
            out.append({"lat": lat, "lon": lon, "elevation_m": 100.0 + self._n})
            self._n += 1
        return out[:-1] if self.short else out


def test_mock_client_single_batch_9x9():
    client = FakeClient()
    sleeps = []
    r = analyze_point(LAT, LNG, radius_km=3, client=client,
                      sleep_fn=sleeps.append)
    assert r["source"] == "opentopodata-srtm30m"
    assert r["spacing_m"] == 750.0  # 2*3000/(9-1)
    assert len(client.calls) == 1 and len(client.calls[0]) == 81  # 一次批量 ≤100
    assert client.calls[0][40] == (LAT, LNG)  # 中心点即落点
    assert sleeps == []  # 单次请求无需间隔
    assert r["center_elevation"] == 140.0 and r["max"] == 180.0
    assert r["highest"]["direction"] == "东南"  # 序号最大在末行末列
    assert r["lowest"]["direction"] == "西北"


def test_mock_client_chunking_and_interval():
    client = FakeClient()
    sleeps = []
    analyze_point(LAT, LNG, radius_km=5, grid_size=11, client=client,
                  sleep_fn=sleeps.append)
    assert [len(c) for c in client.calls] == [100, 21]  # 单次 ≤100 点
    assert sleeps == [1.0]  # 相邻请求间隔 ≥1 秒


def test_client_failure_raises_no_fabrication():
    with pytest.raises(ElevationError):
        analyze_point(LAT, LNG, client=FakeClient(exc=ElevationError("接口不可用")))
    with pytest.raises(ElevationError):
        analyze_point(LAT, LNG, client=FakeClient(short=True))


def test_bad_args():
    with pytest.raises(ValueError):
        analyze_point(LAT, LNG, radius_km=2, grid=peak_grid())  # 只取 1/3/5
    with pytest.raises(ValueError):
        analyze_point(100.0, LNG, grid=peak_grid())
    with pytest.raises(ValueError):
        analyze_point(LAT, LNG, grid=peak_grid(), client=FakeClient())  # 二选一
    with pytest.raises(ValueError):
        analyze_point(LAT, LNG, grid=[[1.0] * 4 for _ in range(4)])  # 偶数边长
    bad = peak_grid()
    bad[0][0] = float("nan")
    with pytest.raises(ValueError):
        analyze_point(LAT, LNG, grid=bad)
    with pytest.raises(ValueError):
        analyze_point(LAT, LNG, grid_size=8, client=FakeClient())


# --- 真实采样 fixture（CEO 实测 2026-12-18，见文件头说明） ---

def test_real_fixture_injected_grid():
    # 中心 53 米 = (40.04,116.21) 实测；东北格 49 米 = (40.05,116.22) 实测
    # （该点在落点东北约 1.4 公里）；其余格为占位填充（=中心值），非实测。
    grid = [[53.0, 53.0, 49.0],
            [53.0, 53.0, 53.0],
            [53.0, 53.0, 53.0]]
    r = analyze_point(40.04, 116.21, radius_km=1, grid=grid, spacing_m=1000.0)
    assert r["center_elevation"] == 53.0
    assert r["lowest"]["elevation"] == 49.0
    assert r["lowest"]["direction"] == "东北"
    assert r["lowest"]["azimuth_deg"] == 45.0
    assert r["relief"] == 4.0
    assert r["octants"]["NE"]["mean_elevation"] == 49.0
    assert r["octants"]["NE"]["relation"] == "低于中心"


class FakeSession:
    """给真实 OpenTopoDataClient 用的 mock 会话（不联网）。"""

    def __init__(self, elevations):
        self.elevations = elevations
        self.calls = []

    def get(self, url, params=None, timeout=None):
        self.calls.append((url, params))
        locs = params["locations"].split("|")
        assert len(locs) == len(self.elevations)
        payload = {"status": "OK", "results": [
            {"dataset": "srtm30m", "elevation": e,
             "location": {"lat": float(s.split(",")[0]),
                          "lng": float(s.split(",")[1])}}
            for s, e in zip(locs, self.elevations)]}

        class Resp:
            status_code = 200

            def raise_for_status(self):
                pass

            def json(self):
                return payload
        return Resp()


def test_real_fixture_via_opentopodata_client_mock(tmp_path):
    # 同一 fixture 经现有 OpenTopoDataClient（mock 会话）走批量路径：
    # 3×3 一次请求，中心 53、东北 49（实测值），其余占位 53。
    elevations = [53, 53, 49, 53, 53, 53, 53, 53, 53]
    sess = FakeSession(elevations)
    client = OpenTopoDataClient(cache=TerrainCache(tmp_path / "t.sqlite3"),
                                session=sess)
    r = analyze_point(40.04, 116.21, radius_km=1, grid_size=3, client=client)
    assert len(sess.calls) == 1
    assert "api.opentopodata.org/v1/srtm30m" in sess.calls[0][0]
    assert len(sess.calls[0][1]["locations"].split("|")) == 9
    assert r["center_elevation"] == 53.0 and r["lowest"]["elevation"] == 49.0
    assert r["source"] == "opentopodata-srtm30m"
