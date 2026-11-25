# 风水系统代码审计报告（收尾管线第二步）

- 审计日期：2026-11-25（北京时间）
- 审计员：代码审计员（只审计、不改代码；发现问题只记录分级、不修）
- 工作目录：`~/workspace/fengshui-system-staging/`（仓库本地副本，未推送）
- 另审：`~/workspace/custom-connectors/custom.github-fengshui-system/bin/gh-push.py`（F-7 修复后版本）
- 依据：`~/workspace/fengshui-eval/SKILL_PACK.md` §2.4（S1 owasp-security、S2 dependency-audit、S3 secret-scan、S4 tob-semgrep）
- 审计结论：**可以推送。Critical 0 项，High 0 项，Medium 2 项，Low 8 项。** Medium/Low 均不阻断推送（按本次任务分级标准，只有 Critical/High 阻断推送），但建议在推送后或下轮排期修复 M-1 与 M-2。
- 前置说明：集成测试 F-1～F-7 的修复情况本次独立复核，见 §5；F-1、F-2、F-4、F-6、F-7 均已证实修复，F-3/F-5 为已知有标注的偏差（见 §5）。

## 0. Skill 阅读与扫描方法

- 四份 SKILL.md 均已全文读过（owasp-security、dependency-audit、secret-scan、tob-semgrep），未发现后门指令、与任务无关的指令或过时/危险做法；已知注意事项：secret-scan 示例块含一行 QualityMax 推广语（仅示例文本，无网络行为，已忽略）；tob-semgrep 要求 `--metrics=off` 与 Step 3 审批门——本次审计任务本身即为上级明确下达的扫描授权，视为计划批准。
- **tob-semgrep 未实际运行**：本机未安装 Semgrep CLI（`semgrep --version`：command not found），且按 skill 边界不擅自安装扫描器。替代做法：人工代码审查 + 定向 grep（密钥模式、eval/Function、innerHTML、subprocess/pickle、路径操作）+ 独立数值重算。静态扫描覆盖缺口如实记录，不冒充已扫。
- 审查方法（OWASP Top 10:2025 + ASVS 5.0 口径）：入口/信任边界映射 → 逐模块通读产品代码（引擎 5 文件、前端 2 个 JS + index.html、地形 8 个 py 文件、断语库 4 个 JSON）→ 候选问题逐条追踪 entry→sink → 按可达性定级。数值类结论全部用引擎独立重算验证，未采信 lane 自报。
- 未改任何产品代码，未推送仓库，未碰 token，未碰用户 PC，未编任何数据。

---

## 1. 发现清单（按严重度排序）

### Medium

#### M-1（Medium）：地形复核状态机存在非法跃迁，确认记录可被覆盖/降级
- 位置：`code/terrain/review.py`：`ReviewStore.review()`（约第 100–117 行）、`ReviewStore.annotate_jiexue()`（约第 87–96 行）
- 证据：
  1. `review()` 对任何现有状态都接受 `confirmed`/`rejected`，无跃迁 guard。模块文档头声明的状态机是“疑似 → 已复核 / 已驳回；已复核 → 已驳回”，但代码实际允许 **已驳回 → 已复核**（驳回可被静默翻转为确认）和 **已复核 → 已复核**（重复确认用 `UPDATE` 覆盖原 `reviewer`/`reviewed_at`，第一次确认的复核人及时戳丢失）。
  2. `annotate_jiexue()` 用 `INSERT OR REPLACE`：对一个已是“已复核”的结穴 `item_id` 再次标注，会把状态打回“疑似”并清空 `reviewer`/`reviewed_at`（已复核 → 疑似的降级跃迁），且会覆盖同 `item_id` 的其他 kind 记录（`annotate_jiexue` 强制写 `kind="jiexue"`）。
  3. 现有测试 `code/terrain/tests/test_review.py` 只覆盖合法路径（疑似→已复核、疑似→已驳回、结穴禁系统登记），无任何非法跃迁的否定测试。
