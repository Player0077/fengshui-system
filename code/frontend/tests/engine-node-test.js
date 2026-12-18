/* ============================================================================
 * 前端引擎 Node 对照测试（tests/engine-node-test.js）
 * ----------------------------------------------------------------------------
 * 一条命令跑通：  node tests/engine-node-test.js
 * （在 code/frontend/ 目录下运行；路径按本文件位置解析，任意 cwd 均可）
 *
 * 做什么：
 *  1. 用 Python 引擎（code/engine/fengshui_engine）生成 A1/A2/A3 期望 JSON，
 *     与 Node 运行 js/engine.js 的输出逐宫比对（每盘运/山/向 27 项）。
 *     Python 优先用 /tmp/fsvenv/bin/python（需 lunar_python）；
 *     venv 不存在时自建：python3 -m venv /tmp/fsvenv && pip install lunar_python pytest。
 *     Python 不可用时退回 data/presets.json（REPORT §3.2）比对并明确打印降级。
 *  2. 同时与 data/presets.json（REPORT §3.2 三表）逐宫比对 27×3 项。
 *  3. 回归：216 盘全扫有效性、山星五入中 24 组顺逆、替卦抛错、命卦 4 例、
 *     流年 2024–2027、立春秒级边界、节气月、度数→山、九宫北上/南上序。
 *  4. 数据：data/library/ 前端副本与 ../../data/library/ 原件内容一致，
 *     计数 206 / verified 189 / 待核对 17（2026-12-18 续核轮）；罗盘 24 山中心度/宫位核查。
 * 退出码：全部通过 0，任一失败 1。
 *
 * 节气表复核：js/engine.js 内嵌节气表由 Python 引擎 almanac.solar_terms
 * （lunar_python）预生成（1900–2100）；本测试第 3 项以 Python 现算的
 * 2026 立春时刻与节气月边界复核 JS 表。
 * ========================================================================== */
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const FRONTEND = path.resolve(__dirname, '..');
const STAGING = path.resolve(FRONTEND, '..', '..');
const engine = require(path.join(FRONTEND, 'js', 'engine.js'));
const presets = JSON.parse(fs.readFileSync(path.join(FRONTEND, 'data', 'presets.json'), 'utf8'));

let pass = 0;
let fail = 0;
const failures = [];
function check(name, cond, detail) {
  if (cond) { pass++; console.log('  PASS ' + name); }
  else { fail++; failures.push(name + (detail ? ' :: ' + detail : '')); console.log('  FAIL ' + name + (detail ? ' :: ' + detail : '')); }
}
function section(t) { console.log('\n== ' + t + ' =='); }

/* ---------- 1. Python 引擎期望 ---------- */
function pythonExpected() {
  const candidates = ['/tmp/fsvenv/bin/python', 'python3'];
  const script = [
    'import json,sys',
    'sys.path.insert(0, ' + JSON.stringify(path.join(STAGING, 'code', 'engine')) + ')',
    'from fengshui_engine.feixing import feixing_chart',
    'from fengshui_engine.almanac import lichun_moment, month_index',
    'from datetime import datetime',
    'PAL=["中","乾","兑","艮","离","坎","坤","震","巽"]',
    'out={}',
    'for pid,yun,sit in [("A1",8,"子"),("A2",9,"子"),("A3",8,"乾")]:',
    '    ch=feixing_chart(yun=yun,sit=sit)',
    '    out[pid]={"patterns":ch.patterns,"palaces":{p:{"yun":ch.yunpan[p],"shan":ch.shan[p],"xiang":ch.xiang[p]} for p in PAL},',
    '              "shan_entry":{"by":ch.shan_entry.by,"forward":ch.shan_entry.forward,"center":ch.shan_entry.center},',
    '              "xiang_entry":{"by":ch.xiang_entry.by,"forward":ch.xiang_entry.forward,"center":ch.xiang_entry.center}}',
    'out["_almanac"]={"lichun2026":lichun_moment(2026).strftime("%Y-%m-%d %H:%M:%S"),',
    '  "month_2026_0305_2100":list(month_index(datetime(2026,3,5,21,0))),',
    '  "month_2026_0204_0300":list(month_index(datetime(2026,2,4,3,0)))}',
    'print(json.dumps(out,ensure_ascii=False))'
  ].join('\n');
  for (const py of candidates) {
    try {
      const out = execFileSync(py, ['-c', script], { encoding: 'utf8', timeout: 60000 });
      return { data: JSON.parse(out), python: py };
    } catch (e) { /* 试下一个 */ }
  }
  return null;
}

