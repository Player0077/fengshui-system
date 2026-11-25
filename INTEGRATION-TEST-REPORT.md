# 风水系统集成测试报告（收尾管线第一步）

- 测试日期：2026-11-25（北京时间），测试员：集成测试员（只测不修）
- 工作目录：`~/workspace/fengshui-system-staging/`（仓库本地副本，未推送）
- 测试范围：组装后的完整产品——引擎 `code/engine/`、前端 `code/frontend/`、地形 `code/terrain/`、断语库 `data/library/`（206 条）
- 总结论：**三套测试套件全部重跑通过（80 + 20 + 23）；跨模块数值核对基本一致；但断语库发现 1 项实质性数值错误（八宅 16 条与引擎及公开八宅游年表不一致），推送清洁度发现 1 项实质性问题（gh-push 会推送 `.pytest_cache/`），另有若干 SCHEMA/文档偏差。以下失败项均未修复，只记录。**

---

## 1. 三套测试重跑（实测）

| 套件 | 命令（工作目录） | 实测结果 | 与 lane 自报 |
|---|---|---|---|
| 引擎 | `cd code/engine && python3 -m pytest tests/ -q` | **80 passed，0.28s** | 相符（TEST-REPORT 称 80/80） |
| 地形 | `cd code/terrain && .venv/bin/python -m pytest tests/ -q` | **20 passed，6.49s** | 相符（TEST-REPORT 称 20 passed） |
| 前端 | `cd code/frontend/tests && npm test`（`playwright test`，@playwright/test 1.55.0） | **23 passed，25.1s** | 相符（TEST-REPORT 称 23/23） |

补充核实：

- 系统 Python 确实缺 rasterio：`python3 -c "import rasterio"` 抛 `ModuleNotFoundError`（`No module named 'rasterio'`），地形测试必须用 `.venv`，任务要求正确。
- 地形测试 `test_overlay.py` 用的是真实瓦片 `code/terrain/cache/Copernicus_DSM_COG_10_N40_00_E116_00_DEM.tif`（45 MB），不是纯合成数据。
- 三套合计 **123 个测试，0 失败**。本次重跑未改任何产品代码。

---

## 2. 跨模块一致性核对（逐值比对）

核对方法：用引擎 `fengshui_engine` 直接排盘，与前端 `code/frontend/data/fengshui-data.json` 逐宫逐值比对；立春/流年/命卦另与 `docs/REPORT.md` 对照。

### 2.1 飞星九宫 A1/A2/A3：27 宫 × 运/山/向 = 81 个值，全部一致

| 盘 | 引擎入参 | 中宫（运/山/向） | 全表不一致宫数 | 格局 |
|---|---|---|---|---|
| A1 八运坐子向午 | `feixing_chart(8, '子')` | 运 8 山 4 向 3 | **0/9** | 双星到向（引擎 `双星到向（当令山向二星同到向首）`，前端 `双星到向`） |
| A2 九运坐子向午 | `feixing_chart(9, '子')` | 运 9 山 5 向 4 | **0/9**（按 Skill 口径） | 双星到坐 + 山星反吟（引擎与前端文字一致） |
| A3 八运坐乾向巽 | `feixing_chart(8, '乾')` | 运 8 山 9 向 7 | **0/9** | 旺山旺向 |

- A2 说明：引擎与前端 9/9 一致，是因为**引擎实现的就是 Skill 口径**（G6 裁决：山星入中为 5 借坐山本身阴阳）。前端 `consistency` 字段写的“山星仅中宫一致、其余 8 宫不一致（INC-1，P0）”指的是 **Skill vs Calc** 的分歧；Calc（FengShuiCalculators）代码不在本仓库内，**INC-1 的“8 宫不一致”本身在本轮无法从组装产物内复核**，只确认了引擎与前端同属 Skill 口径且彼此一致。前端 A2 只含 `mountain_star_skill`、不含 Calc 值、不平均、不混用，符合 API_CONTRACT §0 与 §4.1 的要求。
- 前端 TEST-REPORT 称“九宫 27 格逐值核对 0 处不符”——与本轮独立复核一致。

### 2.2 立春与流年：引擎、前端、REPORT 三处一致

