# 风水排盘系统（fengshui-system）

> **状态声明（先读这段）：本仓库尚未交付、尚未验证准确。**
> UI 原型已由用户 2026-11-25 15:05 授权按原型实施，产品代码已写完。
> 前端已接 JS 引擎真计算（Python 引擎移植，A1/A2/A3 自检在仓库前端），
> 地图页已补 OpenStreetMap 底图 + OpenTopoData 高程采样；HTTP 后端 API 仍未接通。
> 本轮全量测试（2026-12-18）：引擎 pytest 80、terrain pytest 43、前端 Node 对照 35、前端 Playwright E2E 28，全部通过
> （见 `code/frontend/TEST-REPORT.md` 与各模块测试报告）。
> 断语库已有 206 条（`data/library/`，SCHEMA v0.2.0）。
> 但准确性门禁未全绿——G1（Calc 许可证）、G9（命卦外部对照）、G10（罗盘接入验证）、
> G11（出处核查 189/206，17 条待核对）仍未全绿。
> 在门禁全绿之前，不得对外宣称本系统“已验证准确”，价格仍为 `[价格待定]`。

## 这是什么

风水排盘系统：输入坐向（度数 / 24 山）、建造 / 入住年份、出生日期与性别，
输出玄空飞星九宫盘、八宅命卦、罗盘展示、择日建议与解读报告。

- **玄空飞星**：运盘 / 山向盘、替卦、格局判定（旺山旺向、双星到向/到坐、上山下水等）、
  流年飞星与月紫白。
- **八宅 / 命卦**：命卦计算、东西四命、四吉四凶方（生气 / 延年 / 天医 / 伏位 /
  祸害 / 六煞 / 五鬼 / 绝命）。
- **罗盘**：24 山罗盘渲染展示（只渲染，不作实地定向依据；不调用硬件指南针）。
- **择日**：11 类事项筛选与打分、单日通书信息。
- **解读报告**：逐宫解读与报告页，pay-per-use 解锁（一次付费解锁一盘，复用紫微系统模式）。

## 当前状态（2026-12-18，北京时间）

| 事项 | 状态 |
|---|---|
| UI 原型（7 页交互原型，见 `prototype/`） | ✅ 已完成，**用户已于 2026-11-25 15:05 授权按原型实施** |
| 产品前端（`code/frontend/`，8 页） | ✅ 已接 JS 引擎真计算：起盘、九宫、命卦/八宅、流年、择日单日计算均由 `js/engine.js` 计算，断语按 `data/library/` 前端副本匹配；A1/A2/A3 自检面板在仓库前端（每盘 27/27）。地图页已补 OSM + OpenTopoData。HTTP 后端未接，支付未接，价格 `[价格待定]` |
| 引擎准确性门禁（`docs/REPORT.md` §6） | 🔴 未全绿：G4/G5/G7/G8 已绿、G6 已裁决（Skill 对、Calc 错）；G1、G9、G10 未绿，G11 部分（189/206 已核，17 条待核对）；不得宣称已验证准确 |
| 断语库 | `data/library/` 已有 206 条（飞星 81 + 格局 10 + 八宅 64 + 九星/流年/择日 51），SCHEMA v0.2.0；2026-12-18 续核轮后 189 条 verified、17 条待核对（飞星 81/81、格局 10/10、八宅 64/64、九星/流年/择日 34/51；库版本 v0.3.1-verification-20261218） |
| 本轮测试（2026-12-18） | 引擎 pytest 80 passed；terrain pytest 43 passed；前端 Node 对照 PASS 35 / FAIL 0；前端 Playwright E2E 28 passed；断语数据校验 206 条全过（189/17、前端副本 sha256 一致；见 `data/library/VERIFICATION-REPORT.md` 2026-12-18 章节） |
| 工期估计 | MVP 约 3–4 周，完整版 6–8 周（实测后确定） |

### 门禁未绿，剩余未决项

最严重的未决问题曾是 **INC-1 / F-1（P0）**：九运坐子向午，山星入中为 5 时，
FengShuiCalculators 的飞星引擎（`flyingstars.js:75`）山星飞法与
voidforall/fengshui.skill 的 `lib/kanyu/` 结果在 8/9 宫不一致，格局判定也不同
（Skill：双星到坐 + 山星反吟；Calc：上山下水）。
**该问题已于 2026-11-25 由 G6 典籍裁决（`~/workspace/fengshui-eval/G6_RULING.md`）：
Skill 对、Calc 错**——山星入中为 5 时借坐山本身阴阳（阳顺阴逆），
Calc 的上山下水判定作废；断语库 A2 条目一律按 Skill 口径入库（SCHEMA v0.2.0）。

