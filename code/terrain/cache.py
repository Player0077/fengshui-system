"""SQLite 缓存（地址 -> 坐标永久缓存；DEM 瓦片 30 天；高程点查随区域分析缓存）。

缓存位置：terrain/cache/terrain_cache.sqlite3（本地缓存，不进仓库）。
表：
- geocode_cache(address TEXT PK, result_json TEXT, calls INTEGER, updated_at TEXT)
  地址 -> 坐标永久缓存（DRAGON_VEIN_MAP_PLAN.md §4）。
- elevation_cache(lat REAL, lon REAL, dataset TEXT, result_json TEXT, updated_at TEXT,
  PRIMARY KEY(lat, lon, dataset))  单点高程缓存，不重复调接口。
- quota_log(service TEXT, yyyymm TEXT, calls INTEGER, PRIMARY KEY(service, yyyymm))
  月度调用计数，用于核对免费额度（高德个人 15 万次/月）。
"""
import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path

DEFAULT_DB = Path(__file__).resolve().parent / "cache" / "terrain_cache.sqlite3"

_SCHEMA = """
CREATE TABLE IF NOT EXISTS geocode_cache (
    address TEXT PRIMARY KEY, result_json TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS elevation_cache (
    lat REAL NOT NULL, lon REAL NOT NULL, dataset TEXT NOT NULL,
    result_json TEXT NOT NULL, updated_at TEXT NOT NULL,
    PRIMARY KEY (lat, lon, dataset));
CREATE TABLE IF NOT EXISTS quota_log (
    service TEXT NOT NULL, yyyymm TEXT NOT NULL, calls INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (service, yyyymm));
"""


def _connect(db_path: Path | None) -> sqlite3.Connection:
    p = Path(db_path) if db_path else DEFAULT_DB
    p.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(p))
    conn.executescript(_SCHEMA)
    return conn


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


class TerrainCache:
    def __init__(self, db_path: Path | None = None):
        self.db_path = Path(db_path) if db_path else DEFAULT_DB

    def get_geocode(self, address: str) -> dict | None:
        with _connect(self.db_path) as c:
            row = c.execute("SELECT result_json FROM geocode_cache WHERE address=?",
                            (address,)).fetchone()
        return json.loads(row[0]) if row else None

    def put_geocode(self, address: str, result: dict) -> None:
        with _connect(self.db_path) as c:
            c.execute("INSERT OR REPLACE INTO geocode_cache VALUES (?,?,?)",
                      (address, json.dumps(result, ensure_ascii=False), _now()))

    def get_elevation(self, lat: float, lon: float, dataset: str) -> dict | None:
        with _connect(self.db_path) as c:
            row = c.execute(
                "SELECT result_json FROM elevation_cache WHERE lat=? AND lon=? AND dataset=?",
                (round(lat, 6), round(lon, 6), dataset)).fetchone()
        return json.loads(row[0]) if row else None

    def put_elevation(self, lat: float, lon: float, dataset: str, result: dict) -> None:
        with _connect(self.db_path) as c:
            c.execute("INSERT OR REPLACE INTO elevation_cache VALUES (?,?,?,?,?)",
                      (round(lat, 6), round(lon, 6), dataset,
                       json.dumps(result, ensure_ascii=False), _now()))

    def count_call(self, service: str) -> int:
        """记录一次真实外部调用，返回当月累计次数（只计真实调用，缓存命中不计）。"""
        yyyymm = datetime.now(timezone.utc).strftime("%Y%m")
        with _connect(self.db_path) as c:
            c.execute("INSERT INTO quota_log VALUES (?,?,1) "
                      "ON CONFLICT(service, yyyymm) DO UPDATE SET calls=calls+1",
                      (service, yyyymm))
            row = c.execute("SELECT calls FROM quota_log WHERE service=? AND yyyymm=?",
                            (service, yyyymm)).fetchone()
        return int(row[0])

    def month_calls(self, service: str, yyyymm: str | None = None) -> int:
        yyyymm = yyyymm or datetime.now(timezone.utc).strftime("%Y%m")
        with _connect(self.db_path) as c:
            row = c.execute("SELECT calls FROM quota_log WHERE service=? AND yyyymm=?",
                            (service, yyyymm)).fetchone()
        return int(row[0]) if row else 0
