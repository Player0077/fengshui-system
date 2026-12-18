# 风水排盘 · 引擎接口约定（v0.2.0-js-engine）

> 状态：**本地 JS 引擎适配器已实现，HTTP 后端仍为约定稿**。
> 当前前端通过 `js/api.js` 的 `JsEngineAdapter` 调用 `js/engine.js`
> （Python 引擎移植）真计算，并从 `data/library/` 四文件前端副本匹配断语。
> 下文 HTTP 端点尚未实现；后端就绪后实现同语义的 `HttpEngineAdapter`，
> UI 代码（`js/app.js`）不改。门禁未全绿（G1/G9/G10/G11），不得宣称已验证准确。

依据：`docs/REPORT.md` §4 架构、`code/README.md` §8（入口约定）、
`code/engine/` Python 引擎与 `code/frontend/js/engine.js` 移植口径。

## 0. 总则

- **入口统一以坐山编码入参，内部再换算向首**（防 INC-4 镜像盘）。
  任何接口不得接受“向首编码”作为坐向入参；向首只在引擎内部换算。
- **立春分年按精确时刻判定**，不用按日翻年（F-3 / INC-3）。
  JS 引擎内嵌 1900–2100 年节气表（lunar_python 口径预生成）；表外年份抛
  `LunarUnavailable`，不做近似降级。2026 年立春为 `2026-02-04 04:02:08`；
  Calc 的 03:55 是偏早错误对照，不得写成正确立春。
- **A2 九运坐子向午的山星按 G6 裁决取 Skill 口径**：山星五入中借坐山子（阴）逆飞；
  Calc 反向算法已禁用，不展示 Calc 山星值、不平均、不混用。
- **断语不由引擎现编**：解读只从断语库按 combination 匹配；无匹配时返回空结果，
  UI 明示“断语库无匹配条目（不编造断语）”。每条展示 `status` 与 `source`：
  `verified` 显示来源，`待核对` 带待核对标记。格局条目中
  `combination.case` 为具体算例（A1/A2/A3）时，还须与当前盘元运/坐山/向首一致。
- **价格不在本约定内**：付费接口与定价待定，前端价格字段永远是
  `"[价格待定]"`，直至定价确认。不得出现具体价格表述。

## 1. 当前本地适配器（已实现）

`window.FengshuiEngine.createEngineClient()` 返回 `api`，主要方法：

| 方法 | 语义 |
|---|---|
| `ready()` | 并行加载 `data/fengshui-data.json`、`data/presets.json` 与断语库四文件；任一失败抛错，UI 显示数据加载失败 |
| `computeChart(yun, sit, options)` | 按元运 + 坐山真计算飞星盘；`options.tigua=true` 时抛 `TiguaUndecided`（替卦口径未定） |
| `getChart(id)` / `getCharts()` | 计算 A1/A2/A3 预置算例盘（期望值只在 `data/presets.json` 作自检） |
| `getSelfCheck()` | A1/A2/A3 引擎输出 vs presets 期望逐宫比对，每盘 27 项 |
| `computeMingua(birth, gender, time)` | 按立春精确时刻分年后算命卦与游年八方；立春日未填时刻时带边界提示信息 |
| `getAnnual(year)` | 流年飞星全表 + 年煞；立春时刻由节气表给出，表外年份在 UI 明示不可用 |
| `almanacDay(date, time)` | 单日通书计算：立春分年、节气月、流年/流月紫白、年煞、相邻节气；不提供宜忌与事项打分 |
| `matchFlyingStar(shan, xiang)` | 飞星断语：`mountain_star` + `facing_star` 精确匹配 |
| `matchPatterns(patterns, chart)` | 格局断语：格局名映射 + 算例专属条目的元运/坐山/向首过滤 |
| `matchBazhai(mingGuaNumber, younianName)` | 八宅断语：命卦数 + 游年名匹配 |
| `matchAnnual(year, palace, star)` / `matchAnnualTopics(year)` | 流年断语：年份/宫位/星精确匹配与年度主题条目 |
| `matchZeriByTerm(termName)` / `matchZeriTopic(topic)` | 择日断语：节气名或主题匹配；11 类事项名称清单仍待核对，不编造名称与打分 |
| `getTerrain()` / `getPlaceholders()` | 形势页演示上下文与占位文案（只读 `data/fengshui-data.json` 的 terrain/placeholders） |