- 立春 2026：引擎 `lichun_moment(2026)` = **2026-02-04 04:02:08**；前端 `lichun2026.date_time_lunar_python` = 同值；HKO 公布 04:02，差值 +8 秒。三处一致。
- 立春分年边界（G7 五时刻 + 秒级边界，引擎实测）：00:00→2025、03:00→2025、03:55→2025、04:02:07→2025、**04:02:08→2026**、04:10→2026。与引擎 TEST-REPORT 的 G7 断言一致。
- 流年中心：引擎 `annual_center` 2024=3、2025=2、**2026=1**、2027=9；前端 `annual.centers` 逐年相同；2026 全表分布引擎 `{'中':1,'乾':2,'兑':3,'艮':4,'离':5,'坎':6,'坤':7,'震':8,'巽':9}` 与前端 `distribution_text`“中1 乾2 兑3 艮4 离5 坎6 坤7 震8 巽9”逐宫一致；太岁南/岁破北/三煞北/五黄南/二黑西北与 REPORT §3.4 一致。

### 2.3 命卦 4 例（REPORT §3.3）：引擎 vs 前端全部一致

4 例 ×（命卦数 + 东西四命 + 八方游年）逐值比对，**32 个游年方位全部一致**：

| 例 | 命卦 | 东西四命 | 八方 |
|---|---|---|---|
| 男 1990-07-01 | 1 坎 | 东四 | 生气巽/延年离/天医震/伏位坎/祸害兑/六煞乾/五鬼艮/绝命坤 |
| 女 1990-07-01 | 8 艮（raw 5，女命五寄艮） | 西四 | 生气坤/延年兑/天医乾/伏位艮/祸害离/六煞震/五鬼坎/绝命巽 |
| 男 1985-02-20 | 6 乾 | 西四 | 生气兑/延年艮/天医乾/伏位乾/祸害巽/六煞坎/五鬼离/绝命震 |
| 女 1985-02-20 | 9 离 | 东四 | 生气震/延年坎/天医巽/伏位离/祸害艮/六煞坤/五鬼兑/绝命乾 |

注：引擎 `mingua()` 只接受立春调整后的年份；1985-02-20 在立春（02-04）之后，年份取 1985，与前端日期例一致。REPORT §3.3 的 caveat（命卦公式与外部权威口径对照未验证，INC-5）仍然成立——本轮只证明引擎与前端彼此一致，未做新的外部权威对照。

### 2.4 地形 overlay payload：结构符合约定（真实瓦片实测）

直接调用 `terrain.overlay.build_overlay`（样本区 40.0–40.09°N，116.15–116.27°E，真实瓦片）：

- 顶层 12 个键齐全：`schema_version, bbox_wgs84, bbox_gcj02, elevation, slope, ridge_summary, flow_summary, suspected_ridges, profiles, water_note, attribution, disclaimer`。
- `schema_version` = **1**；`suspected_ridges` **80 条，status 全部为“疑似”**；每条含 `id/kind/length_km/points_wgs84/points_gcj02/status`（双坐标齐全）；`profiles` 含 `ns_line/ew_line` 高程剖面；`water_note` 与 `disclaimer` 均含“须人工复核 / 不自动判定龙脉吉凶 / [待核对]”。
- 与 `code/frontend/data/fengshui-data.json` 的 `terrain` 段口径一致：前端 9 个形势项全部标“疑似，须人工复核”或“[待核对]”，无一处把疑似写成定论。前端 overlay 本身不直接消费 `build_overlay` 的输出（前端用本地演示数据，见 §5），地形 payload 的结构符合 `overlay.py` 文档头约定的接口形状；API_CONTRACT.md 未规定地形 payload 格式（地形取数明确不在排盘 API 内，见其 §7）。

---

## 3. 断语库全量校验（206 条逐条过 schema）

文件与数量（`count` 字段与实际条数逐一核对，相符）：

| 文件 | 条数 | id 范围 | type | status |
|---|---|---|---|---|
| `flying-stars.json` | 81 | FS-11～FS-91 | `flying_star` 81 | 待核对 81 |
| `patterns.json` | 10 | FS-92～FS-101 | `pattern` 10 | 待核对 10 |
| `bazhai.json` | 64 | BZ-01～BZ-64 | `bazhai` 64 | 待核对 64 |
| `nine-stars-annual.json` | 51 | NS-01～NS-51 | `nine_star` 9 / `annual` 19 / `zeri` 23 | 待核对 51 |
| **合计** | **206** | — | — | **待核对 206，verified 0** |

