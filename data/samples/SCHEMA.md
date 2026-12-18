# 断语样本字段定义（data/samples/SCHEMA.md）

版本：`v0.2.0`（2026-11-25 由 v0.1.0-sample 升版；改动见末尾“v0.2.0 改动记录”）。
每条断语为一个 JSON 对象，必须有且只有以下 8 个字段，
缺一不可，多余字段不许加。

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | string | 唯一编号，格式 `FS-01` 起顺延。样本为 `FS-01`～`FS-10`。 |
| `type` | string | 断语类型，只能取以下 6 个值：`flying_star`（飞星山向组合）、`nine_star`（九星本义）、`bazhai`（八宅游年）、`pattern`（格局）、`annual`（流年）、`zeri`（择日）。 |
| `combination` | object | 该条断语所对应的组合，结构按 `type` 分述如下。所有数值必须与 `verified_against` 所指的 REPORT 表格逐字一致，不许编、不许推算。 |
| `text` | string | 断语正文，通用表述，**80–150 字**（按字符计，含标点）。只写通用表述，**不写具体财运预测，不写吉凶分数**（不写 ★、不写百分制、不写“大吉/大凶”之类定级）。凡 REPORT 未给出、典籍裁决未做的，一律写占位表述（“须以典籍原文与实地勘察为准”之类），不许编。 |
| `source` | string | 古籍出处。只写能查到的古籍名 + 篇章；查不到写 `待核对`。**不许编页码，不许编篇章**。样本 10 条的出处均未逐条核对到具体篇章，故全部写 `待核对`。 |
| `school` | string | 流派。飞星 / 九星 / 流年 / 择日条目写 `玄空飞星`；八宅条目写 `八宅`。 |
| `status` | string | 只能是 `sample`、`待核对` 或 `verified`。`verified` 仅在该条通过 G11 出处原文核对后可用；2026-11-25 出处核对轮后 130 条 `verified`、76 条 `待核对`（见 `../library/VERIFICATION-REPORT.md`）。样本 10 条全部为 `sample`，未改。 |
| `verified_against` | string | 该条组合数值的核对依据，写 REPORT 具体节，如 `REPORT §3.2 A1 表`、`REPORT §3.3 表`、`REPORT §3.4`。数值与该节表格不一致即为不合格。 |

## `combination` 按类型结构

### `flying_star`（飞星山向组合）

```json
{
  "case": "A1",
  "period": 8,
  "sitting": "子",
  "facing": "午",
  "palace": "中宫",
  "direction": "C",
  "yun_star": 8,
  "mountain_star": 4,
  "facing_star": 3
}
```

- `case`：`A1`（八运坐子向午）、`A2`（九运坐子向午）或 `A3`（八运坐乾向巽）。
  **A2 允许入库，但只许用 Skill 口径**（见下）。
- `period`：元运（8 或 9）。
- `sitting` / `facing`：坐山 / 向首（24 山字，如 `子`/`午`、`乾`/`巽`）。
- `palace`：宫位中文名（中宫 / 乾 / 兑 / 艮 / 离 / 坎 / 坤 / 震 / 巽）。
- `direction`：宫位方位代码（C / NW / W / NE / S / N / SW / E / SE），与 REPORT 表一致。
- `yun_star` / `mountain_star` / `facing_star`：运星 / 山星 / 向星数值（1–9），
  必须与 REPORT §3.2 对应表逐宫一致。

#### A2 条目规则（G6 裁决，2026-11-25）

- 裁决依据：`~/workspace/fengshui-eval/G6_RULING.md`（裁决日期 2026-11-25）：
  山星入中为 5 时借坐山本身阴阳定顺逆（阳顺阴逆），Skill 对、Calc 错；
  Calc `flyingstars.js:75` 的山星顺飞值作废，九运下卦二十四山本无上山下水。
