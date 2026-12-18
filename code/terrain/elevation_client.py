"""高程客户端：多源降级链（免 key，前端同口径）+ OpenTopography（需 key，单点补充）。

多源降级链（与前端 js/map.js 同一口径、同一顺序）：
    主源 OpenTopoData：GET https://api.opentopodata.org/v1/srtm30m?locations=lat,lon|...
    备源 Open-Elevation：GET https://api.open-elevation.com/api/v1/lookup?locations=lat,lon|...
主源失败（网络错误 / 超时 / 非 200 / 返回异常）自动切备源整批重取，
同一批未缓存点只用一个源的数据，不混源；每条结果带 source 字段写明
实际数据源。支持单点、批量与 5×5 网格采样；结果逐点进缓存（两源
分开存），缓存命中不发请求。限速：主源单次 ≤100 点，备源未公布明确
批量上限、保守 ≤30 点分片；请求串行且间隔 ≥1s，每源 15s 超时、失败
最多重试 1 次（间隔 ≥1s；HTTP 429 不重试同源、直接切备源）。免费
额度与限速以各官网公开说明为准，本模块不写死具体数字。两源都失败
一律抛 ElevationError 并记录日志，不编造高程、不填数（前端对应明示
「高程接口暂不可用」+ 可操作提示）。

OpenTopography Point Elevation API（需免费 Key，单点点查补充，不适合批量扫面；
2026 年新版，实查文档 https://www.opentopography.org/blog/new-point-elevation-api-opentopography）：
    GET https://portal.opentopography.org/API/v1/elevation
        ?longitude=...&latitude=...&dataset=COP30&API_Key=...
参数名注意：longitude / latitude / dataset / API_Key（与旧版栅格 API 不同）。
默认数据集 COP30（Copernicus 30 米，与本地 DEM 同源，便于交叉核对）。
批量扫面一律走本地 Copernicus DEM 瓦片（dem.py），不得循环调点查接口刷额度。
OpenTopography Key 只从 config.py 读（环境变量 OPENTOPOGRAPHY_API_KEY 或配置文件）。
"""
import logging
import math
import time
from pathlib import Path

import requests

from .cache import TerrainCache
from .config import get_opentopography_key

logger = logging.getLogger(__name__)

ELEVATION_URL = "https://portal.opentopography.org/API/v1/elevation"
DEFAULT_DATASET = "COP30"  # Copernicus 30 m，与本地 DEM 同源
SUPPORTED_DATASETS = {"COP30", "COP90", "SRTMGL1", "SRTMGL3", "NASADEM", "AW3D30"}


class ElevationError(RuntimeError):
    pass


