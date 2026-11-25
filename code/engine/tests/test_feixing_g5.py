"""G5 回归：24/216 全量扫盘。

断言来源：
- 山星入中为 5 的 24 组：G6_RULING.md §6.2 全表（逐条与沈氏《挨星图》核对），
  (元运, 坐山, 向首, 坐山阴阳, 正确飞法) 全量硬编码。
- 向星入中为 5 的 24 组：同法推导（向星 5 借向首本身阴阳；两库一致、G6 §6.2 末段
  要求同扫），方向逐组与 G6 Q4 两条明文抽查一致：
  九运午山子向向逆、九运丙山壬向向顺；另 22 组由推导脚本与 G6 山星表同法算出
  （推导脚本 /tmp/fengshui-scratch/derive.py；该脚本的山星 24 组与 G6 §6.2
  逐项一致 True，以此验证推导方法本身）。
- 五运 24 山均不命中（运盘中宫即 5，坐宫/向宫之星必非 5）。
"""

from fengshui_engine.core import MOUNTAINS, opposite
from fengshui_engine.feixing import feixing_chart

# (元运, 坐山, 向首, 坐山阴阳, 顺飞?) —— G6_RULING §6.2 全表
MOUNTAIN_FIVE_24 = [
    (1, "丙", "壬", "+", True),
    (1, "午", "子", "-", False),
    (1, "丁", "癸", "-", False),
    (2, "丑", "未", "-", False),
    (2, "艮", "坤", "+", True),
    (2, "寅", "申", "+", True),
    (3, "庚", "甲", "+", True),
    (3, "酉", "卯", "-", False),
    (3, "辛", "乙", "-", False),
    (4, "戌", "辰", "-", False),
    (4, "乾", "巽", "+", True),
    (4, "亥", "巳", "+", True),
    (6, "辰", "戌", "-", False),
    (6, "巽", "乾", "+", True),
    (6, "巳", "亥", "+", True),
    (7, "甲", "庚", "+", True),
    (7, "卯", "酉", "-", False),
    (7, "乙", "辛", "-", False),
    (8, "未", "丑", "-", False),
    (8, "坤", "艮", "+", True),
    (8, "申", "寅", "+", True),
    (9, "壬", "丙", "+", True),
    (9, "子", "午", "-", False),
    (9, "癸", "丁", "-", False),
]

# (元运, 坐山, 向首, 向首阴阳, 顺飞?) —— 向星入中为 5 的 24 组
FACING_FIVE_24 = [
    (1, "壬", "丙", "+", True),
    (1, "子", "午", "-", False),
    (1, "癸", "丁", "-", False),
    (2, "未", "丑", "-", False),
    (2, "坤", "艮", "+", True),
    (2, "申", "寅", "+", True),
    (3, "甲", "庚", "+", True),
    (3, "卯", "酉", "-", False),
    (3, "乙", "辛", "-", False),
    (4, "辰", "戌", "-", False),
    (4, "巽", "乾", "+", True),
    (4, "巳", "亥", "+", True),
    (6, "戌", "辰", "-", False),
    (6, "乾", "巽", "+", True),
    (6, "亥", "巳", "+", True),
    (7, "庚", "甲", "+", True),
    (7, "酉", "卯", "-", False),
    (7, "辛", "乙", "-", False),
    (8, "丑", "未", "-", False),
    (8, "艮", "坤", "+", True),
    (8, "寅", "申", "+", True),
    (9, "丙", "壬", "+", True),
    (9, "午", "子", "-", False),
    (9, "丁", "癸", "-", False),
]


def test_mountain_five_24_groups_match_g6_table():
    for yun, sit, facing, yinyang, forward in MOUNTAIN_FIVE_24:
        ch = feixing_chart(yun=yun, sit=sit)
        assert ch.facing == facing, (yun, sit)
        assert ch.shan_entry.center == 5, (yun, sit)
        assert ch.shan_entry.by == sit, (yun, sit)
        assert ch.shan_entry.forward is forward, (yun, sit, "G6 正确飞法")


def test_mountain_five_exactly_24_in_216():
    hits = []
    for yun in range(1, 10):
        for sit in MOUNTAINS:
            ch = feixing_chart(yun=yun, sit=sit)
            if ch.shan_entry.center == 5:
                hits.append((yun, sit))
    assert len(hits) == 24
    assert set(hits) == {(y, s) for y, s, _, _, _ in MOUNTAIN_FIVE_24}
    assert not any(y == 5 for y, _ in hits), "五运无山星入中为 5"


def test_facing_five_24_groups():
    for yun, sit, facing, yinyang, forward in FACING_FIVE_24:
        ch = feixing_chart(yun=yun, sit=sit)
        assert ch.facing == facing, (yun, sit)
        assert ch.xiang_entry.center == 5, (yun, sit)
        assert ch.xiang_entry.by == facing, (yun, sit)
        assert ch.xiang_entry.forward is forward, (yun, sit)


def test_facing_five_exactly_24_in_216():
    hits = []
    for yun in range(1, 10):
        for sit in MOUNTAINS:
            ch = feixing_chart(yun=yun, sit=sit)
            if ch.xiang_entry.center == 5:
                hits.append((yun, sit))
    assert len(hits) == 24
    assert set(hits) == {(y, s) for y, s, _, _, _ in FACING_FIVE_24}
    assert not any(y == 5 for y, _ in hits), "五运无向星入中为 5"


def test_full_sweep_216_all_charts_valid():
    """216 盘全部可算、每宫三星 1–9、主格局至多一个。"""
    for yun in range(1, 10):
        for sit in MOUNTAINS:
            ch = feixing_chart(yun=yun, sit=sit)
            for chart in (ch.yunpan, ch.shan, ch.xiang):
                assert sorted(chart.values()) == list(range(1, 10))
            mains = [p for p in ch.patterns if "当令" in p]
            assert len(mains) <= 1, (yun, sit, mains)