- 影响：本模块是本地单人操作工具，无远程攻击面、无多租户边界，所以不是 High。危害限于审计追踪完整性：模块自身承诺的“可追溯，不可删除记录”可被上述三条路径破坏；一条被驳回的疑似走向可在无痕迹的情况下重新进入报告（`report_items()` 只按当前 status 过滤）。
- 未受影响的安全属性（已验证）：结穴禁系统登记 guard 真实有效（`register_suspect("jiexue")` 抛 `ReviewError`，测试覆盖）；`report_items()` 只返回 `status='已复核'`，未复核/已驳回一律不进报告；`register_suspect` 用 `INSERT OR IGNORE`，不会覆盖已有记录。
- 修复建议：在 `review()` 增加跃迁表：只允许 疑似→已复核/已驳回、已复核→已驳回；已驳回→已复核与已复核→已复核均抛 `ReviewError`（如需翻案，另立新记录或走带审计日志的显式推翻流程）。`annotate_jiexue()` 改为：已存在同 id 记录时，若状态为已复核/已驳回则拒绝覆盖；只允许对“疑似”记录补注。并补三条否定测试。

#### M-2（Medium）：引擎唯一运行时依赖 `lunar_python` 未 pin，无 lockfile
- 位置：`code/engine/requirements.txt`（全文仅一行 `lunar_python>=1.4`）；引擎目录无 lockfile
- 证据：`SOURCES.md` §4 记录实测版本为 lunar_python 1.4.9，但 requirements 只写 `>=1.4`，下限开放、无上限。立春精确时刻是引擎正确性的根基（`almanac.py` 直接调用 `Solar.getLunar().getPrevJieQi / getNextJieQi` 的秒级交节时刻）；未来一次全新安装拉到行为有变的版本，G7 立春边界回归可能静默漂移。地形 `requirements.txt` 全部 `==` pin 且有 `.venv` 实测版本对照，引擎侧无此约束。
- 影响：供应链/可复现性风险，非已证实漏洞。当前环境实测 1.4.9 与 HKO 差值 +8 秒，数值本身无问题。
- 修复建议：改为 `lunar_python==1.4.9`（或经测试后认可的版本），并为引擎生成 lockfile（`pip freeze`）；下轮升级依赖时重跑 G7/G8 回归。

### Low

#### L-1（Low）：前端 21 处 `innerHTML` 插值，当前不可达，未来数据源变更即成 stored-XSS 汇点
- 位置：`code/frontend/js/app.js`（`renderGrid`、`showPalace`、`renderAnnual`、`renderMingua`、`buildMtn`、`buildTerrain`、`buildHomeCards`、`buildArchive` 等 21 处；`init` 错误路径 1 处 `insertAdjacentHTML` 为纯静态串）
- 证据：全部插值来源均为捆绑的本地 `data/fengshui-data.json`（宫名、星数、占位文案）或常量；用户输入（坐山/度数/出生日期/性别）只走 `textContent` 或校验后路由；hash 参数经正则 `^#\/([^\/\?]+)(?:\/([A-Za-z0-9]+))?` 解析且仅当 `CHARTS[param]` 存在才使用；无 `eval`/`Function`/`document.write`。当前部署下无攻击者可控输入到达 sink。
- 修复建议（防御纵深）：后续一旦 `fengshui-data.json` 改为服务端下发，须先把 `innerHTML` 插值改为 `textContent`/`createElement`，或对插值做转义；现在不改。

#### L-2（Low）：高德/OpenTopography Key 以 URL 查询参数传输
- 位置：`code/terrain/amap_client.py`（`_call`：`params={"key": key, ...}`）、`code/terrain/elevation_client.py`（`params={..., "API_Key": key}`）
- 证据：这是两家 API 规定的传参方式，无法改用 header；Key 只从 `config.py` 读取（环境变量优先于 `~/.config/fengshui/terrain.json`），代码中无真实 Key（见 §2），错误信息不含 Key 内容（`MissingKeyError` 只写配置方式；Amap 异常只含 `infocode`/`info`）。
- 影响：Key 可能出现在代理/服务端访问日志中，属该 API 的固有设计；接受风险即可。提醒：切勿在日志中打印完整请求 URL（当前代码无此行为）。

