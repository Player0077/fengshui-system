"""坐标换算测试（纯数学自洽性；与高德官方接口的绝对一致性未实测，[待核对]）。"""
import math

from terrain.coords import gcj02_offset_m, gcj02_to_wgs84, out_of_china, wgs84_to_gcj02


def test_roundtrip_sample_center():
    lon, lat = 116.21, 40.045  # 样本区中心
    g_lon, g_lat = wgs84_to_gcj02(lon, lat)
    b_lon, b_lat = gcj02_to_wgs84(g_lon, g_lat)
    assert abs(b_lon - lon) < 1e-6 and abs(b_lat - lat) < 1e-6


def test_roundtrip_several_cities():
    for lon, lat in [(121.47, 31.23), (113.26, 23.13), (104.06, 30.67), (116.40, 39.90)]:
        g = wgs84_to_gcj02(lon, lat)
        b = gcj02_to_wgs84(*g)
        assert abs(b[0] - lon) < 1e-6 and abs(b[1] - lat) < 1e-6


def test_offset_magnitude_is_hundreds_of_metres_in_china():
    # GCJ-02 相对 WGS-84 在国内偏移为几百米量级（DRAGON_VEIN_MAP_PLAN.md §6 风险 3）
    dx, dy = gcj02_offset_m(116.21, 40.045)
    assert 100 < math.hypot(dx, dy) < 1000, (dx, dy)


def test_out_of_china_identity():
    assert out_of_china(0.0, 51.5) is True
    assert wgs84_to_gcj02(0.0, 51.5) == (0.0, 51.5)
    assert gcj02_to_wgs84(-122.4, 37.8) == (-122.4, 37.8)
