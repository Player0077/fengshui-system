"""点位地形分析：落点周边网格采样 -> 方位统计（与前端地图分析同口径）。

口径（与前端 js/map.js + elevation_client.OpenTopoDataClient 一致）：
- 数据源 OpenTopoData SRTM 30m（免 key），同一 URL、同一网格算法：
  行优先、北→南，纬度步长 spacing / 111320 度，经度步长再除 cos(纬度)。
- 入口坐标 WGS-84；方位角 0=北、顺时针（东=90、南=180、西=270）。
- 半径 radius_km 只取 1 / 3 / 5：网格边中点距落点约 radius_km，
  即 spacing_m = 2 * radius_km * 1000 / (grid_size - 1)；四角距落点
  约 radius_km * sqrt(2)。默认 9×9=81 点，一次批量请求（≤100 点）。

数据源二选一（见 README「点位地形分析」节）：
1. 联网采样：不传 grid，经 OpenTopoDataClient.batch_elevations 批量获取；
   点数 >100 时按 ≤100 点分片，相邻两次请求间隔 ≥1 秒（sleep_fn 可注入，
   供测试）。失败由客户端抛 ElevationError，本模块不编造高程、不降级填数。
2. 注入网格：传 grid（奇数边长方形高程网格，米，行优先北→南，如本地
   DEM 裁剪结果或测试合成网格），完全不联网；此时 spacing_m 可显式给出
   （DEM 格网间距），不给则按 radius_km 推导。grid 与 client 同时传报错。

统计方法：
- slope_deg / aspect_deg：中心差分。dzdx = (东邻 - 西邻) / (2*spacing)，
  dzdy = (北邻 - 南邻) / (2*spacing)；slope = atan(|梯度|)；
  aspect 为下坡方向方位角 = atan2(-dzdx, -dzdy)。平地（坡度 0）aspect=None。
- highest / lowest：全网格极值点（并列取行优先第一个，即最北、最西者）；
  方位角按局部平面偏移 atan2(东偏移, 北偏移)，距离用 haversine
  （落点到该格点经纬度）。极值就在落点时 azimuth_deg=None、direction="中心"。
- ridge_azimuth_deg：高程加权主轴（PCA）。权重 w = max(z - 全网格均值, 0)
  （只计高于平均的地形），对（东偏移, 北偏移）做加权协方差，取最大特征
  向量方位角并归一到 [0, 180)（轴线无方向）。平地或各向同性（两特征值
  近乎相等）时为 None。此为疑似主轴，须人工复核，不自动判定龙脉。
- octants：非中心格点按方位角分入八方扇区（每扇区 45°，以正方位为中心），
  给平均高程、相对中心差值与高低判定（|差| ≤ 0.5 米记「与中心接近」，
  与前端 computeStats 的 relative 阈值一致）。
- four_symbols：四象按坐向映射。sitting_azimuth_deg 为坐向方位角
  （背靠方向，默认 0=坐北向南）：玄武在坐向（后），朱雀在坐向+180（前），
  青龙在坐向+90（面朝前方时的左手侧），白虎在坐向+270（右手侧）。
  每象平均高程取该方位 ±22.5° 扇区内格点均值（与八方同宽，坐向任意时
  扇区随之旋转）。

输出为 JSON 可序列化 dict；高程单位米。系统只给疑似走向与统计，
不自动判定吉凶、不定穴，未经人工复核不进正式报告。
"""
import math
import time

from .elevation_client import (
    MAX_LOCATIONS_PER_REQUEST,
    METERS_PER_DEG_LAT,
    ElevationError,
    OpenTopoDataClient,
)

ALLOWED_RADIUS_KM = (1, 3, 5)
DEFAULT_RADIUS_KM = 3
DEFAULT_GRID_SIZE = 9
REQUEST_INTERVAL_S = 1.0
RELATIVE_EPS_M = 0.5  # 与前端 computeStats relative 阈值一致

# 八方：(键, 方位名, 扇区中心方位角)
_OCTANTS = [
    ("N", "北", 0.0), ("NE", "东北", 45.0), ("E", "东", 90.0),
    ("SE", "东南", 135.0), ("S", "南", 180.0), ("SW", "西南", 225.0),
    ("W", "西", 270.0), ("NW", "西北", 315.0),
]