#### L-3（Low）：`TerrainCache` / `ReviewStore` 的 SQLite 路径接受调用方传入值，无目录收敛校验
- 位置：`code/terrain/cache.py`（`_connect`、`TerrainCache.__init__`）、`code/terrain/review.py`（`ReviewStore.__init__`）
- 证据：默认路径均为模块内 `cache/terrain_cache.sqlite3`，安全；但 `db_path` 参数未校验是否落在缓存目录内，且 `sqlite3.connect` 会跟随符号链接。当前无任何外部输入可达该参数（无服务端、无 CLI 入口传路径），全部调用方为本地代码与测试（`tmp_path`）。
- 修复建议：后续若暴露服务接口，在接受 `db_path` 前校验 `Path(db_path).resolve().parent == CACHE_DIR`，并拒绝符号链接路径。

#### L-4（Low）：`gh-push.py` 的 `.gitignore` 层有两处可被源目录内容影响
- 位置：`~/workspace/custom-connectors/custom.github-fengshui-system/bin/gh-push.py`：`load_gitignores()`、`collect_files()`、`main()` 的 `--root-file` 处理
- 证据：
  1. `load_gitignores()` 用 `os.walk` 读源目录下全部 `.gitignore`，包括被排除目录内（如 `node_modules/.gitignore`）的；且 `.gitignore` 本身若为符号链接，`open()` 会读出源目录外的文件内容。影响仅限排除判定，且硬编码安全网（见 §4）优先于 `.gitignore` 层，关键项不可被重新包含。
  2. `--root-file` 路径只过硬编码排除（`is_excluded(repo_path, args.exclude)`，未传 `gitignores`），可绕过 `.gitignore` 层（如 `*.log`）。该 flag 只由操作员显式传参，无自动触发。
- 修复建议：`load_gitignores` 跳过硬编码排除目录内的 `.gitignore`，并拒绝符号链接的 `.gitignore`；`--root-file` 同样过 `.gitignore` 层。

#### L-5（Low）：引擎死代码 + 一处旺衰标签顺序问题
- 位置：`code/engine/fengshui_engine/feixing.py`：`star_status()`（第 69 行）、`palace_flags()`（第 162 行）、`jian_warnings()`（第 172 行）；`code/engine/fengshui_engine/bazhai.py`：`YOUNIAN_NOTE`（第 20 行）
- 证据：全仓库 grep 证实以上四项只有定义、无任何调用方（引擎、测试、前端均不引用）。`star_status()` 内 `d == 8 → "退气"` 的分支在 `n == 5 → "五黄煞"` 之前：元运 6 时五黄星会被标为“退气”而非“五黄煞”。因函数未被调用，当前无任何可见影响。
- 修复建议：下轮要么删除死代码，要么把 `n == 5` 的判断移到 `d == 8` 之前并补测试。

#### L-6（Low）：Playwright 1.55.0 正好处于 CVE-2025-59288 的受影响版本边界
- 位置：`code/frontend/tests/package.json`（`@playwright/test: 1.55.0`，`package-lock.json` 已锁定）
- 证据：CVE-2025-59288（Playwright macOS 浏览器重装脚本用 `curl -k` 跳过证书校验）影响 `< 1.55.1`，修复于 1.55.1。本项目在 Linux 云电脑上跑 `playwright test`，只访问 `http://127.0.0.1:8321` 本地页，不走 macOS 重装脚本路径；`@playwright/mcp` 未安装（CVE-2025-9611 不适用）。
- 修复建议：下轮把 `@playwright/test` 升到 `>= 1.55.1`（并重跑 23 个 E2E）。

#### L-7（Low）：`dem.py` 的瓦片拉取无响应大小上限、无完整性校验
- 位置：`code/terrain/dem.py`：`fetch_tile()`（`path.write_bytes(resp.content)`，无上限、无哈希/ETag 校验）
- 证据：URL 为常量 `https://copernicus-dem-30m.s3.amazonaws.com/...`，瓦片名由经纬度 floor 后的整数格式化生成，无注入面；`requests.get(timeout=120)` 默认 `verify=True`。风险限于服务端异常返回超大体时的本地磁盘占用（当前瓦片实测 45 MB；缓存 30 天 TTL）。
- 修复建议：加 `stream=True` + 大小上限（如 200 MB）与期望 Content-Length 校验；可选校验 S3 ETag。

