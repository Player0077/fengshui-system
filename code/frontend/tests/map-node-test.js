/* ============================================================================
 * 地图地形分析纯函数 Node 测试（tests/map-node-test.js）
 * ----------------------------------------------------------------------------
 * 一条命令跑通：  node tests/map-node-test.js
 * （在 code/frontend/ 目录下运行；路径按本文件位置解析，任意 cwd 均可）
 * 用合成网格断言：最高/最低点方位、八方扇区高低、脊线走向（加权 PCA）、
 * 坡度/坡向（中心差分）、四象映射、坐标解析严格校验、9 子项依据文本。
 * 不发网络请求。退出码：全部通过 0，任一失败 1。
 * ========================================================================== */
'use strict';

const path = require('path');
const T = require(path.join(__dirname, '..', 'js', 'map.js'));

let pass = 0;
let fail = 0;
function check(name, cond, detail) {
  if (cond) { pass++; console.log('  PASS ' + name); }
  else { fail++; console.log('  FAIL ' + name + (detail ? ' :: ' + detail : '')); }
}
function near(a, b, tol) { return Math.abs(a - b) <= (tol == null ? 1e-6 : tol); }
function grid9(fn) {
  const g = [];
  for (let r = 0; r < 9; r++) {
    const row = [];
    for (let c = 0; c < 9; c++) row.push(fn(r, c, c - 4, 4 - r)); /* dx=东格数, dy=北格数 */
    g.push(row);
  }
  return g;
}

console.log('== 坐标解析严格校验 ==');
check('合法坐标通过', T.parseCoordValue('40.04', -90, 90) === 40.04);
check('纬度 91 拒绝', T.parseCoordValue('91', -90, 90) === null);
check('经度 -181 拒绝', T.parseCoordValue('-181', -180, 180) === null);
check('"40abc" 拒绝（parseFloat 陷阱）', T.parseCoordValue('40abc', -90, 90) === null);
check('"<script>" 拒绝（防 XSS）', T.parseCoordValue('<script>alert(1)</script>', -90, 90) === null);
check('"NaN"/"Infinity"/空串拒绝',
  T.parseCoordValue('NaN', -90, 90) === null &&
  T.parseCoordValue('Infinity', -90, 90) === null &&
  T.parseCoordValue('', -90, 90) === null &&
  T.parseCoordValue('  ', -90, 90) === null);
check('边界值 ±90/±180 通过',
  T.parseCoordValue('-90', -90, 90) === -90 && T.parseCoordValue('180', -180, 180) === 180);

const okHash = T.parseHashCoords('#/terrain?lat=40.04&lng=116.21&r=5000&sit=180');
check('hash 合法解析', okHash.status === 'ok' && okHash.lat === 40.04 && okHash.lng === 116.21 &&
  okHash.radiusM === 5000 && okHash.sittingAzimuth === 180, JSON.stringify(okHash));
check('hash 无坐标为 none', T.parseHashCoords('#/terrain').status === 'none');
check('hash 非地图页为 none', T.parseHashCoords('#/home?lat=1&lng=2').status === 'none');
check('hash 纬度越界 invalid', T.parseHashCoords('#/terrain?lat=91&lng=116.21').status === 'invalid');
check('hash 注入串 invalid',
  T.parseHashCoords('#/terrain?lat=' + encodeURIComponent('"><svg onload=alert(1)>') + '&lng=116.21').status === 'invalid');
check('hash 缺 lng invalid', T.parseHashCoords('#/terrain?lat=40.04').status === 'invalid');
check('hash 半径非法 invalid', T.parseHashCoords('#/terrain?lat=40&lng=116&r=2000').status === 'invalid');
check('hash 坐向非法 invalid', T.parseHashCoords('#/terrain?lat=40&lng=116&sit=30').status === 'invalid');
check('buildHash 可往返解析', (() => {
  const h = T.buildHash(40.04, 116.21, 1000, 90);
  const p = T.parseHashCoords(h);
  return p.status === 'ok' && near(p.lat, 40.04) && near(p.lng, 116.21) && p.radiusM === 1000 && p.sittingAzimuth === 90;
})());

console.log('== 网格构建 ==');
const pts = T.buildGridPoints(40.04, 116.21, 3000);
check('13×13=169 点', pts.length === 169 && T.CONST.GRID_N === 13);
check('中心点即标记点（序号 84）', near(pts[84].lat, 40.04) && near(pts[84].lon, 116.21));
check('北缘外延约 3km', near((pts[6].lat - 40.04) * 111320, 3000, 1), String(pts[6].lat));
check('行优先北→南', pts[0].lat > pts[168].lat && pts[0].lon < pts[12].lon);
check('169 分片：主源 100/69、备源 30×5+19',
  T.chunkPoints(pts, 100).map((c) => c.length).join(',') === '100,69' &&
  T.chunkPoints(pts, 30).map((c) => c.length).join(',') === '30,30,30,30,30,19');