_EARTH_RADIUS_M = 6371008.8


def _is_number(v) -> bool:
    return isinstance(v, (int, float)) and not isinstance(v, bool) \
        and math.isfinite(float(v))


def direction_name(azimuth_deg: float) -> str:
    """方位角 -> 八方名（扇区以正方位为中心，每扇区 45°）。"""
    idx = int((float(azimuth_deg) % 360.0 + 22.5) // 45.0) % 8
    return _OCTANTS[idx][1]


def _haversine_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlmb = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dlmb / 2) ** 2
    return 2 * _EARTH_RADIUS_M * math.asin(min(1.0, math.sqrt(a)))


def _validate_lat_lng(lat, lng) -> tuple[float, float]:
    if not _is_number(lat) or not _is_number(lng):
        raise ValueError(f"经纬度须为有限数：lat={lat} lng={lng}")
    lat, lng = float(lat), float(lng)
    if not (-90.0 <= lat <= 90.0 and -180.0 <= lng <= 180.0):
        raise ValueError(f"经纬度越界：lat={lat} lng={lng}")
    if abs(lat) > 85.0:
        raise ValueError(f"纬度过高，局部平面网格失真，不做分析：lat={lat}")
    return lat, lng


def _validate_grid(grid) -> list[list[float]]:
    if not isinstance(grid, (list, tuple)) or len(grid) < 3 or len(grid) % 2 == 0:
        raise ValueError("grid 须为奇数边长（≥3，须有中心点）的方形网格")
    size = len(grid)
    out = []
    for row in grid:
        if not isinstance(row, (list, tuple)) or len(row) != size:
            raise ValueError("grid 须为方形网格（每行长度等于行数）")
        if not all(_is_number(v) for v in row):
            raise ValueError("grid 高程须全部为有限数，不接受空值/NaN")
        out.append([float(v) for v in row])
    return out


def _grid_points(lat: float, lng: float, size: int, spacing_m: float):
    """网格点经纬度（行优先，北→南），与 OpenTopoDataClient.grid_sample 同算法。"""
    half = size // 2
    cos_lat = math.cos(math.radians(lat))
    points = []
    for r in range(size):
        p_lat = lat + (half - r) * spacing_m / METERS_PER_DEG_LAT
        for c in range(size):
            p_lng = lng + (c - half) * spacing_m / (METERS_PER_DEG_LAT * cos_lat)
            points.append((p_lat, p_lng))
    return points


def _fetch_grid(client, points, size: int, sleep_fn) -> list[list[float]]:
    """分片批量获取（单次 ≤100 点，片间间隔 ≥1 秒），失败抛 ElevationError。"""
    flat: list[float] = []
    for start in range(0, len(points), MAX_LOCATIONS_PER_REQUEST):
        if start > 0:
            sleep_fn(REQUEST_INTERVAL_S)
        chunk = points[start:start + MAX_LOCATIONS_PER_REQUEST]
        results = client.batch_elevations(chunk)  # ElevationError 直接上抛，不编数
        if not isinstance(results, (list, tuple)) or len(results) != len(chunk):
            raise ElevationError("高程批量结果数与请求点数不匹配，不编造高程")
        for item in results:
            elev = item.get("elevation_m") if isinstance(item, dict) else None
            if not _is_number(elev):
                raise ElevationError("高程批量结果含无效高程值，不编造高程")
            flat.append(float(elev))
    return [flat[r * size:(r + 1) * size] for r in range(size)]


def _relation(delta_m: float) -> str:
    if delta_m > RELATIVE_EPS_M:
        return "高于中心"
    if delta_m < -RELATIVE_EPS_M:
        return "低于中心"
    return "与中心接近"


def _sector_stats(cells, center_azimuth_deg: float, center_elevation: float) -> dict:
    """方位扇区（中心方位 ±22.5°）内格点平均高程与相对中心高低。"""
    # 半开区间 [-22.5, 22.5)：与 direction_name 扇区划分一致，不重复计数
    vals = [z for az, z in cells
            if -22.5 <= (az - center_azimuth_deg + 180.0) % 360.0 - 180.0 < 22.5]
    if not vals:
        return {"mean_elevation": None, "delta_vs_center": None,
                "relation": None, "count": 0}
    mean = sum(vals) / len(vals)
    delta = mean - center_elevation
    return {"mean_elevation": round(mean, 2), "delta_vs_center": round(delta, 2),
            "relation": _relation(delta), "count": len(vals)}