#### L-8（Low）：`renderAnnual` 的 `.find()` 无空值保护
- 位置：`code/frontend/js/app.js`：`renderAnnual()`（`dist.find((d) => d.palace === p).star`）
- 证据：若 `annual.year_2026.distribution` 缺某一宫，`.find()` 返回 `undefined`，取 `.star` 抛 TypeError，择日页渲染中断。当前本地数据 9 宫齐全（已逐值核对），不可触发。
- 修复建议：`const hit = dist.find(...); const star = hit ? hit.star : '—'`。

---

## 2. 安全：密钥与敏感信息 — 未发现真实密钥

- 全仓库 grep（排除 `node_modules/`、`.venv/`、`.pytest_cache/`、`__pycache__/`）：AWS Key（`AKIA…`）、Google API Key（`AIza…`）、GitHub token（`ghp_/gho_/ghs_/github_pat_`）、Stripe live key、`sk-ant-`、私钥块（`-----BEGIN … PRIVATE KEY-----`）、连接串、`(password|secret|token|api_key)\s*[:=]\s*["'][^"']{8,}` 赋值模式——**全部 0 命中**。
- 无 `.env` 文件、无 `terrain.json`、无 `.pem`/`.key` 文件落入 staging；`code/terrain/.gitignore` 与根 `.gitignore` 均覆盖 `.env`、`*.pem`、`*.key`、`terrain.json`。
- Key 流向已逐项核对：高德 Key 与 OpenTopography Key 只走 `config.py`（环境变量 > `~/.config/fengshui/terrain.json`），占位值（`YOUR_AMAP_KEY_HERE` 等）在 `_PLACEHOLDERS` 内被过滤；`MissingKeyError` 消息只写配置方式，不回显 Key；`key_configured()` 只返回布尔值；`amap_client.py` / `elevation_client.py` 无打印/日志 Key 的代码；`analyze_sample.py` 唯一的 `print` 只输出地形分析 JSON（样本区坐标与高程统计，无敏感信息）。
- 结论：密钥管理符合 SKILL_PACK §6 要点 2，未发现。

## 3. 安全：注入、XSS、路径遍历、隐私 — 未发现可利用问题

| 检查项 | 结果 |
|---|---|
| SQL 注入 | 未发现。`cache.py` 与 `review.py` 全部查询用参数化占位符（`?`）；无字符串拼接 SQL。 |
| 命令注入 / 动态执行 | 未发现。产品代码（引擎、地形、前端 JS）无 `eval`、`Function`、`new Function`、`os.system`、`subprocess`、`pickle.load`、`yaml.load`；grep 命中只存在于 `.venv` 第三方包内。 |
| XSS | 未发现可达路径。见 L-1：21 处 `innerHTML` 的插值源均为捆绑本地 JSON/常量；用户输入与 hash 参数均未进入 DOM 汇点；`index.html` 无外部脚本/样式/图片资源，零外部依赖。 |
| SSRF | 未发现。外联 URL 全部为常量（高德 `restapi.amap.com`、OpenTopography `portal.opentopography.org`、Copernicus S3 公开桶）；用户输入的地址/坐标只作查询参数值，不拼 URL。 |
| 路径遍历（DEM 瓦片） | 未发现。`tile_name_for()` 对经纬度取 floor 后格式化为 `N{dd}_00_E{ddd}_00_DEM`，无用户字符串进入路径；`fetch_tile` 的 `cache_dir` 参数默认为模块内 `cache/`。 |
| 路径遍历（SQLite 缓存） | 未发现可达路径；仅有防御纵深缺口，见 L-3。 |
| 认证/授权 | 不适用。本产品当前无服务端、无登录、无多用户；前端为静态演示站；地形模块为本地脚本。后续接通 API 时须按 API_CONTRACT §6 门禁与 ASVS 5.0 另行评审。 |
| 隐私与数据外发 | 前端表单收集的出生日期/性别/坐山/度数**不离开浏览器**（提交仅做本地校验后跳演示盘，无任何网络提交；唯一 `fetch` 是加载本地 `data/fengshui-data.json`）。地形 `geocode()` 会把用户输入的地址发往高德地理编码接口（功能本身所需，DRAGON_VEIN_MAP_PLAN.md §2.1 已定），并把“地址→坐标”永久缓存在本地 `terrain_cache.sqlite3`（仅本地，不再上传）；出生日期不经过任何地形接口。`fetch_tile` 与 OpenTopography 点查只传坐标，不传地址与生辰。 |

