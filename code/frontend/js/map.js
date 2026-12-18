/* ============================================================================
 * 风水排盘 · 形势峦头地图标记与地形分析（js/map.js）— 个人使用
 * ----------------------------------------------------------------------------
 * 底图：Leaflet + OpenStreetMap 瓦片（免 key，CDN 动态注入，失败降级为
 * 经纬度定位采样）。高程：OpenTopoData 公共接口（免 key）
 * https://api.opentopodata.org/v1/srtm30m ，SRTM 30m 级地表模型值。
 * 以标记点为中心 9×9=81 点网格批量采样（半径 1/3/5km 可选，间距=半径/4），
 * 单次请求 ≤100 点、串行且请求间隔 ≥1s；失败/超时/限速明示
 * 「高程接口暂不可用」，不编造数值。Open-Elevation 已实测不可用，不使用。
 *
 * 形势分析口径（纯函数 analyzeGrid，可被 Node 测试导入）：
 * - 最高/最低点：网格极值点的方位（八方）+ 方位角 + 距标记点距离；
 * - 坡度/坡向：标记点中心差分估算（东西、南北相邻采样点），坡向为下坡
 *   方向方位角；间距随半径变大而变粗，只反映该尺度大势；
 * - 山脊走向：高程高于网格均值的部分为权重 w=max(0,z-mean) 的加权 PCA
 *   主轴方位角（轴线 0–180°），只标「疑似，须人工复核」；
 * - 八方扇区：非中心点按方位角归入 E/SE/S/SW/W/NW/N/NE 扇区取平均；
 * - 四象：默认坐北向南（后玄武=北、前朱雀=南、左青龙=东、右白虎=西），
 *   页面坐向选择可改，按坐向方位角映射到最近扇区。
 * 判断类只给地形依据，不下吉凶断语。所有动态文本经 textContent 插入，
 * 不用 innerHTML 拼未转义内容；坐标解析严格校验范围防注入。
 * 采样结果经 window 事件 terrain-sample / terrain-sample-error 交给
 * js/app.js（兼容旧 stats 字段），本文件随后以更完整的实测依据覆写
 * 9 子项「依据」栏（terrain-basis-<id>）。
 * ========================================================================== */
'use strict';

/* ================= 纯函数层（不依赖 DOM / Leaflet，可 Node 导入） ================= */

var TERRAIN_CONST = {
  DEFAULT_LAT: 40.04,
  DEFAULT_LON: 116.21,
  GRID_N: 9,
  RADII_M: [1000, 3000, 5000],
  DEFAULT_RADIUS_M: 3000,
  METERS_PER_DEG_LAT: 111320,
  ELEVATION_URL: 'https://api.opentopodata.org/v1/srtm30m',
  MAX_POINTS_PER_REQUEST: 100,
  MIN_REQUEST_INTERVAL_MS: 1000,
};

var SECTORS8 = [
  { code: 'N', name: '北', azimuth: 0 },
  { code: 'NE', name: '东北', azimuth: 45 },
  { code: 'E', name: '东', azimuth: 90 },
  { code: 'SE', name: '东南', azimuth: 135 },
  { code: 'S', name: '南', azimuth: 180 },
  { code: 'SW', name: '西南', azimuth: 225 },
  { code: 'W', name: '西', azimuth: 270 },
  { code: 'NW', name: '西北', azimuth: 315 },
];

function validCoords(lat, lon) {
  return typeof lat === 'number' && typeof lon === 'number' &&
    isFinite(lat) && isFinite(lon) &&
    lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
}

var STRICT_NUMBER_RE = /^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/;

/* 严格解析坐标字符串：拒绝 "40abc"、"<script>"、"NaN"、空串、十六进制等。 */
function parseCoordValue(raw, min, max) {
  if (typeof raw !== 'string') return null;
  var s = raw.trim();
  if (!STRICT_NUMBER_RE.test(s)) return null;
  var v = Number(s);
  if (!isFinite(v) || v < min || v > max) return null;
  return v;
}

/* 解析 #/terrain?lat=..&lng=..&r=3000&sit=0（lng 可写 lon）。
 * 返回 {status:'none'} | {status:'ok',lat,lng,radiusM,sittingAzimuth}
 *     | {status:'invalid',reason}。非法值一律忽略并由调用方提示。 */