console.log('== 最高/最低点方位与距离 ==');
/* 基底 100，东北角 200（最高），西南角 50（最低），间距 750m（半径 3km） */
const gPeak = grid9((r, c) => (r === 0 && c === 8 ? 200 : r === 8 && c === 0 ? 50 : 100));
const sPeak = T.analyzeGrid(gPeak, 750);
check('最高点在东北方', sPeak.maxPoint.dir === '东北' && near(sPeak.maxPoint.azimuth, 45), sPeak.maxPoint.dir);
check('最高点距离约 4243m', near(sPeak.maxPoint.distM, 750 * Math.SQRT2 * 4, 1), String(sPeak.maxPoint.distM));
check('最低点在西南方', sPeak.minPoint.dir === '西南' && near(sPeak.minPoint.azimuth, 225));
check('高差/中心/均值', sPeak.range === 150 && sPeak.center === 100 && near(sPeak.mean, (79 * 100 + 250) / 81));
check('旧字段兼容 app.js', sPeak.maxDir === '东北' && sPeak.minDir === '西南' &&
  typeof sPeak.northMean === 'number' && typeof sPeak.rank === 'number');

console.log('== 八方扇区高低 ==');
/* 高程随北向格数线性升高：北扇区最高、南扇区最低、东西接近中心 */
const gNorth = grid9((r, c, dx, dy) => 100 + dy * 10);
const sNorth = T.analyzeGrid(gNorth, 250);
const sec = {};
sNorth.sectors.forEach((s) => { sec[s.code] = s; });
check('八扇区齐全且点数合计 80', sNorth.sectors.length === 8 &&
  sNorth.sectors.reduce((a, s) => a + s.count, 0) === 80);
check('北扇区高于标记点、南扇区低于标记点', sec.N.diffVsCenter > 0 && sec.S.diffVsCenter < 0,
  'N=' + sec.N.diffVsCenter + ' S=' + sec.S.diffVsCenter);
check('北扇区为八方最高、南扇区最低',
  Math.max.apply(null, sNorth.sectors.map((s) => s.mean)) === sec.N.mean &&
  Math.min.apply(null, sNorth.sectors.map((s) => s.mean)) === sec.S.mean);
check('东/西扇区接近标记点高程', Math.abs(sec.E.diffVsCenter) < Math.abs(sec.N.diffVsCenter) &&
  Math.abs(sec.W.diffVsCenter) < Math.abs(sec.N.diffVsCenter));

console.log('== 坡度/坡向（中心差分） ==');
/* 向东每格降 10m、间距 100m：dzdx=-0.1，坡度 atan(0.1)≈5.71°，下坡向东 90° */
const gEastDown = grid9((r, c, dx) => 100 - dx * 10);
const sEast = T.analyzeGrid(gEastDown, 100);
check('东降坡度约 5.71°', near(sEast.slopeDeg, Math.atan(0.1) * 180 / Math.PI, 0.01), String(sEast.slopeDeg));
check('东降坡向约 90°（东）', near(sEast.aspectAzimuth, 90, 0.01) && sEast.aspectDir === '东');
/* 向北每格降 10m：下坡向北 0° */
const sNorthDown = T.analyzeGrid(grid9((r, c, dx, dy) => 100 - dy * 10), 100);
check('北降坡向约 0°（北）', near(sNorthDown.aspectAzimuth, 0, 0.01) && sNorthDown.aspectDir === '北');
/* 东南降：下坡方位角 135° */
const sSE = T.analyzeGrid(grid9((r, c, dx, dy) => 100 - dx * 10 + dy * 10), 100);
check('东南降坡向约 135°', near(sSE.aspectAzimuth, 135, 0.01), String(sSE.aspectAzimuth));
const sFlat = T.analyzeGrid(grid9(() => 100), 250);
check('平地坡度 0、坡向 null、脊线 null',
  sFlat.slopeDeg === 0 && sFlat.aspectAzimuth === null && sFlat.ridge === null);

console.log('== 脊线走向（高程加权 PCA） ==');
/* 东西向脊：中心行 200，其余 100 → 轴线方位角约 90° */
const sRidgeEW = T.analyzeGrid(grid9((r) => (r === 4 ? 200 : 100)), 750);
check('东西脊轴线约 90°', sRidgeEW.ridge && near(sRidgeEW.ridge.axisAzimuth, 90, 1),
  sRidgeEW.ridge && String(sRidgeEW.ridge.axisAzimuth));
/* 南北向脊：中心列 200 → 轴线约 0° */
const sRidgeNS = T.analyzeGrid(grid9((r, c) => (c === 4 ? 200 : 100)), 750);
check('南北脊轴线约 0°', sRidgeNS.ridge && near(sRidgeNS.ridge.axisAzimuth, 0, 1),
  sRidgeNS.ridge && String(sRidgeNS.ridge.axisAzimuth));
