"""历法回归：G7 立春分年边界 + G8 24 节气 HKO 全量核对。

G7（REPORT §6）：立春当日 00:00 / 03:00 / 03:55 / 04:02 / 04:10 五个时刻的
年份判定与 HKO 时刻一致。2026 年立春精确时刻为 04:02:08（lunar_python
getPrevJieQi 实测；HKO 公布 04:02）。因此：
- 04:02:00 仍在立春前 → 2025 年（乙巳）；
- 04:02:08 当刻起 → 2026 年（丙午）。
测试另含秒级边界 04:02:07 → 2025、04:02:08 → 2026，把边界钉在秒上。

G8（REPORT §6）：全部 24 节气时刻与 HKO 公布值在 ±1 分钟内。
HKO 2026 公布值（北京时间，分钟精度；来源：香港天文台《二十四节气的日期及
时间资料》，经 recatools 与 chaoshanwiki 两处对照表交叉核对一致）：
小寒 01-05 16:23、大寒 01-20 09:45、立春 02-04 04:02、雨水 02-18 23:52、
惊蛰 03-05 21:59、春分 03-20 22:46、清明 04-05 02:40、谷雨 04-20 09:39、
立夏 05-05 19:49、小满 05-21 08:37、芒种 06-05 23:48、夏至 06-21 16:25、
小暑 07-07 09:57、大暑 07-23 03:13、立秋 08-07 19:43、处暑 08-23 10:19、
白露 09-07 22:41、秋分 09-23 08:05、寒露 10-08 14:29、霜降 10-23 17:38、
立冬 11-07 17:52、小雪 11-22 15:23、大雪 12-07 10:53、冬至 12-22 04:50。
引擎给出秒级时刻；HKO 值为分钟取整，断言 |差| <= 60 秒。
"""

from datetime import datetime, timedelta

import pytest

from fengshui_engine.almanac import lichun_moment, lichun_year, month_index, solar_terms

# (节气名, HKO 公布时刻 2026, 北京时间)
HKO_2026 = [
    ("小寒", datetime(2026, 1, 5, 16, 23)),
    ("大寒", datetime(2026, 1, 20, 9, 45)),
    ("立春", datetime(2026, 2, 4, 4, 2)),
    ("雨水", datetime(2026, 2, 18, 23, 52)),
    ("惊蛰", datetime(2026, 3, 5, 21, 59)),
    ("春分", datetime(2026, 3, 20, 22, 46)),
    ("清明", datetime(2026, 4, 5, 2, 40)),
    ("谷雨", datetime(2026, 4, 20, 9, 39)),
    ("立夏", datetime(2026, 5, 5, 19, 49)),
    ("小满", datetime(2026, 5, 21, 8, 37)),
    ("芒种", datetime(2026, 6, 5, 23, 48)),
    ("夏至", datetime(2026, 6, 21, 16, 25)),
    ("小暑", datetime(2026, 7, 7, 9, 57)),
    ("大暑", datetime(2026, 7, 23, 3, 13)),
    ("立秋", datetime(2026, 8, 7, 19, 43)),
    ("处暑", datetime(2026, 8, 23, 10, 19)),
    ("白露", datetime(2026, 9, 7, 22, 41)),
    ("秋分", datetime(2026, 9, 23, 8, 5)),
    ("寒露", datetime(2026, 10, 8, 14, 29)),
    ("霜降", datetime(2026, 10, 23, 17, 38)),
    ("立冬", datetime(2026, 11, 7, 17, 52)),
    ("小雪", datetime(2026, 11, 22, 15, 23)),
    ("大雪", datetime(2026, 12, 7, 10, 53)),
    ("冬至", datetime(2026, 12, 22, 4, 50)),
]


def test_lichun_moment_2026_exact():
    assert lichun_moment(2026) == datetime(2026, 2, 4, 4, 2, 8)


@pytest.mark.parametrize("moment,expected", [
    (datetime(2026, 2, 4, 0, 0), 2025),    # G7: 00:00
    (datetime(2026, 2, 4, 3, 0), 2025),    # G7: 03:00（INC-3 旧行为误判为 2026）
    (datetime(2026, 2, 4, 3, 55), 2025),   # G7: 03:55
    (datetime(2026, 2, 4, 4, 2, 0), 2025), # G7: 04:02（仍在 04:02:08 之前）
    (datetime(2026, 2, 4, 4, 2, 7), 2025),
    (datetime(2026, 2, 4, 4, 2, 8), 2026), # 立春当刻
    (datetime(2026, 2, 4, 4, 10), 2026),   # G7: 04:10
    (datetime(2026, 2, 4, 12, 0), 2026),
    (datetime(2026, 2, 3, 23, 59), 2025),
    (datetime(2026, 2, 5, 0, 0), 2026),
])
def test_lichun_year_boundary_2026(moment, expected):
    year, exact = lichun_year(moment)
    assert year == expected, moment
    assert exact is True


def test_lichun_year_plain_dates():
    """非边界日期与 Skill 旧值一致（out_lichun.txt）。"""
    assert lichun_year(datetime(1990, 7, 1))[0] == 1990
    assert lichun_year(datetime(1985, 2, 20))[0] == 1985
    assert lichun_year(datetime(1985, 2, 3))[0] == 1984


@pytest.mark.parametrize("name,hko", HKO_2026)
def test_solar_terms_2026_vs_hko(name, hko):
    terms = dict(solar_terms(2026))
    assert name in terms, name
    diff = abs((terms[name] - hko).total_seconds())
    assert diff <= 60, (name, terms[name], hko, diff)


def test_solar_terms_2026_count_and_order():
    terms = solar_terms(2026)
    assert len(terms) == 24
    assert [n for n, _ in terms] == [n for n, _ in HKO_2026]
    moments = [t for _, t in terms]
    assert moments == sorted(moments)


def test_month_index_lichun_boundary():
    assert month_index(datetime(2026, 2, 4, 5, 0)) == (2026, 1)   # 立春后寅月
    assert month_index(datetime(2026, 2, 4, 3, 0)) == (2025, 12)  # 立春前仍丑月
    assert month_index(datetime(2026, 3, 5, 22, 0)) == (2026, 2)  # 惊蛰后卯月
    assert month_index(datetime(2026, 3, 5, 21, 0)) == (2026, 1)  # 惊蛰前仍寅月