逐条 schema 检查结果（Python `len()` 计，含标点）：

- **id 唯一：通过**（206 个 id 无重复）。
- **恰好 8 个字段：通过**（全部 206 条均为 8 字段：`combination/id/school/source/status/text/type/verified_against`）。
- **文本 80–150 字：通过**（飞星 100–143 字；格局 100–124 字；八宅 106–121 字；九星/流年/择日 89–137 字）。
- **status 全为“待核对”：通过**（206/206；verified 0 条）。
- **无价格无分数：通过**（全文检索 `¥/￥/价格/售价/评分/★/百分/大吉/大凶/满分` 0 命中；无具体财运预测数字、无吉凶定级）。
- **出处：** 飞星 81/81、八宅 64/64、九星类 51/51 的 `source` 为“待核对”；格局 8 条“待核对”+ 2 条《沈氏玄空学》卷四「九宫挨星掌诀」（FS-94 双星到坐、FS-95 山星反吟，DATA-REPORT 称已核对）。

### 3.1 发现的问题（未修复）

**F-1（实质性数值错误）：八宅 16 条游年方位与引擎及公开八宅游年表不一致。**

- 不一致的 16 条 id：BZ-09、BZ-10、BZ-11、BZ-14、BZ-15、BZ-16（坤 6 条）、BZ-22、BZ-24（震 2 条）、BZ-30、BZ-31、BZ-32（巽 3 条）、BZ-41、BZ-42、BZ-46、BZ-47、BZ-48（兑 5 条）。
- 逐条对照（库值 vs 引擎 `younian()` 值）：

| id | 命卦 | 游年方位 | 库值 | 引擎值 |
|---|---|---|---|---|
| BZ-09 | 2 坤 | 生气 | 乾（西北） | 艮 |
| BZ-10 | 2 坤 | 延年 | 兑（西） | 乾 |
| BZ-11 | 2 坤 | 天医 | 艮（东北） | 兑 |
| BZ-14 | 2 坤 | 六煞 | 巽（东南） | 离 |
| BZ-15 | 2 坤 | 五鬼 | 坎（北） | 巽 |
| BZ-16 | 2 坤 | 绝命 | 离（南） | 坎 |
| BZ-22 | 3 震 | 六煞 | 兑（西） | 艮 |
| BZ-24 | 3 震 | 绝命 | 艮（东北） | 兑 |
| BZ-30 | 4 巽 | 六煞 | 坤（西南） | 兑 |
| BZ-31 | 4 巽 | 五鬼 | 艮（东北） | 坤 |
| BZ-32 | 4 巽 | 绝命 | 兑（西） | 艮 |
| BZ-41 | 7 兑 | 生气 | 艮（东北） | 乾 |
| BZ-42 | 7 兑 | 延年 | 乾（西北） | 艮 |
| BZ-46 | 7 兑 | 六煞 | 震（东） | 巽 |
| BZ-47 | 7 兑 | 五鬼 | 巽（东南） | 离 |
| BZ-48 | 7 兑 | 绝命 | 离（南） | 震 |