/* 东北—西南对角脊：r+c=8 为 200 → 轴线约 45° */
const sRidgeNE = T.analyzeGrid(grid9((r, c) => (r + c === 8 ? 200 : 100)), 750);
check('东北—西南脊轴线约 45°', sRidgeNE.ridge && near(sRidgeNE.ridge.axisAzimuth, 45, 1),
  sRidgeNE.ridge && String(sRidgeNE.ridge.axisAzimuth));
check('脊线方法口径写明', /PCA/.test(sRidgeEW.ridge.method));
/* 各向同性环形高地：两特征值相等，无主轴，脊线须为 null（与 Python 同口径） */
const sIso = T.analyzeGrid(grid9((r, c, dx, dy) => 100 + dx * dx + dy * dy), 750);
check('各向同性地形脊线 null（不给任意走向）', sIso.ridge === null,
  sIso.ridge && String(sIso.ridge.axisAzimuth));

console.log('== 四象映射 ==');
/* 北高南低、东中高西低；默认坐北向南 */
const gFour = grid9((r, c, dx, dy) => 100 + dy * 10 + dx * 5);
const fsDef = T.analyzeGrid(gFour, 250).fourSymbols;
check('默认坐北向南：玄武北/朱雀南/青龙东/白虎西',
  fsDef.xuanwu.sectorCode === 'N' && fsDef.zhuque.sectorCode === 'S' &&
  fsDef.qinglong.sectorCode === 'E' && fsDef.baihu.sectorCode === 'W');
check('玄武高于标记点、朱雀低于标记点',
  fsDef.xuanwu.diffVsCenter > 0 && fsDef.zhuque.diffVsCenter < 0 &&
  fsDef.xuanwu.relative === '高于标记点');
/* 坐南向北（180°）：玄武南/朱雀北/青龙西/白虎东 */
const fsSouth = T.analyzeGrid(gFour, 250, { sittingAzimuth: 180 }).fourSymbols;
check('坐南向北：玄武南/朱雀北/青龙西/白虎东',
  fsSouth.xuanwu.sectorCode === 'S' && fsSouth.zhuque.sectorCode === 'N' &&
  fsSouth.qinglong.sectorCode === 'W' && fsSouth.baihu.sectorCode === 'E');

console.log('== 9 子项依据文本 ==');
const basis = T.basisTexts(T.analyzeGrid(gFour, 750), { radiusM: 3000 });
const expectIds = ['ridge', 'lailong', 'mouth', 'shashui', 'mingtang', 'anshan', 'sha', 'caiyun', 'jiexue'];
check('9 子项齐全', expectIds.every((id) => typeof basis[id] === 'string' && basis[id].length > 10),
  Object.keys(basis).join(','));
check('龙脉只标疑似须人工复核', basis.ridge.indexOf('疑似') >= 0 && basis.ridge.indexOf('须人工复核') >= 0);
check('依据含实测数值', /\d+\.\d 米/.test(basis.ridge) && /\d+\.\d 米/.test(basis.mingtang));
check('不下吉凶断语', expectIds.every((id) => !/大吉|大凶|吉位|凶位|必发|必败/.test(basis[id])));

/* ================= 高程多源降级链 + 通俗解读（异步部分） ================= */

function fakeClock() {
  const clock = { t: 1000000, sleeps: [] };
  clock.now = () => clock.t;
  clock.sleep = (ms) => { clock.sleeps.push(ms); clock.t += ms; return Promise.resolve(); };
  return clock;
}
function locCount(url) {
  return decodeURIComponent(url.split('locations=')[1]).split('|').length;
}
function okJson(payload) {
  return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(payload) });
}
function httpError(status) {
  return Promise.resolve({ ok: false, status, json: () => Promise.resolve({}) });
}
function topoPayload(url, base) {
  const n = locCount(url);
  return { status: 'OK', results: Array.from({ length: n }, (_, i) => ({ elevation: base + i })) };
}
function openElevPayload(url, base) {
  const n = locCount(url);
  return { results: Array.from({ length: n }, (_, i) => ({ latitude: 0, longitude: 0, elevation: base + i })) };
}

