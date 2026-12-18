# 形势峦头 · 地形模块（terrain）

> 状态（2026-11-26）：样本区 DEM 实测已完成；高德 / OpenTopography 客户端只有
> mock 测试，未用真实 Key 调过真实接口；OpenTopoData 适配（免 key）已补齐，
> 同样只有 mock 测试，测试不真实联网。**系统只给“疑似”走向 + 高程剖面，
> 不自动判定龙脉吉凶，不自动定穴；未经人工复核的内容不进正式报告。**

依据：`~/workspace/fengshui-eval/DRAGON_VEIN_MAP_PLAN.md`（免费路线）、
`~/workspace/fengshui-eval/MODULE_PLAN.md`（形势峦头 9 子项 + 人工复核三段）、
`~/workspace/fengshui-eval/SKILL_PACK.md`（GIS/DEM 无现成 skill，按官方文档做）。

## 文件清单

| 文件 | 职责 |
|---|---|
| `config.py` | Key 配置：环境变量 > `~/.config/fengshui/terrain.json`；代码里只留占位 |
| `coords.py` | GCJ-02 / WGS-84 换算（服务端统一；入口只收 WGS-84） |
| `cache.py` | SQLite 缓存：地址→坐标永久；高程点查缓存；月度调用计数 |
| `amap_client.py` | 高德地理编码 / 逆地理编码（可选，需 key；限速 3 次/秒，缓存命中不计额度） |
| `elevation_client.py` | OpenTopoData 高程（免 key，单点/批量/5×5 网格，与前端同口径）+ OpenTopography 单点高程（需 key，默认 COP30） |
| `point_analysis.py` | 点位地形分析：落点周边网格（默认 9×9）-> 极值方位/坡度坡向/脊线主轴/八方高低/四象映射 |
| `dem.py` | Copernicus DEM GLO-30 瓦片拉取 + 坡度/坡向 + TPI 山脊线 + D8 水系 + 剖面 |
| `overlay.py` | #/terrain 页叠加接口：疑似山脊线（WGS-84 + GCJ-02 双份）+ 高程剖面 |
| `review.py` | 人工复核三段状态机；未复核不进报告；结穴禁系统登记 |
| `analyze_sample.py` | 样本区实测脚本（跑出 `analysis/sample_analysis.json`） |
| `analysis/sample_analysis.json` | 样本区全部实测数字（机器输出） |
| `TEST-REPORT.md` | 样本区实测报告（精度 / 耗时 / 结论 / 局限） |
| `tests/` | pytest：坐标 / 客户端 mock / DEM 合成数据 / 复核流程 / 真实瓦片叠加 |

## Key 配置（只写配置方式，不贴真实 Key）

```bash
# 方式一：环境变量（推荐）
export AMAP_API_KEY="你的高德 Web 服务 Key"
export OPENTOPOGRAPHY_API_KEY="你的 OpenTopography 免费 Key"

# 方式二：配置文件 ~/.config/fengshui/terrain.json（不要放进仓库）
{"amap_key": "YOUR_AMAP_KEY_HERE", "opentopography_key": "YOUR_OPENTOPOGRAPHY_KEY_HERE"}
```

- 高德 Key：高德开放平台个人认证申请（基础 LBS 15 万次/月，1 年免费权益）。
- OpenTopography Key：opentopography.org 注册后在个人资料页申请（免费）。
- OpenTopoData：免 key 公共接口（https://api.opentopodata.org/v1/srtm30m），无需配置；免费额度与限速以官网公开说明为准（https://www.opentopodata.org/），本文不写死具体数字。
- 未配置时客户端抛 `MissingKeyError`，只写配置指引，不回显 Key 内容。

## 接口约定

- **入口坐标系**：全模块对外只收 WGS-84 经纬度；高德展示用 GCJ-02，换算只在
  服务端做（`coords.py`）。实测：样本中心 GCJ-02 相对 WGS-84 偏移东 459.5 米、
  北 75.7 米（合计约 466 米）——直接叠加确实会偏几百米。
- **叠加接口** `overlay.build_overlay(tile_path, lat_min, lat_max, lon_min, lon_max)`：
  返回 `schema_version=1` 的 payload：`suspected_ridges`（每条含 `id`、`status="疑似"`、
  `points_wgs84`、`points_gcj02`、`length_km`）、`profiles`（南北/东西高程剖面）、
  `ridge_summary`、`flow_summary`、`disclaimer`。单张示意图，不做分层形势图。
- **复核接口** `review.ReviewStore`：`register_suspect()` 登记疑似 →
  `review(item_id, "confirmed"/"rejected", reviewer, note)` 人确认 →
  `report_items()` 只返回已复核项。结穴禁系统登记，只允许 `annotate_jiexue()` 人工标注。