section('1. A1/A2/A3 逐宫比对（Python 引擎 + REPORT §3.2 预置期望）');
const pyRes = pythonExpected();
if (pyRes) console.log('  Python 引擎：' + pyRes.python + '（现算期望）');
else console.log('  Python 引擎不可用：降级为仅与 data/presets.json（REPORT §3.2）比对');
for (const id of ['A1', 'A2', 'A3']) {
  const pr = presets.presets[id];
  const chart = engine.feixingChart(pr.yun, pr.sit);
  let repPass = 0;
  let pyPass = 0;
  const bad = [];
  for (const p of engine.LUOSHU_PATH) {
    const got = { yun: chart.yunpan[p], shan: chart.shan[p], xiang: chart.xiang[p] };
    for (const k of ['yun', 'shan', 'xiang']) {
      if (got[k] === pr.expected[p][k]) repPass++;
      else bad.push(id + ' ' + p + ' ' + k + ' REPORT期望 ' + pr.expected[p][k] + ' 计算 ' + got[k]);
      if (pyRes) {
        if (got[k] === pyRes.data[id].palaces[p][k]) pyPass++;
        else bad.push(id + ' ' + p + ' ' + k + ' Python期望 ' + pyRes.data[id].palaces[p][k] + ' 计算 ' + got[k]);
      }
    }
  }
  check(id + ' vs REPORT §3.2：' + repPass + '/27 一致', repPass === 27, bad.join('; '));
  if (pyRes) {
    check(id + ' vs Python 引擎：' + pyPass + '/27 一致', pyPass === 27, bad.join('; '));
    const se = pyRes.data[id].shan_entry;
    const xe = pyRes.data[id].xiang_entry;
    check(id + ' 入中推导与 Python 一致（山 by=' + se.by + ' forward=' + se.forward + '；向 by=' + xe.by + ' forward=' + xe.forward + '）',
      chart.shanEntry.by === se.by && chart.shanEntry.forward === se.forward && chart.shanEntry.center === se.center &&
      chart.xiangEntry.by === xe.by && chart.xiangEntry.forward === xe.forward && chart.xiangEntry.center === xe.center);
    check(id + ' 格局与 Python 一致：' + chart.patterns.join('；'),
      JSON.stringify(chart.patterns) === JSON.stringify(pyRes.data[id].patterns));
  }
}

