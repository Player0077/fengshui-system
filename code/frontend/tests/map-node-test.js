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
function photonFeature(name, lat, lon, props) {
  return {
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [lon, lat] },
    properties: Object.assign({ name, country: '中国' }, props || {}),
  };
}
function photonPayload(features) {
  return { type: 'FeatureCollection', features };
}
function qOf(url) { return new URL(url).searchParams.get('q'); }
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
   'btn-terrain-copy', 'terrain-radius', 'terrain-sitting',
   'btn-terrain-labels', 'btn-terrain-hillshade', 'terrain-layer-status',
   'terrain-search-input', 'btn-terrain-search', 'terrain-search-status',
   'terrain-search-results'].forEach((id) => ensure(id));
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

  /* 场景 4：地名注记默认开、开关可关、切层不丢开关状态 */
  check('地名注记默认开', TM.getState().labelsOn === true);
  check('注记开关关闭/开启', TM.toggleLabels() === false && TM.getState().labelsOn === false &&
    TM.toggleLabels() === true);
  TM.setBaseLayer('terrain');
  check('切地形层注记开关状态保留（切回卫星按开关恢复）',
    TM.getState().labelsOn === true && TM.getState().baseLayerId === 'terrain' &&
    byIdMap.get('terrain-layer-status').textContent.indexOf('不叠加注记层') >= 0);
  TM.setBaseLayer('satellite');
  check('切回卫星层状态文案含地名注记',
    byIdMap.get('terrain-layer-status').textContent.indexOf('地名注记') >= 0);

  /* 场景 5：Photon 主源搜索渲染（textContent）+ 源标注 + 切源 + 无结果清旧列表 + 坐标直达 */
  const searchUrls = [];
  let photonDown = false;
  sandbox.fetch = (url) => {
    if (url.indexOf('photon.komoot.io') >= 0 || url.indexOf('nominatim.openstreetmap.org') >= 0) {
      searchUrls.push(url);
      const q = qOf(url);
      if (url.indexOf('photon.komoot.io') >= 0) {
        if (photonDown) return httpError(500);
        if (q.indexOf('不存在') >= 0) return okJson(photonPayload([]));
        return okJson(photonPayload([
          photonFeature('西庄村', 40.17, 114.10,
            { city: '张家口市', county: '阳原县', state: '河北省', type: 'village' }),
          photonFeature('<img src=x onerror=alert(1)>村', 39.8, 114.5,
            { city: '蔚县', state: '河北省', type: 'village' }),
        ]));
      }
      if (q.indexOf('不存在') >= 0) return okJson([]);
      return okJson([
        { display_name: '西庄村, 东井集镇, 阳原县, 张家口市', lat: '40.170000', lon: '114.100000', addresstype: 'village' },
      ]);
    }
    return okJson(topoPayload(url, 100));
  };
  ok = await TM.searchPlace('阳原县西庄村');
  const resultList = byIdMap.get('terrain-search-results');
  check('Photon 地名搜索成功且结果列表渲染 2 条（只打主源）',
    ok === true && resultList.children.length === 2 &&
    searchUrls.length === 1 && searchUrls[0].indexOf('photon.komoot.io') >= 0);
  check('结果文本含市县供辨认、XSS 串按纯文本呈现',
    resultList.textContent.indexOf('西庄村, 张家口市, 阳原县') >= 0 &&
    resultList.textContent.indexOf('<img src=x onerror=alert(1)>村') >= 0);
  check('搜索状态标注搜索源 Photon 且提醒同名村看清市县',
    byIdMap.get('terrain-search-status').textContent.indexOf('搜索源：Photon') >= 0 &&
    byIdMap.get('terrain-search-status').textContent.indexOf('同名村多，看清结果里的市县') >= 0);
  photonDown = true;
  ok = await TM.searchPlace('阳原县西庄村');
  check('Photon 不可用自动切 Nominatim 且状态标注切换',
    ok === true && resultList.children.length === 1 &&
    resultList.textContent.indexOf('西庄村, 东井集镇, 阳原县') >= 0 &&
    byIdMap.get('terrain-search-status').textContent.indexOf('主源 Photon 不可用，已切换 Nominatim') >= 0,
    byIdMap.get('terrain-search-status').textContent);
  photonDown = false;
  ok = await TM.searchPlace('不存在的村子xyz');
  check('两源无结果明示未找到且旧列表已清（不残留误导）',
    ok === false && resultList.children.length === 0 &&
    byIdMap.get('terrain-search-status').textContent.indexOf('未找到') >= 0 &&
    byIdMap.get('terrain-search-status').textContent.indexOf('已切换 Nominatim') >= 0,
    byIdMap.get('terrain-search-status').textContent);
  const searchBefore = searchUrls.length;
  ok = await TM.searchPlace('91,114');
  check('非法坐标明示且不发搜索请求',
    ok === false && searchUrls.length === searchBefore &&
    byIdMap.get('terrain-search-status').textContent.indexOf('超出范围') >= 0);
  ok = await TM.searchPlace('40.174388，114.107010');
  check('坐标（中文逗号）直达定位采样且不走两源搜索接口',
    ok === true && searchUrls.length === searchBefore &&
    byIdMap.get('terrain-coords').textContent.indexOf('40.174388') >= 0 &&
    byIdMap.get('terrain-search-status').textContent.indexOf('坐标定位') >= 0);
  sandbox.fetch = () => httpError(500);
  ok = await TM.searchPlace('阳原县东庄村');
  check('两源都失败明示搜索失败且列表为空',
    ok === false && resultList.children.length === 0 &&
    byIdMap.get('terrain-search-status').textContent.indexOf('搜索失败') >= 0 &&
    byIdMap.get('terrain-search-status').textContent.indexOf('Photon') >= 0 &&
    byIdMap.get('terrain-search-status').textContent.indexOf('Nominatim') >= 0 &&
    byIdMap.get('terrain-search-status').textContent.indexOf('未显示任何结果') >= 0,
    byIdMap.get('terrain-search-status').textContent);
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
  check('地名注记 Esri World_Boundaries_and_Places URL（{z}/{y}/{x}）+ 署名 + 中文名',
    T.LABELS_LAYER.url ===
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}' &&
    T.LABELS_LAYER.name === '地名注记' && /Esri/.test(T.LABELS_LAYER.attribution));
  check('注记开关逻辑：仅卫星层 + 开关开才显示（切走隐藏、切回按开关恢复）',
    T.labelsVisible('satellite', true) === true &&
    T.labelsVisible('satellite', false) === false &&
    T.labelsVisible('terrain', true) === false &&
    T.labelsVisible('street', true) === false);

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
    /候选穴位须现场复核、不保证吉凶/.test(legendText) && /地名注记/.test(legendText));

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