class ElevationClient:
    def __init__(self, cache: TerrainCache | None = None,
                 config_path: Path | None = None, session: requests.Session | None = None):
        self._cache = cache or TerrainCache()
        self._config_path = config_path
        self._session = session or requests.Session()

    def point_elevation(self, lat: float, lon: float,
                        dataset: str = DEFAULT_DATASET) -> dict:
        """单点高程。返回 {"lat", "lon", "dataset", "elevation_m",
        "vertical_crs", "cached": bool}。纬度 -90~90、经度 -180~180。"""
        if not (-90.0 <= lat <= 90.0 and -180.0 <= lon <= 180.0):
            raise ValueError(f"经纬度越界：lat={lat} lon={lon}")
        if dataset not in SUPPORTED_DATASETS:
            raise ValueError(f"不支持的数据集：{dataset}，可用：{sorted(SUPPORTED_DATASETS)}")
        hit = self._cache.get_elevation(lat, lon, dataset)
        if hit is not None:
            return {**hit, "cached": True}
        key = get_opentopography_key(self._config_path)
        try:
            resp = self._session.get(ELEVATION_URL, params={
                "longitude": lon, "latitude": lat, "dataset": dataset, "API_Key": key,
            }, timeout=15)
            resp.raise_for_status()
            data = resp.json()
        except requests.RequestException as e:
            logger.warning("OpenTopography 请求失败：%s", e)
            raise ElevationError(f"OpenTopography 请求失败：{e}") from e
        except ValueError as e:
            logger.warning("OpenTopography 返回非 JSON：%s", e)
            raise ElevationError(f"OpenTopography 返回非 JSON：{e}") from e
        if not isinstance(data, dict) or "elevation" not in data:
            logger.warning("OpenTopography 未返回高程：%s", str(data)[:200])
            raise ElevationError(f"OpenTopography 未返回高程：{str(data)[:200]}")
        raw_elev = data["elevation"]
        if (not isinstance(raw_elev, (int, float)) or isinstance(raw_elev, bool)
                or not math.isfinite(float(raw_elev))):
            logger.warning("OpenTopography 高程值异常：%s", str(data)[:200])
            raise ElevationError("OpenTopography 高程值异常，不编造高程")
        result = {"lat": lat, "lon": lon, "dataset": dataset,
                  "elevation_m": float(raw_elev),
                  "vertical_crs": data.get("verticalCRS", data.get("vertical_crs", "")),
                  "cached": False}
        self._cache.put_elevation(lat, lon, dataset, result)
        self._cache.count_call("opentopography_elevation")
        return result


OPENTOPODATA_URL = "https://api.opentopodata.org/v1/srtm30m"
OPENTOPODATA_DATASET = "srtm30m"
_OPENTOPODATA_CACHE_DATASET = "opentopodata-srtm30m"
OPEN_ELEVATION_URL = "https://api.open-elevation.com/api/v1/lookup"
OPEN_ELEVATION_DATASET = "open-elevation"
_OPEN_ELEVATION_CACHE_DATASET = "open-elevation"
MAX_LOCATIONS_PER_REQUEST = 100
# Open-Elevation 未公布明确批量上限：保守分片（与前端 js/map.js 同口径）
OPEN_ELEVATION_MAX_LOCATIONS_PER_REQUEST = 30
METERS_PER_DEG_LAT = 111320.0
DEFAULT_GRID_SPACING_M = 250.0

# 降级链顺序即优先级：(source 标识, 显示名, URL, dataset, 缓存 dataset,
# 单次点数上限, 计数服务名)
_ELEVATION_SOURCES = (
    ("opentopodata", "OpenTopoData", OPENTOPODATA_URL, OPENTOPODATA_DATASET,
     _OPENTOPODATA_CACHE_DATASET, MAX_LOCATIONS_PER_REQUEST, "opentopodata_srtm30m"),
    ("open-elevation", "Open-Elevation", OPEN_ELEVATION_URL, OPEN_ELEVATION_DATASET,
     _OPEN_ELEVATION_CACHE_DATASET, OPEN_ELEVATION_MAX_LOCATIONS_PER_REQUEST,
     "open_elevation"),
)


