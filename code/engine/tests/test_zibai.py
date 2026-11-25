"""流年/月紫白 + 年家煞方回归：REPORT §3.4。

- 流年中宫：2024=3、2025=2、2026=1、2027=9；
- 2026 流年九宫：中 1、乾 2、兑 3、艮 4、离 5、坎 6、坤 7、震 8、巽 9；
- 2026 年煞：太岁南（午山）、岁破北（子山）、三煞北（亥子丑）、五黄南、二黑西北。
"""

from fengshui_engine.zibai import annual_center, annual_chart, monthly_center, year_sha

PALACES = ["中", "乾", "兑", "艮", "离", "坎", "坤", "震", "巽"]


def test_annual_center_2024_2027():
    assert annual_center(2024) == 3
    assert annual_center(2025) == 2
    assert annual_center(2026) == 1
    assert annual_center(2027) == 9


def test_annual_chart_2026():
    chart = annual_chart(2026)
    assert [chart[p] for p in PALACES] == [1, 2, 3, 4, 5, 6, 7, 8, 9]


def test_annual_chart_descends_each_year():
    centers = [annual_center(y) for y in range(2024, 2033)]
    assert centers == [3, 2, 1, 9, 8, 7, 6, 5, 4]


def test_monthly_center_2026():
    """2026 丙午年（立春后）：午属子午卯酉组，寅月起八白，逐月逆减。"""
    assert monthly_center(2026, 1) == 8   # 寅月
    assert monthly_center(2026, 2) == 7   # 卯月
    assert monthly_center(2026, 3) == 6   # 辰月
    assert monthly_center(2026, 6) == 3   # 未月
    assert monthly_center(2026, 12) == 6  # 丑月


def test_monthly_center_year_groups():
    """子午卯酉年寅月起八白；辰戌丑未年寅月起五黄；寅申巳亥年寅月起二黑。"""
    assert monthly_center(2026, 1) == 8   # 午年
    assert monthly_center(2025, 1) == 2   # 巳年
    assert monthly_center(2024, 1) == 5   # 辰年
    assert monthly_center(2023, 1) == 8   # 卯年
    assert monthly_center(2022, 1) == 2   # 寅年


def test_year_sha_2026():
    sha = year_sha(2026)
    assert sha.ganzhi == "丙午"  # 2026 年干支为丙午（2025 年才是乙巳）
    assert sha.center == 1
    assert sha.taisui == "南（午山）"
    assert sha.suipo == "北（子山）"
    assert sha.sansha == "北（亥子丑）"
    assert sha.wuhuang == "南"
    assert sha.erhei == "西北"


def test_year_sha_2025():
    sha = year_sha(2025)
    assert sha.ganzhi == "乙巳"
    assert sha.center == 2
    assert sha.wuhuang == "东北"  # 流年盘五黄落艮
    assert sha.erhei == "中"