function searchPureTests() {
  console.log('== 地点搜索纯函数：坐标解析 / 重试关键词 / viewbox / 结果规范化 ==');
  check('搜索常量：防抖 700ms、间隔 ≥1100ms、超时 15s、limit 5',
    T.PLACE_SEARCH.DEBOUNCE_MS === 700 && T.PLACE_SEARCH.MIN_INTERVAL_MS === 1100 &&
    T.PLACE_SEARCH.TIMEOUT_MS === 15000 && T.PLACE_SEARCH.LIMIT === 5);
  check('搜索降级链：主源 Photon、备源 Nominatim（顺序即优先级）',
    T.SEARCH_SOURCES.map((x) => x.id).join(',') === 'photon,nominatim' &&
    T.PLACE_SEARCH.PHOTON_URL === 'https://photon.komoot.io/api/' &&
    T.SEARCH_SOURCES[0].url === T.PLACE_SEARCH.PHOTON_URL &&
    T.SEARCH_SOURCES[1].url === T.PLACE_SEARCH.NOMINATIM_URL);
  const c1 = T.parseSearchInput('40.174388,114.107010');
  check('坐标英文逗号直达', c1.kind === 'coords' && c1.lat === 40.174388 && c1.lon === 114.107010);
  const c2 = T.parseSearchInput('40.174388，114.107010');
  check('坐标中文逗号直达', c2.kind === 'coords' && c2.lat === 40.174388 && c2.lon === 114.107010);
  const c3 = T.parseSearchInput(' 40.174388 114.107010 ');
  check('坐标空格分隔直达', c3.kind === 'coords' && c3.lat === 40.174388);
  const c4 = T.parseSearchInput(' 40.174388 , 114.107010 ');
  check('坐标逗号带空格直达', c4.kind === 'coords' && c4.lon === 114.107010);
  check('纬度 91 明示超范围（不当地名搜）',
    T.parseSearchInput('91,114').kind === 'invalid-coords' &&
    /超出范围/.test(T.parseSearchInput('91,114').reason));
  check('经度 181 明示超范围', T.parseSearchInput('40,181').kind === 'invalid-coords');
  check('坐标格式坏明示（40abc / 多余段）',
    T.parseSearchInput('40abc,114').kind === 'invalid-coords' &&
    T.parseSearchInput('40.17,114.10,多余').kind === 'invalid-coords' &&
    /格式不正确/.test(T.parseSearchInput('40abc,114').reason));
  check('地名（含空格/县村连写）按地名搜',
    T.parseSearchInput('阳原县西庄村').kind === 'place' &&
    T.parseSearchInput('阳原县 东井集镇').kind === 'place' &&
    T.parseSearchInput('东井集镇, 阳原县').kind === 'place');
  check('空输入为 empty', T.parseSearchInput('  ').kind === 'empty' && T.parseSearchInput(null).kind === 'empty');

  check('重试关键词：县+镇+村连写提取村名',
    T.extractRetryKeyword('阳原县东井集镇西庄村') === '西庄村');
  check('重试关键词：省市县连写提取县名',
    T.extractRetryKeyword('河北省张家口市阳原县') === '阳原县');
  check('重试关键词：空格分隔取末段村名',
    T.extractRetryKeyword('阳原县 西庄村') === '西庄村');
  check('重试关键词：县+镇提取镇名',
    T.extractRetryKeyword('阳原县东井集镇') === '东井集镇');
  check('重试关键词：只输村名/县名不重试',
    T.extractRetryKeyword('西庄村') === null && T.extractRetryKeyword('阳原县') === null &&
    T.extractRetryKeyword('北京市') === null);

  check('viewbox 构造 left,top,right,bottom（西,北,东,南）',
    T.buildViewbox({ west: 113.9, south: 40.0, east: 114.3, north: 40.3 }) ===
      '113.900000,40.300000,114.300000,40.000000');
  check('viewbox 非法返回 null（倒置/NaN/跨经线）',
    T.buildViewbox({ west: 114.3, south: 40.0, east: 113.9, north: 40.3 }) === null &&
    T.buildViewbox({ west: NaN, south: 40, east: 114, north: 41 }) === null &&
    T.buildViewbox(null) === null);
  check('Nominatim URL：format/limit/zh-CN/q 编码',
    T.buildNominatimUrl('阳原县西庄村', null) ===
      'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=zh-CN&q=' +
      encodeURIComponent('阳原县西庄村'));
  check('Nominatim URL 重试带 viewbox + bounded=0',
    /&viewbox=113\.900000,40\.300000,114\.300000,40\.000000&bounded=0$/.test(
      T.buildNominatimUrl('西庄村', '113.900000,40.300000,114.300000,40.000000')));
  check('Photon URL：q 编码 + limit=5（首查不带偏置）',
    T.buildPhotonUrl('阳原县西庄村', null) ===
      'https://photon.komoot.io/api/?q=' + encodeURIComponent('阳原县西庄村') + '&limit=5');
  check('地图中心偏置：bounds 对象与 viewbox 字符串同结果',
    (() => {
      const a = T.boundsCenter({ west: 113.9, south: 40.0, east: 114.3, north: 40.3 });
      const b = T.boundsCenter('113.900000,40.300000,114.300000,40.000000');
      return near(a.lat, 40.15) && near(a.lon, 114.1) && near(b.lat, 40.15) && near(b.lon, 114.1);
    })());
  check('地图中心偏置非法返回 null（倒置/NaN/坏串）',
    T.boundsCenter({ west: 114.3, south: 40.0, east: 113.9, north: 40.3 }) === null &&
    T.boundsCenter({ west: NaN, south: 40, east: 114, north: 41 }) === null &&
    T.boundsCenter('abc') === null && T.boundsCenter(null) === null);
  check('Photon URL 村名重试带 lat/lon 偏置（地图中心）',
    T.buildPhotonUrl('西庄村', T.boundsCenter({ west: 113.9, south: 40.0, east: 114.3, north: 40.3 })) ===
      'https://photon.komoot.io/api/?q=' + encodeURIComponent('西庄村') +
      '&limit=5&lat=40.150000&lon=114.100000');
  check('Photon URL 偏置非法不带 lat/lon',
    T.buildPhotonUrl('西庄村', { lat: 91, lon: 114 }) ===
      'https://photon.komoot.io/api/?q=' + encodeURIComponent('西庄村') + '&limit=5');

  const norm = T.normalizeSearchResults([
    { display_name: '西庄村, 东井集镇, 阳原县, 张家口市, 河北省, 中国', lat: '40.170000', lon: '114.100000', addresstype: 'village', class: 'place' },
    { display_name: '', lat: '40.1', lon: '114.1' },
    { display_name: '坏坐标', lat: 'abc', lon: '114.1' },
    { display_name: '越界', lat: '91', lon: '114.1' },
    null,
    { display_name: '<img src=x onerror=alert(1)>村, 阳原县', lat: '40.18', lon: '114.11', type: 'hamlet' },
  ]);
  check('结果规范化：过滤空名/坏坐标/越界，坐标转数字',
    norm.length === 2 && norm[0].lat === 40.17 && norm[0].type === 'village');
  check('结果文本原样保留（界面 textContent 展示，不在此转义/拼 HTML）',
    norm[1].displayName.indexOf('<img') === 0);
  check('非数组结果规范化为空', T.normalizeSearchResults({ error: 'x' }).length === 0);
  check('Nominatim 结果带来源标注', norm[0].source === 'nominatim' && norm[0].sourceName === 'Nominatim');

  const pnorm = T.normalizePhotonResults(photonPayload([
    photonFeature('西庄村', 40.17, 114.10,
      { city: '张家口市', county: '阳原县', state: '河北省', type: 'village', osm_key: 'place', osm_value: 'village' }),
    photonFeature('同名市', 40.18, 114.11, { city: '同名市', state: '河北省' }),
    { type: 'Feature', geometry: { type: 'Point', coordinates: [114.1, 91] }, properties: { name: '越界村' } },
    { type: 'Feature', geometry: { type: 'Point', coordinates: ['114.1', '40.1'] }, properties: { name: '字符串坐标村' } },
    { type: 'Feature', geometry: null, properties: { name: '无几何村' } },
    photonFeature('', 40.19, 114.12, { country: '' }),
    photonFeature('<img src=x onerror=alert(1)>村', 39.8, 114.5, { city: '蔚县', state: '河北省' }),
    null,
  ]));
  check('Photon 规范化：coordinates [lng,lat] 顺序不写反',
    pnorm.length === 3 && pnorm[0].lat === 40.17 && pnorm[0].lon === 114.10);
  check('Photon 规范化：name/city/county/state/country 拼接去重供看清市县',
    pnorm[0].displayName === '西庄村, 张家口市, 阳原县, 河北省, 中国' &&
    pnorm[1].displayName === '同名市, 河北省, 中国', pnorm.map((r) => r.displayName).join(' | '));
  check('Photon 规范化：过滤越界/字符串坐标/无几何/无名，XSS 串原样保留待 textContent',
    pnorm[2].displayName.indexOf('<img') === 0);
  check('Photon 结果带来源标注与 type',
    pnorm[0].source === 'photon' && pnorm[0].sourceName === 'Photon' && pnorm[0].type === 'village');
  check('Photon 非 GeoJSON 规范化为空、解析抛错（触发切源）',
    T.normalizePhotonResults({ error: 'x' }).length === 0 &&
    T.normalizePhotonResults([]).length === 0 &&
    (() => { try { T.parsePhotonResults({ error: 'x' }); return false; }
      catch (e) { return /Photon 返回异常/.test(e.message); } })() &&
    (() => { try { T.parseNominatimResults({ error: 'x' }); return false; }
      catch (e) { return /Nominatim 返回异常/.test(e.message); } })());
  check('Photon features 全不可用解析为空数组（按无可用结果处理）',
    T.parsePhotonResults(photonPayload([
      { type: 'Feature', geometry: { type: 'Point', coordinates: [999, 999] }, properties: { name: '坏点' } },
    ])).length === 0);
  check('实际搜索源标注文案：主源成功 / 切源不可用 / 切源无结果',
    T.searchSourceLabel({ source: T.SEARCH_SOURCES[0], fallbackUsed: false }) === '搜索源：Photon' &&
    T.searchSourceLabel({ source: T.SEARCH_SOURCES[1], fallbackUsed: true, fallbackReason: 'error' }) ===
      '主源 Photon 不可用，已切换 Nominatim（搜索源：Nominatim）' &&
    T.searchSourceLabel({ source: T.SEARCH_SOURCES[1], fallbackUsed: true, fallbackReason: 'no-results' }) ===
      '主源 Photon 未找到可用结果，已切换 Nominatim（搜索源：Nominatim）');

  const merged = T.mergeSearchResults(
    [{ displayName: '阳原县', lat: 40.1, lon: 114.1 }, { displayName: '西庄村（首查）', lat: 40.17, lon: 114.1 }],
    [{ displayName: '西庄村（重试）', lat: 40.17, lon: 114.1 }, { displayName: '东庄村', lat: 40.18, lon: 114.12 }]);
  check('合并优先重试结果 + 按坐标去重',
    merged.map((r) => r.displayName).join('|') === '西庄村（重试）|东庄村|阳原县');

  check('查不准判定：无结果重试', T.shouldRetrySearch('阳原县西庄村', []) === true);
  check('查不准判定：结果不含村名重试',
    T.shouldRetrySearch('阳原县西庄村', [{ displayName: '阳原县, 张家口市' }]) === true);
  check('查不准判定：同名村在别的县重试',
    T.shouldRetrySearch('阳原县西庄村', [{ displayName: '西庄村, 某镇, 蔚县, 张家口市' }]) === true);
  check('查准不重试：本县本村命中',
    T.shouldRetrySearch('阳原县西庄村', [{ displayName: '西庄村, 东井集镇, 阳原县, 张家口市' }]) === false);
  check('无可提取村名不重试', T.shouldRetrySearch('西庄村', []) === false);

  check('点选 zoom 按类型：村 13 / 镇 12 / 县 11 / 默认 13',
    T.zoomForSearchResult({ type: 'village' }) === 13 &&
    T.zoomForSearchResult({ type: 'town' }) === 12 &&
    T.zoomForSearchResult({ type: 'county' }) === 11 &&
    T.zoomForSearchResult({ type: 'whatever' }) === 13 &&
    T.zoomForSearchResult(null) === 13);
}