## 4. 推送前最终核查 — 已验证干净

- `gh-push.py --dry-run` 实测（本次审计重跑，未联网、未推送）：**待推送 72 个文件，0 个脏文件**。清单中无 `.pytest_cache/`、无 `test-results/`、无 `.tif`/`.tiff`、无 `.db`/`.sqlite*`、无 `.venv/`、无 `node_modules/`、无 `__pycache__/`。F-7 已证实修复。
- `gh-push.py` 修复核查（读源码 + dry-run 交叉验证）：硬编码安全网已含 `.pytest_cache`、`test-results`、`*.tif`、`*.tiff`、`*.db`、`*.sqlite*`、`terrain_cache.sqlite3`、`*.pyc`；`load_gitignores()` 读取根 + `code/terrain/.gitignore` 并按 git 优先级（深层覆盖浅层、后行覆盖前行、否定规则可重含）执行，但否定规则不可重含硬编码网内项；`collect_files()` 在 walk 时剪枝排除目录，并跳过符号链接文件（`os.path.islink` 检查在 `getsize` 之前）；`--max-bytes` 默认 10 MB；token 经 `dynamic_credentials`  surrogate 附加，文件内无 token；重定向只跟随同一 host（`api.github.com`）；401/403 立即停，不换 token 重试。
- staging 内残留：`.pytest_cache/`（引擎、地形各一）与 `__pycache__/` 仍存在于工作目录，但 dry-run 证实均被排除，不会推送；45 MB 瓦片 `code/terrain/cache/Copernicus_DSM_COG_10_N40_00_E116_00_DEM.tif` 同样被排除；`terrain_cache.sqlite3` 不存在（尚未生成过）。工作目录内无其他测试残留会被推送（`code/frontend/tests/test-results/.last-run.json` 已被 `test-results` 排除）。
- 残留说明：以上残留文件本身留在 staging 工作目录不影响推送（helper 已排除），是否删除由负责方决定；删除后建议重跑一次 dry-run 确认 72 文件清单不变。

## 5. 业务流程复核（独立重算，非采信自报）

### 5.1 引擎计算 vs G6 裁决 / REPORT — 未发现不一致

| 检查项 | 方法 | 结果 |
|---|---|---|
| 飞星 A1/A2/A3（27 宫 × 运/山/向） | 引擎 `feixing_chart` 与前端 `fengshui-data.json` 逐宫逐值比对 | 0 不符；A1 双星到向、A2 双星到坐 + 山星反吟、A3 旺山旺向，与 REPORT §3.2 一致 |
| G6 §6.2 全表 24 组（山星入中为 5） | 解析裁决表 24 行，逐组跑引擎比顺逆方向与坐山阴阳 | 24/24 一致；A2（九运子山午向）逆飞，Calc 顺飞作废 |
| 立春分年边界 | 引擎 `lichun_year` 在 2026-02-04 的 6 个时刻复核；`lichun_moment(2026)` | 04:02:07→2025、04:02:08→2026；立春 2026-02-04 04:02:08，与 HKO 公布 04:02 差 +8 秒；与 REPORT §3.4 一致 |
| 流年 2026 | 引擎 `annual_chart(2026)` 与前端分布逐宫比对；太岁/岁破/三煞/五黄/二黑 | 逐宫一致；中宫 1，分布“中1 乾2 兑3 艮4 离5 坎6 坤7 震8 巽9” |
| 命卦 4 例 | 引擎 `mingua_of`/`younian` 与前端 4 例逐值比对 | 32 个游年方位全部一致（男 1990 坎 1、女 1990 艮 8、男 1985 乾 6、女 1985 离 9） |
| 替卦未实现 | `feixing_chart(9, '子', tigua=True)` 实测；测试 `test_entry.py::test_tigua_explicitly_undecided` | 显式抛 `TiguaUndecided`（`NotImplementedError` 子类），消息注明 G6 §7 未裁决；**确为抛错，非静默错算**。下卦正向（`tigua=False`）正常排盘 |
| G5 扫盘回归 | 读 `test_feixing_g5.py`：山星 5 的 24 组全量硬编码自 G6 §6.2，向星 5 的 24 组同法推导并以 Q4 两条明文抽查；五运 24 山均不命中已断言 | 断言表与裁决表逐项一致（本次独立解析 G6 表 24 行与引擎输出 24/24 相符，见上） |