- 分布规律：**不一致只发生在 REPORT §3.3 未列的 4 个命卦（坤/震/巽/兑）**，即 DATA-REPORT-B 所称“外推的 32 条”中的一半；REPORT §3.3 已列的 4 个命卦（坎/艮/乾/离）32 条与引擎 32/32 一致。东西四命分组 64/64 正确，伏位必为本卦 64/64 正确。
- 外部旁证（2026-11-25 网页检索，nhatnguyet.org 八宅游年表）：坤行“北绝命、东北生气（艮）、东祸害、西天医（兑）、西北延年（乾）”，与引擎一致，与库值不一致；震/巽/兑行同样与引擎一致。该网页是公开参考表，不是典籍原文，最终裁决仍待 G9 外部权威对照 + G11 出处核对。
- 与 lane 自述的矛盾：DATA-REPORT-B §4 称外推 32 条“按八宅游年通用表填写（与 REPORT §3.3 四例的祸害互为对宫、生气循环、天医对宫等结构一致，可交叉印证）”——本轮逐值比对证明该说法不成立，16 条与通用表（引擎实现 + 公开表）逐值不符。库内 `verified_against` 对这 32 条诚实标注了“待核对：REPORT §3.3 未列本命卦（G9 未绿）”，正文也含“G9 未绿”标注（64/64），所以问题是数值本身错，不是标注缺失。
- 影响：八宅 64 条中 16 条（25%）方位错误；若前端将来按库出八宅解读，坤/震/巽/兑四命卦的吉凶方位会给错。**须在推送前修正或整批降级为不可用，不得随 206 条一起标“已核对”**（目前 status 全为“待核对”，状态标注本身没错）。

**F-2（SCHEMA 红线冲突）：飞星库含 8 条 A2 组合，SCHEMA.md P0 红线写明“A2 相关组合一律不得入库”。**

- 8 条：FS-18（离宫，A2/A3 双表）、FS-26（艮宫）、FS-34（兑宫）等，`combination.case` = `A2`，山星用 Skill 值。
- 23 条与 A1/A2/A3 绑定的飞星条目与引擎逐值核对**全部一致（23/23）**，数值本身没错。
- 冲突性质：DATA-REPORT.md 称 A2 入库依据是 `G6_RULING.md`（A2 山星用 Skill 值；Calc 的上山下水作废），即 lane A 按 G6 裁决执行；但 `data/samples/SCHEMA.md`（v0.1.0-sample）仍写“`case` 不许用 A2”“A2 相关组合、A2 格局判定一律不得入库，待 G6 典籍裁决”。**G6 裁决已出、SCHEMA 未同步更新**，两者打架。须由 CEO/总监定：要么更新 SCHEMA 允许 A2-Skill 条目，要么把 8 条 A2 移出库。本轮只记录，不改。

**F-3（SCHEMA 偏差）：飞星库 56 条为通用 9×9 矩阵条目，`case/palace/direction/yun_star` 等字段值为“待核对”。**

- 56 条（FS-11 等）`verified_against` 明确写“未见于 REPORT §3.2 A1/A2/A3 三盘，宫位待核对”，SCHEMA 要求组合数值“必须与 `verified_against` 所指的 REPORT 表格逐字一致”且 `case` 只许 A1/A3——这 56 条无 REPORT 表可对，属有标注的超范围条目。DATA-REPORT.md 已如实说明（完整 9×9 矩阵，无重复无遗漏，81/81）。数值上矩阵本身自洽（山星×向星 9×9 全覆盖），风险是宫位未定，不可直接用于按宫解读。标注诚实，列为偏差不列为错误。

**F-4（SCHEMA 已知问题仍在）：`nine-stars-annual.json` 使用 `annual`（19 条）与 `zeri`（23 条）两种类型，SCHEMA.md 的 type 只允许 4 个值（`flying_star/nine_star/bazhai/pattern`），无 `annual/zeri`。**

- 任务 brief 已知的两个 SCHEMA 问题逐一复核：(a) v0.1.0-sample **无 `verified` 状态值——仍在**（SCHEMA.md 规定 status 只能是 `sample` 或 `待核对`；206 条全为“待核对”，verified 0 条）；(b) **缺 `annual/zeri` 类型——仍在**，且 B lane 已实际使用这两种类型入库（42 条），SCHEMA 未更新。
- `nine_star` 9 条的 2026 宫位与引擎逐值一致（9/9；库写“中宫/乾宫…”带“宫”字后缀，引擎键为“中/乾…”，数值相同）。

**F-5（SCHEMA 偏差）：八宅 64 条的 `combination` 缺 `gender/birthdate/ming_gua_note` 字段。**

- SCHEMA.md 的 bazhai 结构要求含 `gender/birthdate/ming_gua/ming_gua_name/ming_gua_note/east_west/auspicious_direction/direction_palace/direction`；库内实际 7 个键，无 `gender/birthdate/ming_gua_note`（64/64）。DATA-REPORT-B 已说明样本字段名沿用问题，但未说明缺失三字段的原因。后果：库内八宅条目无法直接对应到 REPORT §3.3 的具体出生日期例（只能对命卦数），`ming_gua_note`（如女命 raw 5 寄艮）的换算信息无处存放。列为偏差。

