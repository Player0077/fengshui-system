"""入口约定回归：防 INC-4 镜像盘 + 替卦未裁决。

- 系统入口统一以坐山编码入参，内部再换算向首（REPORT §4 / engine README §4）。
- 坐子向午与坐午向子互为镜像：九宫中山星向星互换（REPORT §3.1 约定陷阱实测）。
- 替卦分支：G6_RULING §7 未裁决——tigua=True 必须显式拒绝，不得悄悄实现。
"""

import pytest

from fengshui_engine.core import deg_to_mountain
from fengshui_engine.feixing import TiguaUndecided, feixing_chart


def test_entry_is_sitting_mountain():
    ch = feixing_chart(yun=9, sit="子")
    assert ch.sit == "子"
    assert ch.facing == "午"
    assert ch.sit_palace == "坎"
    assert ch.face_palace == "离"


def test_mirror_chart_swaps_shan_xiang():
    """坐午向子是坐子向午的镜像盘：山星/向星九宫互换（REPORT §3.1）。"""
    a = feixing_chart(yun=9, sit="子")
    b = feixing_chart(yun=9, sit="午")
    assert b.shan == a.xiang
    assert b.xiang == a.shan
    assert b.yunpan == a.yunpan


def test_invalid_sitting_mountain():
    with pytest.raises(ValueError):
        feixing_chart(yun=9, sit="X")
    with pytest.raises(ValueError):
        feixing_chart(yun=9, sit="子午")


def test_invalid_yun():
    with pytest.raises(ValueError):
        feixing_chart(yun=0, sit="子")
    with pytest.raises(ValueError):
        feixing_chart(yun=10, sit="子")


def test_deg_to_mountain():
    assert deg_to_mountain(180.0) == ("午", 0.0)
    assert deg_to_mountain(182.5) == ("午", 2.5)
    assert deg_to_mountain(0.0) == ("子", 0.0)
    assert deg_to_mountain(345.0) == ("壬", 0.0)


def test_tigua_explicitly_undecided():
    """替卦 + 五入中未裁决（G6_RULING §7）：不得悄悄实现，必须显式拒绝。"""
    with pytest.raises(TiguaUndecided, match="未裁决"):
        feixing_chart(yun=9, sit="子", tigua=True)
    # 下卦正向不受影响
    ch = feixing_chart(yun=9, sit="子", tigua=False)
    assert ch.tigua is False