- **OpenTopoData 高程** `OpenTopoDataClient`：`point_elevation(lat, lon)` 单点、`batch_elevations(points)` 批量（同序返回，逐点缓存）、`grid_sample(lat, lon, size=5, spacing_m=250)` 网格采样（与前端 js/map.js 同一算法；`size` 须为正奇数，保证有中心点）。失败降级：网络错误 / 超时 / 非 200 / 返回异常抛 `ElevationError` 并记录日志，不编造高程；前端对应明示「高程接口暂不可用」。
- **OpenTopography / 高德失败降级**：`ElevationClient` 的请求、HTTP、JSON 与高程值异常统一抛 `ElevationError`；`AmapClient` 的请求、HTTP、JSON 与坐标格式异常统一抛 `AmapError`。未配 Key 仍抛 `MissingKeyError`，不回显 Key。
- **缓存**：地址→坐标永久缓存；DEM 瓦片 30 天 TTL；高程点查缓存；月度真实调用
  计数可查（`AmapClient.quota_status()`）。

## 点位地形分析（point_analysis.py）

`analyze_point(lat, lng, radius_km=3, grid_size=9, sitting_azimuth_deg=0)`
给落点周边地形统计，与前端地图分析同口径：同一 OpenTopoData srtm30m
接口、同一网格算法（行优先北→南，纬度步长 spacing/111320 度，经度步长
再除 cos 纬度）、入口 WGS-84、方位角 0=北顺时针。

- **半径** `radius_km` 只取 1 / 3 / 5；`spacing_m = 2×radius×1000/(grid_size-1)`，
  网格边中点距落点约 radius，四角约 radius×√2。默认 9×9=81 点一次批量请求。
- **数据源二选一**：(1) 联网采样——不传 `grid`，经现有
  `OpenTopoDataClient.batch_elevations` 获取，单次 ≤100 点，点数超限时
  分片且相邻请求间隔 ≥1 秒，失败抛 `ElevationError` 不编数；可注入
  `client`（须有 `batch_elevations` 方法）。(2) 注入网格——传 `grid`
  （奇数边长方形高程网格，米，行优先北→南，如本地 DEM 裁剪结果或测试
  合成网格）完全不联网，此时可显式传 `spacing_m`（DEM 格网间距），
  不传则按半径推导。`grid` 与 `client` 同时传报错。
- **输出**（JSON 可序列化 dict，高程/距离米、角度度）：`center_elevation`、
  `max`/`min`/`mean`、`relief`（高差）、`slope_deg`/`aspect_deg`（中心差分；
  aspect 为下坡方向方位角，平地为 null）、`highest`/`lowest`
  （`azimuth_deg`/`direction`/`distance_m`/`elevation`/`lat`/`lng`，距离
  haversine，方位角按局部平面偏移；并列取行优先第一个）、
  `ridge_azimuth_deg`（高程加权 PCA 主轴：权重=max(z-均值,0)，归一
  [0,180)，平地/各向同性为 null；疑似主轴须人工复核）、`octants`
  （八方 45° 扇区平均高程、`delta_vs_center` 与高低判定，|差|≤0.5 米记
  「与中心接近」，与前端阈值一致）、`four_symbols`（四象映射：
  `sitting_azimuth_deg` 为坐向方位角即背靠方向，默认 0=坐北向南——
  北玄武/南朱雀/东青龙（左）/西白虎（右）；一般地玄武=坐向、
  朱雀=坐向+180、青龙=坐向+90、白虎=坐向+270，每象取该方位 ±22.5°
  扇区均值）。另含 `method` 方法说明与 `status="疑似（须人工复核…）"`。
- **真实样例**（2026-12-18 实测，一次批量请求 81 点）：落点
  (40.04, 116.21)、半径 3km、9×9（间距 750 米）——中心高程 53 米，
  max 438 / min 41 / mean 99.9 / 高差 397 米；最高点西南 225°、3178.6 米
  处 438 米，最低点北 14.04°、3088.8 米处 41 米；坡度 0.121°、坡向
  341.57°；脊线主轴 89.88°；八方北/东北/西北低于中心，南/西南明显高于
  中心。测试不联网（mock 客户端 + 合成网格 + CEO 实测值 fixture，
  见 `tests/test_point_analysis.py`）。

## 运行

```bash
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python analyze_sample.py   # 样本区实测（需联网拉 Copernicus 瓦片，免账号）
.venv/bin/python -m pytest tests/ -q  # 43 测试：实测 1 项（真实瓦片叠加）+ mock/合成 42 项（含 OpenTopoData mock 8 项、点位分析 13 项、客户端异常降级回归）
```

## 红线

- 密钥绝不进代码、仓库、聊天；`secret-scan` 思路：本轮已 grep 核查，无真实 Key。
- 山名、水名、高程、距离一律以实测或 [待核对] 为准；本模块不写任何具体山水事实。
- 不自动判定龙脉吉凶；结穴明确做不了（30 米 DEM 看不了小区级结穴）。
- DEM 原始大文件（`cache/*.tif`）只放本地缓存，不进仓库（见 `.gitignore`）。