剩余未绿门禁（详见 `docs/REPORT.md` §6 与 `INTEGRATION-TEST-REPORT.md`）：
G1 Calc 许可证澄清未绿；G9 命卦外部对照未绿；G10 罗盘组件接入验证未绿
（前端罗盘为自绘 24 山展示，未完成 FengShuiCompass 接入逐山验证）；
G11 出处核对现 189 条 verified、17 条待核对（2026-12-18 续核轮，全量未满）。
G2/G3 上游测试套件重跑仍未闭合，HTTP API 切换门禁未满足；当前前端走本地 JS 引擎适配器，
不是 HTTP 后端接通。另有历法边界问题 INC-2（Calc 节气时刻系统性偏早 2–10 分钟）与
INC-3（Skill 立春分年按日不按时刻，立春当日约 4 小时窗口错划一年），
以及接口约定陷阱 INC-4（Calc 以向首编码入参，误传即得镜像盘；本系统入口统一以坐山编码）。
断语库方面：2026-11-25 集成测试发现八宅 16 条游年方位错误（F-1），已按引擎
`fengshui_engine.bazhai.younian()` 逐条修正、64 条全量核对 0 不符，2026-12-18 续核轮后 189 条 verified、17 条待核对（见 `data/library/VERIFICATION-REPORT.md` 2026-12-18 章节），
G9 仍未绿；verified 仅指出处核对通过，不得宣称产品已验证准确。

## 许可证

- **计算引擎**：主引擎候选 voidforall/fengshui.skill 的 `lib/kanyu/` 为 **MIT** 许可证，
  可商用（城市地图第三方数据许可另算）；罗盘渲染组件 FengShuiCompass 为 **MIT**，可商用。
- **古籍原文**：断语库来源古籍（《葬书》《青囊经》《青囊序》《天玉经》《撼龙经》
  《沈氏玄空学》《八宅明镜》《协纪辨方书》《地理五诀》《紫白诀》《宅经》）均为古代公版，
  无版权问题；但每条断语须标注出处与流派，抽查须可追溯到原文（门禁 G11）。
- **FengShuiCalculators 的 MIT / Apache-2.0 矛盾未澄清前，不直接复用其飞星引擎**：
  该库 LICENSE 文件全文为 Apache-2.0、GitHub 检测为 Apache-2.0，
  但 README 与 package.json 写 MIT，LICENSE 附录版权行未填版权人。
  在作者书面确认以哪个为准（门禁 G1）之前，本仓库只参考其四合一产品形态（PWA +
  Electron + 档案库 + AI 解读）与 UI 结构，**不直接复用 `flyingstars.js`**；
  其飞星引擎在修好 INC-1 并通过 24/216 全量扫盘回归前不得使用。
  另：fengshui.js 无 LICENSE 文件、mikaboshi 已废弃，均不使用（见 `docs/REPORT.md` §2、§4）。

## 目录结构

```
fengshui-system/
├── README.md                 # 本文件：仓库描述、状态、许可证、快速开始
├── prototype/
│   ├── prototype.html        # UI 原型单文件定稿（内联 CSS/JS，零外部依赖）
│   └── PROTOTYPE.md          # 原型说明：7 页清单、演示数据标注、评审结论
├── docs/
│   ├── REPORT.md             # 开源评估报告全文（各库实测、准确性交叉核对、门禁清单）
│   └── PROTOTYPE.md          # PROTOTYPE.md 副本，与 prototype/ 的保持一致
├── data/
│   ├── samples/              # 断语库样本：10 条样本 JSON + SCHEMA.md（v0.2.0）
│   └── library/              # 断语库全量 206 条（飞星 81 + 格局 10 + 八宅 64 + 九星/流年/择日 51）
├── code/
│   ├── engine/               # 服务端计算引擎（Skill lib/kanyu/ 口径重写，80 测试全绿）
│   ├── frontend/             # 产品前端（8 页，JS 引擎真计算 + OSM/OpenTopoData 地图采样，HTTP 后端未接）
│   └── terrain/              # 地形/龙脉疑似走向分析（43 测试全绿，全部结论为“疑似”）
```

**数据与代码分开放置**：排盘计算代码（`engine/`）与断语数据（`data/`）严格分离。
断语条目是数据，不是代码：每条须带古籍出处与流派标注，改断语只改 `data/` 下的 JSON，
不改引擎代码；引擎只负责算数（九宫星、命卦、节气时刻），解读文本一律从数据层读取。
样本数据与全量断语库同属 `data/`，与引擎、前端代码互不混放。

## 快速开始

### 打开 UI 原型

原型是单文件静态页，零外部依赖，不接真实排盘引擎、不实现支付：

```bash
# 方式一：直接用浏览器打开
xdg-open prototype/prototype.html
# 方式二：本地静态服务（任选其一）
python3 -m http.server 8000 --directory prototype
# 然后浏览器访问 http://localhost:8000/prototype.html
```