- A2 条目山星一律用 Skill 值，`mountain_star_source="skill"`。
  因每条断语只许 8 个字段、不得另加字段，该标注记在 `verified_against` 中，
  写法固定为“`REPORT §3.2 A2 表（九运坐子向午，×宫；山星为 Skill 值，见 G6_RULING §6）`”。
- **警告**：A2 山星不得混用、不得平均 Calc 值；Calc 的 A2 上山下水格局判定已作废，
  不得作为格局条目依据。违反即为不合格。

### `nine_star`（九星本义）

```json
{
  "star": 1,
  "star_name": "一白贪狼",
  "annual_position_2026": "中宫"
}
```

- `star`：星数（1–9）；`star_name`：星名（如 `一白贪狼`、`二黑巨门`）。
- `annual_position_2026`：该星 2026 年流年所临宫位，须与 REPORT §3.4
  流年分布一致（中 1、乾 2、兑 3、艮 4、离 5、坎 6、坤 7、震 8、巽 9）。
- 只写通用本义，不编分数，不写具体预测。

### `annual`（流年，v0.2.0 新增）

流年条目分两类组合结构（`nine-stars-annual.json` NS-10～NS-28，19 条已实际使用）：

```json
{ "star": 1, "star_name": "一白贪狼", "year": 2026, "palace": "中宫", "direction": "中" }
{ "topic": "太岁", "detail": "午山", "direction": "南", "year": 2026 }
```

- 逐宫/逐年流年条目：`star` / `star_name` / `year` / `palace` / `direction`，
  宫位与 REPORT §3.4 流年分布一致。
- 总表/煞方/口径条目：`topic`（如“2026 年流年飞星分布全表”“太岁”“岁破”“三煞”
  “流年同参口径”“流年/月紫白计算分工”）+ `detail` / `direction` / `year`，
  数值抄自 REPORT §3.4/§3.5/§6 已核对表，不编。

### `zeri`（择日，v0.2.0 新增）

择日条目组合结构为 `topic` + 相关字段（`nine-stars-annual.json` NS-29～NS-51，23 条已实际使用）：

```json
{ "topic": "节气时刻核对", "solar_term": "立春", "hko": "2月4日04:02",
  "skill": "2月4日04:02:08，与 HKO 差 +8 秒", "calc": "2月4日03:55，与 HKO 差 −7 分钟" }
```

- `topic`：择日事项/核对主题（如“择日事项总数”“节气时刻核对”“择日打分机制”）。
- 节气核对条目另含 `solar_term` / `hko` / `skill` / `calc`，时刻值抄自 REPORT §3.4/§3.5
  已核对表；未核对的值写 `待核对`，不编。
- 择日 11 类事项只写总数 11 类，类别名称未见于 REPORT，一律不编。

### `bazhai`（八宅游年）

```json
{
  "ming_gua": 1,
  "ming_gua_name": "坎",
  "ming_gua_note": "",
  "east_west": "东四命",
  "auspicious_direction": "生气",
  "direction_palace": "巽",
  "direction": "东南"
}
```

- **键控规则（v0.2.0 明确）**：断语库八宅条目按**命卦 × 游年方位**键控，
  一条即一个（命卦，游年方位）对应关系。`gender`（性别）与 `birthdate`（出生日期）
  是**起盘入参**（由出生日期与性别算出命卦），不是条目字段，库条目一律不含这两字段，
  不得为凑字段往条目里编造性别或出生日期。
  样本文件 `flying-stars-10.json` 的 FS-08/FS-09 是按人举例的样本（男/女 1990-07-01），
  其 `gender`/`birthdate` 只属于样本举例，不属于库条目结构。
- `ming_gua` / `ming_gua_name`：命卦数与卦名。`ming_gua_note` 仅在原数需换算时写
  （如女命 raw 5 寄艮），无换算时写空字符串 `""`，不许省略字段；
  男命 raw 5 寄坤未见于 REPORT，待 G9 外部对照后补，不编。