def _ridge_azimuth(offsets, elevations, mean_elevation: float):
    """高程加权 PCA 主轴方位角 [0,180)；平地/各向同性返回 None。"""
    weights = [max(z - mean_elevation, 0.0) for z in elevations]
    total = sum(weights)
    if total <= 0:
        return None
    cx = sum(w * e for w, (e, _n) in zip(weights, offsets)) / total
    cy = sum(w * n for w, (_e, n) in zip(weights, offsets)) / total
    sxx = sum(w * (e - cx) ** 2 for w, (e, _n) in zip(weights, offsets)) / total
    syy = sum(w * (n - cy) ** 2 for w, (_e, n) in zip(weights, offsets)) / total
    sxy = sum(w * (e - cx) * (n - cy)
              for w, (e, n) in zip(weights, offsets)) / total
    # 2x2 对称矩阵特征值；两值近乎相等 = 各向同性，无主轴
    disc = math.sqrt(max(0.0, ((sxx - syy) / 2) ** 2 + sxy ** 2))
    lam_max = (sxx + syy) / 2 + disc
    lam_min = (sxx + syy) / 2 - disc
    if lam_max <= 0 or lam_max - lam_min <= 1e-9 * lam_max:
        return None
    # 最大特征向量（东, 北）分量：两种等价写法取数值更稳的一组
    v1 = (lam_max - syy, sxy)
    v2 = (sxy, lam_max - sxx)
    vx, vy = v1 if (v1[0] ** 2 + v1[1] ** 2) >= (v2[0] ** 2 + v2[1] ** 2) else v2
    if vx == 0 and vy == 0:
        return None
    return round(math.degrees(math.atan2(vx, vy)) % 180.0, 2)


