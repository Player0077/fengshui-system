"""性能回归：24/216 全量扫盘与单盘耗时实测。

阈值放得宽（ correctness 优先，性能只防退化）；实测数字见 TEST-REPORT.md。
"""

import time

from fengshui_engine.core import MOUNTAINS
from fengshui_engine.feixing import feixing_chart


def test_sweep_216_fast_enough():
    start = time.perf_counter()
    for yun in range(1, 10):
        for sit in MOUNTAINS:
            feixing_chart(yun=yun, sit=sit)
    elapsed = time.perf_counter() - start
    assert elapsed < 2.0, elapsed


def test_single_chart_fast_enough():
    start = time.perf_counter()
    for _ in range(1000):
        feixing_chart(yun=9, sit="子")
    elapsed = time.perf_counter() - start
    assert elapsed < 2.0, elapsed