形势页地图不在排盘适配器内：`js/map.js` 用 Leaflet + OpenStreetMap 瓦片落点，
用 OpenTopoData SRTM 30m 做 5×5 高程采样；CDN/瓦片/高程接口失败均降级明示，
采样只填核查清单「依据」，结论一律待人工复核。

## 2. HTTP 传输约定（后端实现时遵守，当前未实现）

- 基础路径（待定）：`{BASE_URL}/api/v1`
- 格式：JSON；`Content-Type: application/json`；UTF-8。
- 错误体：`{ "error": { "code": "string", "message": "string" } }`，
  HTTP 状态码与 code 一一对应，不得只给状态码不给 code。
- 所有时间用 ISO 8601（带时区，如 `2026-02-04T04:02:08+08:00`）。

## 3. HTTP 端点（约定稿，当前前端不调用）

| # | 方法与路径 | 入参 | 出参要点 |
|---|---|---|---|
| 3.1 | `POST /charts`（起盘） | 见 §4 | 盘对象（§5.1）+ `chart_id` |
| 3.2 | `GET /charts/{chart_id}` | — | 盘对象（§5.1） |
| 3.3 | `GET /charts/demo/{A1\|A3\|A2}` | — | 预置算例盘（与本地 JS 计算同构） |
| 3.4 | `POST /mingua`（命卦） | `{ birth_date, birth_time?, gender }` | 命卦对象（§5.2）；立春分年按精确时刻，立春日未填时刻须回显边界提示 |
| 3.5 | `GET /annual/{year}`（流年） | 年份 | 流年对象（§5.3）：中宫星、九宫分布、年煞；断语另按库匹配，无精确匹配时为空 |
| 3.6 | `GET /solar-terms/{year}`（节气） | 年份 | 24 节气表（lunar_python 口径）；表外年份返回 503 + `CALENDAR_DEPENDENCY_MISSING`，不得近似 |
| 3.7 | `GET /almanac?date=YYYY-MM-DD&time=HH:MM`（单日通书） | 日期 + 可选时刻 | 立春分年、节气月、流年/流月紫白、年煞、相邻节气；不返回宜忌与打分 |
| 3.8 | `GET /zeri/categories`（择日事项） | — | 11 类事项名称清单；清单未核对前返回 `[]` + `status: "待核对"`，不得编造名称 |
| 3.9 | `GET /compass/layers`（罗盘各层） | — | 24 山/八卦/九星层数据；G10 未绿前不得宣称与 FengShuiCompass 逐山验证一致 |
| 3.10 | `GET /terrain/context?chart_id=`（形势上下文） | 盘 id（当前仅 A1/A3 演示上下文） | 理气上下文（格局 + 2026 流年）；地形事实不在本接口返回 |
| 3.11 | `GET /report/{chart_id}`（解读报告） | 盘 id | 格局与逐宫断语库匹配条目（§5.4）；无匹配为空并明示不编造；付费区只给占位，不含价格 |

## 4. 起盘入参（`POST /charts`）

```json
{
  "sitting_mountain": "子",
  "degree": 0.0,
  "build_year": 2008,
  "members": [{ "birth_date": "1990-07-01", "birth_time": "", "gender": "女" }]
}
```

| 字段 | 约束 |
|---|---|
| `sitting_mountain` | 必填，24 山之一（子/癸/丑/艮/寅/甲/卯/乙/辰/巽/巳/丙/午/丁/未/坤/申/庚/酉/辛/戌/乾/亥/壬）；**坐山编码**，不是向首 |
| `degree` | 可选，`0 <= degree < 360`；填写时与坐山一致性由服务端校验并回显定山结果 |
| `build_year` | 可选，4 位数字，1900–2043；与 `yun` 二选一，填年份时按立春界定元运 |
| `yun` | 可选，1–9；未填 `build_year` 时必填 |
| `members[].birth_date` | `YYYY-MM-DD`，不晚于今天；与 `gender` 成对填写 |
| `members[].birth_time` | 可选，`HH:MM` 或 `HH:MM:SS`；立春日出生应填，用于精确分年 |
| `members[].gender` | `男` / `女` |

校验失败：HTTP 422 + `code: "INVALID_INPUT"`，`message` 逐项列明哪个字段、
错在哪、怎么改（前端原样展示，不自己编文案）。

## 5. 出参对象

### 5.1 盘对象（`GET /charts/{id}`）