def analyze_point(lat, lng, radius_km=DEFAULT_RADIUS_KM,
                  grid_size=DEFAULT_GRID_SIZE, sitting_azimuth_deg=0.0,
                  client=None, grid=None, spacing_m=None,
                  sleep_fn=time.sleep) -> dict:
    """点位地形分析。参数与口径见模块 docstring。

    返回 dict（JSON 可序列化）：
    {lat, lng, radius_km, grid_size, spacing_m, source, sitting_azimuth_deg,
     center_elevation, max, min, mean, relief, slope_deg, aspect_deg,
     highest{azimuth_deg, direction, distance_m, elevation, lat, lng},
     lowest{同}, ridge_azimuth_deg,
     octants{N/NE/E/SE/S/SW/W/NW: {name, azimuth_deg, mean_elevation,
             delta_vs_center, relation, count}},
     four_symbols{xuanwu/zhuque/qinglong/baihu:
             {name, side, azimuth_deg, direction, mean_elevation,
              delta_vs_center, relation, count}},
     method{...}, status}
    高程/距离单位米，角度单位度；方位角 0=北顺时针。
    """
    lat, lng = _validate_lat_lng(lat, lng)
    if not _is_number(radius_km) or float(radius_km) not in ALLOWED_RADIUS_KM:
        raise ValueError(f"radius_km 只取 {ALLOWED_RADIUS_KM}：{radius_km}")
    radius_km = int(float(radius_km))
    if not _is_number(sitting_azimuth_deg):
        raise ValueError(f"sitting_azimuth_deg 须为有限数：{sitting_azimuth_deg}")
    sitting = float(sitting_azimuth_deg) % 360.0
    if grid is not None and client is not None:
        raise ValueError("数据源二选一：grid（注入）与 client（联网）不能同时传")
    if spacing_m is not None and (not _is_number(spacing_m) or float(spacing_m) <= 0):
        raise ValueError(f"spacing_m 须为有限正数：{spacing_m}")

    if grid is not None:
        elevations = _validate_grid(grid)
        size = len(elevations)
        source = "injected-grid"
    else:
        if isinstance(grid_size, bool) or not isinstance(grid_size, int) \
                or grid_size < 3 or grid_size % 2 == 0:
            raise ValueError(f"grid_size 须为 ≥3 的奇数（须有中心点）：{grid_size}")
        size = grid_size
        source = "opentopodata-srtm30m"
    spacing = float(spacing_m) if spacing_m is not None \
        else 2.0 * radius_km * 1000.0 / (size - 1)

    points = _grid_points(lat, lng, size, spacing)
    if grid is None:
        elevations = _fetch_grid(client or OpenTopoDataClient(),
                                 points, size, sleep_fn)

    half = size // 2
    flat = [z for row in elevations for z in row]
    center = elevations[half][half]
    z_max, z_min = max(flat), min(flat)
    mean = sum(flat) / len(flat)

    # 中心差分坡度/坡向（下坡方向）
    dzdx = (elevations[half][half + 1] - elevations[half][half - 1]) / (2 * spacing)
    dzdy = (elevations[half - 1][half] - elevations[half + 1][half]) / (2 * spacing)
    slope_deg = math.degrees(math.atan(math.hypot(dzdx, dzdy)))
    aspect_deg = None if slope_deg == 0 else \
        round(math.degrees(math.atan2(-dzdx, -dzdy)) % 360.0, 2)

    offsets = [((c - half) * spacing, (half - r) * spacing)
               for r in range(size) for c in range(size)]

    def extreme(target: float) -> dict:
        idx = flat.index(target)  # 并列取行优先第一个（最北、最西）
        east, north = offsets[idx]
        p_lat, p_lng = points[idx]
        if east == 0 and north == 0:
            return {"azimuth_deg": None, "direction": "中心", "distance_m": 0.0,
                    "elevation": round(target, 2),
                    "lat": round(p_lat, 6), "lng": round(p_lng, 6)}
        azimuth = math.degrees(math.atan2(east, north)) % 360.0
        return {"azimuth_deg": round(azimuth, 2),
                "direction": direction_name(azimuth),
                "distance_m": round(_haversine_m(lat, lng, p_lat, p_lng), 1),
                "elevation": round(target, 2),
                "lat": round(p_lat, 6), "lng": round(p_lng, 6)}

    cells = [(math.degrees(math.atan2(e, n)) % 360.0, z)
             for (e, n), z in zip(offsets, flat) if not (e == 0 and n == 0)]

    octants = {}
    for key, name, az in _OCTANTS:
        octants[key] = {"name": name, "azimuth_deg": az,
                        **_sector_stats(cells, az, center)}

    symbols = [
        ("xuanwu", "玄武", "后", sitting),
        ("zhuque", "朱雀", "前", sitting + 180.0),
        ("qinglong", "青龙", "左", sitting + 90.0),
        ("baihu", "白虎", "右", sitting + 270.0),
    ]
    four_symbols = {}
    for key, name, side, az in symbols:
        az %= 360.0
        four_symbols[key] = {"name": name, "side": side,
                             "azimuth_deg": round(az, 2),
                             "direction": direction_name(az),
                             **_sector_stats(cells, az, center)}

    return {
        "lat": lat, "lng": lng, "radius_km": radius_km, "grid_size": size,
        "spacing_m": round(spacing, 2), "source": source,
        "sitting_azimuth_deg": round(sitting, 2),
        "center_elevation": round(center, 2),
        "max": round(z_max, 2), "min": round(z_min, 2),
        "mean": round(mean, 2), "relief": round(z_max - z_min, 2),
        "slope_deg": round(slope_deg, 3), "aspect_deg": aspect_deg,
        "highest": extreme(z_max), "lowest": extreme(z_min),
        "ridge_azimuth_deg": _ridge_azimuth(offsets, flat, mean),
        "octants": octants, "four_symbols": four_symbols,
        "method": {
            "grid": "行优先北→南；spacing=2*radius/(size-1)，边中点距落点约 radius",
            "slope_aspect": "中心差分；aspect 为下坡方向方位角，平地为 null",
            "distance": "haversine（落点到格点经纬度）；方位角按局部平面偏移",
            "ridge": "高程加权 PCA 主轴，权重=max(z-均值,0)，归一 [0,180)，平地/各向同性为 null",
            "octants": "非中心格点按方位角入八方 45° 扇区；|相对中心差|≤0.5m 记与中心接近",
            "four_symbols": "玄武=坐向，朱雀=坐向+180，青龙=坐向+90（左），白虎=坐向+270（右）；扇区宽 45°",
        },
        "status": "疑似（须人工复核，未复核不进正式报告）",
    }