async function elevationChainTests() {
  const pts81 = T.buildGridPoints(40.174388, 114.107010, 3000); /* 13×13=169 点 */

  console.log('== 高程降级链：主源成功 ==');
  {
    const clock = fakeClock();
    const calls = [];
    let offset = 0;
    const fetcher = T.createElevationFetcher({
      fetchFn: (url) => {
        calls.push(url);
        const payload = topoPayload(url, 100 + offset);
        offset += locCount(url);
        return okJson(payload);
      },
      sleep: clock.sleep, now: clock.now,
    });
    const r = await fetcher(pts81);
    check('主源成功分片 100/69 串行请求 OpenTopoData（单片 ≤100）',
      calls.length === 2 && calls.every((u) => u.indexOf('api.opentopodata.org/v1/srtm30m') >= 0) &&
      calls.map(locCount).join(',') === '100,69', calls.map(locCount).join(','));
    check('主源成功来源标注 opentopodata、高程同序（中心序号 84→184）',
      r.source.id === 'opentopodata' && r.elevations.length === 169 && r.elevations[84] === 184);
    check('主源片间隔 ≥1000ms', clock.sleeps.length >= 1 && clock.sleeps.every((ms) => ms >= 1000),
      JSON.stringify(clock.sleeps));
  }

  console.log('== 高程降级链：主源失败切备源 ==');
  {
    const clock = fakeClock();
    const calls = [];
    let backupOffset = 0;
    const fetcher = T.createElevationFetcher({
      fetchFn: (url) => {
        calls.push(url);
        if (url.indexOf('opentopodata') >= 0) return httpError(500);
        const payload = openElevPayload(url, 100 + backupOffset);
        backupOffset += locCount(url);
        return okJson(payload);
      },
      sleep: clock.sleep, now: clock.now,
    });
    const r = await fetcher(pts81);
    const primary = calls.filter((u) => u.indexOf('opentopodata') >= 0);
    const backup = calls.filter((u) => u.indexOf('open-elevation') >= 0);
    check('主源失败重试 1 次后切备源', primary.length === 2 && backup.length === 6,
      'primary=' + primary.length + ' backup=' + backup.length);
    check('备源 169 点分片 30/30/30/30/30/19 串行', backup.map(locCount).join(',') === '30,30,30,30,30,19',
      backup.map(locCount).join(','));
    check('备源成功来源标注 open-elevation、整批不混源同序',
      r.source.id === 'open-elevation' && r.elevations[0] === 100 && r.elevations[84] === 184 && r.elevations[168] === 268);
    check('重试与片间隔均 ≥1000ms', clock.sleeps.length >= 3 && clock.sleeps.every((ms) => ms >= 1000),
      JSON.stringify(clock.sleeps));
  }

  console.log('== 高程降级链：429 不重试同源 / 超时重试 / 两源全失败 ==');
  {
    const clock = fakeClock();
    const calls = [];
    const fetcher = T.createElevationFetcher({
      fetchFn: (url) => {
        calls.push(url);
        if (url.indexOf('opentopodata') >= 0) return httpError(429);
        return okJson(openElevPayload(url, 100));
      },
      sleep: clock.sleep, now: clock.now,
    });
    const r = await fetcher(pts81.slice(0, 1));
    check('429 不重试同源、直接切备源',
      calls.filter((u) => u.indexOf('opentopodata') >= 0).length === 1 && r.source.id === 'open-elevation');
  }
  {
    const clock = fakeClock();
    let primaryCalls = 0;
    const fetcher = T.createElevationFetcher({
      fetchFn: (url) => {
        if (url.indexOf('opentopodata') >= 0) { primaryCalls++; return new Promise(() => {}); }
        return okJson(openElevPayload(url, 100));
      },
      sleep: clock.sleep, now: clock.now, timeoutMs: 20,
    });
    const r = await fetcher(pts81.slice(0, 1));
    check('主源超时重试 1 次后切备源成功', primaryCalls === 2 && r.source.id === 'open-elevation');
  }
  {
    const clock = fakeClock();
    const calls = [];
    const fetcher = T.createElevationFetcher({
      fetchFn: (url) => { calls.push(url); return httpError(503); },
      sleep: clock.sleep, now: clock.now,
    });
    let err = null;
    try { await fetcher(pts81); } catch (e) { err = e; }
    check('两源全失败抛错且 attempts 记录两源',
      !!err && err.attempts.length === 2 && /OpenTopoData/.test(err.message) && /Open-Elevation/.test(err.message),
      err && err.message);
    check('两源全失败请求数：主源 2（重试1）+ 备源首片 2（重试1）后停',
      calls.filter((u) => u.indexOf('opentopodata') >= 0).length === 2 &&
      calls.filter((u) => u.indexOf('open-elevation') >= 0).length === 2,
      'calls=' + calls.length);
  }
  {
    /* 主源返回缺值（null 高程）也算失败切备源，不填数 */
    const clock = fakeClock();
    const fetcher = T.createElevationFetcher({
      fetchFn: (url) => url.indexOf('opentopodata') >= 0
        ? okJson({ status: 'OK', results: [{ elevation: null }] })
        : okJson(openElevPayload(url, 100)),
      sleep: clock.sleep, now: clock.now,
    });
    const r = await fetcher(pts81.slice(0, 1));
    check('主源缺值切备源（不编数）', r.source.id === 'open-elevation' && r.elevations[0] === 100);
  }
}

