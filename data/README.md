# 断语库说明（data/）

- 版本：库 `v0.3.1-verification-20261218`（SCHEMA v0.2.0 字段定义不变；2026-11-25 出处核对轮 + 2026-12-18 续核轮）
- 状态：**全量 206 条已建**（见 `library/`：飞星 81 + 格局 10 + 八宅 64 + 九星/流年/择日 51），
  2026-12-18 续核轮后 189 条 verified、17 条待核对（G11 现 189/206，未全绿；见 `library/VERIFICATION-REPORT.md` 2026-12-18 章节）；`samples/flying-stars-10.json` 仍为 10 条样本，status 未改。
- 格式：JSON，字段定义见 `samples/SCHEMA.md`。每条断语必须有全部 8 个字段：
  `id`、`type`、`combination`、`text`、`source`、`school`、`status`、`verified_against`。

## 来源

断语库**自建，没有任何现成开源断语库可用**。评估报告（`~/workspace/fengshui-eval/REPORT.md` §4）
已确认：各开源库或无断语、或只有简化规则断语、或解释文本依赖外部文本表且准确性未验证，
均不得直接采信。本库的整理来源为公版古籍，包括但不限于：

- 《葬书》《青囊经》《青囊序》《天玉经》《撼龙经》
- 《沈氏玄空学》《八宅明镜》《协纪辨方书》《地理五诀》《紫白诀》《宅经》

以上均为古代公版，无版权问题。正式建库时逐条整理、逐条标注出处与流派。

## 门禁 G11 要求（REPORT §6）

- 每条断语标注古籍出处（`source`）与流派（`school`）。
- 抽查 20 条可追溯到原文。
- 当前状态：🟡 部分（G11 未全绿，现 189/206）。189 条已标注出处/历法依据并改 verified，17 条保持待核对（全在 nine-stars-annual：9 条项目状态/Calc 对照无法复现，8 条节气历法已核但含 Calc 对照值无法复现）；locator 清单与逐条卡点见 `library/VERIFICATION-REPORT.md` 2026-12-18 章节；全量出处未满。
- 样本条目的 `source` 凡未核对到具体篇章者一律写“待核对”，**不许编页码、不许编篇章**；
  `status` 只能是 `sample`、`待核对` 或 `verified`（`verified` 仅 G11 出处/历法核对通过后可用，现 189 条；其中历法事实类 6 条为 HKO+lunar_python 核实，与古籍 verified 分开表述）。

## 已知未决事项（P0，样本库不掩盖）

1. **A2 山星口径已裁决**：九运坐子向午，山星入中为 5 时两库 8/9 宫不一致
   （REPORT §3.2 A2 表、§3.5 INC-1/F-1）。G6 已于 2026-11-25 裁决 Skill 对、Calc 错
   （`~/workspace/fengshui-eval/G6_RULING.md`），A2 条目按 Skill 口径入库，
   `mountain_star_source="skill"`（记于 `verified_against`，见 SCHEMA v0.2.0），
   Calc 顺飞值与上山下水判定作废，不得混用。
   本库 8 条 A2 组合（FS-26/34/42/50/58/66/74/91）山星均为 Skill 值。
   （原“裁决前不得把 A2 组合写进断语库”的红线已由 SCHEMA v0.2.0 废止。）
2. **命卦外部对照未验证**：命卦公式与外部权威口径的对照未做（REPORT §3.3、§3.5 F-5、
   门禁 G9）。样本中 2 条八宅条目只记录 REPORT §3.3 已核对表的命卦与方位对应关系，
   不作宜忌判断，不代表命卦公式已获外部验证。
3. **历法边界未修**：立春分年按日不按时刻（INC-3/F-3）、Calc 节气系统性偏早（INC-2/F-2），
   见 REPORT §3.4、§3.5。涉及年份/节气边界的断语在门禁 G7、G8 全绿前不得定稿。

## 全量（已建，206 条，SCHEMA v0.2.0）

按 REPORT §4 估算，MVP 约 160–200 条；实际建成 206 条：飞星山向组合 81 条、
九星本义 9 条、八宅游年 64 条、格局 10 条、流年 19 条、择日 23 条。
2026-11-25 出处核对轮 130 条 verified、76 条待核对；2026-12-18 续核轮新增 verified 59 条（飞星 32 + 格局 4 + 九星古籍 17 + 历法事实 6），现 189 条 verified、17 条待核对（卡点见 `library/VERIFICATION-REPORT.md` 2026-12-18 章节）；
在 G11 全绿、G9 外部对照完成之前，不得对外宣称“已验证准确”。
2026-11-25 集成测试 F-1 修正记录见 `library/DATA-REPORT-B.md` §8；
206 条自验命令与结果见 `library/DATA-REPORT.md` §8 与 `DATA-REPORT-B.md` §9。

## 目录

- `README.md` — 本文件
- `samples/SCHEMA.md` — 字段定义与写作规则
- `samples/flying-stars-10.json` — 10 条样本（飞星 5 条、九星 2 条、八宅 2 条、格局 1 条）
