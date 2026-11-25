"""历法：立春分年（精确时刻）、节气时刻、节气月。

INC-3 修复（REPORT §3.4 / §3.5 F-3）：
lunar_python 的 getYearInGanZhiByLiChun() 是按日翻年——2026-02-04 03:00
（立春 04:02:08 之前）仍返回丙午年，立春当日凌晨约 4 小时窗口错划一年。
本模块不采用该返回值，改为取 lunar_python 的精确交节时刻
（getPrevJieQi / getNextJieQi，秒级）再与查询时刻逐秒比较。

依赖：lunar_python>=1.4（REPORT §4 主历法）。未安装时不猜数兜底，
直接抛 LunarUnavailable（与 Skill F-6 的明示降级一致，但本引擎不提供
2 月 4 日近似值——近似值会静默污染命卦年份）。

全部时刻均为北京时间（UTC+8）naive datetime。
"""

from __future__ import annotations

import datetime as _dt
from functools import lru_cache

from .core import ZHI

try:
    from lunar_python import Solar  # type: ignore

    HAS_LUNAR = True
except ImportError:  # pragma: no cover - 取决于环境
    Solar = None
    HAS_LUNAR = False


class LunarUnavailable(RuntimeError):
    """需要 lunar_python 而未安装。"""

    def __init__(self):
        super().__init__("此命令需要历法库：pip install lunar_python")


def require_lunar() -> None:
    if not HAS_LUNAR:
        raise LunarUnavailable()


def _parse_ymdhms(s: str) -> _dt.datetime:
    return _dt.datetime.strptime(s, "%Y-%m-%d %H:%M:%S")


def _jieqi_moment(d: _dt.datetime, name: str) -> _dt.datetime | None:
    """取 d 当日前后交节中名为 name 的那个的精确时刻（秒级），无则 None。"""
    lu = Solar.fromYmdHms(d.year, d.month, d.day, d.hour, d.minute, d.second).getLunar()
    for jq in (lu.getPrevJieQi(True), lu.getNextJieQi(True)):
        if jq.getName() == name:
            return _parse_ymdhms(jq.getSolar().toYmdHms())
    return None


@lru_cache(maxsize=64)
def lichun_moment(year: int) -> _dt.datetime:
    """当年立春精确时刻（北京时间，秒级）。"""
    require_lunar()
    for day in (4, 5, 3):
        m = _jieqi_moment(_dt.datetime(year, 2, day, 12, 0, 0), "立春")
        if m is not None and m.year == year:
            return m
    # 兜底：节气表扫描
    lu = Solar.fromYmdHms(year, 2, 4, 12, 0, 0).getLunar()
    for _key, jq in lu.getJieQiTable().items():
        try:
            if jq.getName() == "立春":
                m = _parse_ymdhms(jq.getSolar().toYmdHms())
                if m.year == year:
                    return m
        except Exception:
            continue
    raise RuntimeError(f"无法取得 {year} 年立春时刻")


def lichun_year(d: _dt.date | _dt.datetime) -> tuple[int, bool]:
    """返回 (以立春为界的年份, 是否精确)。精确：按立春精确时刻判定。

    立春当刻（含）起算新年，当刻之前算旧年。date 对象按当日 00:00 计。
    """
    if isinstance(d, _dt.datetime):
        moment = d
    else:
        moment = _dt.datetime(d.year, d.month, d.day)
    lichun = lichun_moment(moment.year)
    year = moment.year if moment >= lichun else moment.year - 1
    return year, True


@lru_cache(maxsize=16)
def solar_terms(year: int) -> list[tuple[str, _dt.datetime]]:
    """当年 24 节气 [(名, 精确时刻)]，按小寒→冬至顺序。"""
    require_lunar()
    terms: list[tuple[str, _dt.datetime]] = []
    probe = _dt.datetime(year, 1, 1, 12, 0, 0)
    seen: set[str] = set()
    for _ in range(40):  # 上限防死循环；正常 24 步收齐
        lu = Solar.fromYmdHms(
            probe.year, probe.month, probe.day, probe.hour, probe.minute, probe.second
        ).getLunar()
        jq = lu.getNextJieQi(True)
        moment = _parse_ymdhms(jq.getSolar().toYmdHms())
        if moment.year != year:
            break
        if jq.getName() in seen:
            break
        seen.add(jq.getName())
        terms.append((jq.getName(), moment))
        if len(terms) == 24:
            break
        probe = moment + _dt.timedelta(days=2)
    if len(terms) != 24:
        raise RuntimeError(f"{year} 年只取到 {len(terms)} 个节气")
    return terms


def month_index(d: _dt.datetime) -> tuple[int, int]:
    """返回 (立春年, 节气月序 寅=1 … 丑=12)。按精确交节时刻判定。"""
    y, _ = lichun_year(d)
    require_lunar()
    mz = Solar.fromYmdHms(d.year, d.month, d.day, d.hour, d.minute, 0).getLunar().getMonthZhiExact()
    return y, (ZHI.index(mz) - 2) % 12 + 1