原型共 7 页（首页总览 / 起盘输入 / 玄空飞星九宫盘 / 八宅命卦 / 罗盘 / 择日 / 解读报告），
路由为 `#/home`、`#/input`、`#/flying-stars`、`#/bazhai`、`#/compass`、`#/date`、`#/report`。
**每页顶部都标有“原型演示数据，非真实排盘结果。”**——示例盘只有 REPORT 已核对的
A1、A3、A2 三个，命卦只有 4 例；A2 盘面挂红色警告条（INC-1 山星口径待《沈氏玄空学》典籍裁决）；
解读页逐宫一律为“[待断语库建成后补充]”，不编断语、不编分数；价格为“[价格待定]”占位。
详细说明见 `prototype/PROTOTYPE.md`。

### 打开产品前端

产品前端为零构建静态页，须经 HTTP 访问（`fetch` 读数据文件）：

```bash
cd code/frontend
python3 -m http.server 8321
# 打开 http://127.0.0.1:8321/
```

前端盘数由 `js/engine.js` 真实计算，断语由 `data/library/` 前端副本匹配；
形势页地图底图为 OpenStreetMap、高程为 OpenTopoData（免 key）。HTTP 后端与支付未接通，
价格仍为 `[价格待定]`。测试命令见 `code/frontend/README.md` 与 `code/frontend/TEST-REPORT.md`。

### 校验 data/samples JSON

样本文件为 JSON，每条须含断语文本、古籍出处与流派字段。校验方法：

```bash
# 1. 全部样本 JSON 语法校验（任一文件非法即报错退出）
python3 -c "import json, glob, sys; [json.load(open(f, encoding='utf-8')) for f in sorted(glob.glob('data/samples/*.json'))]; print('JSON OK')"

# 2. 逐条检查必填字段（按样本实际 schema：文本 / 出处 / 流派）
python3 - <<'EOF'
import json, glob
for f in sorted(glob.glob('data/samples/*.json')):
    d = json.load(open(f, encoding='utf-8'))
    items = d if isinstance(d, list) else d.get('entries', d.get('samples', [d]))
    for i, it in enumerate(items):
        assert it.get('text') or it.get('content'), f'{f}#{i}: 缺断语文本'
        assert it.get('source') or it.get('出处'), f'{f}#{i}: 缺古籍出处'
print('样本字段校验通过')
EOF
```

> 注意：上述第 2 步的字段名以样本文件实际 schema 为准；若字段名与此处假设不一致，
> 以文件内容为准调整断言，**不要**为通过校验而改样本数据。

## 评估依据

- 开源评估报告：`docs/REPORT.md`（2026-11-25；主库 + 4 次要库实测、
  飞星 / 命卦 / 历法交叉核对、推荐组合架构、12 项准确性门禁）。
- 原型说明：`prototype/PROTOTYPE.md`（7 页清单、演示数据标注、评审结论）。
- 评估原始材料（分报告与原始输出）保留在评估工作目录，未复制进本仓库；
  报告内的来源索引（`docs/REPORT.md` §8）列出了原始文件位置。

## 下一步（须按顺序，用户点头后进行）

1. ~~用户确认 UI 原型。~~已完成：用户 2026-11-25 15:05 授权按原型实施，产品代码已写完。
2. 澄清 FengShuiCalculators 许可证（G1）；~~查《沈氏玄空学》原文裁决 INC-1（G6）。~~
   G6 已于 2026-11-25 裁决（Skill 对、Calc 错），G1 仍待澄清。
3. 按裁决修引擎，补飞星回归集（A1/A2/A3 + 24/216 扫盘 + 九运坐午向子对照盘）与
   立春边界、24 节气、命卦外部对照等门禁重验（G2–G11）——引擎 G4/G5/G7/G8 已绿，
   剩余 G1 许可证、G9 命卦外部对照、G10 罗盘接入未绿，G11 出处核对现 189/206 verified、17 条待核对（2026-12-18 续核轮）。
4. 门禁全绿后，按 `docs/REPORT.md` §4 架构搭系统骨架（Skill `lib/kanyu/` 作服务端引擎 +
   FengShuiCompass 作罗盘渲染 + 参考 Calc 产品形态做前端），断语库从公版古籍逐条自建。
   （骨架与断语库 206 条已先行搭建，2026-12-18 续核轮后 189 条 verified、17 条待核对，不得冒充产品已验证准确。）
5. 交付前按 `docs/REPORT.md` §6 门禁逐项重验，全绿才交付。

## 语言版本 / Languages

[English](README.en.md) | 简体中文

> Actively developed and maintained. 本项目仍在开发维护中（actively developed and maintained），功能与计算可能随完善而调整。