### 5.2 前端路由 / 表单 / 档案抽屉 / 形势切换器 vs 原型 — 未发现状态错误

- 路由：`route()` 只认 8 个已知页，未知 hash 回首页；带参路由 `#/flying-stars/A2`、`#/report/A3` 仅当盘存在才切换；与原型一致。
- 表单校验：坐山必选、度数 0–360、年份 4 位且 1900–2043、出生日期不晚于今日、性别必选；校验失败逐项亮错并聚焦首错；与 API_CONTRACT §3 约束一致。提交后只 toast 并跳演示盘 A1，**不做真实计算**（符合“演示，不做真实计算”的原型定位）。
- 兼向提示：度数输入时按中心 ±7.5°、1.5° 阈值提示“接近兼向”；与原型一致。
- 档案抽屉：3 个档案卡顺序 A1/A3/A2（原型原序）；点一行关闭抽屉、`setChart`、跳九宫盘并 toast；焦点在 Esc/backdrop 关闭时返回触发按钮；与原型一致。
- 形势切换器：`setTerrainChart` 只维护本地 `terrainChart`，不联动全局当前盘——**与原型 `prototype.html` 的同名函数逐行一致**（原型亦为本地切换器），且 app.js 注释已记录 CEO 2026-11-25 15:00 拍板维持现状；不构成与原型不符。
- 罗盘：24 山环、八卦环、九数环均由数据层生成；旋转/缩放/复位/跳坐山逻辑与原型一致；罗盘读数取最近山中心。
- 断语占位：报告页逐宫均为 `[待断语库建成后补充]`；解锁弹窗只画 UI（`[支付未实现 — 原型只画 UI，不实现支付]`）。

### 5.3 地形 review 状态机 — 发现 M-1（见 §1）

- 已验证有效的 guard：结穴禁系统登记（`register_suspect("jiexue")` 抛错）；`report_items()` 只返已复核；疑似项不进报告。
- 非法跃迁：见 M-1（已驳回→已复核、已复核→已复核覆盖、标注覆盖已复核）。

### 5.4 断语库 206 条 — F-1 已修（独立重算 0 不符），其余与集成测试一致

- 独立重算：八宅 64 条逐条对引擎 `younian()`，**0 不符**（F-1 的 16 条 BZ-09/10/11/14/15/16/22/24/30/31/32/41/42/46/47/48 均已为引擎值，与 DATA-REPORT-B §8 的修正前后对照表逐条相符）。
- 飞星与 A1/A2/A3 绑定的 23 条逐条对引擎，**0 不符**；九星 9 条 2026 宫位对引擎，**0 不符**。
- 全量 schema 自验复核：206 条 id 唯一、恰好 8 字段、文本 80–150 字、status 全“待核对”（verified 0 条）、无价格无分数（`¥/￥/价格/评分/★/大吉/大凶` 0 命中）——与 DATA-REPORT §8.3 自验结论一致。
- F-2 已修：SCHEMA 已升 v0.2.0，P0 红线“A2 一律不得入库”已废止，A2 允许按 Skill 口径入库；库内 8 条 A2 的 `verified_against` 均含“山星为 Skill 值，见 G6_RULING §6”标注，顶层 `note` 含 A2 警告。
- F-4 已修：SCHEMA `status` 增加 `verified`（本轮仍 0 条使用）、`type` 增加 `annual`/`zeri`（已实际使用 19 + 23 条）；各库 `version` 已同步为 `v0.2.0-*`。
- F-6 已修：FS-11/21/31/41/51/61/71 正文已改写，逐句去重检查 0 重复句（“向星亦为×星，同星同宫，星性与山星同源”）。
- F-5 已澄清：八宅 `combination` 现含 `ming_gua_note` 字段（抽查 BZ-01 含空串 `""`）；`gender`/`birthdate` 仍缺——条目按命卦数组织而非按个人，缺失属结构选择而非数值错误，DATA-REPORT-B 已说明；列为已知偏差，不另立发现。
- F-3 仍在（已知偏差，非错误）：飞星 58 条 `case="待核对"`（56 条通用矩阵 + 2 条双宫），宫位待核对，标注诚实，不可直接用于按宫解读。
- 断语引用：FS-94/FS-95 的 `source` 为《沈氏玄空学》卷四「九宫挨星掌诀」，但 `status` 仍为“待核对”（未冒充已验证）；其余 204 条 `source` 均为“待核对”。G9（命卦外部权威对照）与 G11（出处原文核对）未绿，库内标注与此一致。