async function searcherTests() {
  console.log('== 地点搜索器：Photon 主源 / 村名重试偏置 / 切 Nominatim / 两源失败（mock fetch） ==');
  const bounds = { west: 113.9, south: 40.0, east: 114.3, north: 40.3 };
  const viewbox = '113.900000,40.300000,114.300000,40.000000';
  const villageFeature = () => photonFeature('西庄村', 40.17, 114.10,
    { city: '张家口市', county: '阳原县', state: '河北省', type: 'village' });
  const villageNominatim = [{ display_name: '西庄村, 东井集镇, 阳原县, 张家口市', lat: '40.170000', lon: '114.100000', addresstype: 'village' }];
  {
    /* Photon 首查命中本县本村 → 不重试、不打备源，标注 Photon */
    const clock = fakeClock();
    const urls = [];
    const search = T.createPlaceSearcher({
      fetchFn: (url) => { urls.push(url); return okJson(photonPayload([villageFeature()])); },
      sleep: clock.sleep, now: clock.now,
    });
    const r = await search('阳原县西庄村', bounds);
    check('Photon 首查查准：只打主源 1 次、首查不带偏置',
      urls.length === 1 && urls[0].indexOf('photon.komoot.io') >= 0 &&
      qOf(urls[0]) === '阳原县西庄村' && urls[0].indexOf('&lat=') < 0, urls.join(' '));
    check('Photon 成功标注实际源（source/fallbackUsed/文案）',
      r.source.id === 'photon' && r.fallbackUsed === false && r.retried === false &&
      r.results[0].source === 'photon' && T.searchSourceLabel(r) === '搜索源：Photon');
  }
  {
    /* Photon 首查只回县城（不含村名）→ 村名 + lat/lon 偏置重试，重试优先 */
    const clock = fakeClock();
    const urls = [];
    const search2 = T.createPlaceSearcher({
      fetchFn: (url) => {
        urls.push(url);
        if (qOf(url) === '阳原县西庄村') {
          return okJson(photonPayload([
            photonFeature('阳原县', 40.10, 114.15, { city: '张家口市', state: '河北省', type: 'county' }),
          ]));
        }
        return okJson(photonPayload([villageFeature()]));
      },
      sleep: clock.sleep, now: clock.now,
    });
    const r = await search2('阳原县西庄村', bounds);
    check('Photon 查不准自动重试：第二次 q=村名且带 lat/lon 地图中心偏置',
      urls.length === 2 && qOf(urls[1]) === '西庄村' &&
      urls[1].indexOf('&lat=40.150000&lon=114.100000') >= 0, urls.join(' '));
    check('Photon 重试结果优先合并、retried 标记、仍标注 Photon',
      r.retried === true && r.retryKeyword === '西庄村' && r.source.id === 'photon' &&
      r.results[0].displayName.indexOf('西庄村') === 0 && r.results.length === 2);
    check('Photon 重试请求间隔 ≥1100ms', clock.sleeps.length >= 1 && clock.sleeps.every((ms) => ms >= 1100),
      JSON.stringify(clock.sleeps));
  }
  {
    /* Photon 查不准、重试为空但首查有可用县结果 → 保留主源合并结果，不切源 */
    const clock = fakeClock();
    const urls = [];
    const search = T.createPlaceSearcher({
      fetchFn: (url) => {
        urls.push(url);
        if (qOf(url) === '阳原县西庄村') {
          return okJson(photonPayload([
            photonFeature('阳原县', 40.10, 114.15, { city: '张家口市', state: '河北省', type: 'county' })]));
        }
        return okJson(photonPayload([]));
      },
      sleep: clock.sleep, now: clock.now,
    });
    const r = await search('阳原县西庄村', bounds);
    check('Photon 重试为空但首查可用：保留 Photon 结果不切备源',
      urls.length === 2 && urls.every((u) => u.indexOf('photon.komoot.io') >= 0) &&
      r.source.id === 'photon' && r.results.length === 1 && r.retried === true);
  }
  {
    /* Photon 网络失败 → 切 Nominatim 整轮（含其村名 viewbox 重试），标注切换 */
    const clock = fakeClock();
    const urls = [];
    const search = T.createPlaceSearcher({
      fetchFn: (url) => {
        urls.push(url);
        if (url.indexOf('photon.komoot.io') >= 0) return Promise.reject(new Error('Failed to fetch'));
        if (qOf(url) === '阳原县西庄村') {
          return okJson([{ display_name: '阳原县, 张家口市, 河北省', lat: '40.100000', lon: '114.150000', addresstype: 'county' }]);
        }
        return okJson(villageNominatim);
      },
      sleep: clock.sleep, now: clock.now,
    });
    const r = await search('阳原县西庄村', bounds);
    check('Photon 网络失败切 Nominatim：顺序 Photon→Nominatim 首查→村名 viewbox 重试',
      urls.length === 3 && urls[0].indexOf('photon.komoot.io') >= 0 &&
      urls[1].indexOf('nominatim.openstreetmap.org') >= 0 && qOf(urls[1]) === '阳原县西庄村' &&
      qOf(urls[2]) === '西庄村' && urls[2].indexOf('&viewbox=' + viewbox + '&bounded=0') >= 0,
      urls.join(' '));
    check('切源成功标注：主源不可用已切换 Nominatim、结果全为备源（不混源）',
      r.source.id === 'nominatim' && r.fallbackUsed === true && r.fallbackReason === 'error' &&
      r.results.every((x) => x.source === 'nominatim') &&
      T.searchSourceLabel(r).indexOf('主源 Photon 不可用，已切换 Nominatim') === 0);
    check('切源仍守串行间隔 ≥1100ms', clock.sleeps.length >= 2 && clock.sleeps.every((ms) => ms >= 1100),
      JSON.stringify(clock.sleeps));
  }
  {
    /* Photon 响应格式异常 → 切 Nominatim */
    const clock = fakeClock();
    const urls = [];
    const search = T.createPlaceSearcher({
      fetchFn: (url) => {
        urls.push(url);
        if (url.indexOf('photon.komoot.io') >= 0) return okJson({ error: 'bad shape' });
        return okJson(villageNominatim);
      },
      sleep: clock.sleep, now: clock.now,
    });
    const r = await search('阳原县西庄村', bounds);
    check('Photon 格式异常切 Nominatim 成功',
      urls.length === 2 && r.source.id === 'nominatim' && r.fallbackReason === 'error' &&
      r.attempts[0].message.indexOf('Photon 返回异常') >= 0);
  }
  {
    /* Photon 首查+村名重试都无可用结果 → 切 Nominatim（无结果原因） */
    const clock = fakeClock();
    const urls = [];
    const search = T.createPlaceSearcher({
      fetchFn: (url) => {
        urls.push(url);
        if (url.indexOf('photon.komoot.io') >= 0) return okJson(photonPayload([]));
        return okJson(villageNominatim);
      },
      sleep: clock.sleep, now: clock.now,
    });
    const r = await search('阳原县西庄村', bounds);
    check('Photon 无可用结果先村名重试、仍空才切 Nominatim',
      urls.length === 3 && qOf(urls[1]) === '西庄村' &&
      urls[1].indexOf('&lat=40.150000&lon=114.100000') >= 0 &&
      urls[2].indexOf('nominatim.openstreetmap.org') >= 0, urls.join(' '));
    check('无结果切源标注原因 no-results',
      r.source.id === 'nominatim' && r.fallbackReason === 'no-results' &&
      T.searchSourceLabel(r).indexOf('主源 Photon 未找到可用结果，已切换 Nominatim') === 0);
  }
  {
    /* Photon features 全不可用（坏坐标）→ 按无可用结果切源 */
    const clock = fakeClock();
    const search = T.createPlaceSearcher({
      fetchFn: (url) => url.indexOf('photon.komoot.io') >= 0
        ? okJson(photonPayload([
            { type: 'Feature', geometry: { type: 'Point', coordinates: [999, 999] }, properties: { name: '坏点' } }]))
        : okJson(villageNominatim),
      sleep: clock.sleep, now: clock.now,
    });
    const r = await search('西庄村', bounds);
    check('Photon 条目全不可用切 Nominatim', r.source.id === 'nominatim' && r.fallbackReason === 'no-results');
  }
  {
    /* Photon 重试请求失败 → 整轮切 Nominatim，不残留主源县结果混源 */
    const clock = fakeClock();
    const urls = [];
    const search = T.createPlaceSearcher({
      fetchFn: (url) => {
        urls.push(url);
        if (url.indexOf('photon.komoot.io') >= 0) {
          if (qOf(url) === '阳原县西庄村') {
            return okJson(photonPayload([
              photonFeature('阳原县', 40.10, 114.15, { city: '张家口市', state: '河北省', type: 'county' })]));
          }
          return httpError(500);
        }
        return okJson(villageNominatim);
      },
      sleep: clock.sleep, now: clock.now,
    });
    const r = await search('阳原县西庄村', bounds);
    check('Photon 重试失败整轮切 Nominatim（不混源、不残留主源部分结果）',
      urls.length === 3 && r.source.id === 'nominatim' &&
      r.results.length === 1 && r.results[0].source === 'nominatim');
  }
  {
    /* 并发两次搜索串行且间隔 ≥1.1s（主源查准，每搜 1 次请求） */
    const clock = fakeClock();
    const urls = [];
    let inFlight = 0;
    let maxInFlight = 0;
    const search = T.createPlaceSearcher({
      fetchFn: (url) => {
        urls.push(url);
        inFlight++; maxInFlight = Math.max(maxInFlight, inFlight);
        return Promise.resolve().then(() => {
          inFlight--;
          return { ok: true, status: 200, json: () => Promise.resolve(photonPayload([villageFeature()])) };
        });
      },
      sleep: clock.sleep, now: clock.now,
    });
    const both = await Promise.all([search('阳原县西庄村', bounds), search('阳原县西庄村', bounds)]);
    check('查准不重试（每搜 1 次请求）', urls.length === 2 && both.every((r) => r.retried === false));
    check('并发搜索串行执行（同时在途 ≤1）', maxInFlight === 1);
    check('串行搜索间隔 ≥1100ms', clock.sleeps.every((ms) => ms >= 1100), JSON.stringify(clock.sleeps));
  }
  {
    /* 两源都 HTTP 500 → 抛错含两源原因（界面明示搜索失败，不编造） */
    const clock = fakeClock();
    const urls = [];
    const search = T.createPlaceSearcher({
      fetchFn: (url) => { urls.push(url); return httpError(500); },
      sleep: clock.sleep, now: clock.now,
    });
    let err = null;
    try { await search('阳原县西庄村', bounds); } catch (e) { err = e; }
    check('两源都失败抛错且 attempts 记录两源',
      !!err && err.attempts.length === 2 &&
      /Photon 请求失败（HTTP 500）/.test(err.message) &&
      /Nominatim 请求失败（HTTP 500）/.test(err.message), err && err.message);
    check('两源失败请求顺序 Photon 首查→Nominatim 首查（失败即切、不做无谓重试）',
      urls.length === 2 && urls[0].indexOf('photon.komoot.io') >= 0 &&
      urls[1].indexOf('nominatim.openstreetmap.org') >= 0, urls.join(' '));
  }
  {
    /* 两源都超时 → 抛错含两源超时 */
    const clock = fakeClock();
    const search = T.createPlaceSearcher({
      fetchFn: () => new Promise(() => {}), sleep: clock.sleep, now: clock.now, timeoutMs: 20,
    });
    let err = null;
    try { await search('某地', null); } catch (e) { err = e; }
    check('两源超时抛错明示', !!err && /Photon 请求超时/.test(err.message) &&
      /Nominatim 请求超时/.test(err.message), err && err.message);
  }
  {
    /* Photon 无结果 + Nominatim 失败 → 抛错（无可用结果且备源不可用） */
    const clock = fakeClock();
    const search = T.createPlaceSearcher({
      fetchFn: (url) => url.indexOf('photon.komoot.io') >= 0
        ? okJson(photonPayload([])) : httpError(503),
      sleep: clock.sleep, now: clock.now,
    });
    let err = null;
    try { await search('不存在的村子xyz', null); } catch (e) { err = e; }
    check('Photon 无结果且备源失败抛错含两源原因',
      !!err && /Photon 未找到可用结果/.test(err.message) &&
      /Nominatim 请求失败（HTTP 503）/.test(err.message), err && err.message);
  }
  {
    /* 两源都无结果 → 返回空数组 + 已切换标注（界面明示未找到） */
    const clock = fakeClock();
    const urls = [];
    const search = T.createPlaceSearcher({
      fetchFn: (url) => {
        urls.push(url);
        return url.indexOf('photon.komoot.io') >= 0 ? okJson(photonPayload([])) : okJson([]);
      },
      sleep: clock.sleep, now: clock.now,
    });
    const r = await search('不存在的村子xyz', null);
    check('两源无结果返回空数组且标注已切换 Nominatim',
      r.results.length === 0 && urls.length === 2 && r.source.id === 'nominatim' &&
      r.fallbackUsed === true && r.fallbackReason === 'no-results');
  }
  {
    /* Photon 失败 + Nominatim 无结果 → 空数组（备源已搜过，界面明示未找到） */
    const clock = fakeClock();
    const search = T.createPlaceSearcher({
      fetchFn: (url) => url.indexOf('photon.komoot.io') >= 0 ? httpError(500) : okJson([]),
      sleep: clock.sleep, now: clock.now,
    });
    const r = await search('不存在的村子xyz', null);
    check('Photon 失败、备源无结果返回空数组标注不可用切换',
      r.results.length === 0 && r.fallbackReason === 'error');
  }
}

(async () => {
  try {
    layerGeometryTests();
    searchPureTests();
    await searcherTests();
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