**F-6（文本质量小问题）：飞星库 7 条正文含重复句。**

- FS-11、FS-21、FS-31、FS-41、FS-51、FS-61、FS-71（均为山星 = 向星的对角线组合）：星名传统表述句重复出现两次（如 FS-11“一白贪狼传统上与文昌、智慧及人缘相关”出现两次）。字数仍在 80–150 内，不影响 schema 通过，但属模板生成瑕疵，建议修。

---

## 4. 推送清洁度核查（关键）

### 4.1 `.gitignore` 覆盖情况：根 + 地形两级都齐全

- 根 `.gitignore` 覆盖：`node_modules/`、`.venv/`、`__pycache__/`、`.pytest_cache/`、`*.db`、`*.sqlite`、`*.sqlite3`、`*.log` 等。任务要求的 6 项**全部在列**。
- `code/terrain/.gitignore` 另覆盖：`*.tif`、`*.tiff`、`terrain_cache.sqlite3`、`.venv/`、`.pytest_cache/`、`terrain.json`、`.env`。
- 现状：`code/terrain/cache/` 只有 1 个文件——`Copernicus_DSM_COG_10_N40_00_E116_00_DEM.tif`（46,764,581 字节 ≈ 45 MB）；**缓存库 `terrain_cache.sqlite3` 并不存在**（`cache.py` 的默认路径，尚未生成过）。树内无任何 `*.db`/`*.sqlite*` 文件（`.venv` 内的 `proj.db` 除外，见下）。

### 4.2 gh-push.py 实测：`--dry-run` 文件清单（未联网、未推送）

命令：`python3 ~/workspace/custom-connectors/custom.github-fengshui-system/bin/gh-push.py --repo Player0077/fengshui-system --branch main --source ~/workspace/fengshui-system-staging --message "dry-run only" --dry-run`

结果：**待推送 81 个文件，跳过 1 个**。`.venv`（431 MB）、`node_modules`（13 MB）、`__pycache__` 全部正确排除；45 MB 瓦片被跳过，但原因只是大小上限。

**F-7（推送清洁度实质性问题）：helper 不遵守 `.gitignore`，9 个 `.pytest_cache/` 文件会被推送。**

待推送清单中包含：

```
code/engine/.pytest_cache/.gitignore
code/engine/.pytest_cache/CACHEDIR.TAG
code/engine/.pytest_cache/README.md
code/engine/.pytest_cache/v/cache/nodeids
code/terrain/.pytest_cache/.gitignore
code/terrain/.pytest_cache/CACHEDIR.TAG
code/terrain/.pytest_cache/README.md
code/terrain/.pytest_cache/v/cache/lastfailed
code/terrain/.pytest_cache/v/cache/nodeids
```

- 根因（读 `gh-push.py` 源码确认）：排除表是硬编码的 `EXCLUDE_DIRNAMES = {__pycache__, node_modules, .next, dist-exe, media, uploads, logs, .venv}` + `EXCLUDE_FILENAMES` + `EXCLUDE_FILE_GLOBS = ["*.db.bak*", ".connections_key*", "*.pyc"]`，**没有 `.pytest_cache`，也没有读取任何 `.gitignore`**。`.pytest_cache/` 不在排除表内，且文件都很小（< 10 MB 上限），于是进入推送清单。
- 连带风险（同根因，当前未实际发生，但 helper 逻辑上会推）：
  - `*.tif` 瓦片：本次仅因 `DEFAULT_MAX_BYTES = 10 MB` 上限被跳过（`SKIPPED: code/terrain/cache/...DEM.tif (46764581 bytes > 10485760 limit)`），**不是因为被排除**；一旦有人传 `--max-bytes` 放大上限，45 MB 瓦片即被推送。
  - `terrain_cache.sqlite3` 缓存库：目前文件不存在所以不在清单；一旦生成（`cache.py` 默认即写该路径），它既不在 helper 排除表内、又大概率 < 10 MB，**会被推送**。
  - `*.db`/`*.sqlite3` 通用：helper 只排除 `bossos.db` 与 `*.db.bak*`，其他 `*.db` 照推。
  - `code/frontend/tests/test-results/.last-run.json`：测试产物，也在待推送清单内（小问题）。
