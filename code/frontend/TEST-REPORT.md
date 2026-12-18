# 风水排盘产品前端 · 测试报告（TEST-REPORT）

- 日期：2026-11-26（北京时间）
- 范围：`code/frontend/` 全部 8 页（`#/home`、`#/input`、`#/flying-stars`、
  `#/bazhai`、`#/compass`、`#/date`、`#/report`、`#/terrain`），
  以及本轮全量测试的引擎 / terrain / 数据校验结果汇总。
- 状态口径：前端已接 JS 引擎真计算，地图已补 OSM + OpenTopoData；
  HTTP 后端与支付未接通，价格 `[价格待定]`；门禁 G1/G9/G10/G11 未全绿，
  不得宣称已验证准确。

## 1. 本轮命令与结果数字

| 项 | 命令 | 结果 |
|---|---|---|
| 引擎 pytest | `cd code/engine && /tmp/fsvenv/bin/python -m pytest tests -q` | **80 passed** |
| terrain pytest | `cd code/terrain && .venv/bin/python -m pytest tests -q` | **30 passed**（含本轮新增客户端异常降级回归 2 项） |
| 前端 Node 引擎对照 | `cd code/frontend && node tests/engine-node-test.js` | **PASS 35 / FAIL 0** |
| 前端 Playwright E2E | `cd code/frontend/tests && npm test` | **28 passed**（含本轮新增格局算例过滤、Leaflet CDN 失败降级 2 项） |
| 断语数据校验 | Python 脚本校验 `data/library/` 四文件 + 前端副本 hash | **206 条全过，0 错误**（见 §3） |

环境：引擎 venv 为 `/tmp/fsvenv`（pytest + lunar_python）；terrain 用其 `.venv`；
Playwright 用 `tests/package.json` 的 `@playwright/test 1.55.0` 与本机已缓存 Chromium，
静态服务由 `playwright.config.js` 启动 `python3 -m http.server 8321`。

## 2. E2E 覆盖（28 项）

| 组 | 覆盖要点 |
|---|---|
| 首页与路由 | 真实计算标注、3 档案卡、A2 G6 警告、8 路由切换与 `aria-current`、带参直达 |
| 九宫盘 | A1/A3/A2 九宫全表逐值核对（27 格 × 运/山/向）、A2 红条与格局弹窗、点宫联动与方向键、流年切换与自检 27/27 |
| 命卦 / 八宅 | 4 例切换、四吉四凶表、G9 未绿提示、小九宫点宫联动 |
| 起盘输入 | 空表单/数值校验、兼向提示、朝向换算、填表提交真实计算、清空复位 |
| 罗盘 | 滑杆旋转、24 山点选联动、复位与未选坐山跳转、G10 未绿提示 |
| 择日 | 未选日期提示、单日真实计算（立春分年/相邻节气）、事项断语匹配且不编造清单 |
| 解读 / 报告 | A2 红条、逐宫断语、价格 `[价格待定]`、解锁弹窗只画 UI、格局算例专属条目不套用到其他盘 |
| 形势峦头 | 9 项核查清单、演示盘切换不联动全局盘、复核复选框与来源表、地图落点采样成功、高程失败降级、瓦片失败降级、Leaflet CDN 失败后经纬度采样仍可用 |
| 档案与窄屏 | 档案抽屉切换、390px/320px 无横向溢出 |

地图与高程在 E2E 中用 Playwright route 拦截：Leaflet 用本地 stub、瓦片 abort、
OpenTopoData 返回固定高程（100 + 序号，中心 112.0）；测试不真实联网、不消耗额度。

## 3. 数据校验结果

