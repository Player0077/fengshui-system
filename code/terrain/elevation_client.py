"""OpenTopography 单点高程客户端（点查补充，不适合批量扫面）。

接口：OpenTopography Point Elevation API（2026 年新版，实查文档
https://www.opentopography.org/blog/new-point-elevation-api-opentopography）：
    GET https://portal.opentopography.org/API/v1/elevation
        ?longitude=...&latitude=...&dataset=COP30&API_Key=...
参数名注意：longitude / latitude / dataset / API_Key（与旧版栅格 API 不同）。
默认数据集 COP30（Copernicus 30 米，与本地 DEM 同源，便于交叉核对）。
只做单点查询；批量扫面一律走本地 Copernicus DEM 瓦片（dem.py），
不得循环调本接口刷额度。结果进缓存，不重复调。
Key 只从 config.py 读（环境变量 OPENTOPOGRAPHY_API_KEY 或配置文件）。
"""
from pathlib import Path

import requests

from .cache import TerrainCache
from .config import get_opentopography_key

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
        resp = self._session.get(ELEVATION_URL, params={
            "longitude": lon, "latitude": lat, "dataset": dataset, "API_Key": key,
        }, timeout=15)
        resp.raise_for_status()
        data = resp.json()
        if "elevation" not in data:
            raise ElevationError(f"OpenTopography 未返回高程：{str(data)[:200]}")
        result = {"lat": lat, "lon": lon, "dataset": dataset,
                  "elevation_m": float(data["elevation"]),
                  "vertical_crs": data.get("verticalCRS", data.get("vertical_crs", "")),
                  "cached": False}
        self._cache.put_elevation(lat, lon, dataset, result)
        self._cache.count_call("opentopography_elevation")
        return result