```json
{
  "chart_id": "A1",
  "yun": "八运",
  "sitting_facing": "坐子向午",
  "pattern": "双星到向",
  "patterns": ["双星到向（当令山向二星同到向首）"],
  "palaces": [
    { "palace": "中", "direction": "C", "yun_star": 8, "mountain_star": 4, "facing_star": 3 }
  ],
  "interpretation": {
    "中": [{ "id": "FS-01", "status": "待核对", "source": "待核对", "text": "断语库条目原文" }]
  }
}
```

- `palaces` 含 9 宫，顺序不限，前端按北上南下（默认）或南上序排布。
- A2 的盘对象须带 `"mountain_star_source": "skill"` 与 G6 裁决说明；
  `palaces[].mountain_star` 一律为 Skill/G6 值。
- `interpretation`：每宫为断语库匹配条目数组；无匹配时为空数组，
  前端明示无匹配，不编造断语。

### 5.2 命卦对象（`POST /mingua`）

```json
{
  "case": "男 1990-07-01",
  "minggua": "1 坎",
  "east_west": "东四",
  "directions": { "shengqi": "巽（东南）", "yannian": "离（南）",
    "tianyi": "震（东）", "fuwei": "坎（北）", "huohai": "兑（西）",
    "liusha": "乾（西北）", "wugui": "艮（东北）", "jueming": "坤（西南）" },
  "caveat": "命卦公式未经外部权威对照（G9 未绿）。"
}
```

### 5.3 流年对象（`GET /annual/{year}`）

```json
{
  "year": 2026,
  "center_star": 1,
  "center_star_name": "一白贪狼",
  "distribution": [{ "palace": "中", "star": 1 }],
  "taisui": "南（午山）", "suipo": "北（子山）",
  "sansha": "北（亥子丑）", "wuhuang": "南", "erhei": "西北",
  "lichun": "2026-02-04 04:02:08"
}
```

### 5.4 报告对象（`GET /report/{chart_id}`）

```json
{
  "chart_id": "A1",
  "summary": "A1 · 八运坐子向午，格局：双星到向。",
  "pattern_entries": [{ "id": "FS-93", "status": "verified", "source": "《沈氏玄空学》卷一「论起星」", "text": "断语库条目原文" }],
  "palaces": { "中": [{ "id": "FS-01", "status": "待核对", "source": "待核对", "text": "断语库条目原文" }] },
  "advice": "本页只展示断语库匹配条目，不作吉凶分数与具体建议；断语出处核查 G11 未全绿（189 verified / 17 待核对，2026-12-18）。",
  "unlock": { "price": "[价格待定]", "note": "一次付费解锁一盘（形态展示，支付未实现）" }
}
```

## 6. 错误码

| HTTP | code | 含义 |
|---|---|---|
| 400 | `INVALID_INPUT` | 入参校验失败（§4） |
| 404 | `CHART_NOT_FOUND` | 盘 id 不存在 |
| 409 | `CHART_DISPUTED` | 请求的盘含未裁决分歧，且调用方要求 Calc 口径或混合口径（A2 的 Calc 口径已禁用） |
| 422 | `TIGUA_UNDECIDED` | 替卦口径未定，拒绝按替卦计算 |
| 503 | `CALENDAR_DEPENDENCY_MISSING` | 节气表外年份或历法依赖缺失，单日通书不可用 |
| 503 | `ENGINE_NOT_READY` | 引擎门禁未全绿，拒绝对外宣称真实排盘已验证准确 |

## 7. 适配器切换

- 当前：`js/api.js` 的 `JsEngineAdapter`（本地 JS 引擎 + 断语库前端副本）。
- 后端就绪后：实现 `HttpEngineAdapter`（同 §1 方法语义），在
  `createEngineClient({ adapter })` 一处替换；UI 代码、路由、文案不动。
- 切换前必须通过的门：REPORT §6 门禁 G2/G4/G5/G6/G7/G8/G9 全绿，
  且 HTTP 返回的 A1/A2/A3 九宫与本地 JS 计算逐值一致。当前 G2/G9 未绿，HTTP 未切换。

## 8. 不在本约定内的事

- 支付（价格、支付网关、回调）——价格 `[价格待定]`，待定价与支付 lane 另行约定。
- 地形取数（OSM / OpenTopoData / 高德 / DEM / OpenTopography）——前端地图见 `js/map.js`，
  服务端地形模块见 `code/terrain/`，不在排盘 API 内。
- 断语库内容——见 `data/library/`；本约定只规定匹配与出处/status 展示规则。