| 检查 | 结果 |
|---|---|
| 四文件条数 | `flying-stars.json` 81、`patterns.json` 10、`bazhai.json` 64、`nine-stars-annual.json` 51，共 **206** |
| 每条字段数 | 206/206 恰 8 字段 |
| status 计数 | verified **130** / 待核对 **76** |
| ID 唯一 | 206 个 ID 全唯一，0 重复 |
| text 长度 | 最短 85 字、最长 143 字，全部在 80–150 字 |
| 前端副本 | 四文件与 `data/library/` 原件逐字节一致（SHA-256 相同） |
| 价格表述 | 产品文件（前端代码/数据、断语库四文件）无具体价格表述；价格字段为 `[价格待定]` |
| Calc 03:55 | 仅作为 Calc 偏早错误对照与 G7 回归点出现（明示与 HKO 差 −7 分钟）；正确立春为 HKO 04:02 / 引擎 04:02:08，未写成正确立春 |

前端副本 SHA-256（与原件相同）：

- `bazhai.json`：`73f4df69664d569d2dfdaa8fb90e5b647285dc62b4870ebe3fbf46f1b004e3c7`
- `flying-stars.json`：`e08352b5d64a65a0c6c3322923ee86d6c024d3918a0047771d6e193c876925a7`
- `nine-stars-annual.json`：`e1232875b2d2a9d76c9c3828b0a1fac1268a346b0a0cf9ac85bd473538a8f94d`
- `patterns.json`：`9975b0839db26ebb97baea4b51992860251e6f46291e24a32429d64251584033`

## 4. Node 对照要点

- A1/A2/A3 与 Python 引擎现算期望逐宫一致（每盘 27/27），且与 REPORT §3.2 预置期望一致。
- 216 盘全扫有效；山星/向星五入中各 24 组且借坐山/向首阴阳（G6）；A2 山星逆飞，非 Calc 顺飞。
- 命卦 4 例、流年 2024–2027、立春秒级边界（04:02:07→2025、04:02:08→2026）、节气月与 Python 现算一致。
- 节气表外年份抛 `LunarUnavailable`，不近似降级；罗盘 24 山中心度/宫位往返一致。

## 5. 本轮审计修复（前端相关）

- 格局断语算例专属条目（FS-92～FS-96）此前只按格局名匹配，会把 A1/A2/A3 专属文本套到其他盘；
  已改为同元运/坐山/向首才展示，并补 E2E 回归。
- 断语状态渲染此前把非“待核对”一律显示为 verified；已改为仅 `verified` 显示绿色 verified，
  其余显示待核对/状态待核对。
- 地图降级补强：OpenTopoData 响应须 `status=OK` 才采信；Leaflet 初始化异常、CSS 失败、
  CDN 加载超时均降级为经纬度定位采样，并补 CDN 失败 E2E。
- XSS 审计：前端 JS 无 `innerHTML`/`document.write`/`insertAdjacentHTML`/`eval` 等危险插入；
  动态文本（含断语 text/source/status、地图采样文本）一律经 `textContent` 或 DOM 节点插入。

## 6. 结论与遗留

- **结论：本轮测试全绿（80 + 30 + 35 + 28，数据校验 0 错误），审计发现的问题已修并复测。**
- 未验证项：真实 OpenTopoData/OSM 联网可用性（测试用 stub/mock）、真实高德/OpenTopography Key 调用、
  真机触摸与读屏器全流程、非 Chromium 浏览器。
- 门禁仍未全绿：G1（Calc 许可证）、G9（命卦外部对照）、G10（罗盘接入验证）、
  G11（出处 130/206，76 条待核对）。在全绿前不得宣称已验证准确。
- HTTP 后端、支付未接通；价格 `[价格待定]`。

## 2026-12-18 复测（断语续核轮整合）

引擎 pytest 80 passed；terrain pytest 43 passed；Node 对照 PASS 35 / FAIL 0（计数断言同步 189/17）；Playwright E2E 28 passed（首跑 3 失败：地图采样 2 项重跑通过，390px 飞星页溢出 98px 系新 source 长 URL 不可断行，修 `.small{overflow-wrap:anywhere}` 后全量通过）。G11 现 189/206、17 条待核对，门禁仍未全绿，不得宣称已验证准确；价格 `[价格待定]`。