function parseHashCoords(hash) {
  if (typeof hash !== 'string') return { status: 'none' };
  var m = hash.match(/^#\/terrain(?:\?(.*))?$/);
  if (!m) return { status: 'none' };
  if (!m[1]) return { status: 'none' };
  var params = {};
  m[1].split('&').forEach(function (pair) {
    if (!pair) return;
    var eq = pair.indexOf('=');
    if (eq < 0) return;
    var k = pair.slice(0, eq);
    var v = pair.slice(eq + 1);
    try { v = decodeURIComponent(v); } catch (e) { /* 保持原样，下方严格校验会拒绝 */ }
    if (!(k in params)) params[k] = v;
  });
  var hasLat = 'lat' in params;
  var hasLng = ('lng' in params) || ('lon' in params);
  if (!hasLat && !hasLng && !('r' in params) && !('sit' in params)) return { status: 'none' };
  if (!hasLat || !hasLng) return { status: 'invalid', reason: '链接坐标不完整（须同时带 lat 与 lng），已忽略' };
  var lat = parseCoordValue(params.lat, -90, 90);
  var lng = parseCoordValue('lng' in params ? params.lng : params.lon, -180, 180);
  if (lat === null || lng === null) {
    return { status: 'invalid', reason: '链接坐标非法（纬度须在 -90~90、经度须在 -180~180），已忽略' };
  }
  var radiusM = TERRAIN_CONST.DEFAULT_RADIUS_M;
  if ('r' in params) {
    var r = parseCoordValue(params.r, 0, 100000);
    if (r === null || TERRAIN_CONST.RADII_M.indexOf(r) < 0) {
      return { status: 'invalid', reason: '链接半径非法（仅支持 1000/3000/5000 米），已忽略' };
    }
    radiusM = r;
  }
  var sittingAzimuth = 0;
  if ('sit' in params) {
    var sit = parseCoordValue(params.sit, 0, 359.999);
    if (sit === null || sit % 45 !== 0) {
      return { status: 'invalid', reason: '链接坐向非法（须为 0/45/…/315），已忽略' };
    }
    sittingAzimuth = sit;
  }
  return { status: 'ok', lat: lat, lng: lng, radiusM: radiusM, sittingAzimuth: sittingAzimuth };
}

function buildHash(lat, lng, radiusM, sittingAzimuth) {
  return '#/terrain?lat=' + Number(lat).toFixed(6) + '&lng=' + Number(lng).toFixed(6) +
    '&r=' + radiusM + '&sit=' + sittingAzimuth;
}

/* 方位角：正北 0°、正东 90°，顺时针。dxEast/dyNorth 为米。 */
function azimuthDeg(dxEast, dyNorth) {
  return (Math.atan2(dxEast, dyNorth) * 180 / Math.PI + 360) % 360;
}

function sectorOfAzimuth(az) {
  var idx = Math.round(((az % 360) + 360) % 360 / 45) % 8;
  return SECTORS8[idx];
}

function dirName(dx, dy) {
  if (dx === 0 && dy === 0) return '落点处';
  return sectorOfAzimuth(azimuthDeg(dx, dy)).name;
}

/* 9×9 网格点（行优先，北→南），与 code/terrain 网格采样同一经纬换算口径；
 * 间距 = 半径/4，网格外延 ±半径。 */
function buildGridPoints(lat, lon, radiusM, gridN) {
  var n = gridN || TERRAIN_CONST.GRID_N;
  var half = (n - 1) / 2;
  var spacingM = radiusM / half;
  var cosLat = Math.cos(lat * Math.PI / 180);
  var points = [];
  for (var r = 0; r < n; r++) {
    var northM = (half - r) * spacingM;
    var pLat = lat + northM / TERRAIN_CONST.METERS_PER_DEG_LAT;
    for (var c = 0; c < n; c++) {
      var eastM = (c - half) * spacingM;
      var pLon = lon + eastM / (TERRAIN_CONST.METERS_PER_DEG_LAT * cosLat);
      points.push({ lat: pLat, lon: pLon, row: r, col: c, eastM: eastM, northM: northM });
    }
  }
  return points;
}

function fmt1(v) { return Number(v).toFixed(1); }
function fmt0(v) { return String(Math.round(Number(v))); }
function whereText(dir, distM) {
  return distM === 0 ? '落点处' : dir + '方，距标记点约 ' + fmt0(distM) + ' 米';
}

/* 网格形势分析。grid 为 N×N 高程（行北→南），spacingM 为采样间距（米）。
 * opts.sittingAzimuth：坐向方位角（靠山/后方方向），默认 0（坐北向南）。 */
function analyzeGrid(grid, spacingM, opts) {
  var n = grid.length;
  var half = (n - 1) / 2;
  var sittingAzimuth = (opts && typeof opts.sittingAzimuth === 'number') ? opts.sittingAzimuth : 0;
  var flat = [];
  grid.forEach(function (row) { row.forEach(function (v) { flat.push(v); }); });
  var min = Math.min.apply(null, flat);
  var max = Math.max.apply(null, flat);
  var mean = flat.reduce(function (a, b) { return a + b; }, 0) / flat.length;
  var center = grid[half][half];

  function pointInfo(r, c) {
    var eastM = (c - half) * spacingM;
    var northM = (half - r) * spacingM;
    var distM = Math.sqrt(eastM * eastM + northM * northM);
    var az = distM === 0 ? null : azimuthDeg(eastM, northM);
    return {
      row: r, col: c, elevation: grid[r][c], eastM: eastM, northM: northM,
      distM: distM, azimuth: az,
      dir: distM === 0 ? '落点处' : sectorOfAzimuth(az).name,
      sector: distM === 0 ? null : sectorOfAzimuth(az).code,
    };
  }
  var maxPoint = null;
  var minPoint = null;
  for (var r = 0; r < n; r++) {
    for (var c = 0; c < n; c++) {
      if (maxPoint === null || grid[r][c] > maxPoint.elevation) maxPoint = pointInfo(r, c);
      if (minPoint === null || grid[r][c] < minPoint.elevation) minPoint = pointInfo(r, c);
    }
  }

  /* 八方扇区平均（不含中心点）+ 扇区内最高点 */
  var sectorAgg = {};
  SECTORS8.forEach(function (s) { sectorAgg[s.code] = { sum: 0, count: 0, maxPoint: null }; });
  for (var r2 = 0; r2 < n; r2++) {
    for (var c2 = 0; c2 < n; c2++) {
      if (r2 === half && c2 === half) continue;
      var p = pointInfo(r2, c2);
      var agg = sectorAgg[p.sector];
      agg.sum += p.elevation;
      agg.count += 1;
      if (!agg.maxPoint || p.elevation > agg.maxPoint.elevation) agg.maxPoint = p;
    }
  }
  var sectors = SECTORS8.map(function (s) {
    var a = sectorAgg[s.code];
    var sMean = a.count ? a.sum / a.count : null;
    return {
      code: s.code, name: s.name, azimuth: s.azimuth, count: a.count,
      mean: sMean, diffVsCenter: sMean === null ? null : sMean - center,
      maxPoint: a.maxPoint,
    };
  });
  function sectorByAzimuth(az) {
    var code = sectorOfAzimuth(az).code;
    for (var i = 0; i < sectors.length; i++) if (sectors[i].code === code) return sectors[i];
    return null;
  }

  /* 标记点坡度/坡向：中心差分（相邻采样点），坡向为下坡方位角 */
  var dzdx = (grid[half][half + 1] - grid[half][half - 1]) / (2 * spacingM);
  var dzdyNorth = (grid[half - 1][half] - grid[half + 1][half]) / (2 * spacingM);
  var grad = Math.sqrt(dzdx * dzdx + dzdyNorth * dzdyNorth);
  var slopeDeg = Math.atan(grad) * 180 / Math.PI;
  var aspectAzimuth = grad < 1e-9 ? null : azimuthDeg(-dzdx, -dzdyNorth);

  /* 山脊走向：w=max(0,z-mean) 加权 PCA 主轴（轴线方位角 0–180°） */
  var ridge = null;
  var wSum = 0, cx = 0, cy = 0;
  var weighted = [];
  for (var r3 = 0; r3 < n; r3++) {
    for (var c3 = 0; c3 < n; c3++) {
      var w = Math.max(0, grid[r3][c3] - mean);
      if (w <= 0) continue;
      var x = (c3 - half) * spacingM;
      var y = (half - r3) * spacingM;
      weighted.push({ x: x, y: y, w: w });
      wSum += w; cx += w * x; cy += w * y;
    }
  }
  if (wSum > 0) {
    cx /= wSum; cy /= wSum;
    var sxx = 0, syy = 0, sxy = 0;
    weighted.forEach(function (p) {
      var dx = p.x - cx, dy = p.y - cy;
      sxx += p.w * dx * dx; syy += p.w * dy * dy; sxy += p.w * dx * dy;
    });
    sxx /= wSum; syy /= wSum; sxy /= wSum;
    var trace = sxx + syy;
    var disc = Math.sqrt(Math.max(0, (sxx - syy) * (sxx - syy) / 4 + sxy * sxy));
    var lambda1 = trace / 2 + disc;
    var lambda2 = trace / 2 - disc;
    /* 各向同性（两特征值近乎相等）无主轴，与 terrain point_analysis 同口径返回 null，
     * 不给任意方向的疑似走向 */
    if (lambda1 > 0 && lambda1 - lambda2 > 1e-9 * lambda1) {
      /* 主特征向量（x=东, y=北） */
      var vx, vy;
      if (Math.abs(sxy) > 1e-12) { vx = lambda1 - syy; vy = sxy; }
      else if (sxx >= syy) { vx = 1; vy = 0; }
      else { vx = 0; vy = 1; }
      var axisAzimuth = azimuthDeg(vx, vy) % 180;
      ridge = {
        axisAzimuth: axisAzimuth,
        axisDir: sectorOfAzimuth(axisAzimuth).name + '—' + sectorOfAzimuth(axisAzimuth + 180).name,
        eigenRatio: lambda2 > 0 ? lambda1 / lambda2 : Infinity,
        centroidEastM: cx, centroidNorthM: cy,
        centroidDistM: Math.sqrt(cx * cx + cy * cy),
        centroidAzimuth: (cx === 0 && cy === 0) ? null : azimuthDeg(cx, cy),
        centroidDir: (cx === 0 && cy === 0) ? '落点处' : sectorOfAzimuth(azimuthDeg(cx, cy)).name,
        method: '高程高于网格均值部分为权重 w=max(0,z-mean) 的加权 PCA 主轴',
      };
    }
  }

  /* 四象：后玄武=坐方、前朱雀=向方、左青龙/右白虎按面向向方时的左右 */
  var facingAzimuth = (sittingAzimuth + 180) % 360;
  function symbol(label, az) {
    var s = sectorByAzimuth(az);
    return {
      label: label, azimuth: az, sectorCode: s.code, sectorName: s.name,
      mean: s.mean, diffVsCenter: s.diffVsCenter,
      relative: s.diffVsCenter > 0.5 ? '高于标记点' : s.diffVsCenter < -0.5 ? '低于标记点' : '接近标记点',
    };
  }
  var fourSymbols = {
    sittingAzimuth: sittingAzimuth,
    facingAzimuth: facingAzimuth,
    sittingDir: sectorOfAzimuth(sittingAzimuth).name,
    facingDir: sectorOfAzimuth(facingAzimuth).name,
    xuanwu: symbol('后玄武（靠山方）', sittingAzimuth),
    zhuque: symbol('前朱雀（向方）', facingAzimuth),
    qinglong: symbol('左青龙', (facingAzimuth - 90 + 360) % 360),
    baihu: symbol('右白虎', (facingAzimuth + 90) % 360),
  };

  var diff = center - mean;
  function rowMean(rr) { return grid[rr].reduce(function (a, b) { return a + b; }, 0) / n; }
  function colMean(cc) {
    var s = 0;
    for (var i = 0; i < n; i++) s += grid[i][cc];
    return s / n;
  }
  return {
    gridN: n, spacingM: spacingM, pointCount: flat.length,
    center: center, min: min, max: max, range: max - min, mean: mean,
    centerMinusMean: diff,
    relative: diff > 0.5 ? '高于周边平均' : diff < -0.5 ? '低于周边平均' : '接近周边平均',
    rank: 1 + flat.filter(function (v) { return v > center; }).length,
    /* 兼容 js/app.js 旧字段 */
    maxDir: maxPoint.dir, maxDist: Math.round(maxPoint.distM),
    minDir: minPoint.dir, minDist: Math.round(minPoint.distM),
    northMean: rowMean(0), southMean: rowMean(n - 1),
    westMean: colMean(0), eastMean: colMean(n - 1),
    /* 新形势分析字段 */
    maxPoint: maxPoint, minPoint: minPoint,
    slopeDeg: slopeDeg, aspectAzimuth: aspectAzimuth,
    aspectDir: aspectAzimuth === null ? null : sectorOfAzimuth(aspectAzimuth).name,
    sectors: sectors, ridge: ridge, fourSymbols: fourSymbols,
  };
}

/* 9 子项「依据」实测文本（纯函数）：只给地形依据，不下吉凶断语。 */
function basisTexts(stats, meta) {
  var radiusText = '半径 ' + fmt0(meta.radiusM / 1000) + 'km、' + stats.gridN + '×' + stats.gridN +
    ' 网格（间距约 ' + fmt0(stats.spacingM) + ' 米）';
  var maxWhere = whereText(stats.maxPoint.dir, stats.maxPoint.distM);
  var minWhere = whereText(stats.minPoint.dir, stats.minPoint.distM);
  var fs = stats.fourSymbols;
  var ridgeText = stats.ridge
    ? '疑似脊线走向方位角约 ' + fmt0(stats.ridge.axisAzimuth) + '°（' + stats.ridge.axisDir +
      '轴线，' + stats.ridge.method + '），疑似，须人工复核，不自动判定龙脉成立'
    : '本网格高程无明显高于均值的脊线主轴，龙脉走向疑似，须人工复核';
  var sortedSectors = stats.sectors.slice().sort(function (a, b) { return b.mean - a.mean; });
  var hiSector = sortedSectors[0];
  var loSector = sortedSectors[sortedSectors.length - 1];
  var facingSector = null;
  stats.sectors.forEach(function (s) { if (s.code === fs.zhuque.sectorCode) facingSector = s; });
  var slopeText = '标记点坡度约 ' + fmt1(stats.slopeDeg) + '°（中心差分估算，间距约 ' +
    fmt0(stats.spacingM) + ' 米）' +
    (stats.aspectAzimuth === null ? '，坡向近水平、无明确下坡方向'
      : '，下坡坡向约 ' + fmt0(stats.aspectAzimuth) + '°（' + stats.aspectDir + '方）');
  return {
    ridge: radiusText + '：' + ridgeText + '；周边最高 ' + fmt1(stats.max) + ' 米（' + maxWhere +
      '），高差 ' + fmt1(stats.range) + ' 米。',
    lailong: '高地质量心在标记点' + (stats.ridge && stats.ridge.centroidDistM > 0
      ? stats.ridge.centroidDir + '方约 ' + fmt0(stats.ridge.centroidDistM) + ' 米' : '处') +
      '，最高点在' + maxWhere + '（' + fmt1(stats.max) + ' 米）可作来方候选；最低点在' + minWhere +
      '（' + fmt1(stats.min) + ' 米）可作去方候选。来龙去脉须结合更大范围地形与实地人工复核。',
    mouth: '周边最低点在' + minWhere + '（' + fmt1(stats.min) + ' 米），与最高点高差 ' +
      fmt1(stats.range) + ' 米，可作低地/水口方向候选；高程采样不含水文数据，水口须人工复核。',
    shashui: '八方平均高程最高为' + hiSector.name + '方 ' + fmt1(hiSector.mean) + ' 米、最低为' +
      loSector.name + '方 ' + fmt1(loSector.mean) + ' 米；按坐' + fs.sittingDir + '向' + fs.facingDir +
      '口径，后玄武' + fs.xuanwu.sectorName + '方均值 ' + fmt1(fs.xuanwu.mean) + ' 米（' + fs.xuanwu.relative +
      '），前朱雀' + fs.zhuque.sectorName + '方 ' + fmt1(fs.zhuque.mean) + ' 米（' + fs.zhuque.relative +
      '），左青龙' + fs.qinglong.sectorName + '方 ' + fmt1(fs.qinglong.mean) + ' 米，右白虎' +
      fs.baihu.sectorName + '方 ' + fmt1(fs.baihu.mean) + ' 米。砂水环绕须人工复核。',
    mingtang: '向方（' + fs.facingDir + '方）扇区平均高程 ' + fmt1(fs.zhuque.mean) + ' 米，' +
      fs.zhuque.relative + ' ' + fmt1(Math.abs(fs.zhuque.diffVsCenter)) + ' 米；' + slopeText +
      '。明堂开阔与遮挡高程采样测不出，须人工复核。',
    anshan: '向方（' + fs.facingDir + '方）扇区内最高点 ' +
      (facingSector && facingSector.maxPoint
        ? fmt1(facingSector.maxPoint.elevation) + ' 米（' +
          whereText(facingSector.maxPoint.dir, facingSector.maxPoint.distM) + '）'
        : '无采样点') +
      '；周边最高点在' + maxWhere + '。案山朝山须按实际坐向与实地人工复核。',
    sha: '周边高差 ' + fmt1(stats.range) + ' 米，标记点在 ' + stats.pointCount + ' 个采样点中排第 ' +
      stats.rank + ' 高；' + slopeText + '。高程采样不能判定煞气布局，不下吉凶断语，须人工复核。',
    caiyun: '标记点高程 ' + fmt1(stats.center) + ' 米，' + stats.relative + ' ' +
      fmt1(Math.abs(stats.centerMinusMean)) + ' 米（周边平均 ' + fmt1(stats.mean) +
      ' 米）。财运穴位不编位置与分数，须人工复核。',
    jiexue: '标记点高程 ' + fmt1(stats.center) + ' 米，周边高差 ' + fmt1(stats.range) + ' 米；' +
      slopeText + '。SRTM 30m 级采样看不了小区级结穴，结穴须人工复核。',
  };
}

var TerrainPure = {
  CONST: TERRAIN_CONST, SECTORS8: SECTORS8,
  validCoords: validCoords, parseCoordValue: parseCoordValue,
  parseHashCoords: parseHashCoords, buildHash: buildHash,
  azimuthDeg: azimuthDeg, sectorOfAzimuth: sectorOfAzimuth, dirName: dirName,
  buildGridPoints: buildGridPoints, analyzeGrid: analyzeGrid, basisTexts: basisTexts,
};
if (typeof module !== 'undefined' && module.exports) module.exports = TerrainPure;

/* ================= 浏览器层 ================= */

if (typeof document !== 'undefined' && typeof window !== 'undefined') (function () {
  var DEFAULT_ZOOM = 12;
  var LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
  var LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
  var TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  var TIMEOUT_MS = 15000;

  var map = null;
  var marker = null;
  var extentCircle = null;
  var leafletState = 'idle'; /* idle | loading | ready | failed */
  var leafletTimer = null;
  var leafletCssFailed = false;
  var current = { lat: TERRAIN_CONST.DEFAULT_LAT, lon: TERRAIN_CONST.DEFAULT_LON };
  var hasPoint = false; /* 是否已明确标记（点击/输入/链接），默认中心不算 */
  var radiusM = TERRAIN_CONST.DEFAULT_RADIUS_M;
  var sittingAzimuth = 0;
  var lastSample = null; /* {lat, lon, grid, radiusM} 供坐向切换免重采样重算 */
  var seq = 0;
  var lastRequestStart = 0;
  var requestChain = Promise.resolve();

  function byId(id) { return document.getElementById(id); }
  function setText(id, text) {
    var n = byId(id);
    if (n) n.textContent = text;
  }
  function fmtCoord(v) { return Number(v).toFixed(6); }
  function isTerrainActive() { return (location.hash || '').indexOf('#/terrain') === 0; }

  function syncHash() {
    if (!hasPoint) return;
    var hash = buildHash(current.lat, current.lon, radiusM, sittingAzimuth);
    try {
      history.replaceState(null, '', hash);
    } catch (e) {
      /* file:// 等环境 replaceState 可能抛错；不改 location.hash 以免路由滚动跳顶 */
    }
  }

  /* ---- 高程请求：串行 + 间隔 ≥1s + 单次 ≤100 点 ---- */
  function fetchChunk(points) {
    var wait = Math.max(0, TERRAIN_CONST.MIN_REQUEST_INTERVAL_MS - (Date.now() - lastRequestStart));
    return new Promise(function (resolve) { setTimeout(resolve, wait); }).then(function () {
      lastRequestStart = Date.now();
      var locations = points.map(function (p) { return fmtCoord(p.lat) + ',' + fmtCoord(p.lon); }).join('|');
      var url = TERRAIN_CONST.ELEVATION_URL + '?locations=' + encodeURIComponent(locations);
      var controller = typeof AbortController === 'function' ? new AbortController() : null;
      var timer = controller ? setTimeout(function () { controller.abort(); }, TIMEOUT_MS) : null;
      var opts = controller ? { signal: controller.signal } : {};
      return fetch(url, opts).then(function (resp) {
        if (!resp.ok) throw new Error('elevation http ' + resp.status);
        return resp.json();
      }).then(function (data) {
        if (!data || (data.status && data.status !== 'OK') ||
            !Array.isArray(data.results) || data.results.length !== points.length) {
          throw new Error('elevation bad payload');
        }
        var elevations = data.results.map(function (r) { return r ? r.elevation : null; });
        var ok = elevations.every(function (v) { return typeof v === 'number' && isFinite(v); });
        if (!ok) throw new Error('elevation missing value');
        return elevations;
      }).then(function (elevations) {
        if (timer) clearTimeout(timer);
        return elevations;
      }, function (err) {
        if (timer) clearTimeout(timer);
        throw err;
      });
    });
  }

  function fetchElevations(points) {
    var run = requestChain.then(function () {
      var chunks = [];
      for (var i = 0; i < points.length; i += TERRAIN_CONST.MAX_POINTS_PER_REQUEST) {
        chunks.push(points.slice(i, i + TERRAIN_CONST.MAX_POINTS_PER_REQUEST));
      }
      var all = [];
      var chain = Promise.resolve();
      chunks.forEach(function (chunk) {
        chain = chain.then(function () {
          return fetchChunk(chunk).then(function (elevations) { all = all.concat(elevations); });
        });
      });
      return chain.then(function () { return all; });
    });
    requestChain = run.then(function () {}, function () {});
    return run;
  }

  /* ---- 渲染 ---- */
  function drawHeatmap(grid, stats) {
    var canvas = byId('terrain-heatmap');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var n = stats.gridN;
    var half = (n - 1) / 2;
    var cell = canvas.width / n;
    var range = stats.range || 1;
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        var t = (grid[r][c] - stats.min) / range;
        ctx.fillStyle = 'hsl(' + Math.round(240 - 240 * t) + ',70%,55%)';
        ctx.fillRect(c * cell, r * cell, Math.ceil(cell), Math.ceil(cell));
      }
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(half * cell + 2, half * cell + 2, cell - 4, cell - 4);
    ctx.strokeStyle = '#333333';
    ctx.lineWidth = 1;
    ctx.strokeRect(half * cell + 5, half * cell + 5, cell - 10, cell - 10);
    canvas.dataset.rendered = 'true';
    canvas.setAttribute('aria-label',
      '周边高程热力小图：最高 ' + fmt1(stats.max) + ' 米，最低 ' + fmt1(stats.min) + ' 米，中心格为标记点');
  }

  function drawProfile(grid, stats) {
    var canvas = byId('terrain-profile');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var n = stats.gridN;
    var half = (n - 1) / 2;
    var row = grid[half];
    var w = canvas.width, h = canvas.height, padX = 16, padY = 14;
    var lo = stats.min - (stats.range * 0.1 || 1);
    var hi = stats.max + (stats.range * 0.1 || 1);
    function xAt(i) { return padX + (w - padX * 2) * i / (n - 1); }
    function yAt(v) { return h - padY - (h - padY * 2) * (v - lo) / (hi - lo); }
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = '#999999';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, h - padY);
    ctx.lineTo(w - padX, h - padY);
    ctx.stroke();
    ctx.strokeStyle = '#b03a2e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    row.forEach(function (v, i) {
      if (i === 0) ctx.moveTo(xAt(i), yAt(v)); else ctx.lineTo(xAt(i), yAt(v));
    });
    ctx.stroke();
    ctx.fillStyle = '#b03a2e';
    row.forEach(function (v, i) {
      ctx.beginPath();
      ctx.arc(xAt(i), yAt(v), i === half ? 4 : 3, 0, Math.PI * 2);
      ctx.fill();
    });
    canvas.dataset.rendered = 'true';
    canvas.setAttribute('aria-label',
      '东西向高程剖面：西端 ' + fmt1(row[0]) + ' 米，标记点 ' + fmt1(row[half]) +
      ' 米，东端 ' + fmt1(row[n - 1]) + ' 米');
  }

  function clearCanvases() {
    ['terrain-heatmap', 'terrain-profile'].forEach(function (id) {
      var canvas = byId(id);
      if (!canvas) return;
      canvas.dataset.rendered = 'false';
      if (canvas.getContext) {
        var ctx = canvas.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    });
  }

  function renderAnalysis(stats) {
    var box = byId('terrain-analysis');
    if (box) {
      while (box.firstChild) box.removeChild(box.firstChild);
      var fs = stats.fourSymbols;
      var lines = [
        '标记点高程 ' + fmt1(stats.center) + ' 米；周边最高 ' + fmt1(stats.max) + ' 米（' +
          whereText(stats.maxPoint.dir, stats.maxPoint.distM) + '，靠山/玄武候选方位），最低 ' +
          fmt1(stats.min) + ' 米（' + whereText(stats.minPoint.dir, stats.minPoint.distM) +
          '，低地/水口与明堂方向候选），平均 ' + fmt1(stats.mean) + ' 米，高差 ' + fmt1(stats.range) + ' 米。',
        '标记点坡度约 ' + fmt1(stats.slopeDeg) + '°' +
          (stats.aspectAzimuth === null ? '，坡向近水平'
            : '，下坡坡向约 ' + fmt0(stats.aspectAzimuth) + '°（' + stats.aspectDir + '方）') +
          '（中心差分估算，采样间距约 ' + fmt0(stats.spacingM) + ' 米，只反映该尺度大势）。',
        stats.ridge
          ? '疑似山脊走向方位角约 ' + fmt0(stats.ridge.axisAzimuth) + '°（' + stats.ridge.axisDir +
            '轴线；' + stats.ridge.method + '），疑似，须人工复核。'
          : '本网格无明显脊线主轴，山脊走向疑似，须人工复核。',
        '四象（坐' + fs.sittingDir + '向' + fs.facingDir + '口径）：后玄武 ' + fs.xuanwu.sectorName +
          '方均值 ' + fmt1(fs.xuanwu.mean) + ' 米（' + fs.xuanwu.relative + '）；前朱雀 ' +
          fs.zhuque.sectorName + '方 ' + fmt1(fs.zhuque.mean) + ' 米（' + fs.zhuque.relative +
          '）；左青龙 ' + fs.qinglong.sectorName + '方 ' + fmt1(fs.qinglong.mean) + ' 米（' +
          fs.qinglong.relative + '）；右白虎 ' + fs.baihu.sectorName + '方 ' + fmt1(fs.baihu.mean) +
          ' 米（' + fs.baihu.relative + '）。',
      ];
      var ul = document.createElement('ul');
      ul.className = 'terrain-analysis-list';
      lines.forEach(function (line) {
        var li = document.createElement('li');
        li.textContent = line;
        ul.appendChild(li);
      });
      box.appendChild(ul);
    }
    var tbody = byId('terrain-sectors');
    if (tbody) {
      while (tbody.firstChild) tbody.removeChild(tbody.firstChild);
      var order = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
      order.forEach(function (code) {
        var s = null;
        stats.sectors.forEach(function (x) { if (x.code === code) s = x; });
        var tr = document.createElement('tr');
        [s.name + '方（' + s.code + '）', fmt1(s.mean) + ' 米',
         (s.diffVsCenter >= 0 ? '+' : '') + fmt1(s.diffVsCenter) + ' 米',
         s.diffVsCenter > 0.5 ? '高于标记点' : s.diffVsCenter < -0.5 ? '低于标记点' : '接近标记点',
         String(s.count)].forEach(function (text) {
          var td = document.createElement('td');
          td.textContent = text;
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
    }
  }

  function clearAnalysis() {
    ['terrain-analysis', 'terrain-sectors'].forEach(function (id) {
      var n = byId(id);
      if (n) while (n.firstChild) n.removeChild(n.firstChild);
    });
  }

  function applyBasis(stats) {
    var texts = basisTexts(stats, { radiusM: radiusM });
    Object.keys(texts).forEach(function (id) {
      var span = byId('terrain-basis-' + id);
      if (span) span.textContent = texts[id];
    });
  }

  function dispatch(name, detail) {
    if (typeof CustomEvent === 'function') {
      window.dispatchEvent(new CustomEvent(name, { detail: detail }));
    }
  }

  function applySample(lat, lon, grid) {
    var spacingM = radiusM / ((TERRAIN_CONST.GRID_N - 1) / 2);
    var stats = analyzeGrid(grid, spacingM, { sittingAzimuth: sittingAzimuth });
    lastSample = { lat: lat, lon: lon, grid: grid, radiusM: radiusM };
    setText('terrain-elevation', fmt1(stats.center) + ' 米（OpenTopoData SRTM 30m 地表模型值）');
    setText('terrain-stats',
      '半径 ' + fmt0(radiusM / 1000) + 'km 网格：周边最高 ' + fmt1(stats.max) + ' 米（' +
      whereText(stats.maxPoint.dir, stats.maxPoint.distM) + '），最低 ' + fmt1(stats.min) + ' 米（' +
      whereText(stats.minPoint.dir, stats.minPoint.distM) + '），高差 ' + fmt1(stats.range) +
      ' 米，平均 ' + fmt1(stats.mean) + ' 米，标记点' + stats.relative + ' ' +
      fmt1(Math.abs(stats.centerMinusMean)) + ' 米。');
    drawHeatmap(grid, stats);
    drawProfile(grid, stats);
    /* 先发事件让 app.js 按旧口径填一遍，再以完整实测依据覆写（同步派发，顺序确定） */
    dispatch('terrain-sample', { lat: lat, lon: lon, elevation: stats.center, grid: grid, stats: stats });
    renderAnalysis(stats);
    applyBasis(stats);
    return stats;
  }

  function setElevationUnavailable(lat, lon) {
    lastSample = null;
    setText('terrain-elevation', '高程接口暂不可用');
    setText('terrain-stats', '高程接口暂不可用，未显示高程数值；地图标记仍可用，接口恢复后重新标记或点「定位查看地形」采样。');
    clearCanvases();
    clearAnalysis();
    dispatch('terrain-sample-error', { lat: lat, lon: lon });
  }

  function drawExtent(lat, lon) {
    if (!map || typeof L === 'undefined' || typeof L.circle !== 'function') return;
    try {
      if (extentCircle && extentCircle.setLatLng && extentCircle.setRadius) {
        extentCircle.setLatLng([lat, lon]);
        extentCircle.setRadius(radiusM);
      } else {
        extentCircle = L.circle([lat, lon], {
          radius: radiusM, color: '#b03a2e', weight: 1, fillOpacity: 0.05,
        });
        extentCircle.addTo(map);
      }
    } catch (e) { extentCircle = null; }
  }

  function setPoint(lat, lon, opts) {
    if (!validCoords(lat, lon)) {
      setText('terrain-stats', '经纬度无效：纬度须在 -90~90、经度须在 -180~180，或点击地图标记。');
      return Promise.resolve(false);
    }
    var points = buildGridPoints(lat, lon, radiusM);
    var gridInRange = points.every(function (p) { return validCoords(p.lat, p.lon); });
    if (!gridInRange) {
      setText('terrain-stats', '该标记点采样网格超出经纬度范围（极地或跨 ±180° 经线），暂不支持在此采样，请换一处标记。');
      return Promise.resolve(false);
    }
    current = { lat: lat, lon: lon };
    hasPoint = true;
    var latInput = byId('terrain-lat');
    var lngInput = byId('terrain-lng');
    if (latInput) latInput.value = fmtCoord(lat);
    if (lngInput) lngInput.value = fmtCoord(lon);
    setText('terrain-coords', '纬度 ' + fmtCoord(lat) + '，经度 ' + fmtCoord(lon));
    setText('terrain-copy-status', '');
    if (marker && marker.setLatLng) marker.setLatLng([lat, lon]);
    drawExtent(lat, lon);
    if (opts && opts.pan && map && map.setView) map.setView([lat, lon]);
    syncHash();
    seq += 1;
    var mySeq = seq;
    setText('terrain-elevation', '采样中…');
    setText('terrain-stats', '正在采样半径 ' + fmt0(radiusM / 1000) + 'km 网格高程（81 点，一次批量请求）…');
    return fetchElevations(points).then(function (elevations) {
      if (mySeq !== seq) return false;
      var grid = [];
      for (var r = 0; r < TERRAIN_CONST.GRID_N; r++) {
        grid.push(elevations.slice(r * TERRAIN_CONST.GRID_N, (r + 1) * TERRAIN_CONST.GRID_N));
      }
      applySample(lat, lon, grid);
      return true;
    }).catch(function () {
      if (mySeq !== seq) return false;
      setElevationUnavailable(lat, lon);
      return false;
    });
  }

  function locateFromInputs() {
    var latInput = byId('terrain-lat');
    var lngInput = byId('terrain-lng');
    var lat = latInput ? parseCoordValue(latInput.value, -90, 90) : null;
    var lon = lngInput ? parseCoordValue(lngInput.value, -180, 180) : null;
    if (lat === null || lon === null) {
      setText('terrain-stats', '经纬度无效：纬度须在 -90~90、经度须在 -180~180 的纯数字，或点击地图标记。');
      if (latInput) latInput.focus();
      return Promise.resolve(false);
    }
    ensureMap();
    return setPoint(lat, lon, { pan: true });
  }

  function copyCoords() {
    var text = fmtCoord(current.lat) + ',' + fmtCoord(current.lon);
    function done(ok) {
      var note = hasPoint ? '' : '（默认中心，尚未标记地点）';
      setText('terrain-copy-status', ok
        ? '已复制坐标 ' + text + note
        : '复制失败，请手动复制坐标：' + text + note);
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { fallbackCopy(); });
    } else {
      fallbackCopy();
    }
    function fallbackCopy() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand && document.execCommand('copy');
        document.body.removeChild(ta);
        done(!!ok);
      } catch (e) {
        done(false);
      }
    }
  }

  /* ---- Leaflet 加载（沿用原有降级逻辑） ---- */
  function onTileError() {
    setText('terrain-map-status', '地图瓦片加载失败：底图可能不完整，标记与高程采样仍可用。');
  }

  function clearLeafletFallback(box) {
    if (!box) return;
    box.dataset.fallback = 'false';
    var msg = box.querySelector('.terrain-map-fallback');
    if (msg) msg.remove();
  }

  function fallbackNoLeaflet() {
    var box = byId('terrain-map');
    if (box) {
      box.dataset.ready = 'true';
      box.dataset.fallback = 'true';
      if (!box.querySelector('.terrain-map-fallback')) {
        var p = document.createElement('p');
        p.className = 'small terrain-map-fallback';
        p.textContent = '地图组件未加载（网络或 CDN 不可用）。填写经纬度定位与高程采样仍可用。';
        box.appendChild(p);
      }
    }
    setText('terrain-map-status', '地图组件加载失败：仍可填写经纬度，点「定位查看地形」采样高程。');
  }

  function initMap() {
    if (map) return;
    var box = byId('terrain-map');
    if (!box) return;
    if (leafletCssFailed || typeof L === 'undefined' || !L || typeof L.map !== 'function') {
      fallbackNoLeaflet();
      return;
    }
    try {
      map = L.map('terrain-map', { scrollWheelZoom: true });
      map.setView([current.lat, current.lon], DEFAULT_ZOOM);
      var tiles = L.tileLayer(TILE_URL, {
        maxZoom: 19,
        attribution: '© OpenStreetMap contributors',
      });
      tiles.addTo(map);
      if (tiles && typeof tiles.on === 'function') tiles.on('tileerror', onTileError);
      marker = L.circleMarker([current.lat, current.lon], {
        radius: 8, color: '#b03a2e', weight: 2, fillColor: '#b03a2e', fillOpacity: 0.6,
      });
      marker.addTo(map);
      if (hasPoint) drawExtent(current.lat, current.lon);
      map.on('click', function (e) {
        if (e && e.latlng) setPoint(e.latlng.lat, e.latlng.lng);
      });
    } catch (err) {
      map = null;
      marker = null;
      fallbackNoLeaflet();
      return;
    }
    clearLeafletFallback(box);
    box.dataset.ready = 'true';
    setText('terrain-map-status', '地图已加载：点击地图标记地点，或填写经纬度定位采样。');
    setTimeout(function () { if (map && map.invalidateSize) map.invalidateSize(); }, 50);
  }

  function loadLeaflet() {
    if (leafletState !== 'idle') return;
    leafletState = 'loading';
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = LEAFLET_CSS;
    link.onerror = function () {
      leafletCssFailed = true;
      if (map) setText('terrain-map-status', '地图样式加载失败：底图显示可能异常，标记与高程采样仍可用。');
      else if (leafletState === 'ready') fallbackNoLeaflet();
    };
    document.head.appendChild(link);
    var script = document.createElement('script');
    script.src = LEAFLET_JS;
    script.async = true;
    leafletTimer = setTimeout(function () {
      if (leafletState === 'loading') {
        leafletState = 'failed';
        fallbackNoLeaflet();
      }
    }, TIMEOUT_MS);
    script.onload = function () {
      if (leafletTimer) clearTimeout(leafletTimer);
      leafletState = 'ready';
      if (isTerrainActive()) initMap();
    };
    script.onerror = function () {
      if (leafletTimer) clearTimeout(leafletTimer);
      leafletState = 'failed';
      fallbackNoLeaflet();
    };
    document.head.appendChild(script);
  }

  function ensureMap() {
    if (map) {
      setTimeout(function () { if (map && map.invalidateSize) map.invalidateSize(); }, 50);
      return;
    }
    if (leafletState === 'ready') { initMap(); return; }
    if (leafletState === 'failed') { fallbackNoLeaflet(); return; }
    if (document.readyState === 'complete') loadLeaflet();
    else window.addEventListener('load', loadLeaflet, { once: true });
  }

  function applyHashCoords(parsed, pan) {
    radiusM = parsed.radiusM;
    sittingAzimuth = parsed.sittingAzimuth;
    var radiusSel = byId('terrain-radius');
    if (radiusSel) radiusSel.value = String(radiusM);
    var sittingSel = byId('terrain-sitting');
    if (sittingSel) sittingSel.value = String(sittingAzimuth);
    ensureMap();
    return setPoint(parsed.lat, parsed.lng, { pan: pan });
  }

  function init() {
    var latInput = byId('terrain-lat');
    var lngInput = byId('terrain-lng');
    if (latInput && !latInput.value) latInput.value = fmtCoord(TERRAIN_CONST.DEFAULT_LAT);
    if (lngInput && !lngInput.value) lngInput.value = fmtCoord(TERRAIN_CONST.DEFAULT_LON);
    setText('terrain-coords', '纬度 ' + fmtCoord(TERRAIN_CONST.DEFAULT_LAT) + '，经度 ' +
      fmtCoord(TERRAIN_CONST.DEFAULT_LON) + '（默认中心，点击地图可标记地点）');
    [latInput, lngInput].forEach(function (input) {
      if (!input) return;
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); locateFromInputs(); }
      });
    });
    var copyBtn = byId('btn-terrain-copy');
    if (copyBtn) copyBtn.addEventListener('click', copyCoords);
    var radiusSel = byId('terrain-radius');
    if (radiusSel) {
      radiusSel.value = String(radiusM);
      radiusSel.addEventListener('change', function () {
        var v = parseCoordValue(radiusSel.value, 0, 100000);
        if (v === null || TERRAIN_CONST.RADII_M.indexOf(v) < 0) return;
        radiusM = v;
        syncHash();
        if (hasPoint) setPoint(current.lat, current.lon);
      });
    }
    var sittingSel = byId('terrain-sitting');
    if (sittingSel) {
      sittingSel.value = String(sittingAzimuth);
      sittingSel.addEventListener('change', function () {
        var v = parseCoordValue(sittingSel.value, 0, 359.999);
        if (v === null || v % 45 !== 0) return;
        sittingAzimuth = v;
        syncHash();
        if (lastSample) {
          /* 坐向只影响四象/依据口径，用已采样网格重算，不再请求接口 */
          var spacingM = lastSample.radiusM / ((TERRAIN_CONST.GRID_N - 1) / 2);
          var stats = analyzeGrid(lastSample.grid, spacingM, { sittingAzimuth: sittingAzimuth });
          renderAnalysis(stats);
          applyBasis(stats);
        }
      });
    }
    window.addEventListener('hashchange', function () {
      if (!isTerrainActive()) return;
      ensureMap();
      var parsed = parseHashCoords(location.hash);
      if (parsed.status === 'invalid') {
        setText('terrain-stats', parsed.reason + '；请点击地图标记或填写经纬度。');
      } else if (parsed.status === 'ok') {
        var same = hasPoint && Math.abs(parsed.lat - current.lat) < 1e-9 &&
          Math.abs(parsed.lng - current.lon) < 1e-9 &&
          parsed.radiusM === radiusM && parsed.sittingAzimuth === sittingAzimuth;
        if (!same) applyHashCoords(parsed, true);
      }
    });
    window.addEventListener('resize', function () { if (map && map.invalidateSize) map.invalidateSize(); });
    if (isTerrainActive()) {
      ensureMap();
      var parsed = parseHashCoords(location.hash);
      if (parsed.status === 'invalid') {
        setText('terrain-stats', parsed.reason + '；请点击地图标记或填写经纬度。');
      } else if (parsed.status === 'ok') {
        applyHashCoords(parsed, true);
      }
    }
  }

  window.TerrainMap = {
    setPoint: setPoint,
    locateFromInputs: locateFromInputs,
    copyCoords: copyCoords,
    ensureMap: ensureMap,
    pure: TerrainPure,
    getState: function () {
      return {
        lat: current.lat, lon: current.lon, hasPoint: hasPoint,
        radiusM: radiusM, sittingAzimuth: sittingAzimuth,
        leafletState: leafletState, mapReady: !!map,
      };
    },
    DEFAULT_CENTER: { lat: TERRAIN_CONST.DEFAULT_LAT, lon: TERRAIN_CONST.DEFAULT_LON },
  };

  init();
})();
