# 断语样本字段定义（data/samples/SCHEMA.md）

版本：`v0.1.0-sample`。每条断语为一个 JSON 对象，必须有且只有以下 8 个字段，
缺一不可，多余字段不许加。

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | string | 唯一编号，格式 `FS-01` 起顺延。样本为 `FS-01`～`FS-10`。 |
| `type` | string | 断语类型，只能取以下 4 个值：`flying_star`（飞星山向组合）、`nine_star`（九星本义）、`bazhai`（八宅游年）、`pattern`（格局）。 |
| `combination` | object | 该条断语所对应的组合，结构按 `type` 分述如下。所有数值必须与 `verified_against` 所指的 REPORT 表格逐字一致，不许编、不许推算。 |
| `text` | string | 断语正文，通用表述，**80–150 字**（按字符计，含标点）。只写通用表述，**不写具体财运预测，不写吉凶分数**（不写 ★、不写百分制、不写“大吉/大凶”之类定级）。凡 REPORT 未给出、典籍裁决未做的，一律写占位表述（“须以典籍原文与实地勘察为准”之类），不许编。 |
| `source` | string | 古籍出处。只写能查到的古籍名 + 篇章；查不到写 `待核对`。**不许编页码，不许编篇章**。样本 10 条的出处均未逐条核对到具体篇章，故全部写 `待核对`。 |
| `school` | string | 流派。飞星 / 九星 / 格局条目写 `玄空飞星`；八宅条目写 `八宅`。 |
| `status` | string | 只能是 `sample` 或 `待核对`。样本 10 条全部为 `sample`。正式条目须在出处原文核对通过后另行定稿，本样本阶段不设正式值。 |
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

- `case`：`A1`（八运坐子向午）或 `A3`（八运坐乾向巽）。**不许用 A2**（九运坐子向午，
  山星口径待 G6 典籍裁决，REPORT §3.2 A2 表、§3.5 INC-1）。
- `period`：元运（8）。
- `sitting` / `facing`：坐山 / 向首（24 山字，如 `子`/`午`、`乾`/`巽`）。
- `palace`：宫位中文名（中宫 / 乾 / 兑 / 艮 / 离 / 坎 / 坤 / 震 / 巽）。
- `direction`：宫位方位代码（C / NW / W / NE / S / N / SW / E / SE），与 REPORT 表一致。
- `yun_star` / `mountain_star` / `facing_star`：运星 / 山星 / 向星数值（1–9），
  必须与 REPORT §3.2 对应表逐宫一致。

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

### `bazhai`（八宅游年）

```json
{
  "gender": "男",
  "birthdate": "1990-07-01",
  "ming_gua": 1,
  "ming_gua_name": "坎",
  "ming_gua_note": "raw 5，女命五寄艮",
  "east_west": "东四命",
  "auspicious_direction": "生气",
  "direction_palace": "巽",
  "direction": "东南"
}
```

- `gender` / `birthdate`：性别与出生日期，与 REPORT §3.3 表一致。
- `ming_gua` / `ming_gua_name`：命卦数与卦名。`ming_gua_note` 仅在原数需换算时写
  （如女命 raw 5 寄艮），无换算时写空字符串 `""`，不许省略字段。
- `east_west`：`东四命` 或 `西四命`，与 REPORT §3.3 表一致。
- `auspicious_direction`：游年方位名（样本只用 `生气`）；`direction_palace`：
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
4. A2 相关组合、A2 格局判定一律不得入库，待 G6 典籍裁决。