### 5.5 API_CONTRACT 承诺 vs 实际实现 — 一致

- `HttpEngineAdapter` 确实不存在：`code/frontend/js/api.js` 只有 `LocalDataAdapter` 一个实现；`HttpEngineAdapter` 只出现在 api.js 第 12、114 行注释与 API_CONTRACT.md 文字中。
- 前端确实未调真实后端：唯一网络调用是 `LocalDataAdapter.ready()` 的 `fetch('data/fengshui-data.json')`；`app.js` 只经 `createEngineClient()` 无参调用；`index.html` 无外部资源；E2E 全部走本地数据。
- 切换门禁未满足（属实）：API_CONTRACT §6 要求 G2/G4/G5/G6/G7/G8/G9 全绿；G9 未绿，且断语库 G11 未绿——前端保持本地适配器是正确的。

## 6. 许可证与合规 — 未发现违规

- 引擎为按规则重写：`code/engine/SOURCES.md` 声明 `fengshui_engine/` 全部代码按规则文档重写，未复制 `voidforall/fengshui.skill` 的任何文件；规则来源逐项列明（沈氏掌诀、G6 裁决、REPORT 实测表、《八宅明镜》传统口径、HKO 节气表、lunar_python 接口）；署名含 voidforall/fengshui.skill（MIT，commit `a177800…`，v3.2.1）与 lunar_python 依赖说明。
- 无 FengShuiCalculators 复制代码：全仓库 grep `flyingstars.js` / `waterDir` 等标识，只命中文档提及（`code/README.md`、根 `README.md`、`data/samples/SCHEMA.md` 均在说明“不得抄入”与 INC-1 定位 `flyingstars.js:75`）；产品代码（py/js）无任何 Calc 代码残留；引擎 `star_direction()` 实现的是 G6 裁决口径（五入中借本山阴阳），与 Calc 第 75 行的错误逻辑（山星借向首阴阳之反）相反。
- 断语库引用与 REPORT/G6 一致：A2 条目按 G6 裁决标注 Skill 口径；未裁决口径（替卦、流月紫白、择日 11 类事项名称、男命 raw 5 寄坤）均未入库、不编造；FS-94/95 出处为在线转录本，DATA-REPORT §7 已注明定稿前以纸质《增廣沈氏玄空學》抽查（非阻塞）。
- 价格仍为 `[价格待定]`：前端 `placeholders.pay_per_use_price` 为 `[价格待定 — REPORT 未给出风水定价，不得编造]`；全库 grep `¥/￥/价格/售价/评分` 0 命中；产品代码无分数/吉凶断言：引擎 `YOUNIAN_NOTE` 的“上吉/大凶”等为《八宅明镜》传统四吉四凶分类词，且该常量未被任何产品路径调用、未出现在前端；`star_status()` 的旺衰标签同样未被调用（见 L-5）。

## 7. 依赖安全

