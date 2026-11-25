# 风水排盘 · 引擎 API 接口约定（v0.1.0-draft）

> 状态：**约定稿，未接通**。前端当前用 `data/fengshui-data.json`
>（本地演示数据适配器）作数据源；后端引擎就绪后按本约定实现
> `HttpEngineAdapter`，UI 代码（`js/app.js`）不用改。
>
> 依据：`~/workspace/fengshui-eval/REPORT.md` §4 架构、
> `~/workspace/fengshui-system-staging/code/README.md` §8（入口约定）、
> `~/workspace/fengshui-eval/PROTOTYPE.md` 规范原型。

## 0. 总则

- **入口统一以坐山编码入参，内部再换算向首**（防 INC-4 镜像盘）。
  任何接口不得接受“向首编码”作为坐向入参；向首只在服务端内部换算。
- **立春分年按精确时刻判定**，不用按日翻年（F-3 / INC-3）。
  出生日期跨立春边界时，服务端必须用精确时刻判定年份，并回显所用时刻。
- **A2 九运坐子向午的山星在 G6 典籍裁决前只给 Skill 口径**，
  响应须带 `mountain_star_source: "skill"` 与 `warning`，不得给 Calc 值、
  不得平均、不得混用（INC-1 / P0）。
- **断语一律不由引擎现编**：未建断语库前，解读类字段只返回
  `"[待断语库建成后补充]"`；断语库建成后每条须带 `source`（古籍出处与流派）。
- **价格不在本约定内**：付费接口与定价待定，前端价格字段永远是
  `"[价格待定]"`，直至 REPORT 给出定价并由 CEO 确认。

## 1. 传输

- 基础路径（待定，引擎就绪后由后端 lane 填写）：`{BASE_URL}/api/v1`
- 格式：JSON；`Content-Type: application/json`；UTF-8。
- 错误体：`{ "error": { "code": "string", "message": "string" } }`，
  `code` 取值见 §5；HTTP 状态码与 code 一一对应，不得只给状态码不给 code。
- 所有时间用 ISO 8601（带时区，如 `2026-02-04T04:02:08+08:00`）。

## 2. 端点（引擎就绪后实现；前端当前不调用）

| # | 方法与路径 | 入参 | 出参要点 |
|---|---|---|---|
| 2.1 | `POST /charts`（起盘） | 见 §3 | 盘对象（§4.1）+ `chart_id` |
| 2.2 | `GET /charts/{chart_id}` | — | 盘对象（§4.1） |
| 2.3 | `GET /charts/demo/{A1\|A3\|A2}` | — | 演示盘（与本地数据同构，仅供演示） |
| 2.4 | `POST /mingua`（命卦） | `{ birth_date, gender }` + 立春时刻判定 | 命卦对象（§4.2） |
| 2.5 | `GET /annual/{year}`（流年） | 年份 2024–2027 | 流年对象（§4.3）；非 2026 年只给中宫星，其余字段为 `"待核对"` |
| 2.6 | `GET /solar-terms/{year}`（节气） | 年份 | 24 节气表（lunar_python 口径，附 HKO 差值；未核对的写 `"未验证"`） |
| 2.7 | `GET /almanac?date=YYYY-MM-DD`（单日通书） | 日期 | 单日通书对象；缺 lunar_python 时返回 503 + `code: "CALENDAR_DEPENDENCY_MISSING"`，不得静默降级 |
| 2.8 | `GET /zeri/categories`（择日事项） | — | 11 类事项名称清单；清单未核对前返回 `[]` + `status: "待核对"`，不得编造名称 |
| 2.9 | `GET /compass/layers`（罗盘各层） | — | 各层名称与内容；计算层自备，未备齐时对应层为 `"[待填入]"` |
| 2.10 | `GET /terrain/context?chart_id=`（形势上下文） | 盘 id（仅 A1/A3） | 理气上下文（格局 + 2026 流年）；地形事实不在本接口返回 |
| 2.11 | `GET /report/{chart_id}`（解读报告） | 盘 id | 免费区通用表述 + 逐宫占位（§4.4）；付费区只给占位，不含价格 |

## 3. 起盘入参（`POST /charts`）

```json
{
  "sitting_mountain": "子",
  "degree": 0.0,
  "build_year": 2008,
  "members": [{ "birth_date": "1990-07-01", "gender": "女" }]
}
```

| 字段 | 约束 |
|---|---|
| `sitting_mountain` | 必填，24 山之一（子/癸/丑/艮/寅/甲/卯/乙/辰/巽/巳/丙/午/丁/未/坤/申/庚/酉/辛/戌/乾/亥/壬）；**坐山编码**，不是向首 |
| `degree` | 必填，`0 <= degree < 360`；与坐山不一致时服务端以度数定山并回显 |
| `build_year` | 必填，4 位数字，1900–2043 |
| `members[].birth_date` | `YYYY-MM-DD`，不晚于今天 |
| `members[].gender` | `男` / `女` |

