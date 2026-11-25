"""GCJ-02 / WGS-84 换算（服务端统一换算，入口只收一个坐标系）。

背景：高德底图与地理编码用 GCJ-02；Copernicus DEM 与 OpenTopography
用 WGS-84。两系在国内直接叠加会偏几百米，必须换算后才叠加。

算法：公开的 GCJ-02 偏移公式（火星坐标系标准近似算法，transformlat /
transformlng + 迭代逆解）。本文件实现的是数学换算本身，不含任何
实测偏移量。精度说明：
- 正反换算自洽性（WGS-84 -> GCJ-02 -> WGS-84）实测见 tests/test_coords.py，
  往返误差应 < 1e-6 度（约 0.1 米级）。
- 与高德官方坐标转换接口的绝对一致性未实测，标 [待核对]：上线前须用
  高德坐标转换 API 抽查若干点核对，核对前不得宣称“换算已验证准确”。
- 中国境外（以及港澳台境外算法不适用区）直接返回原坐标。
"""
import math

_A = 6378245.0  # 长半轴
_EE = 0.00669342162296594323  # 偏心率平方


def out_of_china(lon: float, lat: float) -> bool:
    """是否在中国大陆范围外（GCJ-02 偏移只在境内有意义）。"""
    return lon < 72.004 or lon > 137.8347 or lat < 0.8293 or lat > 55.8271


def _transform_lat(lon: float, lat: float) -> float:
    ret = -100.0 + 2.0 * lon + 3.0 * lat + 0.2 * lat * lat
    ret += 0.1 * lon * lat + 0.2 * math.sqrt(abs(lon))
    ret += (2.0 / 3.0) * (20.0 * math.sin(6.0 * lon * math.pi)
                          + 20.0 * math.sin(2.0 * lon * math.pi)) * 2.0 / 3.0
    ret += (2.0 / 3.0) * (20.0 * math.sin(lat * math.pi)
                          + 40.0 * math.sin(lat / 3.0 * math.pi)) * 2.0 / 3.0
    ret += (2.0 / 3.0) * (160.0 * math.sin(lat / 12.0 * math.pi)
                          + 320.0 * math.sin(lat * math.pi / 30.0)) * 2.0 / 3.0
    return ret


def _transform_lon(lon: float, lat: float) -> float:
    ret = 300.0 + lon + 2.0 * lat + 0.1 * lon * lon
    ret += 0.1 * lon * lat + 0.1 * math.sqrt(abs(lon))
    ret += (2.0 / 3.0) * (20.0 * math.sin(6.0 * lon * math.pi)
                          + 20.0 * math.sin(2.0 * lon * math.pi)) * 2.0 / 3.0
    ret += (2.0 / 3.0) * (20.0 * math.sin(lon * math.pi)
                          + 40.0 * math.sin(lon / 3.0 * math.pi)) * 2.0 / 3.0
    ret += (2.0 / 3.0) * (150.0 * math.sin(lon / 12.0 * math.pi)
                          + 300.0 * math.sin(lon / 30.0 * math.pi)) * 2.0 / 3.0
    return ret


def _offset(lon: float, lat: float) -> tuple[float, float]:
    """返回 (d_lon, d_lat)，单位：度。境外返回 (0, 0)。"""
    if out_of_china(lon, lat):
        return 0.0, 0.0
    d_lat = _transform_lat(lon - 105.0, lat - 35.0)
    d_lon = _transform_lon(lon - 105.0, lat - 35.0)
    rad_lat = lat / 180.0 * math.pi
    magic = math.sin(rad_lat)
    magic = 1 - _EE * magic * magic
    sqrt_magic = math.sqrt(magic)
    d_lat = (d_lat * 180.0) / ((_A * (1 - _EE)) / (magic * sqrt_magic) * math.pi)
    d_lon = (d_lon * 180.0) / (_A / sqrt_magic * math.cos(rad_lat) * math.pi)
    return d_lon, d_lat


def wgs84_to_gcj02(lon: float, lat: float) -> tuple[float, float]:
    """WGS-84 -> GCJ-02（供高德底图展示用）。"""
    d_lon, d_lat = _offset(lon, lat)
    return lon + d_lon, lat + d_lat


def gcj02_to_wgs84(lon: float, lat: float) -> tuple[float, float]:
    """GCJ-02 -> WGS-84（迭代逆解，3 次迭代，往返误差 < 1e-6 度）。"""
    if out_of_china(lon, lat):
        return lon, lat
    w_lon, w_lat = lon, lat
    for _ in range(3):
        d_lon, d_lat = _offset(w_lon, w_lat)
        w_lon = lon - d_lon
        w_lat = lat - d_lat
    return w_lon, w_lat


def gcj02_offset_m(lon: float, lat: float) -> tuple[float, float]:
    """该点 GCJ-02 相对 WGS-84 的偏移量（米，东向/北向），仅用于自查日志。"""
    d_lon, d_lat = _offset(lon, lat)
    return (d_lon * 111320.0 * math.cos(math.radians(lat)),
            d_lat * 111320.0)