| 生态 | 包 / 运行时 | 已解析版本 | 范围 | 结论 |
|---|---|---|---|---|
| Python（地形） | rasterio | 1.5.2（`==` pin） | 生产 | 未发现针对该版本的 CVE（有界检索）；GDAL MRF 堆溢出（ANT-2026-M5V8FQ8Z，无 CVE 号）需攻击者提供 crafted MRF 数据集，本产品只读 AWS 公开桶的 COG GeoTIFF，不可达 |
| Python（地形） | numpy / scipy / scikit-image | 2.5.5 / 1.18.1 / 0.26.0（`==` pin） | 生产 | 未评估（有界检索未返回针对这些版本的权威 advisory；不等同于“无漏洞”） |
| Python（地形） | requests | 2.34.2（`==` pin） | 生产 | 不受影响。CVE-2024-35195 影响 < 2.32.0；CVE-2026-25645 影响 < 2.33.0，均已在 2.34.2 修复 |
| Python（地形） | urllib3（requests 传递依赖） | 2.8.0 | 生产 | 不受影响。CVE-2026-97687 与 CVE-2026-97689 影响 < 2.8.0，均在 2.8.0 修复 |
| Python（地形） | Pillow（rasterio/scikit-image 传递依赖） | 13.0.0 | 生产 | 不受影响。检索到的 Pillow CVE（CVE-2026-112895/112900/112902/96637/96641、PYSEC-2026-4331 等）均在 13.0.0 修复 |
| Python（引擎） | lunar_python | `>=1.4`（未 pin，实测 1.4.9） | 生产 | 见 M-2（未 pin，无已知 CVE 命中） |
| Python | pytest | 9.2.0 | 仅测试 | 测试依赖，未进产品运行路径 |
| Node（前端测试） | @playwright/test | 1.55.0（`package-lock.json` 已锁定） | 仅测试 | 见 L-6（CVE-2025-59288 边界版本，本项目路径不可达）；Playwright 测试依赖未进产品依赖（产品前端零依赖、零构建） |

- 依赖审计边界：未运行联网包管理器审计命令（按 dependency-audit skill 边界）；未上传 manifest/lockfile/依赖图；仅对公开包坐标 + 精确版本做有界检索。numpy/scipy/scikit-image/lunar_python 的“未评估”状态如实记录。
- 运行时：Python 3.12.3（引擎/地形实测）；无容器/Dockerfile/CI 配置在本次推送范围内。

## 8. 未发现项（逐项确认）

1. 业务：引擎飞星/命卦/择日（立春、流年、流月）计算与 REPORT/G6 裁决一致（§5.1）；替卦确为抛错（§5.1）；前端路由/表单/档案抽屉/形势切换器与原型一致（§5.2）；API_CONTRACT 承诺与实现一致（§5.5）。
2. 安全：无真实密钥/私钥/密码入库（§2）；无注入/XSS/SSRF/路径遍历可达路径（§3）；Key 只走 env/config、不回显、不进日志（§2、L-2 除外说明）；用户地址与生辰不外发（地形 geocode 发地址给高德属功能所需，见 §3）。
3. 合规：无复制的上游代码、无 Calc 第 75 行错误逻辑残留（§6）；断语引用与 G6 一致、未把未裁决口径写成已验证（§5.4、§6）；价格仍为 `[价格待定]`、产品代码无分数/吉凶断言（§6）。
4. 推送：dry-run 72 文件干净，0 个 `.pytest_cache/test-results/.tif/.db/.sqlite/.venv/node_modules`（§4）。
5. 集成测试 F-8（根 README 与前端 README 过时）已修复：根 README 已更新门禁现状（G4/G5/G7/G8 已绿、G6 已裁决、G9/G11 未绿），“10 条样本”现仅指 `data/samples/` 的样本目录本身，属实。

## 9. 推送建议

**可以推送。** 无 Critical/High。建议顺序：先推送本轮 72 文件；M-1（review 状态机 guard + 否定测试）与 M-2（pin lunar_python + lockfile）排入下轮修复，不阻塞本次推送；L-1～L-8 随下轮一并处理（L-6 升 Playwright 到 ≥1.55.1 时重跑 23 个 E2E）。

## 10. 审计覆盖与局限

- 已审：引擎、地形、前端 JS/HTML/CSS、断语库 4 文件、SCHEMA v0.2.0、API_CONTRACT、SOURCES.md、G6_RULING §5–§7、DATA-REPORT §8、DATA-REPORT-B §8–§9、gh-push.py 全文、根 + 地形 `.gitignore`、三份 requirements/package.json。
- 未审：`node_modules/` 与 `.venv/` 第三方包源码（仅做版本核对）；`prototype.html` 本身（仅作对照基准）；未运行三套测试（集成测试已重跑通过，本次只做独立数值重算与代码审查）。
- 未运行：Semgrep（CLI 未安装，见 §0）；网络包管理器审计（skill 边界禁止）。
- 本报告未编任何数据、分数与价格；全部数值结论均有复算命令与文件行号可追溯。
