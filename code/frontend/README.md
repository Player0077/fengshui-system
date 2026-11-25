# 风水排盘 · 产品前端

> 状态（2026-11-25）：**演示数据前端，引擎未接通**。
> 门禁未全绿——G4/G5/G7/G8 已绿、G6 已裁决（Skill 对、Calc 错），
> G9 命卦外部对照、G11 断语出处核查未绿，API 切换门禁未满足，0 项可交付，
> 不得对外宣称“已验证准确”。每页顶部均有“原型演示数据，非真实排盘结果。”
> 断语库已有 206 条（`data/library/`，SCHEMA v0.2.0），但前端仍只用本地演示数据，
> 未接断语库、未接引擎。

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
| `data/fengshui-data.json` | **唯一数据层**：A1/A3/A2 九宫、命卦 4 例、2026 流年、24 山、立春口径、形势 9 子项（脚本由 prototype-data.json 生成，逐值核对过） |
| `js/api.js` | 引擎 API 层：`EngineAPI` 接口 + `LocalDataAdapter`（当前唯一实现）；不实现后端调用 |
| `js/app.js` | UI 逻辑：路由、九宫、命卦、罗盘、择日、报告、形势；只经 `EngineAPI` 拿数 |
| `API_CONTRACT.md` | 接引擎 API 的接口约定（v0.1.0-draft，未接通） |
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

- 盘数、命卦、流年、24 山、立春、形势子项/标记/来源一律从
  `data/fengshui-data.json` 读取；`js/app.js` 不硬编码任何盘数。
- 首页档案卡、盘切换器、命卦选择器、流年年份切换、形势子项/来源表、
  人工复核步骤均由 JS 从数据层渲染。
- A2 山星只取 `mountain_star_skill`（Skill 口径），不混用、不平均；
  A2 警告（三处：首页卡片、九宫盘面、解读页）原样保留。

## 测试

```sh
cd tests
npm install          # 只装 playwright-core（用本机已缓存的 Chromium）
npm test             # 启动本地静态服务 + 跑 E2E 冒烟
```

## 已知未做（按原型留档）

- P2-2：形势页 MODULE_PLAN §3.3 方位关注点未随切换器联动进 9 项文案。
- P2-5：320px 下“水口”标记余量未实测（本轮已补 320px 截图，见 TEST-REPORT.md）。
- 引擎、断语库、支付均未接通（见 API_CONTRACT.md）。
