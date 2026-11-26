"""OpenTopoData 适配 mock 测试（不联网、不消耗真实额度）。

Fake 会话按 locations 参数生成固定高程（100 + 序号），断言：单点解析与
缓存、批量同序与部分缓存、5×5 网格形状与统计、HTTP 500 / 超时 / 异常
返回一律抛 ElevationError（不编造高程）、非法入参报错、免 key 可用。
真实接口调用未做。
"""
import pytest
import requests

from terrain.cache import TerrainCache
from terrain.elevation_client import ElevationError, OpenTopoDataClient


class FakeResp:
    def __init__(self, payload, status=200):
        self._payload = payload
        self.status_code = status

    def raise_for_status(self):
        if self.status_code >= 400:
            raise requests.HTTPError(f"HTTP {self.status_code}")

    def json(self):
        if self._payload == "__BADJSON__":
            raise ValueError("no json")
        return self._payload


def make_results(params, base=100):
    locs = params["locations"].split("|")
    results = []
    for i, s in enumerate(locs):
        lat_s, lng_s = s.split(",")
        results.append({"dataset": "srtm30m", "elevation": base + i,
                        "location": {"lat": float(lat_s), "lng": float(lng_s)}})
    return {"status": "OK", "results": results}


class FakeSession:
    def __init__(self, payload=None, handler=None, status=200, exc=None):
        self.payload = payload
        self.handler = handler
        self.status = status
        self.exc = exc
        self.calls = []

    def get(self, url, params=None, timeout=None):
        self.calls.append((url, params))
        if self.exc is not None:
            raise self.exc
        payload = self.handler(params) if self.handler else self.payload
        return FakeResp(payload, self.status)


@pytest.fixture()
def cache(tmp_path):
    return TerrainCache(tmp_path / "t.sqlite3")


def test_point_parse_cache_and_no_key(monkeypatch, cache):
    monkeypatch.delenv("AMAP_API_KEY", raising=False)
    monkeypatch.delenv("OPENTOPOGRAPHY_API_KEY", raising=False)
    sess = FakeSession(handler=lambda p: make_results(p, base=682))
    client = OpenTopoDataClient(cache=cache, session=sess)
    r1 = client.point_elevation(40.04, 116.21)
    assert r1["elevation_m"] == 682.0 and r1["dataset"] == "srtm30m"
    assert r1["source"] == "opentopodata" and r1["cached"] is False
    assert "api.opentopodata.org/v1/srtm30m" in sess.calls[0][0]
    assert sess.calls[0][1]["locations"] == "40.040000,116.210000"
    assert "API_Key" not in sess.calls[0][1] and "key" not in sess.calls[0][1]
    r2 = client.point_elevation(40.04, 116.21)
    assert r2["cached"] is True and len(sess.calls) == 1


def test_batch_order_and_partial_cache(cache):
    sess = FakeSession(handler=lambda p: make_results(p, base=100))
    client = OpenTopoDataClient(cache=cache, session=sess)
    r1 = client.batch_elevations([(40.04, 116.21), (40.05, 116.22)])
    assert [r["elevation_m"] for r in r1] == [100.0, 101.0]
    r2 = client.batch_elevations([(40.05, 116.22), (40.06, 116.23)])
    assert r2[0]["cached"] is True and r2[0]["elevation_m"] == 101.0
    assert r2[1]["cached"] is False
    assert len(sess.calls) == 2
    assert sess.calls[1][1]["locations"] == "40.060000,116.230000"


def test_grid_sample_5x5(cache):
    sess = FakeSession(handler=lambda p: make_results(p, base=100))
    client = OpenTopoDataClient(cache=cache, session=sess)
    g = client.grid_sample(40.04, 116.21)
    assert len(g["elevations"]) == 5 and all(len(row) == 5 for row in g["elevations"])
    assert g["center_elevation_m"] == 112.0
    assert g["min_m"] == 100.0 and g["max_m"] == 124.0 and g["range_m"] == 24.0
    assert g["mean_m"] == 112.0
    assert len(sess.calls) == 1
    locs = sess.calls[0][1]["locations"].split("|")
    assert len(locs) == 25 and locs[12] == "40.040000,116.210000"
    assert float(locs[0].split(",")[0]) > 40.04  # 首行在落点以北


def test_http_500_raises(cache):
    sess = FakeSession(payload={}, status=500)
    with pytest.raises(ElevationError):
        OpenTopoDataClient(cache=cache, session=sess).point_elevation(40.04, 116.21)


def test_timeout_raises(cache):
    sess = FakeSession(exc=requests.Timeout("slow"))
    with pytest.raises(ElevationError):
        OpenTopoDataClient(cache=cache, session=sess).point_elevation(40.04, 116.21)


def test_bad_status_raises(cache):
    sess = FakeSession(payload={"status": "ERROR", "results": []})
    with pytest.raises(ElevationError):
        OpenTopoDataClient(cache=cache, session=sess).point_elevation(40.04, 116.21)


def test_missing_elevation_raises(cache):
    def handler(params):
        data = make_results(params)
        data["results"][0]["elevation"] = None
        return data
    sess = FakeSession(handler=handler)
    with pytest.raises(ElevationError):
        OpenTopoDataClient(cache=cache, session=sess).point_elevation(40.04, 116.21)


def test_bad_args(cache):
    client = OpenTopoDataClient(cache=cache, session=FakeSession(handler=make_results))
    with pytest.raises(ValueError):
        client.point_elevation(100.0, 116.21)
    with pytest.raises(ValueError):
        client.batch_elevations([])
    with pytest.raises(ValueError):
        client.grid_sample(40.04, 116.21, size=0)
    with pytest.raises(ValueError):
        client.grid_sample(40.04, 116.21, size=4)  # 偶数边长无中心点
    with pytest.raises(ValueError):
        client.grid_sample(40.04, 116.21, spacing_m=float("nan"))