/* ---------- 2. 飞星回归 ---------- */
section('2. 飞星回归（216 扫盘 / 五入中 24 组 / 替卦）');
let sweepOk = true;
let mountainFive = 0;
let facingFive = 0;
for (let yun = 1; yun <= 9; yun++) {
  for (const sit of engine.MOUNTAIN_LIST) {
    const ch = engine.feixingChart(yun, sit);
    for (const pan of [ch.yunpan, ch.shan, ch.xiang]) {
      const vals = Object.values(pan).slice().sort((a, b) => a - b);
      if (JSON.stringify(vals) !== '[1,2,3,4,5,6,7,8,9]') sweepOk = false;
    }
    if (ch.shanEntry.center === 5) {
      mountainFive++;
      if (ch.shanEntry.by !== sit) sweepOk = false;
      if (ch.shanEntry.forward !== (engine.mountainYinyang(sit) === '+')) sweepOk = false;
    }
    if (ch.xiangEntry.center === 5) {
      facingFive++;
      if (ch.xiangEntry.by !== ch.facing) sweepOk = false;
      if (ch.xiangEntry.forward !== (engine.mountainYinyang(ch.facing) === '+')) sweepOk = false;
    }
    if (ch.patterns.filter((p) => p.includes('当令')).length > 1) sweepOk = false;
  }
}
check('216 盘全扫有效（每盘三星 1–9 齐全、主格局至多一个）', sweepOk);
check('山星五入中共 24 组且均借坐山阴阳（G6）', mountainFive === 24, '实际 ' + mountainFive);
check('向星五入中共 24 组且均借向首阴阳（G6）', facingFive === 24, '实际 ' + facingFive);
const a2 = engine.feixingChart(9, '子');
check('A2 山星逆飞（Skill/G6），非 Calc 顺飞 [5,6,7,8,9,1,2,3,4]',
  JSON.stringify(engine.LUOSHU_PATH.map((p) => a2.shan[p])) === '[5,4,3,2,1,9,8,7,6]');
let tiguaOk = false;
try { engine.feixingChart(9, '子', { tigua: true }); } catch (e) {
  tiguaOk = e.name === 'TiguaUndecided' && e.code === 'TIGUA_UNDECIDED' && e.message.includes('替卦口径未定');
}
check('替卦路径抛 TiguaUndecided（替卦口径未定）', tiguaOk);
const mirrorA = engine.feixingChart(9, '子');
const mirrorB = engine.feixingChart(9, '午');
check('入口坐山编码：坐午向子为坐子向午镜像（山向互换）',
  JSON.stringify(mirrorB.shan) === JSON.stringify(mirrorA.xiang) &&
  JSON.stringify(mirrorB.xiang) === JSON.stringify(mirrorA.shan));
check('九宫北上默认序', JSON.stringify(engine.getGridOrder()) === JSON.stringify(['乾', '坎', '艮', '兑', '中', '震', '坤', '离', '巽']));
check('九宫南上可切换', JSON.stringify(engine.getGridOrder('south')) === JSON.stringify(['巽', '离', '坤', '震', '中', '兑', '艮', '坎', '乾']));

/* ---------- 3. 命卦 / 流年 / 历法 ---------- */
section('3. 命卦 / 流年 / 历法回归');
const mgCases = [
  ['m', 1990, 1, '坎', '东四'], ['f', 1990, 8, '艮', '西四'],
  ['m', 1985, 6, '乾', '西四'], ['f', 1985, 9, '离', '东四']
];
let mgOk = true;
for (const [g, y, num, gua, grp] of mgCases) {
  const mg = engine.minguaOf(y, g);
  if (mg.number !== num || mg.gua !== gua || mg.group !== grp) mgOk = false;
  if (Object.keys(mg.younian).length !== 8 || mg.younian['伏位'] !== gua) mgOk = false;
}
check('命卦 REPORT §3.3 四例 + 游年八方齐全', mgOk);
check('男命五寄坤（1995）/ 女命五寄艮（1990）',
  engine.minguaOf(1995, 'm').jigong === '男命五寄坤' && engine.minguaOf(1990, 'f').jigong === '女命五寄艮');
check('流年中宫 2024=3,2025=2,2026=1,2027=9',
  [2024, 2025, 2026, 2027].map((y) => engine.annualCenter(y)).join(',') === '3,2,1,9');
check('2026 流年九宫 [1..9] 洛书序',
  JSON.stringify(engine.LUOSHU_PATH.map((p) => engine.annualChart(2026)[p])) === '[1,2,3,4,5,6,7,8,9]');
const sha = engine.yearSha(2026);
check('2026 年煞（太岁南午山/岁破北子山/三煞北/五黄南/二黑西北）',
  sha.taisui === '南（午山）' && sha.suipo === '北（子山）' && sha.sansha === '北（亥子丑）' && sha.wuhuang === '南' && sha.erhei === '西北');
