"""高德 / OpenTopography 客户端 mock 测试（不消耗真实免费额度，不联网）。

Fake 会话返回固定 JSON；断言：解析、GCJ-02->WGS-84 换算、缓存命中
不再发请求、未配 Key 报错、非法入参报错。真实接口调用未做（无真实 Key）。
"""
import json

import pytest
import requests

from terrain.amap_client import AmapClient, AmapError
from terrain.cache import TerrainCache
from terrain.config import MissingKeyError
from terrain.elevation_client import ElevationClient, ElevationError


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


class FakeSession:
    def __init__(self, payload, status=200, exc=None):
        self.payload = payload
        self.status = status
        self.exc = exc
        self.calls = []

    def get(self, url, params=None, timeout=None):
        self.calls.append((url, params))
        if self.exc is not None:
            raise self.exc
        return FakeResp(self.payload, self.status)


@pytest.fixture()
def cache(tmp_path):
    return TerrainCache(tmp_path / "t.sqlite3")


def test_amap_geocode_mock_and_cache(monkeypatch, cache):
    monkeypatch.setenv("AMAP_API_KEY", "FAKE-KEY-FOR-TEST-ONLY")
    payload = {"status": "1", "info": "OK",
               "geocodes": [{"location": "116.410000,39.900000", "level": "兴趣点"}]}
    sess = FakeSession(payload)
    client = AmapClient(cache=cache, session=sess)
    r1 = client.geocode("测试地址甲")
    assert r1["cached"] is False
    assert r1["lon_gcj02"] == 116.41 and r1["lat_gcj02"] == 39.90
    # 返回的是 WGS-84，必须与 GCJ-02 不同（差几百米）
    assert abs(r1["lon_wgs84"] - 116.41) > 0.001
    assert sess.calls and "restapi.amap.com" in sess.calls[0][0]
    r2 = client.geocode("测试地址甲")  # 缓存命中：不再发请求
    assert r2["cached"] is True and len(sess.calls) == 1
    assert client.quota_status()["month_calls"] == 1  # 只计真实调用


def test_amap_geocode_no_result_mock(monkeypatch, cache):
    monkeypatch.setenv("AMAP_API_KEY", "FAKE-KEY-FOR-TEST-ONLY")
    sess = FakeSession({"status": "1", "info": "OK", "geocodes": []})
    with pytest.raises(AmapError):
        AmapClient(cache=cache, session=sess).geocode("不存在的地址XYZ")


def test_amap_http_and_bad_json_raise_amap_error(monkeypatch, cache):
    monkeypatch.setenv("AMAP_API_KEY", "FAKE-KEY-FOR-TEST-ONLY")
    with pytest.raises(AmapError):
        AmapClient(cache=cache, session=FakeSession({}, status=500)).geocode("测试地址甲")
    with pytest.raises(AmapError):
        AmapClient(cache=cache, session=FakeSession("__BADJSON__")).geocode("测试地址甲")
    with pytest.raises(AmapError):
        AmapClient(cache=cache, session=FakeSession({}, exc=requests.Timeout("slow"))).geocode("测试地址甲")


def test_amap_missing_key(monkeypatch, cache, tmp_path):
    monkeypatch.delenv("AMAP_API_KEY", raising=False)
    empty_cfg = tmp_path / "empty.json"
    empty_cfg.write_text("{}", encoding="utf-8")
    with pytest.raises(MissingKeyError):
        AmapClient(cache=cache, config_path=empty_cfg).geocode("测试地址甲")


def test_elevation_mock_and_cache(monkeypatch, cache):
    monkeypatch.setenv("OPENTOPOGRAPHY_API_KEY", "FAKE-KEY-FOR-TEST-ONLY")
    payload = {"elevation": 682.0, "verticalCRS": "EGM2008"}
    sess = FakeSession(payload)
    client = ElevationClient(cache=cache, session=sess)
    r1 = client.point_elevation(40.045, 116.21)
    assert r1["elevation_m"] == 682.0 and r1["dataset"] == "COP30" and r1["cached"] is False
    assert "portal.opentopography.org/API/v1/elevation" in sess.calls[0][0]
    assert sess.calls[0][1]["dataset"] == "COP30"
    r2 = client.point_elevation(40.045, 116.21)
    assert r2["cached"] is True and len(sess.calls) == 1


def test_elevation_bad_args(monkeypatch, cache):
    monkeypatch.setenv("OPENTOPOGRAPHY_API_KEY", "FAKE-KEY-FOR-TEST-ONLY")
    client = ElevationClient(cache=cache, session=FakeSession({}))
    with pytest.raises(ValueError):
        client.point_elevation(100.0, 116.21)  # 纬度越界
    with pytest.raises(ValueError):
        client.point_elevation(40.0, 116.21, dataset="NOPE")


def test_elevation_http_bad_json_and_bad_value_raise(monkeypatch, cache):
    monkeypatch.setenv("OPENTOPOGRAPHY_API_KEY", "FAKE-KEY-FOR-TEST-ONLY")
    with pytest.raises(ElevationError):
        ElevationClient(cache=cache, session=FakeSession({}, status=500)).point_elevation(40.0, 116.21)
    with pytest.raises(ElevationError):
        ElevationClient(cache=cache, session=FakeSession("__BADJSON__")).point_elevation(40.0, 116.21)
    with pytest.raises(ElevationError):
        ElevationClient(cache=cache, session=FakeSession({}, exc=requests.Timeout("slow"))).point_elevation(40.0, 116.21)
    with pytest.raises(ElevationError):
        ElevationClient(cache=cache, session=FakeSession({"elevation": None})).point_elevation(40.0, 116.21)


def test_elevation_missing_key(monkeypatch, cache, tmp_path):
    monkeypatch.delenv("OPENTOPOGRAPHY_API_KEY", raising=False)
    empty_cfg = tmp_path / "empty.json"
    empty_cfg.write_text("{}", encoding="utf-8")
    with pytest.raises(MissingKeyError):
        ElevationClient(cache=cache, config_path=empty_cfg).point_elevation(40.0, 116.21)
