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

## 运行

```bash
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/python analyze_sample.py   # 样本区实测（需联网拉 Copernicus 瓦片，免账号）
.venv/bin/python -m pytest tests/ -q  # 30 测试：实测 1 项（真实瓦片叠加）+ mock/合成 29 项（含 OpenTopoData mock 8 项、客户端异常降级回归）
```

## 红线

- 密钥绝不进代码、仓库、聊天；`secret-scan` 思路：本轮已 grep 核查，无真实 Key。
- 山名、水名、高程、距离一律以实测或 [待核对] 为准；本模块不写任何具体山水事实。
- 不自动判定龙脉吉凶；结穴明确做不了（30 米 DEM 看不了小区级结穴）。
- DEM 原始大文件（`cache/*.tif`）只放本地缓存，不进仓库（见 `.gitignore`）。