function explainTests() {
  console.log('== 9 子项通俗解读（纯函数） ==');
  const ids = T.BASIS_IDS;
  check('9 项通俗解释+判断标准齐全', ids.length === 9 && ids.every((id) =>
    T.TERRAIN_EXPLAIN[id] && T.TERRAIN_EXPLAIN[id].plain.length > 10 &&
    T.TERRAIN_EXPLAIN[id].standard.indexOf('判断标准') === 0));
  check('明堂解释大白话（前面空地）', /前面.*空地/.test(T.TERRAIN_EXPLAIN.mingtang.plain));
  check('水口解释大白话（水流出去的口子）', /水流出去的口子/.test(T.TERRAIN_EXPLAIN.mouth.plain));
  check('案山解释大白话（像桌子/靠背）', /桌子|靠背/.test(T.TERRAIN_EXPLAIN.anshan.plain));
  check('结穴解释大白话（停下来能落穴）', /停下来/.test(T.TERRAIN_EXPLAIN.jiexue.plain));
  check('财运只讲地形依据', /只讲地形依据/.test(T.TERRAIN_EXPLAIN.caiyun.plain));

  /* 北高南低：明堂（南）低 → 开阔；北面高 → 来龙/靠山有据 */
  const exNorth = T.explainTexts(T.analyzeGrid(grid9((r, c, dx, dy) => 100 + dy * 10), 750), { radiusM: 3000 });
  check('9 项实测解读齐全', ids.every((id) => typeof exNorth[id] === 'string' && exNorth[id].indexOf('本次采样') === 0));
  check('南低 → 明堂开阔且带实测数字', /明堂有展开的余地/.test(exNorth.mingtang) && /低 \d+\.\d 米/.test(exNorth.mingtang),
    exNorth.mingtang);
  check('水口最低处方位带数字', /最低处在西南方/.test(exNorth.mouth) && /\d+\.\d 米/.test(exNorth.mouth), exNorth.mouth);
  check('龙脉解读只标疑似须人工复核', /疑似/.test(exNorth.ridge) && /须人工复核/.test(exNorth.ridge));
  check('财运解读不保证财运', /不保证财运/.test(exNorth.caiyun));
  check('煞气解读只报地形依据', /判定不了煞气/.test(exNorth.sha));

  /* 南高北低：明堂（南）高 → 逼仄，解读随数据变化 */
  const exSouth = T.explainTexts(T.analyzeGrid(grid9((r, c, dx, dy) => 100 - dy * 10), 750), { radiusM: 3000 });
  check('南高 → 明堂逼仄（解读随数据变化）', /明堂偏逼仄/.test(exSouth.mingtang) && exSouth.mingtang !== exNorth.mingtang,
    exSouth.mingtang);
  check('南高 → 正前方有高起可作案山候选', /案山候选/.test(exSouth.anshan), exSouth.anshan);
  check('南低 → 正前方无明显案山高起', /没看出明显的案山高起/.test(exNorth.anshan), exNorth.anshan);

  /* 左右对比随数据变化 */
  const exEast = T.explainTexts(T.analyzeGrid(grid9((r, c, dx) => 100 + dx * 10), 750), { radiusM: 3000 });
  const exWest = T.explainTexts(T.analyzeGrid(grid9((r, c, dx) => 100 - dx * 10), 750), { radiusM: 3000 });
  check('砂水左右高低随数据变化', /左边比右边高/.test(exEast.shashui) && /右边比左边高/.test(exWest.shashui),
    exEast.shashui + ' || ' + exWest.shashui);

  const allText = ids.map((id) => T.TERRAIN_EXPLAIN[id].plain + T.TERRAIN_EXPLAIN[id].standard +
    exNorth[id] + exSouth[id]).join('');
  check('解读无吉凶保证词', !/必发财|大吉|大凶|必发|必败|旺财|保证发财/.test(allText));
}

/* ---- DOM 界面场景：vm 加载 map.js 浏览器层 + 假 DOM + mock fetch ---- */
function makeFakeDom() {
  const byIdMap = new Map();
  function makeEl(tag) {
    const el = {
      tagName: String(tag || 'div').toUpperCase(), children: [], parentNode: null,
      dataset: {}, style: {}, className: '', value: '', width: 270, height: 270,
      _text: '', _id: '',
      get id() { return this._id; },
      set id(v) { this._id = v; if (v) byIdMap.set(v, this); },
      get firstChild() { return this.children[0] || null; },
      get textContent() {
        return this._text + this.children.map((c) => c.textContent).join('');
      },
      set textContent(v) { this._text = String(v); this.children = []; },
      appendChild(child) {
        child.parentNode = this; this.children.push(child); return child;
      },
      insertBefore(child, ref) {
        child.parentNode = this;
        const i = this.children.indexOf(ref);
        if (i < 0) this.children.push(child); else this.children.splice(i, 0, child);
        return child;
      },
      removeChild(child) {
        const i = this.children.indexOf(child);
        if (i >= 0) this.children.splice(i, 1);
        child.parentNode = null; return child;
      },
      setAttribute() {}, getAttribute() { return null; },
      addEventListener() {}, focus() {},
      querySelector() { return null; },
      getContext() {
        return { fillRect() {}, clearRect() {}, strokeRect() {}, beginPath() {},
          moveTo() {}, lineTo() {}, stroke() {}, arc() {}, fill() {} };
      },
    };
    return el;
  }
  function ensure(id, tag) {
    if (!byIdMap.has(id)) { const el = makeEl(tag); el.id = id; }
    return byIdMap.get(id);
  }
  /* 预建页面元素 + 9 子项（模拟 app.js 渲染：section > 依据段 > basis span） */
  ['terrain-lat', 'terrain-lng', 'terrain-coords', 'terrain-copy-status',
   'terrain-elevation', 'terrain-stats', 'terrain-map', 'terrain-map-status',
   'terrain-analysis', 'terrain-sectors', 'terrain-items',
   'btn-terrain-copy', 'terrain-radius', 'terrain-sitting'].forEach((id) => ensure(id));
  ensure('terrain-heatmap', 'canvas'); ensure('terrain-profile', 'canvas');
  const itemsBox = ensure('terrain-items');
  T.BASIS_IDS.forEach((id) => {
    const section = makeEl('section'); section.className = 'terrain-item';
    const basisP = makeEl('p'); basisP.textContent = '依据：';
    const span = makeEl('span'); span.id = 'terrain-basis-' + id;
    span.textContent = '尚未落点采样，待落点后自动填入实测值。';
    basisP.appendChild(span); section.appendChild(basisP); itemsBox.appendChild(section);
  });
  const documentStub = {
    readyState: 'complete', head: makeEl('head'), body: makeEl('body'),
    getElementById: (id) => byIdMap.get(id) || null,
    createElement: (tag) => makeEl(tag),
    addEventListener() {},
  };
  return { documentStub, byIdMap, ensure };
}