校验失败：HTTP 422 + `code: "INVALID_INPUT"`，`message` 逐项列明哪个字段、
错在哪、怎么改（前端原样展示，不自己编文案）。

## 4. 出参对象

### 4.1 盘对象（`GET /charts/{id}`）

```json
{
  "chart_id": "A1",
  "yun": "八运",
  "sitting_facing": "坐子向午",
  "pattern": "双星到向",
  "consistency": "两库一致",
  "palaces": [
    { "palace": "中", "direction": "C", "yun_star": 8, "mountain_star": 4, "facing_star": 3 }
  ],
  "interpretation": { "中": "[待断语库建成后补充]" }
}
```

- `palaces` 含 9 宫，顺序不限，前端按 `grid_order`（北上南下）排布。
- A2 的盘对象：`pattern` 字段不出现，改用
  `"pattern_skill_only": "双星到坐（+ 山星反吟）"`，
  `"mountain_star_source": "skill"`，
  `"warning": "山星口径待《沈氏玄空学》典籍裁决，Calc 该盘有 P0 分歧未解决"`，
  `"warning_detail": "本盘只展示 Skill 的山星值，不展示 Calc 的山星值，不把两者平均或混用。"`，
  且 `palaces[].mountain_star` 一律为 Skill 值（字段名不变，来源由
  `mountain_star_source` 声明）。
- `interpretation`：断语库建成前，9 宫一律 `"[待断语库建成后补充]"`。

### 4.2 命卦对象（`POST /mingua`）

```json
{
  "case": "男 1990-07-01",
  "minggua": "1 坎",
  "east_west": "东四",
  "directions": { "shengqi": "巽（东南）", "yannian": "离（南）",
    "tianyi": "震（东）", "fuwei": "坎（北）", "huohai": "兑（西）",
    "liusha": "乾（西北）", "wugui": "艮（东北）", "jueming": "坤（西南）" },
  "caveat": "仅 Skill 单实现，Calc 全库无命卦 / 八宅，无法交叉核对；命卦公式与外部权威口径的对照未验证（INC-5）。"
}
```

### 4.3 流年对象（`GET /annual/{year}`）

```json
{
  "year": 2026,
  "center_star": 1,
  "center_star_name": "一白贪狼",
  "distribution": [{ "palace": "中", "star": 1 }],
  "taisui": "南（午山）", "suipo": "北（子山）",
  "sansha": "北（亥子丑）", "wuhuang": "南", "erhei": "西北",
  "consistency": "两库一致"
}
```

### 4.4 报告对象（`GET /report/{chart_id}`）

```json
{
  "chart_id": "A1",
  "summary": "A1 格局：双星到向。其余逐宫解读，待断语库建成后补充。",
  "palaces": { "中": "[待断语库建成后补充]" },
  "advice": "吉凶与建议，待断语库建成后补充。断语库须逐条标注古籍出处与流派，抽查可追溯到原文（报告 §6 G11）。",
  "unlock": { "price": "[价格待定]", "note": "一次付费解锁一盘" }
}
```

## 5. 错误码

| HTTP | code | 含义 |
|---|---|---|
| 400 | `INVALID_INPUT` | 入参校验失败（§3） |
| 404 | `CHART_NOT_FOUND` | 盘 id 不存在 |
| 409 | `CHART_DISPUTED` | 请求的盘含未裁决分歧（A2），且调用方要求 Calc 口径或混合口径 |
| 422 | `YEAR_BOUNDARY_AMBIGUOUS` | 出生日期落在立春边界窗口，需精确时刻复核 |
| 503 | `CALENDAR_DEPENDENCY_MISSING` | lunar_python 缺失，单日通书不可用 |
| 503 | `ENGINE_NOT_READY` | 引擎门禁未全绿，拒绝真实排盘 |

## 6. 前端适配器切换

- 当前：`js/api.js` 的 `LocalDataAdapter`（读 `data/fengshui-data.json`）。
- 引擎就绪后：后端 lane 按本约定实现 `HttpEngineAdapter`（同样实现
  `EngineAPI` 的 15 个方法 + `ready()`），在 `js/app.js` 的
  `createEngineClient({ adapter })` 一处替换；UI 代码、路由、文案不动。
- 切换前必须通过的门：REPORT §6 门禁 G2/G4/G5/G6/G7/G8/G9 全绿，
  且 `GET /charts/demo/A1` 返回的九宫与本地演示数据逐值一致。

## 7. 不在本约定内的事

- 支付（价格、支付网关、回调）——待定价与支付 lane 另行约定。
- 地形取数（高德 / DEM / OpenTopography）——见
  `DRAGON_VEIN_MAP_PLAN.md`，不在排盘 API 内。
- 断语库内容——见断语库 lane；本约定只规定占位与出处字段。
