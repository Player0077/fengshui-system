# engine/ — 引擎代码目录

> 状态（2026-11-25）：**引擎已实现并通过回归（80 测试全绿）。**
> 飞星 / 八宅 / 命卦 / 流年流月紫白 / 历法（立春精确时刻 + 24 节气）均已落地；
> G4/G5 全绿，G7/G8 全绿；替卦分支未裁决、未实现（显式拒绝）。
> 来源与许可证说明见 `SOURCES.md`，测试报告见 `TEST-REPORT.md`。

## 1. 引擎来源（已核对的引用）

主规则来源为 voidforall/fengshui.skill 的 `lib/kanyu/`（MIT），锁定 commit：

- 上游仓库：<https://github.com/voidforall/fengshui.skill>
- Commit：`a17780098a4a6bfb5336d044d79f96f0151e32fc`（v3.2.1，2026-11-24 Merge PR #29）
- License：MIT（Copyright 2026 voidforall）
- 飞星口径以 G6 典籍裁决为准：`~/workspace/fengshui-eval/G6_RULING.md`
  （Skill 对，Calc 错；山星/向星入中为 5 均借本山本身阴阳，阳顺阴逆）

**本轮决策：按 Skill 实现重写，不直接 vendor 上游代码**（理由见 `SOURCES.md` §2：
F-3 修复做进本体、只取 lane 范围、规则已有书面断言、许可证更干净）。
`fengshui_engine/` 全部代码均为按规则文档重写的新代码，未复制上游任何文件；
规则思想来源已在 `SOURCES.md` §3 署名。FengShuiCalculators 的 `flyingstars.js`
仅作对照阅读，未复制（许可证矛盾未澄清 + INC-1，G1 未闭合前不得引入）。

| 文件 | 职责 | 规则来源 |
|---|---|---|
| `fengshui_engine/core.py` | 24 山 / 洛书飞泊 / 元运 / 干支 | G6 Q1 阴阳表 |
| `fengshui_engine/feixing.py` | 玄空飞星（含格局判定、兼向提示） | G6 §5 定稿规则 |
| `fengshui_engine/bazhai.py` | 命卦 / 游年（八宅） | 《八宅明镜》口径、REPORT §3.3 |
| `fengshui_engine/zibai.py` | 流年 / 月紫白、年家煞方 | REPORT §3.4 |
| `fengshui_engine/almanac.py` | 立春分年（精确时刻，INC-3 已修）、节气时刻、节气月 | lunar_python 精确交节时刻 |
| `fengshui_engine/__init__.py` | 公共 API 导出 | — |

评估依据：`~/workspace/fengshui-eval/REPORT.md` §1、§3、§4；引擎选型与缺陷说明见上级目录 `../README.md`。

## 2. 本轮已落地的修复与裁决落实

- **INC-1 / G6（已裁决）**：山星入中为 5 借坐山本身阴阳（阳顺阴逆），向星入中为 5
  借向首本身阴阳；`star_direction()` 按此实现，G5 以 G6 §6.2 全表为断言。
- **INC-3 / F-3（已修）**：立春分年不再用 lunar_python 的按日返回值
  （实测 2026-02-04 03:00 误判为丙午年）；改取精确交节时刻（立春
  2026-02-04 04:02:08）逐秒比较，G7 五时刻 + 秒级边界全绿。
- **INC-4（已防）**：入口统一以坐山编码入参，内部再换算向首；镜像盘回归已钉住。
- **替卦 + 五入中（未裁决、未实现）**：G6_RULING §7 未决；`tigua=True` 显式抛
  `TiguaUndecided`，不得悄悄按任一口径实现。

## 3. 使用

```bash
pip install -r requirements.txt   # lunar_python>=1.4（仅历法需要）
python3 -m pytest tests/ -q       # 80 测试
```

```python
from fengshui_engine import feixing_chart, main_pattern, mingua_of, lichun_year

ch = feixing_chart(yun=9, sit="子")   # 九运坐子向午（A2）
main_pattern(ch)                      # '双星到坐'
mingua_of(1990, "m").gua             # '坎'
lichun_year(__import__("datetime").datetime(2026, 2, 4, 3, 0))  # (2025, True)
```

## 4. 入口约定（防 INC-4 镜像盘）

- **统一以坐山编码入参，内部再换算向首。**
- 背景：Skill 飞星入口以坐山入参，Calc 以向首编码入参。“坐子向午”在 Calc 必须传 facing=S2（午），传 N2 得到的是镜像宅坐午向子（已实测验证，9 宫中山向互换 8 宫）。本系统所有入口（CLI、API、前端调用）一律只接受坐山编码；任何需要向首的内部计算，由引擎封装层换算，不得要求调用方传向首。
- 回归锚点：A1（八运坐子向午）、A2（九运坐子向午）、A3（八运坐乾向巽）三案九宫全表，另加九运坐午向子对照盘；数值见评估报告 §3.2。

## 5. 文件登记

> 本节登记本目录的引擎文件。按规则重写的文件注明“重写”，不冒充上游原文件。

| 文件 | 来源 | Commit / 版本 | 引入日期 |
|---|---|---|---|
| `fengshui_engine/core.py` | 按 G6 Q1 / REPORT 规则重写 | — | 2026-11-25 |
| `fengshui_engine/feixing.py` | 按 G6 §5 定稿规则重写 | — | 2026-11-25 |
| `fengshui_engine/bazhai.py` | 按《八宅明镜》口径 / REPORT §3.3 重写 | — | 2026-11-25 |
| `fengshui_engine/zibai.py` | 按 REPORT §3.4 重写 | — | 2026-11-25 |
| `fengshui_engine/almanac.py` | 重写（含 INC-3 精确时刻修复） | lunar_python 1.4.9 | 2026-11-25 |
| `fengshui_engine/__init__.py` | 新写 | v0.1.0 | 2026-11-25 |
| `tests/`（6 文件，80 测试） | 新写（TDD 先行） | — | 2026-11-25 |
| `SOURCES.md` / `TEST-REPORT.md` / `requirements.txt` | 新写 | — | 2026-11-25 |