- `east_west`：`东四命` 或 `西四命`，与 REPORT §3.3 表一致。
- `auspicious_direction`：游年方位名（含四吉四凶）；`direction_palace`：
  八卦宫名；`direction`：方位中文（东南 / 西南等）。
- **不要编宜忌**：只记录命卦与方位的对应关系，不写该方位宜做什么、忌做什么。

### `pattern`（格局）

```json
{
  "pattern": "双星到向",
  "case": "A1 八运坐子向午",
  "palace": "离宫",
  "direction": "S"
}
```

- `pattern`：格局名（样本只用 `双星到向`，来自 REPORT §3.2 A1 表的格局判定）。
- `case`：所据盘式；`palace` / `direction`：格局所指宫位。
- 只写通用表述，不写吉凶分数与财运预测；格局成立条件与应验口径待典籍裁决，
  正文须注明。

## 写作红线（P0）

1. 数值类内容（运/山/向星、流年宫位、命卦、方位）只能抄 REPORT 已核对表，
   REPORT 未给出的不许推算、不许编。
2. 出处类内容（古籍名 + 篇章 + 页码）查不到就写 `待核对`，不许编。
3. `text` 80–150 字，不写具体财运预测，不写吉凶分数，不写宜忌处方。
4. ~~A2 相关组合、A2 格局判定一律不得入库，待 G6 典籍裁决。~~（v0.2.0 废止：
   G6 已于 2026-11-25 裁决 Skill 对、Calc 错，A2 按 Skill 口径入库，见上
   “A2 条目规则”；Calc 的 A2 上山下水格局判定仍不得入库。）

## v0.2.0 改动记录（2026-11-25，集成测试 F-2/F-4/F-5）

1. **F-2**：废止 P0 红线第 4 条的 A2 禁令。A2 允许按 Skill 口径入库，
   须标注 `mountain_star_source="skill"`（记于 `verified_against`，见上）
   并遵守警告（不得混用 Calc 值）。裁决依据：`~/workspace/fengshui-eval/G6_RULING.md`，
   裁决日期 2026-11-25，结论 Skill 对、Calc 错。
2. **F-4**：`status` 增加 `verified` 取值，仅 G11 出处核对通过后可用；
   本轮无任何条目改 `verified`（206 条仍全为“待核对”）。
   `type` 增加 `annual`（流年）、`zeri`（择日），`nine-stars-annual.json`
   已实际使用 19 + 23 条；各库文件 `version` 字段同步升为 `v0.2.0-*`。
3. **F-5**：明确八宅条目按命卦 × 游年方位键控；`gender`/`birthdate`
   是起盘入参、不是条目字段，样本中不适用的字段要求去掉，不往条目里编数据；
   `ming_gua_note` 保留空字符串字段（无换算时写 `""`）。

## 出处核对轮记录（2026-11-25，库版本 v0.3.0-verification）

206 条逐条核对数值依据与古籍出处：CEO 复核后 130 条 verified（verified 34 + revise_verified 96）、76 条待核对
（其中 42 条因《玄空秘旨》引文定位在 CEO 复核时无法再开且未获佐证而降回待核对，见核对报告 CEO 复核节）。
verified 仅指该条断语出处原文核对通过，不代表产品已验证准确；G9 命卦外部对照、G1 许可证澄清仍未绿，
G11 全量出处未满。逐条判定与证据定位见 `../library/verification-results.json` 与 `../library/VERIFICATION-REPORT.md`。
样本 10 条 status 未改（仍为 `sample`）。

## 续核轮记录（2026-12-18）

新增 verified 59 条（飞星 32 + 格局 4 + 九星古籍 17 + 历法事实 6），现 189 条 verified、17 条待核对（G11 现 189/206，未全绿）；字段定义不变。详见 `../library/VERIFICATION-REPORT.md` 2026-12-18 章节。