async function domTests() {
  console.log('== 界面场景：来源标注 / 降级切换 / 两源失败清屏（假 DOM + mock fetch） ==');
  const vm = require('vm');
  const fs = require('fs');
  const code = fs.readFileSync(path.join(__dirname, '..', 'js', 'map.js'), 'utf8');
  const { documentStub, byIdMap } = makeFakeDom();
  const events = [];
  const timerDelays = [];
  const timers = new Map();
  let timerSeq = 0;
  const sandbox = {
    console, Promise, Date, Math, JSON, Number, String, Array, Object, Error, isFinite,
    AbortController, encodeURIComponent, decodeURIComponent,
    document: documentStub,
    location: { hash: '' },
    history: { replaceState() {} },
    navigator: {},
    CustomEvent: class { constructor(type, opts) { this.type = type; this.detail = opts && opts.detail; } },
    fetch: () => Promise.reject(new Error('fetch 未设置')),
    setTimeout: (fn, ms) => {
      timerDelays.push(ms);
      const id = ++timerSeq;
      timers.set(id, setTimeout(() => { timers.delete(id); fn(); }, 0));
      return id;
    },
    clearTimeout: (id) => { if (timers.has(id)) { clearTimeout(timers.get(id)); timers.delete(id); } },
  };
  sandbox.window = sandbox;
  sandbox.addEventListener = () => {};
  sandbox.dispatchEvent = (e) => { events.push(e); return true; };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  const TM = sandbox.window.TerrainMap;
  check('浏览器层加载且 TerrainMap 可用', !!TM && typeof TM.setPoint === 'function');
  TM.ensureExplanations();
  check('9 子项通俗解释/判断标准已注入、解读为占位',
    T.BASIS_IDS.every((id) => {
      const span = byIdMap.get('terrain-explain-' + id);
      return span && span.textContent.indexOf('采样后自动解读') >= 0;
    }));
  const itemsText = byIdMap.get('terrain-items').textContent;
  check('注入文本含通俗解释与判断标准', itemsText.indexOf('通俗解释：') >= 0 && itemsText.indexOf('判断标准：') >= 0);

  /* 场景 1：主源成功，界面标注 OpenTopoData（分片序号连续：中心 84→184） */
  let topoOffset = 0;
  sandbox.fetch = (url) => {
    const payload = topoPayload(url, 100 + topoOffset);
    topoOffset += locCount(url);
    return okJson(payload);
  };
  let ok = await TM.setPoint(40.174388, 114.107010);
  check('主源成功采样完成', ok === true);
  check('界面标注数据源 OpenTopoData',
    byIdMap.get('terrain-elevation').textContent.indexOf('184.0 米') >= 0 &&
    byIdMap.get('terrain-elevation').textContent.indexOf('数据源：OpenTopoData') >= 0,
    byIdMap.get('terrain-elevation').textContent);
  check('采样后 9 项解读已生成实测句',
    T.BASIS_IDS.every((id) => byIdMap.get('terrain-explain-' + id).textContent.indexOf('本次采样') === 0));

  /* 场景 2：主源失败、备源成功，界面标注 Open-Elevation + 自动切换 */
  let backupOffset = 0;
  const calls2 = [];
  sandbox.fetch = (url) => {
    calls2.push(url);
    if (url.indexOf('opentopodata') >= 0) return httpError(500);
    const payload = openElevPayload(url, 100 + backupOffset);
    backupOffset += locCount(url);
    return okJson(payload);
  };
  ok = await TM.setPoint(40.05, 116.22);
  check('备源成功采样完成', ok === true);
  check('界面标注数据源 Open-Elevation 且写明自动切换',
    byIdMap.get('terrain-elevation').textContent.indexOf('数据源：Open-Elevation') >= 0 &&
    byIdMap.get('terrain-elevation').textContent.indexOf('自动切换') >= 0,
    byIdMap.get('terrain-elevation').textContent);
  check('备源分片 30/30/30/30/30/19', calls2.filter((u) => u.indexOf('open-elevation') >= 0).map(locCount).join(',') === '30,30,30,30,30,19');

  /* 场景 3：两源失败清屏 + 可操作提示，不残留旧值 */
  sandbox.fetch = () => httpError(503);
  ok = await TM.setPoint(40.06, 116.23);
  const elevText = byIdMap.get('terrain-elevation').textContent;
  const statsText = byIdMap.get('terrain-stats').textContent;
  check('两源失败返回 false 且明示暂不可用', ok === false && elevText.indexOf('高程接口暂不可用') >= 0);
  check('失败提示含换网络/稍后重试/坐标发 Muse 云端复算',
    statsText.indexOf('换个网络') >= 0 && statsText.indexOf('稍后') >= 0 &&
    statsText.indexOf('Muse 云端复算') >= 0 && statsText.indexOf('40.060000') >= 0,
    statsText);
  check('失败不清残留：无旧高程数值', !/\d+(\.\d+)?\s*米/.test(elevText) && statsText.indexOf('184.0') < 0);
  check('失败清屏：分析/扇区/热力图已清',
    byIdMap.get('terrain-analysis').children.length === 0 &&
    byIdMap.get('terrain-sectors').children.length === 0 &&
    byIdMap.get('terrain-heatmap').dataset.rendered === 'false');
  check('失败清屏：9 项依据与解读无旧实测值',
    T.BASIS_IDS.every((id) =>
      byIdMap.get('terrain-basis-' + id).textContent.indexOf('高程接口暂不可用') >= 0 &&
      byIdMap.get('terrain-explain-' + id).textContent.indexOf('无法解读') >= 0));
  check('失败事件 terrain-sample-error 已派发',
    events.some((e) => e.type === 'terrain-sample-error'));
  check('请求间隔/重试延迟逻辑触发（记录到 ≥1000ms 延迟）',
    timerDelays.some((ms) => ms >= 1000), JSON.stringify(timerDelays.slice(0, 20)));
}


