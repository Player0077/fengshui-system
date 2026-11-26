"""高程客户端：OpenTopoData（免 key，前端同口径）+ OpenTopography（需 key，单点补充）。

OpenTopoData 公共接口（免 key，与前端 js/map.js 同一接口口径）：
    GET https://api.opentopodata.org/v1/srtm30m?locations=lat,lon|lat,lon...
支持单点、批量与 5×5 网格采样；结果进缓存，缓存命中不发请求。
免费额度与限速以官网公开说明为准（https://www.opentopodata.org/），
本模块不写死具体数字。失败降级：网络错误 / 超时 / 非 200 / 返回异常
一律抛 ElevationError 并记录日志，不编造高程（前端对应明示「高程接口暂不可用」）。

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
MAX_LOCATIONS_PER_REQUEST = 100
METERS_PER_DEG_LAT = 111320.0
DEFAULT_GRID_SPACING_M = 250.0


class OpenTopoDataClient:
    """OpenTopoData SRTM 30m 客户端（免 key）：单点 / 批量 / 网格采样。

    与前端 js/map.js 同一接口口径（同一 URL、同一 5×5 网格算法）。
    缓存：逐点进 TerrainCache 高程缓存（缓存命中不发请求）。
    失败降级：抛 ElevationError 并记录日志，不返回编造高程。
    """

    def __init__(self, cache: TerrainCache | None = None,
                 session: requests.Session | None = None, timeout: float = 15):
        self._cache = cache or TerrainCache()
        self._session = session or requests.Session()
        self._timeout = timeout

    @staticmethod
    def _validate(lat: float, lon: float) -> None:
        if not (-90.0 <= lat <= 90.0 and -180.0 <= lon <= 180.0):
            raise ValueError(f"经纬度越界：lat={lat} lon={lon}")

    def point_elevation(self, lat: float, lon: float) -> dict:
        """单点高程。返回 {"lat", "lon", "dataset", "elevation_m", "source", "cached"}。"""
        return self.batch_elevations([(lat, lon)])[0]

    def batch_elevations(self, points) -> list[dict]:
        """批量高程，返回与入参同序的结果列表。points 为 (lat, lon) 序列。"""
        pts = [(float(lat), float(lon)) for lat, lon in points]
        if not pts:
            raise ValueError("points 为空")
        for lat, lon in pts:
            self._validate(lat, lon)
        results: list[dict | None] = [None] * len(pts)
        misses = []
        for i, (lat, lon) in enumerate(pts):
            hit = self._cache.get_elevation(lat, lon, _OPENTOPODATA_CACHE_DATASET)
            if hit is not None:
                results[i] = {**hit, "cached": True}
            else:
                misses.append((i, lat, lon))
        for start in range(0, len(misses), MAX_LOCATIONS_PER_REQUEST):
            chunk = misses[start:start + MAX_LOCATIONS_PER_REQUEST]
            elevations = self._fetch_chunk([(lat, lon) for _, lat, lon in chunk])
            for (i, lat, lon), elev in zip(chunk, elevations):
                result = {"lat": lat, "lon": lon, "dataset": OPENTOPODATA_DATASET,
                          "elevation_m": float(elev), "source": "opentopodata",
                          "cached": False}
                self._cache.put_elevation(lat, lon, _OPENTOPODATA_CACHE_DATASET, result)
                results[i] = result
        return results  # type: ignore[return-value]

    def _fetch_chunk(self, points) -> list[float]:
        locations = "|".join(f"{lat:.6f},{lon:.6f}" for lat, lon in points)
        try:
            resp = self._session.get(OPENTOPODATA_URL,
                                     params={"locations": locations},
                                     timeout=self._timeout)
            resp.raise_for_status()
            data = resp.json()
        except requests.RequestException as e:
            logger.warning("OpenTopoData 请求失败：%s", e)
            raise ElevationError(f"OpenTopoData 请求失败：{e}") from e
        except ValueError as e:
            logger.warning("OpenTopoData 返回非 JSON：%s", e)
            raise ElevationError(f"OpenTopoData 返回非 JSON：{e}") from e
        if not isinstance(data, dict) or data.get("status", "OK") != "OK":
            logger.warning("OpenTopoData 返回异常：%s", str(data)[:200])
            raise ElevationError(f"OpenTopoData 返回异常：{str(data)[:200]}")
        raw = data.get("results")
        if not isinstance(raw, list) or len(raw) != len(points):
            logger.warning("OpenTopoData 结果数不匹配：期望 %s", len(points))
            raise ElevationError("OpenTopoData 结果数与请求点数不匹配")
        elevations = []
        for item in raw:
            elev = item.get("elevation") if isinstance(item, dict) else None
            if (not isinstance(elev, (int, float)) or isinstance(elev, bool)
                    or not math.isfinite(float(elev))):
                logger.warning("OpenTopoData 某点无高程数据：%s", str(item)[:200])
                raise ElevationError("OpenTopoData 某点无高程数据，不编造高程")
            elevations.append(float(elev))
        self._cache.count_call("opentopodata_srtm30m")
        return elevations

    def grid_sample(self, lat: float, lon: float, size: int = 5,
                    spacing_m: float = DEFAULT_GRID_SPACING_M) -> dict:
        """落点周边 size×size 网格采样（行优先，北→南），与前端同一算法。

        返回 {"lat", "lon", "size", "spacing_m", "elevations": [[...], ...],
        "center_elevation_m", "min_m", "max_m", "range_m", "mean_m"}。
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
        flat = [r["elevation_m"] for r in self.batch_elevations(points)]
        grid = [flat[r * size:(r + 1) * size] for r in range(size)]
        return {"lat": lat, "lon": lon, "size": size, "spacing_m": spacing_m,
                "elevations": grid, "center_elevation_m": grid[half][half],
                "min_m": min(flat), "max_m": max(flat),
                "range_m": max(flat) - min(flat), "mean_m": sum(flat) / len(flat)}
