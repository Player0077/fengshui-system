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
check('9×9=81 点（单次请求 ≤100）', pts.length === 81 && pts.length <= T.CONST.MAX_POINTS_PER_REQUEST);
check('中心点即标记点', near(pts[40].lat, 40.04) && near(pts[40].lon, 116.21));
check('北缘外延约 3km', near((pts[4].lat - 40.04) * 111320, 3000, 1), String(pts[4].lat));
check('行优先北→南', pts[0].lat > pts[80].lat && pts[0].lon < pts[8].lon);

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

console.log('');
console.log('map-node-test: ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