- 按任务要求：**明确报出，不自行改 helper。** 推送前须由负责方在 helper 加 `.pytest_cache/`、`*.tif`、`*.sqlite3` 等排除（或推送前在 staging 内删除 `.pytest_cache/` 目录并确认清单），并重新跑 `--dry-run` 复核。

---

## 5. 文档一致性抽查

### 5.1 各 TEST-REPORT/REPORT 数字 vs 实测

| 文档 | 自报 | 实测 | 结论 |
|---|---|---|---|
| `code/engine/TEST-REPORT.md` | 80/80 全绿；G7 五时刻 + 秒级边界全对 | 80 passed；边界实测 04:02:07→2025、04:02:08→2026 | 相符 |
| `code/terrain/TEST-REPORT.md` | 20 passed；瓦片 45 MB；高德/OT 未用真实 Key（mock） | 20 passed；瓦片 46,764,581 字节；mock 测试通过 | 相符 |
| `code/frontend/TEST-REPORT.md` | 23/23；九宫 27 格 0 处不符；立春 04:02:08 一致 | 23 passed；本轮独立复核 27 格 0 处不符 | 相符 |
| `data/library/DATA-REPORT.md` | 飞星 81 + 格局 10；正文 100–143 字；A2 山星 Skill 值 | 实测条数/字数相符；A2 数值与引擎一致 | 相符（但 A2 入库与 SCHEMA 红线冲突，见 F-2） |
| `data/library/DATA-REPORT-B.md` | 八宅 64、九星类 51；外推 32 条“按通用表填写，可交叉印证” | 条数相符；**外推 32 条中 16 条与引擎/公开表不符** | **不相符（见 F-1）** |

### 5.2 API_CONTRACT.md“未接通”状态：属实

- `code/frontend/js/api.js` 只有 `LocalDataAdapter` 一个实现（`class LocalDataAdapter`，第 44 行；`createEngineClient` 默认 `new LocalDataAdapter()`）；**`HttpEngineAdapter` 类不存在**，只在注释与 `API_CONTRACT.md` 中以文字提及（api.js 第 12、114 行）。
- `code/frontend/js/app.js` 第 11 行 `createEngineClient()` 无参调用，即只用本地 `data/fengshui-data.json`。前端 23 个 E2E 全部走本地数据，无任何网络引擎调用。
- API_CONTRACT.md 顶部的“约定稿，未接通”标注属实；其 §6 切换门禁（G2/G4/G5/G6/G7/G8/G9 全绿）尚未满足——G9（命卦外部对照）未绿，且本轮 F-1 表明八宅库本身有错，切换前必须先修库。

### 5.3 禁串复查（产品文件 html/js/json/css/py；排除 node_modules 与 TEST-REPORT 自述行）

| 禁串 | 产品文件中的命中 | 性质 |
|---|---|---|
| `¥9.90` | **0 处** | 通过 |
| `云栖山庄` | **0 处** | 通过 |
| `03:55` | 3 处 | `code/engine/tests/test_almanac.py`（G7 边界回归测试值，2 行）；`data/library/nine-stars-annual.json`（2 条断语正文 + 1 处 `combination.calc` 字段，写的是 Calc 的偏差值 −7 分钟） |
| `39.9` / `116.4` | 3 处 | `code/terrain/tests/test_coords.py`（北京坐标测试夹具 116.40/39.90）；`code/terrain/tests/test_clients_mock.py`（高德 mock 响应 116.41/39.90） |
| `39.9` / `116.4` 在前端数据/引擎运行时代码 | **0 处** | 通过 |