function layerGeometryTests() {
  console.log('== 底图图层定义 / 快捷点 / 图例 ==');
  check('三层底图齐全且默认卫星影像',
    T.BASE_LAYERS.map((l) => l.id).join(',') === 'satellite,terrain,street' &&
    T.DEFAULT_BASE_LAYER_ID === 'satellite');
  check('卫星层 Esri World Imagery URL（{z}/{y}/{x}）+ 署名',
    T.baseLayerById('satellite').url ===
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}' &&
    /Esri/.test(T.baseLayerById('satellite').attribution));
  check('地形层 OpenTopoMap URL + 子域 + 署名',
    T.baseLayerById('terrain').url === 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png' &&
    T.baseLayerById('terrain').subdomains === 'abc' &&
    /OpenTopoMap/.test(T.baseLayerById('terrain').attribution));
  check('街道层 OSM URL + 署名',
    T.baseLayerById('street').url === 'https://tile.openstreetmap.org/{z}/{x}/{y}.png' &&
    /OpenStreetMap/.test(T.baseLayerById('street').attribution));
  check('山体阴影 Esri World_Hillshade 半透明',
    T.HILLSHADE_LAYER.url ===
      'https://server.arcgisonline.com/ArcGIS/rest/services/Elevation/World_Hillshade/MapServer/tile/{z}/{y}/{x}' &&
    T.HILLSHADE_LAYER.opacity > 0 && T.HILLSHADE_LAYER.opacity < 1 &&
    /Esri/.test(T.HILLSHADE_LAYER.attribution));
  check('图层中文名', T.BASE_LAYERS.map((l) => l.name).join('/') === '卫星影像/地形等高线/街道地图' &&
    T.HILLSHADE_LAYER.name === '山体阴影');
  check('未知图层 id 返回 null', T.baseLayerById('nope') === null);

  check('快捷点 4 个：祖坟 + 候选 1–3 坐标精确',
    T.QUICK_POINTS.length === 4 &&
    T.quickPointById('ancestral').lat === 40.174388 && T.quickPointById('ancestral').lon === 114.107010 &&
    T.quickPointById('candidate-1').lat === 40.182488 && T.quickPointById('candidate-1').lon === 114.103480 &&
    T.quickPointById('candidate-2').lat === 40.185188 && T.quickPointById('candidate-2').lon === 114.103480 &&
    T.quickPointById('candidate-3').lat === 40.182488 && T.quickPointById('candidate-3').lon === 114.110540);
  check('快捷点坐标均合法且候选标记 kind',
    T.QUICK_POINTS.every((q) => T.validCoords(q.lat, q.lon)) &&
    T.QUICK_POINTS.filter((q) => q.kind === 'candidate').length === 3);
  const legendText = T.LEGEND_ITEMS.map((i) => i.text).join(' ');
  check('图例覆盖全部标记且候选注明复核不保证吉凶',
    /靠山最高峰/.test(legendText) && /水口最低处/.test(legendText) && /疑似山脊/.test(legendText) &&
    /明堂/.test(legendText) && /青龙/.test(legendText) && /八方标签/.test(legendText) &&
    /候选穴位须现场复核、不保证吉凶/.test(legendText));

  console.log('== 标注几何（扇形/脊线/方位标签） ==');
  /* 北高南低 13×13：最高在北缘、最低在南缘 */
  const g13 = [];
  for (let r = 0; r < 13; r++) { const row = []; for (let c = 0; c < 13; c++) row.push(100 + (6 - r) * 10); g13.push(row); }
  const st13 = T.analyzeGrid(g13, 500);
  check('13×13 分析：169 点、中心 100、最高 160 最低 40',
    st13.pointCount === 169 && st13.center === 100 && st13.max === 160 && st13.min === 40);
  const geo = T.annotationGeometry(40.174388, 114.107010, 3000, st13);
  check('最高峰标注在标记点以北、标签带高程',
    geo.peak.lat > 40.174388 && /靠山最高峰 160\.0 米/.test(geo.peak.label), geo.peak.label);
  check('水口标注在标记点以南、标签带候选',
    geo.mouth.lat < 40.174388 && /水口最低处 40\.0 米（候选）/.test(geo.mouth.label), geo.mouth.label);
  check('明堂扇形：14 点、首点为标记点、弧线在南（向方）',
    geo.mingtangFan.points.length === 14 &&
    near(geo.mingtangFan.points[0].lat, 40.174388) &&
    geo.mingtangFan.points[7].lat < 40.174388 && geo.mingtangFan.facingAzimuth === 180 &&
    /明堂（向南方）/.test(geo.mingtangFan.label));
  const fanEast = T.sectorFanPoints(40, 114, 90, 1000, 45, 12);
  check('扇形朝东：弧线中点在东、端点方位 ±45°',
    fanEast[7].lon > 114 && near(fanEast[7].lat, 40, 0.001) &&
    fanEast[1].lat > 40 && fanEast[13].lat < 40);
  check('四象方位标：青龙东/白虎西/玄武北（坐北向南）',
    geo.symbols.length === 3 &&
    geo.symbols[0].lon > 114.107010 && /青龙（东方）/.test(geo.symbols[0].label) &&
    geo.symbols[1].lon < 114.107010 && /白虎（西方）/.test(geo.symbols[1].label) &&
    geo.symbols[2].lat > 40.174388 && /玄武（靠山）（北方）/.test(geo.symbols[2].label));
  check('八方标签 8 个：北 +、南 −、带米数',
    geo.sectorLabels.length === 8 &&
    /^北方 \+/.test(geo.sectorLabels[0].label) && /^南方 −/.test(geo.sectorLabels[4].label) &&
    geo.sectorLabels.every((x) => /米$/.test(x.label)),
    geo.sectorLabels.map((x) => x.label).join(' '));
  /* 东西向脊 13×13：脊线端点东西走向、标签带方位角与须人工复核 */
  const gRidge13 = g13.map((row, r) => row.map(() => (r === 6 ? 200 : 100)));
  const geoRidge = T.annotationGeometry(40, 114, 3000, T.analyzeGrid(gRidge13, 500));
  check('脊线端点东西走向且标签疑似+方位角+须人工复核',
    !!geoRidge.ridge && geoRidge.ridge.points[0].lon !== geoRidge.ridge.points[1].lon &&
    near(geoRidge.ridge.points[0].lat, geoRidge.ridge.points[1].lat, 0.001) &&
    /疑似山脊 90°/.test(geoRidge.ridge.label) && /须人工复核/.test(geoRidge.ridge.label),
    geoRidge.ridge && geoRidge.ridge.label);
  check('平地无脊线标注（不画任意方向）',
    T.annotationGeometry(40, 114, 3000, T.analyzeGrid(g13.map((row) => row.map(() => 100)), 500)).ridge === null &&
    T.ridgeLineEndpoints(40, 114, null, 1000) === null);
  const north1km = T.pointAtAzimuth(40, 114, 0, 1000);
  const east1km = T.pointAtAzimuth(40, 114, 90, 1000);
  check('方位点：北 1km 纬度 +、东 1km 经度 +',
    near((north1km.lat - 40) * 111320, 1000, 1) && near(north1km.lon, 114) &&
    east1km.lon > 114 && near(east1km.lat, 40, 0.0001));
}

(async () => {
  try {
    layerGeometryTests();
    await elevationChainTests();
    explainTests();
    await domTests();
  } catch (e) {
    fail++;
    console.log('  FAIL 异步测试异常 :: ' + (e && e.stack || e));
  }
  console.log('');
  console.log('map-node-test: ' + pass + ' passed, ' + fail + ' failed');
  process.exit(fail ? 1 : 0);
})();
