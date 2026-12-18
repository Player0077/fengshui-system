# 风水排盘 · 产品前端

> 状态（2026-11-26）：**前端已接 JS 引擎真计算，HTTP 后端未接通**。
> 盘数、命卦、流年、择日单日计算由 `js/engine.js`（Python 引擎移植）计算，
> 断语由 `data/library/` 四文件前端副本按 combination 匹配；A1/A2/A3 自检面板在仓库前端。
> 地图页已补 OpenStreetMap 底图 + OpenTopoData 高程采样（免 key）。
> 门禁未全绿——G4/G5/G7/G8 已绿、G6 已裁决（Skill 对、Calc 错），
> G1（Calc 许可证）、G9（命卦外部对照）、G10（罗盘接入验证）、G11（出处 189/206，2026-12-18）仍未全绿，
> 不得对外宣称“已验证准确”。支付未接，价格 `[价格待定]`。

## 规范来源

- 实施唯一口径：`~/workspace/fengshui-eval/PROTOTYPE.md`
  （末尾“规范原型（实施用唯一口径，2026-11-25）”一节）
  + `~/workspace/fengshui-eval/ALIGNMENT.md`（§1 本地 8 页完整口径；
  D-01/D-02 裁决：无演示场地名、分层形势图不做，用单张示意图）
- 设计源头：`~/workspace/fengshui-eval/prototype.html`
  （771 行，CEO 已验，jsdom 冒烟 151 项全过）
- 数据源：`~/workspace/fengshui-eval/prototype-data.json`
- 技能：build-design、open-claude-design-system（SKILL.md 全文已读，无后门）；
  测试 playwright-skill；自查 open-claude-ui-review

## 运行

零构建、零外部依赖，静态文件直接 served 即可（`fetch` 读数据文件，
须经 HTTP 访问，不能直接双击 `file://` 打开）：

```sh
cd code/frontend
python3 -m http.server 8321
# 打开 http://127.0.0.1:8321/
```

## 文件清单

| 文件 | 作用 |
|---|---|
| `index.html` | 8 页结构 + 全部静态文案（逐字照原型）；盘数类内容留空，由 JS 渲染 |
| `css/tokens.css` | 设计 tokens（宣纸/墨/朱砂/古金/松绿、字阶、圆角、断点），逐字抽自原型 `:root` |
| `css/app.css` | 应用样式（原型内联 CSS 转抄，色值一律走 tokens） |
| `data/fengshui-data.json` | 形势峦头演示数据（盘数部分已不再读取） |
| `data/presets.json` | A1/A2/A3 预置算例期望值（REPORT §3.2 三表，自检用） |
| `data/library/*.json` | 断语库四文件前端副本（与 `../../data/library/` 逐字节一致，206 条） |
| `js/engine.js` | 前端计算引擎：Python 引擎移植（纯函数，Node 可导入） |
| `js/api.js` | 引擎 API 层：JS 引擎适配器 + 断语 combination 匹配 |
| `js/app.js` | UI 逻辑：路由、九宫、命卦、罗盘、择日、报告、形势；只经 `EngineAPI` 拿数 |
| `js/map.js` | 形势页地图与高程采样：Leaflet + OSM 瓦片、OpenTopoData 5×5 网格、失败降级 |
| `API_CONTRACT.md` | 接口约定（v0.2.0-js-engine：本地 JS 适配器已实现，HTTP 后端仍为约定稿） |
| `TEST-REPORT.md` | E2E 冒烟 + UI 自查报告 |
| `tests/` | Playwright E2E（见下） |

## 路由（8 页）

| 页 | 路由 |
|---|---|
| 首页 / 总览 | `#/home`（默认） |
| 起盘输入 | `#/input` |
| 玄空飞星九宫盘 | `#/flying-stars`、 `#/flying-stars/A1\|A2\|A3` |
| 八宅 / 命卦 | `#/bazhai` |
| 罗盘 | `#/compass` |
| 择日 | `#/date` |
| 解读 / 报告 | `#/report`、 `#/report/A1\|A2\|A3` |
| 形势峦头 | `#/terrain` |

## 数据层与 UI 分离

- 盘数、命卦、流年、24 山、立春/节气、择日单日计算由 `js/engine.js` 真实计算，
  经 `js/api.js` 的 `JsEngineAdapter` 交给 UI；`js/app.js` 不硬编码盘数。
- `data/presets.json` 只作 A1/A2/A3 自检期望（REPORT §3.2），自检面板逐盘比对 27 项。
- 断语由 `data/library/` 四文件前端副本按 combination 匹配；无匹配时明示无匹配，不编造。
  格局条目中 `combination.case` 为具体算例时，只对同元运/坐山/向首的盘展示。
- `data/fengshui-data.json` 只保留形势页演示上下文（A1/A3）、9 子项、复核步骤、来源表与占位文案；
  旧 charts/mingua/annual 演示数已不再被前端读取。
- A2 山星按 G6 裁决的 Skill 口径计算（五入中借坐山子阴逆飞），Calc 反向算法已禁用，
  不展示 Calc 山星值、不平均、不混用；A2 警告保留。
- 形势页地图落点与高程采样由 `js/map.js` 实现：OSM 瓦片失败、Leaflet CDN 失败、
  OpenTopoData 失败均有降级提示；采样结果只填核查清单「依据」，结论一律待人工复核。

## 测试

```sh
node tests/engine-node-test.js   # Node 对照测试：JS 引擎 vs Python 引擎 + REPORT §3.2（一条命令）
cd tests
npm install          # 只装 playwright-core（用本机已缓存的 Chromium）
npm test             # 启动本地静态服务 + 跑 E2E 冒烟
```

本轮结果（2026-12-18 复测）：Node 对照 PASS 35 / FAIL 0；Playwright E2E 28 passed（首跑窄屏溢出系新 source 长 URL 不可断行，已修 `.small{overflow-wrap:anywhere}`）。详见 `TEST-REPORT.md` 与 `../../data/library/VERIFICATION-REPORT.md` 2026-12-18 章节。

## 已知未做（按原型留档）

- P2-2：形势页 MODULE_PLAN §3.3 方位关注点未随切换器联动进 9 项文案。
- 支付未接通（价格 [价格待定]）；HTTP 后端未接（前端用 JS 引擎本地计算）。
- 门禁未全绿：G1、G9、G10、G11 仍未全绿（G11 为 189 verified / 17 待核对，2026-12-18），不得宣称已验证准确。
- 形势页理气上下文仍为 A1/A3 演示盘切换，不随自定义盘联动；地图采样结论一律待人工复核。