- 前端 TEST-REPORT 称“禁串 grep 全部 0 处”——**只在前端范围内成立**（`code/frontend/` 内确实 0 处）；全仓库产品文件范围内，`03:55` 与北京示例坐标在测试夹具与断语库正文中存在。测试夹具里的 `03:55` 是 G7 回归点（测的就是这个边界），北京坐标是坐标换算测试的标准点，均属测试/记录用途，不是产品界面示例坐标；断语库里的 `03:55` 是 REPORT §3.4 已核对事实的复述（Calc 偏差 −7 分钟）。是否算违规由 CEO 定口径，本轮如实记录位置，不擅自判定。
- 另：`code/terrain/analysis/sample_analysis.json` 的样本区中心为 116.21°E / 40.045°N（真实瓦片采样区），不是 39.9/116.4 示例坐标。

### 5.4 过时文档（须更新，不影响功能）

- 根 `README.md`：仍写“断语库目前只有 10 条样本，全量 160–200 条待建”“UI 原型待用户确认；确认后才能开始写产品代码”“门禁 12 项中 11 项未绿，0 项可交付”——三项均已过时（库已 206 条；产品代码已写完且三套测试全绿；引擎 README 称 G4/G5/G7/G8 已绿）。
- `code/frontend/README.md`：仍写“门禁总状态不变——12 项中 11 项未绿，0 项可交付”，与引擎 lane 进展不符。
- `code/README.md` 与 `docs/REPORT.md` 是评估阶段文档，门禁表述为评估时状态，属历史记录，不算错；但根 README 与前端 README 作为产品现状说明，应当更新。

---

## 6. 失败 / 待修清单（汇总，不修）

| 编号 | 严重度 | 问题 | 位置 | 证据 |
|---|---|---|---|---|
| F-1 | **高** | 八宅 16 条游年方位错误（与引擎及公开八宅游年表不符） | `data/library/bazhai.json` BZ-09/10/11/14/15/16/22/24/30/31/32/41/42/46/47/48 | §3.1 表；DATA-REPORT-B“可交叉印证”说法不成立 |
| F-7 | **高** | gh-push 会推送 9 个 `.pytest_cache/` 文件；`.tif`/缓存库/`*.db` 不在 helper 排除表内，只靠 10 MB 上限挡瓦片 | `~/workspace/custom-connectors/custom.github-fengshui-system/bin/gh-push.py`（`--dry-run` 实测 81 文件清单） | §4.2 |
| F-2 | 中 | 飞星库 8 条 A2 与 SCHEMA.md P0 红线冲突（G6 已裁决、SCHEMA 未更新） | `data/library/flying-stars.json`（case=A2 的 8 条）；`data/samples/SCHEMA.md` | §3.1 |
| F-4 | 中 | SCHEMA 已知问题仍在：无 `verified` 状态值；缺 `annual/zeri` 类型（B lane 已实际使用 42 条） | `data/samples/SCHEMA.md`；`data/library/nine-stars-annual.json` | §3.1 |
| F-3 | 低 | 飞星库 56 条矩阵条目无 REPORT 表可对，宫位待核对 | `data/library/flying-stars.json`（case=“待核对”的 56 条） | §3.1 |
| F-5 | 低 | 八宅 64 条 `combination` 缺 `gender/birthdate/ming_gua_note`，与 SCHEMA 样本结构不符 | `data/library/bazhai.json` | §3.1 |
| F-6 | 低 | 飞星库 7 条正文重复句 | FS-11/21/31/41/51/61/71 | §3.1 |
| F-8 | 低 | 根 README 与前端 README 过时（库 10 条样本/原型待确认/门禁 11 项未绿） | `README.md`、`code/frontend/README.md` | §5.4 |
| 待复核 | — | INC-1“Skill vs Calc 8 宫不一致”无法从组装产物内复核（Calc 代码不在仓库内）；命卦公式外部权威对照（G9）未做；断语出处原文核对（G11）未做 | — | §2.1、§2.3 |

**未核对、不得冒充已核对的项：** 断语库 206 条 status 全为“[待核对]”，verified 0 条；地形全部走向为“疑似”，须人工复核；G9/G11 未绿。本报告未编任何数据、分数与价格；价格字段仍为前端占位“[价格待定]”。

**推送建议：** 在 F-1 与 F-7 解决并重新 dry-run 复核之前，不建议推送。F-1 须先定数值（以引擎/公开表为准修正 16 条，或整批降级）；F-7 须先修 helper 排除表或清掉 `.pytest_cache/` 后重跑 dry-run 确认清单干净。