class OpenTopoDataClient:
    """多源高程客户端（免 key）：主源 OpenTopoData，失败切备源 Open-Elevation。

    类名沿用历史命名（point_analysis 等调用方兼容），实际为降级链客户端：
    单点 / 批量 / 网格采样；同一批未缓存点只用一个源整批取数，不混源，
    每条结果带 source/dataset 写明实际数据源。缓存逐点进 TerrainCache
    （两源分开存，命中任一源缓存不发请求，结果保留其来源标注）。
    限速：请求串行、间隔 ≥ min_interval_s；每片失败最多重试 max_retries
    次、间隔 ≥ retry_delay_s；HTTP 429 不重试同源、直接切备源。
    两源都失败抛 ElevationError（消息含两源失败原因），不返回编造高程。
    sleep/monotonic 可注入供测试断言间隔逻辑。
    """

    def __init__(self, cache: TerrainCache | None = None,
                 session: requests.Session | None = None, timeout: float = 15,
                 sleep=time.sleep, monotonic=time.monotonic,
                 min_interval_s: float = 1.0, retry_delay_s: float = 1.0,
                 max_retries: int = 1):
        self._cache = cache or TerrainCache()
        self._session = session or requests.Session()
        self._timeout = timeout
        self._sleep = sleep
        self._monotonic = monotonic
        self._min_interval_s = min_interval_s
        self._retry_delay_s = retry_delay_s
        self._max_retries = max_retries
        self._last_request_start: float | None = None

    @staticmethod
    def _validate(lat: float, lon: float) -> None:
        if not (-90.0 <= lat <= 90.0 and -180.0 <= lon <= 180.0):
            raise ValueError(f"经纬度越界：lat={lat} lon={lon}")

    def point_elevation(self, lat: float, lon: float) -> dict:
        """单点高程。返回 {"lat", "lon", "dataset", "elevation_m", "source", "cached"}。"""
        return self.batch_elevations([(lat, lon)])[0]

    def batch_elevations(self, points) -> list[dict]:
        """批量高程，返回与入参同序的结果列表。points 为 (lat, lon) 序列。

        未缓存点整批走降级链：主源任一片失败则整批改用备源重取（不混源）；
        两源都失败抛 ElevationError，不填数。缓存命中点保留其来源标注。
        """
        pts = [(float(lat), float(lon)) for lat, lon in points]
        if not pts:
            raise ValueError("points 为空")
        for lat, lon in pts:
            self._validate(lat, lon)
        results: list[dict | None] = [None] * len(pts)
        misses = []
        for i, (lat, lon) in enumerate(pts):
            hit = None
            for _sid, _name, _url, _ds, cache_ds, _max, _svc in _ELEVATION_SOURCES:
                hit = self._cache.get_elevation(lat, lon, cache_ds)
                if hit is not None:
                    break
            if hit is not None:
                results[i] = {**hit, "cached": True}
            else:
                misses.append((i, lat, lon))
        if misses:
            miss_points = [(lat, lon) for _, lat, lon in misses]
            source, elevations = self._fetch_with_fallback(miss_points)
            sid, _name, _url, dataset, cache_ds, _max, _svc = source
            for (i, lat, lon), elev in zip(misses, elevations):
                result = {"lat": lat, "lon": lon, "dataset": dataset,
                          "elevation_m": float(elev), "source": sid,
                          "cached": False}
                self._cache.put_elevation(lat, lon, cache_ds, result)
                results[i] = result
        return results  # type: ignore[return-value]

    def _fetch_with_fallback(self, points):
        """逐源整批取数；返回 (source 元组, 高程列表)。全失败抛 ElevationError。"""
        failures = []
        for source in _ELEVATION_SOURCES:
            try:
                return source, self._fetch_from_source(source, points)
            except ElevationError as e:
                failures.append(f"{source[1]} 失败（{e}）")
                logger.warning("高程源 %s 失败，%s", source[1],
                               "切备源" if source is not _ELEVATION_SOURCES[-1] else "无备源")
        raise ElevationError("高程接口暂不可用：" + "；".join(failures))

    def _fetch_from_source(self, source, points) -> list[float]:
        _sid, _name, _url, _ds, _cache_ds, max_per_request, _svc = source
        elevations: list[float] = []
        for start in range(0, len(points), max_per_request):
            chunk = points[start:start + max_per_request]
            elevations.extend(self._fetch_chunk(source, chunk))
        return elevations

    def _pace(self) -> None:
        if self._last_request_start is None:
            return
        wait = self._min_interval_s - (self._monotonic() - self._last_request_start)
        if wait > 0:
            self._sleep(wait)

    def _fetch_chunk(self, source, points) -> list[float]:
        retries_left = self._max_retries
        while True:
            try:
                return self._fetch_chunk_once(source, points)
            except ElevationError as e:
                if retries_left <= 0 or getattr(e, "status_code", None) == 429:
                    raise
                retries_left -= 1
                self._sleep(self._retry_delay_s)

    def _fetch_chunk_once(self, source, points) -> list[float]:
        _sid, name, url, _ds, _cache_ds, _max, service = source
        self._pace()
        self._last_request_start = self._monotonic()
        locations = "|".join(f"{lat:.6f},{lon:.6f}" for lat, lon in points)
        try:
            resp = self._session.get(url, params={"locations": locations},
                                     timeout=self._timeout)
            resp.raise_for_status()
            data = resp.json()
        except requests.RequestException as e:
            logger.warning("%s 请求失败：%s", name, e)
            err = ElevationError(f"{name} 请求失败：{e}")
            status = getattr(getattr(e, "response", None), "status_code", None)
            if status is None:
                status = getattr(resp, "status_code", None) if "resp" in locals() else None
            err.status_code = status  # type: ignore[attr-defined]
            raise err from e
        except ValueError as e:
            logger.warning("%s 返回非 JSON：%s", name, e)
            raise ElevationError(f"{name} 返回非 JSON：{e}") from e
        if not isinstance(data, dict) or data.get("status", "OK") != "OK":
            logger.warning("%s 返回异常：%s", name, str(data)[:200])
            raise ElevationError(f"{name} 返回异常：{str(data)[:200]}")
        raw = data.get("results")
        if not isinstance(raw, list) or len(raw) != len(points):
            logger.warning("%s 结果数不匹配：期望 %s", name, len(points))
            raise ElevationError(f"{name} 结果数与请求点数不匹配")
        elevations = []
        for item in raw:
            elev = item.get("elevation") if isinstance(item, dict) else None
            if (not isinstance(elev, (int, float)) or isinstance(elev, bool)
                    or not math.isfinite(float(elev))):
                logger.warning("%s 某点无高程数据：%s", name, str(item)[:200])
                raise ElevationError(f"{name} 某点无高程数据，不编造高程")
            elevations.append(float(elev))
        self._cache.count_call(service)
        return elevations

    def grid_sample(self, lat: float, lon: float, size: int = 5,
                    spacing_m: float = DEFAULT_GRID_SPACING_M) -> dict:
        """落点周边 size×size 网格采样（行优先，北→南），与前端同一算法。

        返回 {"lat", "lon", "size", "spacing_m", "elevations": [[...], ...],
        "center_elevation_m", "min_m", "max_m", "range_m", "mean_m",
        "sources": [实际数据源标识...]}。
        """
        self._validate(lat, lon)
        if isinstance(size, bool) or not isinstance(size, int) or size < 1 or size % 2 == 0:
            raise ValueError(f"size 须为正奇数（须有中心点）：{size}")
        if (isinstance(spacing_m, bool) or not isinstance(spacing_m, (int, float))
                or not math.isfinite(float(spacing_m)) or spacing_m <= 0):
            raise ValueError(f"spacing_m 须为有限正数：{spacing_m}")
        half = size // 2
        cos_lat = math.cos(math.radians(lat))
        points = []
        for r in range(size):
            p_lat = lat + (half - r) * spacing_m / METERS_PER_DEG_LAT
            for c in range(size):
                p_lon = lon + (c - half) * spacing_m / (METERS_PER_DEG_LAT * cos_lat)
                points.append((p_lat, p_lon))
        batch = self.batch_elevations(points)
        flat = [r["elevation_m"] for r in batch]
        grid = [flat[r * size:(r + 1) * size] for r in range(size)]
        return {"lat": lat, "lon": lon, "size": size, "spacing_m": spacing_m,
                "elevations": grid, "center_elevation_m": grid[half][half],
                "min_m": min(flat), "max_m": max(flat),
                "range_m": max(flat) - min(flat), "mean_m": sum(flat) / len(flat),
                "sources": sorted({r["source"] for r in batch})}
