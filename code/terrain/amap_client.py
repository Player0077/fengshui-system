"""高德地理编码客户端（免费额度内调用，地址结果永久缓存）。

接口：高德 Web 服务地理编码 v3
    GET https://restapi.amap.com/v3/geocode/geo?key=...&address=...&output=json
返回坐标为 GCJ-02；本模块对外统一转 WGS-84 后再返回（coords.py），
调用方只跟 WGS-84 打交道。
额度（DRAGON_VEIN_MAP_PLAN.md §2.1 实查）：个人认证基础 LBS 15 万次/月，
地理编码单接口 5,000 次/天，默认限速 3 次/秒。缓存命中不计调用。
Key 只从 config.py 读（环境变量 AMAP_API_KEY 或配置文件），绝不写进代码。
"""
import time
from pathlib import Path

import requests

from .cache import TerrainCache
from .config import get_amap_key
from .coords import gcj02_to_wgs84

GEOCODE_URL = "https://restapi.amap.com/v3/geocode/geo"
REVERSE_URL = "https://restapi.amap.com/v3/geocode/regeo"
MIN_INTERVAL_S = 0.34  # 高德默认 3 次/秒
MONTHLY_FREE_LIMIT = 150_000  # 个人认证基础 LBS 月配额（实查值，仅作告警阈值）


class AmapError(RuntimeError):
    pass


class AmapClient:
    def __init__(self, cache: TerrainCache | None = None,
                 config_path: Path | None = None, session: requests.Session | None = None):
        self._cache = cache or TerrainCache()
        self._config_path = config_path
        self._session = session or requests.Session()
        self._last_call = 0.0

    def _throttle(self) -> None:
        gap = time.monotonic() - self._last_call
        if gap < MIN_INTERVAL_S:
            time.sleep(MIN_INTERVAL_S - gap)
        self._last_call = time.monotonic()

    def _call(self, url: str, params: dict) -> dict:
        self._throttle()
        try:
            resp = self._session.get(url, params=params, timeout=15)
            resp.raise_for_status()
            data = resp.json()
        except requests.RequestException as e:
            raise AmapError(f"高德接口请求失败：{e}") from e
        except ValueError as e:
            raise AmapError(f"高德接口返回非 JSON：{e}") from e
        if not isinstance(data, dict) or data.get("status") != "1":
            infocode = data.get("infocode") if isinstance(data, dict) else ""
            info = data.get("info") if isinstance(data, dict) else str(data)[:200]
            raise AmapError(f"高德接口返回异常：infocode={infocode} info={info}")
        self._cache.count_call("amap_geocode")
        return data

    def geocode(self, address: str) -> dict:
        """地址 -> 坐标。返回 {"address", "lon_wgs84", "lat_wgs84", "lon_gcj02",
        "lat_gcj02", "level", "cached": bool}。缓存命中不消耗额度。"""
        address = address.strip()
        if not address:
            raise ValueError("address 为空")
        hit = self._cache.get_geocode(address)
        if hit is not None:
            return {**hit, "cached": True}
        key = get_amap_key(self._config_path)  # 未配置时抛 MissingKeyError
        data = self._call(GEOCODE_URL, {"key": key, "address": address, "output": "json"})
        geocodes = data.get("geocodes") or []
        if not geocodes:
            raise AmapError(f"高德未返回该地址的坐标：{address}")
        g = geocodes[0]
        try:
            lon_g, lat_g = (float(v) for v in g["location"].split(","))
        except (AttributeError, KeyError, TypeError, ValueError) as e:
            raise AmapError(f"高德返回坐标格式异常：{str(g)[:200]}") from e
        lon_w, lat_w = gcj02_to_wgs84(lon_g, lat_g)
        result = {"address": address, "lon_wgs84": round(lon_w, 6), "lat_wgs84": round(lat_w, 6),
                  "lon_gcj02": lon_g, "lat_gcj02": lat_g,
                  "level": g.get("level", ""), "cached": False}
        self._cache.put_geocode(address, result)
        return result

    def reverse_geocode(self, lon_wgs84: float, lat_wgs84: float) -> dict:
        """WGS-84 坐标 -> 地址描述（内部先转 GCJ-02 再调接口）。"""
        from .coords import wgs84_to_gcj02
        lon_g, lat_g = wgs84_to_gcj02(lon_wgs84, lat_wgs84)
        key = get_amap_key(self._config_path)
        data = self._call(REVERSE_URL, {"key": key, "location": f"{lon_g},{lat_g}",
                                        "output": "json"})
        addr = (data.get("regeocode") or {}).get("formatted_address", "")
        return {"lon_wgs84": lon_wgs84, "lat_wgs84": lat_wgs84,
                "formatted_address": addr, "cached": False}

    def quota_status(self) -> dict:
        """当月真实调用次数与免费额度对照（只计真实调用，不含缓存命中）。"""
        used = self._cache.month_calls("amap_geocode")
        return {"service": "amap_geocode", "month_calls": used,
                "monthly_free_limit": MONTHLY_FREE_LIMIT,
                "remaining": MONTHLY_FREE_LIMIT - used}
