"""G4 回归：A1/A2/A3 三案九宫全表 + 九运坐午向子对照盘。

期望值来源（REPORT §3.2、G6_RULING §3.1 Q3/Q4）：
- A1 八运坐子向午、A2 九运坐子向午、A3 八运坐乾向巽：REPORT §3.2 全表。
- 对照盘九运坐午向子：G6 Q4「九运挨星，四到山，五到向，飞星山顺向逆」；
  九宫数值由洛书飞泊 + G6 规则逐宫推导（推导脚本 /tmp/fengshui-scratch/derive.py，
  山星入中 4 顺飞、向星入中 5 借向首子阴逆飞），格局为双星到向 + 向星反吟。
- 丙山壬向九运：G6 §3.1「九运挨星，四到山，五到向，飞星山逆向顺」，
  山星入中 4 逆飞、向星入中 5 借向首壬阳顺飞，格局为双星到坐 + 向星伏吟。

宫序统一为：中 乾 兑 艮 离 坎 坤 震 巽。
"""

import pytest

from fengshui_engine.feixing import feixing_chart, main_pattern

PALACES = ["中", "乾", "兑", "艮", "离", "坎", "坤", "震", "巽"]


def as_row(chart):
    return [chart[p] for p in PALACES]


# ---------------- A1：八运坐子向午 ----------------

def test_a1_yunpan():
    ch = feixing_chart(yun=8, sit="子")
    assert as_row(ch.yunpan) == [8, 9, 1, 2, 3, 4, 5, 6, 7]


def test_a1_shanpan():
    ch = feixing_chart(yun=8, sit="子")
    assert as_row(ch.shan) == [4, 5, 6, 7, 8, 9, 1, 2, 3]


def test_a1_xiangpan():
    ch = feixing_chart(yun=8, sit="子")
    assert as_row(ch.xiang) == [3, 2, 1, 9, 8, 7, 6, 5, 4]


def test_a1_pattern_shuangxing_daoxiang():
    ch = feixing_chart(yun=8, sit="子")
    assert main_pattern(ch) == "双星到向"


# ---------------- A2：九运坐子向午（INC-1 / G6 已裁决：Skill 对） ----------------

def test_a2_yunpan():
    ch = feixing_chart(yun=9, sit="子")
    assert as_row(ch.yunpan) == [9, 1, 2, 3, 4, 5, 6, 7, 8]


def test_a2_shanpan_skill_not_calc():
    """山星入中为 5，借坐山子（阴）逆飞。Calc 顺飞盘
    [5, 6, 7, 8, 9, 1, 2, 3, 4] 在此必须失败（G6 裁决：Calc 错）。"""
    ch = feixing_chart(yun=9, sit="子")
    assert as_row(ch.shan) == [5, 4, 3, 2, 1, 9, 8, 7, 6]
    assert ch.shan_entry.forward is False
    assert ch.shan_entry.by == "子"


def test_a2_xiangpan():
    ch = feixing_chart(yun=9, sit="子")
    assert as_row(ch.xiang) == [4, 5, 6, 7, 8, 9, 1, 2, 3]


def test_a2_pattern_shuangxing_daozuo_plus_fanyin():
    ch = feixing_chart(yun=9, sit="子")
    assert main_pattern(ch) == "双星到坐"
    assert any("山星反吟" in p for p in ch.patterns)
    assert not any("上山下水" in p for p in ch.patterns)


# ---------------- A3：八运坐乾向巽 ----------------

def test_a3_full():
    ch = feixing_chart(yun=8, sit="乾")
    assert as_row(ch.yunpan) == [8, 9, 1, 2, 3, 4, 5, 6, 7]
    assert as_row(ch.shan) == [9, 8, 7, 6, 5, 4, 3, 2, 1]
    assert as_row(ch.xiang) == [7, 6, 5, 4, 3, 2, 1, 9, 8]
    assert main_pattern(ch) == "旺山旺向"


# ---------------- 对照盘：九运坐午向子（向星入中为 5） ----------------

def test_mirror_jiuyun_zuowu_full():
    ch = feixing_chart(yun=9, sit="午")
    assert as_row(ch.yunpan) == [9, 1, 2, 3, 4, 5, 6, 7, 8]
    assert as_row(ch.shan) == [4, 5, 6, 7, 8, 9, 1, 2, 3]
    assert as_row(ch.xiang) == [5, 4, 3, 2, 1, 9, 8, 7, 6]
    assert ch.shan_entry.center == 4 and ch.shan_entry.forward is True
    assert ch.xiang_entry.center == 5 and ch.xiang_entry.forward is False
    assert main_pattern(ch) == "双星到向"
    assert any("向星反吟" in p for p in ch.patterns)


def test_mirror_jiuyun_bingshan_full():
    """九运丙山壬向：山星入中 4 逆飞、向星入中 5 借向首壬（阳）顺飞。"""
    ch = feixing_chart(yun=9, sit="丙")
    assert as_row(ch.shan) == [4, 3, 2, 1, 9, 8, 7, 6, 5]
    assert as_row(ch.xiang) == [5, 6, 7, 8, 9, 1, 2, 3, 4]
    assert ch.shan_entry.forward is False
    assert ch.xiang_entry.forward is True
    assert main_pattern(ch) == "双星到坐"
    assert any("向星伏吟" in p for p in ch.patterns)


def test_g6_q2_shanzi_wuxiang_rule():
    """G6 Q2 明文：子山午向遇五为己阴土逆行；乾山巽向遇五为戊阳土顺行。
    此处验乾山巽向四运（山星入中为 5，坐山乾阳 → 顺飞）。"""
    ch = feixing_chart(yun=4, sit="乾")
    assert ch.shan_entry.center == 5
    assert ch.shan_entry.forward is True
    assert ch.shan_entry.by == "乾"
