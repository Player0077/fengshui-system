"""八宅命卦回归：REPORT §3.3 四例 + 五寄宫。

期望值来源：REPORT §3.3（Skill 单实现 + 自测；G9 命卦外部对照仍未做，
见 TEST-REPORT.md——本文件只锁定 REPORT 已刊数值，不冒充外部核对）。
"""

import pytest

from fengshui_engine.bazhai import east_west, mingua, mingua_of, younian

# (性别, 年, 月, 日, 命卦数, 卦名, 东西四命, {游年名: 方位卦})
CASES = [
    ("m", 1990, 1, "坎", "东四",
     {"生气": "巽", "延年": "离", "天医": "震", "伏位": "坎",
      "祸害": "兑", "六煞": "乾", "五鬼": "艮", "绝命": "坤"}),
    ("f", 1990, 8, "艮", "西四",
     {"生气": "坤", "延年": "兑", "天医": "乾", "伏位": "艮",
      "祸害": "离", "六煞": "震", "五鬼": "坎", "绝命": "巽"}),
    ("m", 1985, 6, "乾", "西四",
     {"生气": "兑", "延年": "坤", "天医": "艮", "伏位": "乾",
      "祸害": "巽", "六煞": "坎", "五鬼": "震", "绝命": "离"}),
    ("f", 1985, 9, "离", "东四",
     {"生气": "震", "延年": "坎", "天医": "巽", "伏位": "离",
      "祸害": "艮", "六煞": "坤", "五鬼": "兑", "绝命": "乾"}),
]


@pytest.mark.parametrize("gender,year,number,gua,group,younian_map", CASES)
def test_report_cases(gender, year, number, gua, group, younian_map):
    mg = mingua_of(year, gender)
    assert mg.number == number
    assert mg.gua == gua
    assert mg.group == group
    assert mg.year == year
    assert younian(gua) == younian_map


def test_male_raw_five_lodges_in_kun():
    """男命 raw 5 寄坤：1995 年（1995 % 9 == 6）。"""
    mg = mingua_of(1995, "m")
    assert mg.raw == 5
    assert mg.number == 2 and mg.gua == "坤"
    assert mg.jigong == "男命五寄坤"


def test_female_raw_five_lodges_in_gen():
    """女命 raw 5 寄艮：1990 年女命（REPORT §3.3 第二例）。"""
    mg = mingua_of(1990, "f")
    assert mg.raw == 5
    assert mg.number == 8 and mg.gua == "艮"
    assert mg.jigong == "女命五寄艮"


def test_mingua_raw_values():
    assert mingua(1990, "m") == 1
    assert mingua(1990, "f") == 8
    assert mingua(1985, "m") == 6
    assert mingua(1985, "f") == 9


def test_east_west_groups():
    for gua in ("坎", "离", "震", "巽"):
        assert east_west(gua) == "东四"
    for gua in ("乾", "坤", "艮", "兑"):
        assert east_west(gua) == "西四"


def test_younian_covers_eight_palaces():
    """游年八方各占一宫，不重不漏。"""
    for gua in ("乾", "坎", "艮", "震", "巽", "离", "坤", "兑"):
        table = younian(gua)
        assert sorted(table.values()) == sorted(
            ["乾", "坎", "艮", "震", "巽", "离", "坤", "兑"])
        assert table["伏位"] == gua


def test_invalid_gender():
    with pytest.raises(ValueError):
        mingua_of(1990, "x")
