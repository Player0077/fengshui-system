"""高程多源降级链 mock 测试（不联网、不消耗真实额度）。

Fake 会话按 locations 参数生成固定高程（100 + 序号），断言：单点解析与
缓存、批量同序与部分缓存、5×5 网格形状与统计、主源成功 / 主源失败切
备源（整批重取不混源、来源标注、备源分片串行）/ 两源全失败抛
ElevationError（不编造高程）、重试 1 次与间隔 ≥1s、429 不重试同源、
非法入参报错、免 key 可用。真实接口调用未做。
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
    """handler(params) 通用；url_handler(url, params) 可按源分流，
    返回 (payload, status) 或抛异常。"""

    def __init__(self, payload=None, handler=None, status=200, exc=None,
                 url_handler=None):
        self.payload = payload
        self.handler = handler
        self.status = status
        self.exc = exc
        self.url_handler = url_handler
        self.calls = []

    def get(self, url, params=None, timeout=None):
        self.calls.append((url, params))
        if self.exc is not None:
            raise self.exc
        if self.url_handler is not None:
            payload, status = self.url_handler(url, params)
            return FakeResp(payload, status)
        payload = self.handler(params) if self.handler else self.payload
        return FakeResp(payload, self.status)


class FakeClock:
    """假时钟：sleep 记录时长并推进 monotonic，断言间隔逻辑不真等。"""

    def __init__(self):
        self.t = 1000.0
        self.sleeps = []

    def monotonic(self):
        return self.t

    def sleep(self, seconds):
        self.sleeps.append(seconds)
        self.t += seconds


def make_client(cache, sess, clock=None):
    clock = clock or FakeClock()
    return OpenTopoDataClient(cache=cache, session=sess,
                              sleep=clock.sleep, monotonic=clock.monotonic)


@pytest.fixture()
def cache(tmp_path):
    return TerrainCache(tmp_path / "t.sqlite3")


def test_point_parse_cache_and_no_key(monkeypatch, cache):
    monkeypatch.delenv("AMAP_API_KEY", raising=False)
    monkeypatch.delenv("OPENTOPOGRAPHY_API_KEY", raising=False)
    sess = FakeSession(handler=lambda p: make_results(p, base=682))
    client = make_client(cache, sess)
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
    client = make_client(cache, sess)
    r1 = client.batch_elevations([(40.04, 116.21), (40.05, 116.22)])
    assert [r["elevation_m"] for r in r1] == [100.0, 101.0]
    r2 = client.batch_elevations([(40.05, 116.22), (40.06, 116.23)])
    assert r2[0]["cached"] is True and r2[0]["elevation_m"] == 101.0
    assert r2[1]["cached"] is False
    assert len(sess.calls) == 2
    assert sess.calls[1][1]["locations"] == "40.060000,116.230000"


def test_grid_sample_5x5(cache):
    sess = FakeSession(handler=lambda p: make_results(p, base=100))
    client = make_client(cache, sess)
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
        make_client(cache, sess).point_elevation(40.04, 116.21)


def test_timeout_raises(cache):
    sess = FakeSession(exc=requests.Timeout("slow"))
    with pytest.raises(ElevationError):
        make_client(cache, sess).point_elevation(40.04, 116.21)


def test_bad_status_raises(cache):
    sess = FakeSession(payload={"status": "ERROR", "results": []})
    with pytest.raises(ElevationError):
        make_client(cache, sess).point_elevation(40.04, 116.21)


def test_missing_elevation_raises(cache):
    def handler(params):
        data = make_results(params)
        data["results"][0]["elevation"] = None
        return data
    sess = FakeSession(handler=handler)
    with pytest.raises(ElevationError):
        make_client(cache, sess).point_elevation(40.04, 116.21)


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


# ---------- 多源降级链：主源 OpenTopoData → 备源 Open-Elevation ----------

def open_elevation_results(params, base=500):
    locs = params["locations"].split("|")
    results = []
    for i, s in enumerate(locs):
        lat_s, lng_s = s.split(",")
        results.append({"latitude": float(lat_s), "longitude": float(lng_s),
                        "elevation": base + i})
    return {"results": results}


def test_primary_success_never_touches_backup(cache):
    def url_handler(url, params):
        assert "opentopodata" in url, f"主源成功不应请求备源：{url}"
        return make_results(params, base=100), 200
    sess = FakeSession(url_handler=url_handler)
    r = make_client(cache, sess).point_elevation(40.04, 116.21)
    assert r["source"] == "opentopodata" and r["elevation_m"] == 100.0
    assert len(sess.calls) == 1


def test_primary_500_falls_back_to_open_elevation(cache):
    clock = FakeClock()
    def url_handler(url, params):
        if "opentopodata" in url:
            return {}, 500
        assert "api.open-elevation.com/api/v1/lookup" in url
        return open_elevation_results(params, base=500), 200
    sess = FakeSession(url_handler=url_handler)
    r = make_client(cache, sess, clock).point_elevation(40.04, 116.21)
    assert r["source"] == "open-elevation" and r["dataset"] == "open-elevation"
    assert r["elevation_m"] == 500.0 and r["cached"] is False
    # 主源初始 + 重试 1 次，随后备源 1 次
    urls = [u for u, _ in sess.calls]
    assert sum("opentopodata" in u for u in urls) == 2
    assert sum("open-elevation" in u for u in urls) == 1
    # 重试间隔 ≥1s（假时钟记录）
    assert clock.sleeps and all(s >= 1.0 for s in clock.sleeps)
    # 备源结果进缓存（来源标注保留），二次调用不发请求
    r2 = make_client(cache, sess, clock).point_elevation(40.04, 116.21)
    assert r2["cached"] is True and r2["source"] == "open-elevation"
    assert len(sess.calls) == 3


def test_primary_timeout_falls_back(cache):
    def url_handler(url, params):
        if "opentopodata" in url:
            raise requests.Timeout("slow")
        return open_elevation_results(params, base=700), 200
    sess = FakeSession(url_handler=url_handler)
    r = make_client(cache, sess).point_elevation(40.04, 116.21)
    assert r["source"] == "open-elevation" and r["elevation_m"] == 700.0


def test_primary_bad_payload_falls_back(cache):
    def url_handler(url, params):
        if "opentopodata" in url:
            return {"status": "ERROR", "results": []}, 200
        return open_elevation_results(params, base=300), 200
    sess = FakeSession(url_handler=url_handler)
    r = make_client(cache, sess).point_elevation(40.04, 116.21)
    assert r["source"] == "open-elevation" and r["elevation_m"] == 300.0


def test_429_no_retry_same_source(cache):
    clock = FakeClock()
    def url_handler(url, params):
        if "opentopodata" in url:
            return {}, 429
        return open_elevation_results(params, base=500), 200
    sess = FakeSession(url_handler=url_handler)
    r = make_client(cache, sess, clock).point_elevation(40.04, 116.21)
    assert r["source"] == "open-elevation"
    urls = [u for u, _ in sess.calls]
    assert sum("opentopodata" in u for u in urls) == 1  # 限速不重试同源


def test_both_sources_fail_raises_with_both_reasons(cache):
    clock = FakeClock()
    sess = FakeSession(payload={}, status=500)
    with pytest.raises(ElevationError) as ei:
        make_client(cache, sess, clock).point_elevation(40.04, 116.21)
    msg = str(ei.value)
    assert "高程接口暂不可用" in msg
    assert "OpenTopoData" in msg and "Open-Elevation" in msg
    # 每源初始 + 重试 1 次 = 4 次请求，重试间隔均 ≥1s
    assert len(sess.calls) == 4
    assert clock.sleeps and all(s >= 1.0 for s in clock.sleeps)


def test_backup_chunks_81_points_serially(cache):
    """81 点：主源一次 ≤100；主源失败后备源 ≤30/片串行分 3 片、片间隔 ≥1s，
    整批只用备源数据（不混源），顺序与入参一致。"""
    clock = FakeClock()
    offset = {"n": 0}
    def url_handler(url, params):
        if "opentopodata" in url:
            return {}, 503
        data = open_elevation_results(params, base=100 + offset["n"])
        offset["n"] += len(params["locations"].split("|"))
        return data, 200
    sess = FakeSession(url_handler=url_handler)
    pts = [(40.0 + i * 0.001, 116.0 + i * 0.001) for i in range(81)]
    results = make_client(cache, sess, clock).batch_elevations(pts)
    assert [r["elevation_m"] for r in results] == [100.0 + i for i in range(81)]
    assert all(r["source"] == "open-elevation" for r in results)
    backup_calls = [(u, p) for u, p in sess.calls if "open-elevation" in u]
    assert [len(p["locations"].split("|")) for _, p in backup_calls] == [30, 30, 21]
    primary_calls = [(u, p) for u, p in sess.calls if "opentopodata" in u]
    assert all(len(p["locations"].split("|")) == 81 for _, p in primary_calls)
    assert clock.sleeps and all(s >= 1.0 for s in clock.sleeps)


def test_grid_sample_reports_source(cache):
    def url_handler(url, params):
        if "opentopodata" in url:
            return {}, 500
        return open_elevation_results(params, base=100), 200
    sess = FakeSession(url_handler=url_handler)
    g = make_client(cache, sess).grid_sample(40.04, 116.21)
    assert g["sources"] == ["open-elevation"]
    assert g["center_elevation_m"] == 112.0
