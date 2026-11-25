"""风水系统产品计算引擎（Python）。

入口统一以坐山编码入参（防 INC-4 镜像盘）。
规则来源与许可证说明见 SOURCES.md。
"""

from .almanac import LunarUnavailable, lichun_moment, lichun_year, month_index, solar_terms
from .bazhai import MinGua, mingua, mingua_of, younian
from .core import deg_to_mountain, fly, mountain_yinyang, opposite
from .feixing import Chart, StarEntry, TiguaUndecided, feixing_chart, main_pattern
from .zibai import YearSha, annual_center, annual_chart, monthly_center, year_sha

__version__ = "0.1.0"

__all__ = [
    "Chart", "StarEntry", "TiguaUndecided", "feixing_chart", "main_pattern",
    "MinGua", "mingua", "mingua_of", "younian",
    "YearSha", "annual_center", "annual_chart", "monthly_center", "year_sha",
    "LunarUnavailable", "lichun_moment", "lichun_year", "month_index", "solar_terms",
    "deg_to_mountain", "fly", "mountain_yinyang", "opposite",
    "__version__",
]
