# 引擎来源说明（SOURCES.md）

- 日期：2026-11-25（北京时间）
- 结论：**按 Skill 实现重写，不直接 vendor 上游代码。** 本目录 `fengshui_engine/` 全部
  代码均为按规则文档重写的新代码，未复制 `voidforall/fengshui.skill` 的任何文件。

## 1. 规则来源（出处）

| 规则 | 来源 |
|---|---|
| 飞星顺逆总则、二十四山阴阳表、五入中借本山阴阳 | 沈竹礽《沈氏玄空学》卷四「九宫挨星掌诀」（G6_RULING.md §3.1 引文 Q1/Q2，中华典藏网在线转录本） |
| 山星入中为 5 的 24 组正确飞法 | G6_RULING.md §6.2 全表（逐条与沈氏《挨星图》核对） |
| 向星入中为 5 的 24 组 | G6_RULING.md §6.2 末段（两库一致、与沈氏一致）；方向由向首阴阳表推导，九运两组以 Q4 明文抽查 |
| A1/A2/A3 九宫全表、格局、流年/月紫白、年煞、命卦四例 | REPORT.md §3.2–§3.4（评估轮实测表） |
| 游年歌诀、命卦公式、五寄宫 | 《八宅明镜》传统口径（经 Skill `bazhai.py` 的规则表述转述；歌诀与公式本身为传统内容） |
| 24 节气 HKO 2026 公布值 | 香港天文台《二十四节气的日期及时间资料》（本轮以 browser.search 交叉核对 recatools 与 chaoshanwiki 两处对照表，一致） |
| 历法精确时刻接口 | `lunar_python` 1.4.9（`Solar.getLunar().getPrevJieQi / getNextJieQi` 秒级交节时刻） |

## 2. 为什么选重写，不选 vendor

任务允许二选一。本轮选重写，理由：

1. **F-3 修复是第一项改动。** 旧 README §3 规则 5 要求 vendor 后第一项改动就是立春
   按精确时刻翻年；重写把精确时刻判定做进 `almanac.lichun_year` 的本体内，
   不是打在 vendor 代码上的补丁，INC-3 不会随一次上游同步被带回来。
2. **只取 lane 范围。** 本 lane 只做飞星 / 八宅 / 历法 / 紫白；上游 `lib/kanyu/`
   还含择日、八字、CLI、渲染等不在本轮范围的模块，整包 vendor 会把范围外代码
   冻进引擎目录，重写只含 in-scope 的纯函数，审计面更小。
3. **规则已全部有书面断言。** G6 裁决 + REPORT 实测表已把飞星口径钉死到逐宫数字，
   重写可直接以这些表为回归断言验证，不依赖“抄对了上游代码”这一前提。
4. **许可证更干净。** 重写不复制上游代码，不触发 MIT 的复制分发义务；
   但规则思想来源仍须署名（见 §3），且 `lunar_python` 作为运行时依赖保留其
   自身许可证（见 §4）。

## 3. 署名（attribution）

- 飞星 / 八宅 / 紫白的规则表述参考了 voidforall/fengshui.skill（MIT，
  Copyright 2026 voidforall，commit `a17780098a4a6bfb5336d044d79f96f0151e32fc`，
  v3.2.1）的 `lib/kanyu/`（`feixing.py`、`bazhai.py`、`zibai.py`、`core.py`、
  `almanac.py`）——仅作规则对照阅读，未复制代码。
- 本引擎的飞星顺逆规则以 G6_RULING.md 的典籍裁决为准，与 Skill 一致；
  与 Skill 不一致之处（如立春分年）以本引擎的精确时刻实现为准，见 TEST-REPORT.md。
- FengShuiCalculators 的 `flyingstars.js` 仅作对照阅读，未复制（许可证
  MIT/Apache-2.0 矛盾未澄清 + INC-1，见 REPORT §1.1/§3.5；G1 未闭合前不得引入）。

## 4. 依赖

- `lunar_python>=1.4`：唯一运行时第三方依赖（历法精确时刻）。未安装时
  `almanac` 各函数抛 `LunarUnavailable`，不猜数兜底；飞星 / 八宅 / 紫白
  为纯标准库，不依赖它。
- `pytest>=9`：仅开发测试依赖，不进引擎运行路径。
- 安装：`pip install -r requirements.txt`（本机实测：lunar_python 1.4.9、
  pytest 9.2.0，Python 3.12.3）。