check('立春 2026 精确时刻 2026-02-04 04:02:08', engine.lichunMoment(2026) === '2026-02-04 04:02:08');
check('立春秒级边界 04:02:07→2025 / 04:02:08→2026',
  engine.lichunYear('2026-02-04 04:02:07').year === 2025 && engine.lichunYear('2026-02-04 04:02:08').year === 2026);
check('节气月：2026-02-04 03:00→(2025,12) / 05:00→(2026,1) / 03-05 21:00→(2026,1)',
  engine.monthIndex('2026-02-04 03:00').year === 2025 && engine.monthIndex('2026-02-04 03:00').monthIndex === 12 &&
  engine.monthIndex('2026-02-04 05:00').monthIndex === 1 && engine.monthIndex('2026-03-05 21:00').monthIndex === 1);
if (pyRes) {
  check('JS 节气表与 Python 现算一致（立春时刻 + 节气月）',
    engine.lichunMoment(2026) === pyRes.data._almanac.lichun2026 &&
    engine.monthIndex('2026-03-05 21:00').monthIndex === pyRes.data._almanac.month_2026_0305_2100[1] &&
    engine.monthIndex('2026-02-04 03:00').monthIndex === pyRes.data._almanac.month_2026_0204_0300[1]);
}
let lunarOk = false;
try { engine.lichunMoment(1899); } catch (e) { lunarOk = e.name === 'LunarUnavailable'; }
check('节气表外年份抛 LunarUnavailable（不近似降级）', lunarOk);
check('度数→山：180→午 / 0→子 / 345→壬',
  engine.degToMountain(180).mountain === '午' && engine.degToMountain(0).mountain === '子' && engine.degToMountain(345).mountain === '壬');

/* ---------- 4. 数据副本与罗盘 ---------- */
section('4. 断语副本计数与罗盘 24 山');
const libNames = ['flying-stars.json', 'patterns.json', 'bazhai.json', 'nine-stars-annual.json'];
let total = 0, verified = 0, pending = 0, copiesOk = true;
for (const n of libNames) {
  const front = fs.readFileSync(path.join(FRONTEND, 'data', 'library', n), 'utf8');
  const orig = fs.readFileSync(path.join(STAGING, 'data', 'library', n), 'utf8');
  if (front !== orig) copiesOk = false;
  const d = JSON.parse(front);
  total += d.entries.length;
  verified += d.entries.filter((e) => e.status === 'verified').length;
  pending += d.entries.filter((e) => e.status === '待核对').length;
}
check('前端断语副本与 data/library/ 原件逐字节一致', copiesOk);
check('断语计数 206 / verified 189 / 待核对 17', total === 206 && verified === 189 && pending === 17,
  '实际 ' + total + '/' + verified + '/' + pending);
const mtns = engine.mountains24();
let compassOk = mtns.length === 24;
const centers = new Set(mtns.map((m) => m.center));
if (centers.size !== 24) compassOk = false;
for (const m of mtns) {
  if (engine.degToMountain(m.center).mountain !== m.name) compassOk = false;
  if (engine.mountainToPalace()[m.name] !== m.palace) compassOk = false;
}
check('罗盘 24 山：中心度互异、度数→山往返一致、宫位映射一致', compassOk);
const fsLib = JSON.parse(fs.readFileSync(path.join(FRONTEND, 'data', 'library', 'flying-stars.json'), 'utf8'));
let comboOk = fsLib.entries.length === 81;
const seen = new Set(fsLib.entries.map((e) => e.combination.mountain_star + '-' + e.combination.facing_star));
if (seen.size !== 81) comboOk = false;
check('飞星断语 81 条山向组合齐全（9×9）', comboOk);

console.log('\n== 汇总 ==');
console.log('PASS ' + pass + ' / FAIL ' + fail);
if (failures.length) { console.log('失败项：'); failures.forEach((f) => console.log('  - ' + f)); }
process.exit(fail === 0 ? 0 : 1);
