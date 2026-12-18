/* ============================================================================
 * 风水排盘 · 形势峦头地图标记与地形分析（js/map.js）— 个人使用
 * ----------------------------------------------------------------------------
 * 底图三层可切换（奥维式）：卫星影像 Esri World Imagery（默认，可叠加
 * Esri World_Hillshade 半透明山体阴影，并默认叠加 Esri
 * World_Boundaries_and_Places 地名注记层、中文开关可关；地形/街道层自带
 * 文字不叠注记）/ 地形 OpenTopoMap（等高线山影）/ 街道 OpenStreetMap；
 * 瓦片在线免费加载，无法内置全国离线图（界面已注明）。
 * 地图上方地点搜索：地名多源降级，主源 Photon
 * https://photon.komoot.io/api/（GeoJSON），失败（网络/超时/HTTP 错误/
 * 响应格式异常，或按村名重试口径仍无可用结果）自动切备源 Nominatim；
 * 两源都失败才明示搜索失败，界面标注本次实际搜索源（防抖 700ms、
 * 串行、请求间隔 ≥1.1s、15s 超时，切换时仍串行不并发；县+村连写
 * 查不准时提取村名重试一次并优先展示重试结果，Photon 重试带当前地图
 * 中心 lat/lon 偏置、Nominatim 重试带 viewbox 偏置；同一次搜索只用
 * 一个源的结果，不混源）；坐标「纬度,经度」（兼容中文逗号/空格）严格
 * 校验后直接定位采样，不走搜索接口。结果列表点选定位放大并触发既有
 * 采样；无结果/失败明示不编造、不残留旧结果；同名村多，提醒看清市县。
 * Leaflet CDN 动态注入，失败降级为经纬度定位采样。高程多源降级链（均免 key）：主源 OpenTopoData
 * https://api.opentopodata.org/v1/srtm30m（SRTM 30m 级地表模型值），
 * 失败自动切备源 Open-Elevation
 * https://api.open-elevation.com/api/v1/lookup ；界面写明本次实际数据源。
 * 以标记点为中心 13×13=169 点网格批量采样（半径 1/3/5km 可选，间距=半径/6）：
 * 主源单次 ≤100 点分片 100+69，备源保守分片（≤30 点/片）串行取；全程串行
 * 队列、请求间隔 ≥1s、每源 15s 超时、失败最多重试 1 次（间隔 ≥1s，
 * 429 限速不重试同源、直接切备源）。同一网格只用一个源的数据，不混源。
 * 两源都失败明示「高程接口暂不可用」+ 可操作提示（换网络/稍后重试/
 * 把坐标发给 Muse 云端复算），清空旧分析，不编造数值。
 * 采样后地图直接标注：标记点/靠山最高峰/水口最低处/疑似山脊虚线（带
 * 方位角）/明堂扇形/青龙白虎玄武方位标/八方高程差标签/半径圈，中文
 * 图例常驻；标注几何为纯函数 annotationGeometry 等，失败清空全部标注。
 * 快捷定位：祖坟标记点与 3 个候选穴位（须现场复核、不保证吉凶）。
 * 9 子项每项注入三段：通俗解释、判断标准、本次采样实测解读
 * （explainTexts 纯函数生成，只给地形依据，不下吉凶保证）。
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
  GRID_N: 13,
  RADII_M: [1000, 3000, 5000],
  DEFAULT_RADIUS_M: 3000,
  METERS_PER_DEG_LAT: 111320,
  ELEVATION_URL: 'https://api.opentopodata.org/v1/srtm30m',
  OPEN_ELEVATION_URL: 'https://api.open-elevation.com/api/v1/lookup',
  MAX_POINTS_PER_REQUEST: 100,
  MIN_REQUEST_INTERVAL_MS: 1000,
  REQUEST_TIMEOUT_MS: 15000,
  MAX_RETRIES: 1,
  RETRY_DELAY_MS: 1000,
};

/* 高程数据源降级链（顺序即优先级）。maxPointsPerRequest：主源官网单次
 * ≤100 点；备源未公布明确批量上限，保守按 ≤30 点分片（同时控制 URL
 * 长度），片间串行且间隔 ≥1s。label 为界面上写明的数据源名称。 */
var ELEVATION_SOURCES = [
  {
    id: 'opentopodata', name: 'OpenTopoData',
    label: 'OpenTopoData SRTM 30m 地表模型值',
    url: TERRAIN_CONST.ELEVATION_URL, maxPointsPerRequest: 100,
  },
  {
    id: 'open-elevation', name: 'Open-Elevation',
    label: 'Open-Elevation 地表模型值',
    url: TERRAIN_CONST.OPEN_ELEVATION_URL, maxPointsPerRequest: 30,
  },
];

var BASIS_IDS = ['ridge', 'lailong', 'mouth', 'shashui', 'mingtang', 'anshan', 'sha', 'caiyun', 'jiexue'];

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

/* 13×13 网格点（行优先，北→南），与 code/terrain 网格采样同一经纬换算口径；
 * 间距 = 半径/6，网格外延 ±半径。 */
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

/* ================= 高程多源降级链（纯逻辑，fetch/时钟/睡眠可注入供 Node 测试） ================= */

function chunkPoints(points, size) {
  var chunks = [];
  for (var i = 0; i < points.length; i += size) chunks.push(points.slice(i, i + size));
  return chunks;
}

function buildElevationUrl(source, points) {
  var locations = points.map(function (p) {
    return Number(p.lat).toFixed(6) + ',' + Number(p.lon).toFixed(6);
  }).join('|');
  return source.url + '?locations=' + encodeURIComponent(locations);
}

/* 解析单源响应为高程数组（与入参同序）。两源响应同为 {results:[{elevation}]}
 * 形状，主源多带 status 字段。任一点缺失/非有限数一律抛错，不填数。 */
function parseElevationResults(source, data, expectedCount) {
  if (!data || typeof data !== 'object' ||
      (data.status && data.status !== 'OK') ||
      !Array.isArray(data.results) || data.results.length !== expectedCount) {
    throw new Error(source.name + ' 返回异常（结果数与请求点数不匹配）');
  }
  var elevations = data.results.map(function (r) { return r ? r.elevation : null; });
  var ok = elevations.every(function (v) { return typeof v === 'number' && isFinite(v); });
  if (!ok) throw new Error(source.name + ' 某点无高程数据，不编造高程');
  return elevations;
}

/* 创建高程取数器：按 ELEVATION_SOURCES 顺序逐源尝试，整批点只用一个源
 * （某源中途失败则整批改用下一源重取，不混源）。每片请求：间隔 ≥
 * minIntervalMs（按请求开始时刻计）、timeoutMs 超时、失败最多重试
 * maxRetries 次且重试间隔 ≥ retryDelayMs；HTTP 429 不重试同源（尊重
 * 限速），直接切下一源。全部源失败抛错，error.attempts 记录各源失败
 * 原因。deps 可注入 fetchFn/sleep/now/sources 等供测试。 */
function createElevationFetcher(deps) {
  deps = deps || {};
  var fetchFn = deps.fetchFn || function (url, opts) { return fetch(url, opts); };
  var sleep = deps.sleep || function (ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  };
  var now = deps.now || function () { return Date.now(); };
  var sources = deps.sources || ELEVATION_SOURCES;
  var timeoutMs = deps.timeoutMs == null ? TERRAIN_CONST.REQUEST_TIMEOUT_MS : deps.timeoutMs;
  var minIntervalMs = deps.minIntervalMs == null ? TERRAIN_CONST.MIN_REQUEST_INTERVAL_MS : deps.minIntervalMs;
  var retryDelayMs = deps.retryDelayMs == null ? TERRAIN_CONST.RETRY_DELAY_MS : deps.retryDelayMs;
  var maxRetries = deps.maxRetries == null ? TERRAIN_CONST.MAX_RETRIES : deps.maxRetries;
  var lastRequestStart = 0;

  function pace() {
    var wait = Math.max(0, minIntervalMs - (now() - lastRequestStart));
    return wait > 0 ? sleep(wait) : Promise.resolve();
  }

  function fetchChunkOnce(source, points) {
    return pace().then(function () {
      lastRequestStart = now();
      var url = buildElevationUrl(source, points);
      var controller = typeof AbortController === 'function' ? new AbortController() : null;
      var timer = null;
      var timeoutPromise = new Promise(function (resolve, reject) {
        timer = setTimeout(function () {
          if (controller) { try { controller.abort(); } catch (e) { /* 忽略 */ } }
          var err = new Error(source.name + ' 请求超时（' + timeoutMs + 'ms）');
          err.code = 'timeout';
          reject(err);
        }, timeoutMs);
      });
      var fetchPromise = Promise.resolve()
        .then(function () { return fetchFn(url, controller ? { signal: controller.signal } : {}); })
        .then(function (resp) {
          if (!resp || !resp.ok) {
            var err = new Error(source.name + ' HTTP ' + (resp ? resp.status : '无响应'));
            err.status = resp ? resp.status : null;
            throw err;
          }
          return resp.json();
        })
        .then(function (data) { return parseElevationResults(source, data, points.length); });
      return Promise.race([fetchPromise, timeoutPromise]).then(function (elevations) {
        clearTimeout(timer);
        return elevations;
      }, function (err) {
        clearTimeout(timer);
        throw err;
      });
    });
  }

  function fetchChunk(source, points, retriesLeft) {
    return fetchChunkOnce(source, points).catch(function (err) {
      if (retriesLeft <= 0 || (err && err.status === 429)) throw err;
      return sleep(retryDelayMs).then(function () {
        return fetchChunk(source, points, retriesLeft - 1);
      });
    });
  }

  function fetchFromSource(source, points) {
    var chunks = chunkPoints(points, source.maxPointsPerRequest);
    var all = [];
    var chain = Promise.resolve();
    chunks.forEach(function (chunk) {
      chain = chain.then(function () {
        return fetchChunk(source, chunk, maxRetries).then(function (elevations) {
          all = all.concat(elevations);
        });
      });
    });
    return chain.then(function () { return all; });
  }

  return function fetchElevations(points) {
    var attempts = [];
    var chain = Promise.reject(new Error('尚未尝试任何数据源'));
    sources.forEach(function (source) {
      chain = chain.catch(function () {
        return fetchFromSource(source, points).then(function (elevations) {
          return { elevations: elevations, source: source };
        }, function (err) {
          attempts.push({ source: source.id, name: source.name, message: String(err && err.message || err) });
          throw err;
        });
      });
    });
    return chain.catch(function () {
      var err = new Error('高程接口暂不可用：' + attempts.map(function (a) {
        return a.name + ' 失败（' + a.message + '）';
      }).join('；'));
      err.attempts = attempts;
      throw err;
    });
  };
}

/* ================= 9 子项通俗解读（纯函数） ================= */

/* 每项：plain 通俗解释（这是什么、看什么），standard 判断标准（什么样
 * 算好、什么样算差）。大白话，不堆术语；财运只讲地形依据，煞气只报
 * 地形/方位依据，龙脉只标疑似。 */
var TERRAIN_EXPLAIN = {
  ridge: {
    plain: '龙脉就是山势一路延伸的方向，像一条大山脊从远处走过来。这一项看标记点周边的高地主要朝哪个方向排。',
    standard: '判断标准：高地排成一条清楚的走向、来路明确，算形势清楚；高地散乱、看不出走向，就要打个问号。',
  },
  lailong: {
    plain: '看高地从哪边来、低地往哪边去，像看一条河的上游和下游，判断山势的来路和去向。',
    standard: '判断标准：来方有高地靠着、去方慢慢低下去，算来去分明；四面一样高或一样低，来去就不清楚。',
  },
  mouth: {
    plain: '水口是水流出去的口子，一般在周边最低的地方。看它在哪个方位、收得紧不紧，关系到聚不聚气。',
    standard: '判断标准：最低处方位明确、像有个出口收着，算水口清楚；四面都低没个出口，或最低处太开阔敞着，就不理想。',
  },
  shashui: {
    plain: '砂是周边的山丘高地，水是低处的水流。这一项看标记点四周的高低分布，左右两边有没有高地护着。',
    standard: '判断标准：左右两边有高地环抱、前面低而开阔，算环抱有情；一边高一边塌，或四面被高地堵死，都不理想。',
  },
  mingtang: {
    plain: '明堂是房子或坟前面的空地，看开不开阔、能不能聚气。',
    standard: '判断标准：前面低而开阔、不被高地挡住，算明堂好；前面高地逼近、堵得严严实实，算逼仄。',
  },
  anshan: {
    plain: '案山朝山是前面正对着的山，像桌子或靠背，离得远一些的叫朝山。看正前方有没有这样一座山对着。',
    standard: '判断标准：正前方有高起、对得正、不太远也不压人，算有案山；正前方一片低平没着落，或高地太近压过来，都不理想。',
  },
  sha: {
    plain: '煞气指周边不好的形煞，比如尖角、陡坡正对着。这一项只报地形和方位依据，高程采样判定不了煞气。',
    standard: '判断标准：周边高差平缓、没有陡坡尖角正对，算平稳；高差悬殊、坡面正冲标记点，就要实地仔细看。',
  },
  caiyun: {
    plain: '这一项只讲地形依据：看标记点在周边地形里处在什么位置，不保证财运。',
    standard: '判断标准：地形上背靠高地、前面开阔，只说明地形条件齐整；财运不能只看高程，更不能保证。',
  },
  jiexue: {
    plain: '结穴是龙脉停下来、能落穴的位置，像山势走到这里收住停稳。看标记点相对周边的高低和坡度平不平。',
    standard: '判断标准：标记点坡度平缓、相对周边位置收得住，算有停稳的样子；坡太陡，或在最低的洼地里，就不像能落穴。',
  },
};

var EXPLAIN_PLACEHOLDER = '采样后自动解读（在地图上标记地点后，这里会结合本次实测高程生成一句解读）。';
var EXPLAIN_UNAVAILABLE = '高程接口暂不可用，本次没有实测数据，无法解读；接口恢复后重新标记采样。';

function diffPhrase(diff) {
  if (diff > 0.5) return '比标记点高 ' + fmt1(diff) + ' 米';
  if (diff < -0.5) return '比标记点低 ' + fmt1(Math.abs(diff)) + ' 米';
  return '和标记点差不多高（差 ' + fmt1(Math.abs(diff)) + ' 米）';
}

/* 采样后每项一句实测解读（纯函数）：全部数字来自本次采样 stats，
 * 只给地形依据，不下吉凶保证；龙脉只标疑似须人工复核。 */
function explainTexts(stats, meta) {
  var fs = stats.fourSymbols;
  var radiusKm = meta && meta.radiusM ? fmt0(meta.radiusM / 1000) : '?';
  var maxWhere = whereText(stats.maxPoint.dir, stats.maxPoint.distM);
  var minWhere = whereText(stats.minPoint.dir, stats.minPoint.distM);
  var facingSector = null;
  stats.sectors.forEach(function (s) { if (s.code === fs.zhuque.sectorCode) facingSector = s; });
  var facingMax = facingSector && facingSector.maxPoint ? facingSector.maxPoint : null;

  var ridge = stats.ridge
    ? '本次采样：周边高地主要沿方位角约 ' + fmt0(stats.ridge.axisAzimuth) + '°（' +
      stats.ridge.axisDir + '轴线）排布，最高处在' + maxWhere + '、高程 ' + fmt1(stats.max) +
      ' 米；这只是疑似走向，须人工复核。'
    : '本次采样：周边高地没有排成一条清楚的走向（最高 ' + fmt1(stats.max) + ' 米，在' + maxWhere +
      '），龙脉走向看不出来，疑似，须人工复核。';

  var mingtangDiff = fs.zhuque.diffVsCenter;
  var mingtang = mingtangDiff < -0.5
    ? '本次采样：前面（' + fs.facingDir + '方）平均比标记点低 ' + fmt1(Math.abs(mingtangDiff)) +
      ' 米，前面低而开阔，明堂有展开的余地；是否真开阔还要看实地遮挡。'
    : mingtangDiff > 0.5
      ? '本次采样：前面（' + fs.facingDir + '方）平均比标记点高 ' + fmt1(mingtangDiff) +
        ' 米，前面被高地挡着，明堂偏逼仄；是否真逼仄还要看实地遮挡。'
      : '本次采样：前面（' + fs.facingDir + '方）平均和标记点差不多高（差 ' +
        fmt1(Math.abs(mingtangDiff)) + ' 米），明堂开阔程度一般；是否开阔还要看实地遮挡。';

  var anshan = facingMax && facingMax.elevation > stats.center + 0.5
    ? '本次采样：正前方（' + fs.facingDir + '方）' + radiusKm + ' 公里内最高处高程 ' +
      fmt1(facingMax.elevation) + ' 米（' + whereText(facingMax.dir, facingMax.distM) + '，' +
      diffPhrase(facingMax.elevation - stats.center) + '），有高起对着，可作案山候选；对得正不正须人工复核。'
    : '本次采样：正前方（' + fs.facingDir + '方）' + radiusKm + ' 公里内最高处' +
      (facingMax ? '高程 ' + fmt1(facingMax.elevation) + ' 米，' + diffPhrase(facingMax.elevation - stats.center) : '无采样点') +
      '，没看出明显的案山高起；须人工复核。';

  var slopeWord = stats.slopeDeg < 3 ? '很平缓' : stats.slopeDeg < 10 ? '比较平缓' : '偏陡';
  var aspectText = stats.aspectAzimuth === null
    ? '坡向近水平' : '下坡朝' + stats.aspectDir + '方（约 ' + fmt0(stats.aspectAzimuth) + '°）';
  var leftRight = Math.abs(fs.qinglong.diffVsCenter - fs.baihu.diffVsCenter) <= 0.5
    ? '左右两边高低差不多'
    : fs.qinglong.diffVsCenter > fs.baihu.diffVsCenter ? '左边比右边高' : '右边比左边高';

  return {
    ridge: ridge,
    lailong: '本次采样：最高处在' + maxWhere + '（高程 ' + fmt1(stats.max) + ' 米，' +
      diffPhrase(stats.max - stats.center) + '），可作来方候选；最低处在' + minWhere +
      '（高程 ' + fmt1(stats.min) + ' 米），可作去方候选；来去是否成立须人工复核。',
    mouth: '本次采样：周边最低处在' + minWhere + '，高程 ' + fmt1(stats.min) + ' 米，' +
      diffPhrase(stats.min - stats.center) + '，可作水口方向候选；有没有水、水往哪流，高程采样看不出，须人工复核。',
    shashui: '本次采样：左青龙（' + fs.qinglong.sectorName + '方）平均' +
      diffPhrase(fs.qinglong.diffVsCenter) + '，右白虎（' + fs.baihu.sectorName + '方）平均' +
      diffPhrase(fs.baihu.diffVsCenter) + '，' + leftRight + '；环抱是否成立须人工复核。',
    mingtang: mingtang,
    anshan: anshan,
    sha: '本次采样：周边高差 ' + fmt1(stats.range) + ' 米，标记点坡度约 ' + fmt1(stats.slopeDeg) +
      '°、' + aspectText + '；这只是地形依据，高程采样判定不了煞气，须实地复核。',
    caiyun: '本次采样（只讲地形依据）：标记点高程 ' + fmt1(stats.center) + ' 米，' + stats.relative +
      ' ' + fmt1(Math.abs(stats.centerMinusMean)) + ' 米，背后（' + fs.sittingDir + '方）平均' +
      diffPhrase(fs.xuanwu.diffVsCenter) + '、前面（' + fs.facingDir + '方）平均' +
      diffPhrase(fs.zhuque.diffVsCenter) + '；这不保证财运，须人工复核。',
    jiexue: '本次采样：标记点' + stats.relative + ' ' + fmt1(Math.abs(stats.centerMinusMean)) +
      ' 米（周边平均 ' + fmt1(stats.mean) + ' 米），坡度约 ' + fmt1(stats.slopeDeg) + '°、' +
      slopeWord + '；30 米级采样看不了小区级结穴，能不能落穴须人工复核。',
  };
}


/* ================= 底图图层 / 快捷点 / 标注几何（纯函数） ================= */

/* 底图三层（瓦片在线免费加载，无法内置全国离线图）。attribution 为各源
 * 署名，Leaflet 图层控件与界面均保留；maxZoom 按各源公开上限保守取值。 */
var BASE_LAYERS = [
  {
    id: 'satellite', name: '卫星影像',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community',
    maxZoom: 19,
  },
  {
    id: 'terrain', name: '地形等高线',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: 'Map data: © OpenStreetMap contributors, SRTM | Map style: © OpenTopoMap (CC-BY-SA)',
    maxZoom: 17, subdomains: 'abc',
  },
  {
    id: 'street', name: '街道地图',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '© OpenStreetMap contributors',
    maxZoom: 19,
  },
];
var DEFAULT_BASE_LAYER_ID = 'satellite';

/* 卫星层可叠加的半透明山体阴影（奥维式地形起伏感）。 */
var HILLSHADE_LAYER = {
  id: 'hillshade', name: '山体阴影',
  url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Elevation/World_Hillshade/MapServer/tile/{z}/{y}/{x}',
  attribution: 'Hillshade © Esri — Source: Esri, USGS, NOAA',
  maxZoom: 16, opacity: 0.45,
};

/* 卫星层默认叠加的地名注记层（地名/边界文字，解决卫星影像无字找不到
 * 地方）；中文开关「地名注记」可关。地形/街道层自带文字，不叠注记：
 * 切走卫星层时注记层移除，切回按开关状态恢复（labelsVisible 纯函数）。 */
var LABELS_LAYER = {
  id: 'place-labels', name: '地名注记',
  url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
  attribution: 'Labels © Esri — Source: Esri, HERE, Garmin, © OpenStreetMap contributors, and the GIS User Community',
  maxZoom: 19,
};

function labelsVisible(baseLayerId, labelsOn) {
  return !!labelsOn && baseLayerId === 'satellite';
}

function baseLayerById(id) {
  for (var i = 0; i < BASE_LAYERS.length; i++) if (BASE_LAYERS[i].id === id) return BASE_LAYERS[i];
  return null;
}

/* 快捷定位点：祖坟标记点 + 候选穴位。候选穴位须现场复核、不保证吉凶，
 * 界面与图例均已注明；坐标为用户给定值，严格校验口径与手动输入一致。 */
var QUICK_POINTS = [
  { id: 'ancestral', name: '祖坟标记点', kind: 'ancestral', lat: 40.174388, lon: 114.107010 },
  { id: 'candidate-1', name: '候选穴位 1', kind: 'candidate', lat: 40.182488, lon: 114.103480 },
  { id: 'candidate-2', name: '候选穴位 2', kind: 'candidate', lat: 40.185188, lon: 114.103480 },
  { id: 'candidate-3', name: '候选穴位 3', kind: 'candidate', lat: 40.182488, lon: 114.110540 },
];

function quickPointById(id) {
  for (var i = 0; i < QUICK_POINTS.length; i++) if (QUICK_POINTS[i].id === id) return QUICK_POINTS[i];
  return null;
}

/* 中文图例：每个地图标记的含义（界面常驻展示，采样失败也不残留旧值）。 */
var LEGEND_ITEMS = [
  { key: 'center', text: '红点：标记点（采样中心）' },
  { key: 'peak', text: '▲ 靠山最高峰：采样范围内最高点（靠山/玄武候选方位）' },
  { key: 'mouth', text: '▼ 水口最低处：采样范围内最低点（低地/水口方向候选，须人工复核）' },
  { key: 'ridge', text: '虚线：疑似山脊走向（带方位角，只标疑似，须人工复核）' },
  { key: 'mingtang', text: '扇形：明堂（坐向正前方，向方）' },
  { key: 'symbols', text: '青龙 / 白虎 / 玄武：按当前坐向的方位标（左青龙、右白虎、后玄武）' },
  { key: 'sectors', text: '八方标签：各方位平均高程与标记点的高差（+ 高于标记点，− 低于标记点）' },
  { key: 'circle', text: '红圈：分析半径范围（1 / 3 / 5 km）' },
  { key: 'quick', text: '祖坟标记点与候选穴位 1–3：快捷定位点，候选穴位须现场复核、不保证吉凶' },
  { key: 'labels', text: '地名注记：卫星影像上叠加的地名/边界文字（可关）；地形/街道层自带文字，不叠加' },
];

/* 米制偏移 → 经纬度（与 buildGridPoints 同一换算口径）。 */
function offsetLatLon(lat, lon, eastM, northM) {
  var cosLat = Math.cos(lat * Math.PI / 180);
  return {
    lat: lat + northM / TERRAIN_CONST.METERS_PER_DEG_LAT,
    lon: lon + eastM / (TERRAIN_CONST.METERS_PER_DEG_LAT * cosLat),
  };
}

/* 自标记点沿方位角（正北 0° 顺时针）走 distM 米的点。 */
function pointAtAzimuth(lat, lon, azimuth, distM) {
  var rad = azimuth * Math.PI / 180;
  return offsetLatLon(lat, lon, Math.sin(rad) * distM, Math.cos(rad) * distM);
}

/* 明堂扇形点列：[标记点, 弧线点…]，朝向 facingAzimuth ± halfAngleDeg，
 * 半径 radiusM。steps 为弧线分段数（点数 = steps + 2）。 */
function sectorFanPoints(lat, lon, facingAzimuth, radiusM, halfAngleDeg, steps) {
  var half = halfAngleDeg == null ? 45 : halfAngleDeg;
  var n = steps == null ? 12 : steps;
  var pts = [{ lat: lat, lon: lon }];
  for (var i = 0; i <= n; i++) {
    pts.push(pointAtAzimuth(lat, lon, facingAzimuth - half + (2 * half * i) / n, radiusM));
  }
  return pts;
}

/* 疑似脊线端点：过高地质量心、沿轴线方位角 ±halfLengthM。无脊线主轴
 * （stats.ridge 为 null）返回 null，不画任意方向的线。 */
function ridgeLineEndpoints(lat, lon, ridge, halfLengthM) {
  if (!ridge) return null;
  var rad = ridge.axisAzimuth * Math.PI / 180;
  var dx = Math.sin(rad) * halfLengthM;
  var dy = Math.cos(rad) * halfLengthM;
  return [
    offsetLatLon(lat, lon, ridge.centroidEastM - dx, ridge.centroidNorthM - dy),
    offsetLatLon(lat, lon, ridge.centroidEastM + dx, ridge.centroidNorthM + dy),
  ];
}

/* 采样后地图标注几何（纯函数）：输入标记点 + 半径 + analyzeGrid 结果，
 * 输出各标注的经纬度与中文标签文本。浏览器层只负责把它们画到 Leaflet，
 * 动态文本经 textContent 插入。龙脉只标疑似，财运不在图上标注。 */
function annotationGeometry(lat, lon, radiusM, stats) {
  var fs = stats.fourSymbols;
  function atPoint(p, label) {
    var ll = offsetLatLon(lat, lon, p.eastM, p.northM);
    return { lat: ll.lat, lon: ll.lon, elevation: p.elevation, label: label };
  }
  var ridgePts = ridgeLineEndpoints(lat, lon, stats.ridge, radiusM * 0.85);
  var symbolDefs = [
    { key: 'qinglong', text: '青龙', info: fs.qinglong },
    { key: 'baihu', text: '白虎', info: fs.baihu },
    { key: 'xuanwu', text: '玄武（靠山）', info: fs.xuanwu },
  ];
  return {
    center: { lat: lat, lon: lon, label: '标记点 ' + fmt1(stats.center) + ' 米' },
    peak: atPoint(stats.maxPoint, '▲ 靠山最高峰 ' + fmt1(stats.max) + ' 米'),
    mouth: atPoint(stats.minPoint, '▼ 水口最低处 ' + fmt1(stats.min) + ' 米（候选）'),
    ridge: ridgePts ? {
      points: ridgePts, axisAzimuth: stats.ridge.axisAzimuth,
      label: '疑似山脊 ' + fmt0(stats.ridge.axisAzimuth) + '°（' + stats.ridge.axisDir +
        '轴线，须人工复核）',
      labelPoint: offsetLatLon(lat, lon, stats.ridge.centroidEastM, stats.ridge.centroidNorthM),
    } : null,
    mingtangFan: {
      points: sectorFanPoints(lat, lon, fs.facingAzimuth, radiusM * 0.65, 45, 12),
      facingAzimuth: fs.facingAzimuth,
      label: '明堂（向' + fs.facingDir + '方）',
      labelPoint: pointAtAzimuth(lat, lon, fs.facingAzimuth, radiusM * 0.45),
    },
    symbols: symbolDefs.map(function (d) {
      var ll = pointAtAzimuth(lat, lon, d.info.azimuth, radiusM * 0.62);
      return {
        key: d.key, lat: ll.lat, lon: ll.lon, azimuth: d.info.azimuth,
        label: d.text + '（' + d.info.sectorName + '方）',
      };
    }),
    sectorLabels: stats.sectors.map(function (sec) {
      var ll = pointAtAzimuth(lat, lon, sec.azimuth, radiusM * 0.95);
      return {
        code: sec.code, name: sec.name, lat: ll.lat, lon: ll.lon,
        diffVsCenter: sec.diffVsCenter,
        label: sec.name + '方 ' + (sec.diffVsCenter >= 0 ? '+' : '−') +
          fmt1(Math.abs(sec.diffVsCenter)) + ' 米',
      };
    }),
    radiusM: radiusM,
  };
}

/* ================= 地点搜索（纯函数 + 可注入取数器） =================
 * 地名多源降级（均免 key 公共接口）：主源 Photon、备源 Nominatim。
 * 遵守公共接口礼貌口径：防抖、串行、请求间隔 ≥1.1s、结果 ≤5，源
 * 切换时仍走同一串行队列与间隔，不并发打接口。坐标输入不走接口。
 * 所有结果文本在界面层一律 textContent 插入，不拼 innerHTML。 */

var PLACE_SEARCH = {
  PHOTON_URL: 'https://photon.komoot.io/api/',
  NOMINATIM_URL: 'https://nominatim.openstreetmap.org/search',
  LIMIT: 5,
  DEBOUNCE_MS: 700,
  MIN_INTERVAL_MS: 1100,
  TIMEOUT_MS: 15000,
  MAX_RESULTS: 5,
};

/* 地点搜索降级链（顺序即优先级，与高程链同口径：同一次搜索只用一个
 * 源的结果，不混源；主源整轮失败/无可用结果才切备源整轮重搜）。 */
var SEARCH_SOURCES = [
  { id: 'photon', name: 'Photon', url: PLACE_SEARCH.PHOTON_URL },
  { id: 'nominatim', name: 'Nominatim', url: PLACE_SEARCH.NOMINATIM_URL },
];

/* 解析搜索框输入：
 * {kind:'empty'} | {kind:'coords',lat,lon}
 * | {kind:'invalid-coords',reason} | {kind:'place',query}
 * 坐标兼容英文逗号/中文逗号/空格分隔；两段均为数字（或一段数字、另一段
 * 数字开头但格式坏）按坐标意图严格校验，非法明示、不当作地名去搜。
 * 地名含空格/逗号（如「阳原县 东井集镇」）不受影响。 */
function parseSearchInput(raw) {
  if (typeof raw !== 'string') return { kind: 'empty' };
  var s = raw.trim();
  if (!s) return { kind: 'empty' };
  var parts = s.split(/[,，\s]+/).filter(function (p) { return p.length > 0; });
  function numericish(p) { return /^[+-]?[\d.]/.test(p); }
  var coordIntent = parts.length === 2 &&
    ((STRICT_NUMBER_RE.test(parts[0]) && STRICT_NUMBER_RE.test(parts[1])) ||
     (STRICT_NUMBER_RE.test(parts[0]) && numericish(parts[1])) ||
     (numericish(parts[0]) && STRICT_NUMBER_RE.test(parts[1])) ||
     (numericish(parts[0]) && numericish(parts[1])));
  if (!coordIntent && parts.length > 2 && /[,，]/.test(s) &&
      STRICT_NUMBER_RE.test(parts[0]) && numericish(parts[1])) {
    coordIntent = true; /* 「40.17,114.10,多余」按坐标格式错误明示 */
  }
  if (coordIntent) {
    var lat = parts.length === 2 ? parseCoordValue(parts[0], -90, 90) : null;
    var lon = parts.length === 2 ? parseCoordValue(parts[1], -180, 180) : null;
    if (lat !== null && lon !== null) return { kind: 'coords', lat: lat, lon: lon };
    var bothStrict = parts.length === 2 &&
      STRICT_NUMBER_RE.test(parts[0]) && STRICT_NUMBER_RE.test(parts[1]);
    return {
      kind: 'invalid-coords',
      reason: bothStrict
        ? '坐标超出范围：纬度须在 -90~90、经度须在 -180~180，请检查后重试（未发送搜索）。'
        : '坐标格式不正确：请按「纬度,经度」输入纯数字，如 40.174388,114.107010（未发送搜索）。',
    };
  }
  return { kind: 'place', query: s };
}

/* 县+村连写时提取村名（或末段地名）供重试：
 * 「阳原县东井集镇西庄村」→「西庄村」、「河北省张家口市阳原县」→「阳原县」、
 * 「阳原县 西庄村」→「西庄村」。逐段剥掉省/市/县/区/镇/乡/街道等行政
 * 前缀；无可剥前缀（如只输「西庄村」）返回 null，不做无意义重试。 */
function extractRetryKeyword(query) {
  if (typeof query !== 'string') return null;
  var segments = query.trim().split(/[\s,，、]+/).filter(function (p) { return p.length > 0; });
  if (!segments.length) return null;
  var normalized = segments.join('');
  var working = segments[segments.length - 1];
  var multiSuffixes = ['自治县', '自治州', '街道', '地区'];
  var singleSuffixes = '省市县区镇乡旗盟';
  for (var guard = 0; guard < 8; guard++) {
    var stripped = null;
    for (var i = 1; i < working.length; i++) {
      var suffixLen = 0;
      for (var m = 0; m < multiSuffixes.length; m++) {
        if (working.slice(i, i + multiSuffixes[m].length) === multiSuffixes[m]) {
          suffixLen = multiSuffixes[m].length;
          break;
        }
      }
      if (!suffixLen && singleSuffixes.indexOf(working[i]) >= 0) suffixLen = 1;
      if (!suffixLen) continue;
      var remainder = working.slice(i + suffixLen);
      if (remainder.length >= 2) stripped = remainder;
      break; /* 只看最早的行政后缀：余下太短说明已是末段地名 */
    }
    if (!stripped) break;
    working = stripped;
  }
  if (working.length < 2 || working === normalized) return null;
  return working;
}

/* 当前地图范围 → Nominatim viewbox 参数值「left,top,right,bottom」
 * （西,北,东,南）。入参 {west,south,east,north}（或 left/bottom/right/top）。
 * 非法/跨 ±180° 经线返回 null（不带偏置，不给错范围）。 */
function buildViewbox(bounds) {
  if (!bounds || typeof bounds !== 'object') return null;
  var west = typeof bounds.west === 'number' ? bounds.west : bounds.left;
  var east = typeof bounds.east === 'number' ? bounds.east : bounds.right;
  var north = typeof bounds.north === 'number' ? bounds.north : bounds.top;
  var south = typeof bounds.south === 'number' ? bounds.south : bounds.bottom;
  var vals = [west, east, north, south];
  for (var i = 0; i < vals.length; i++) {
    if (typeof vals[i] !== 'number' || !isFinite(vals[i])) return null;
  }
  west = Math.max(-180, Math.min(180, west));
  east = Math.max(-180, Math.min(180, east));
  north = Math.max(-90, Math.min(90, north));
  south = Math.max(-90, Math.min(90, south));
  if (!(west < east) || !(south < north)) return null;
  return [west, north, east, south].map(function (v) { return v.toFixed(6); }).join(',');
}

function buildNominatimUrl(query, viewbox) {
  var url = PLACE_SEARCH.NOMINATIM_URL + '?format=jsonv2&limit=' + PLACE_SEARCH.LIMIT +
    '&accept-language=zh-CN&q=' + encodeURIComponent(query);
  if (typeof viewbox === 'string' && viewbox) url += '&viewbox=' + viewbox + '&bounded=0';
  return url;
}

/* 当前地图范围中心 → Photon lat/lon 偏置。入参可为 bounds 对象
 * {west,south,east,north} 或 buildViewbox 的字符串「西,北,东,南」。
 * 非法/倒置返回 null（不带偏置，不给错中心）。 */
function boundsCenter(bounds) {
  var west, east, north, south;
  if (typeof bounds === 'string') {
    var parts = bounds.split(',');
    if (parts.length !== 4) return null;
    west = parseCoordValue(parts[0], -180, 180);
    north = parseCoordValue(parts[1], -90, 90);
    east = parseCoordValue(parts[2], -180, 180);
    south = parseCoordValue(parts[3], -90, 90);
    if (west === null || east === null || north === null || south === null) return null;
  } else if (bounds && typeof bounds === 'object') {
    west = typeof bounds.west === 'number' ? bounds.west : bounds.left;
    east = typeof bounds.east === 'number' ? bounds.east : bounds.right;
    north = typeof bounds.north === 'number' ? bounds.north : bounds.top;
    south = typeof bounds.south === 'number' ? bounds.south : bounds.bottom;
    var vals = [west, east, north, south];
    for (var i = 0; i < vals.length; i++) {
      if (typeof vals[i] !== 'number' || !isFinite(vals[i])) return null;
    }
    west = Math.max(-180, Math.min(180, west));
    east = Math.max(-180, Math.min(180, east));
    north = Math.max(-90, Math.min(90, north));
    south = Math.max(-90, Math.min(90, south));
  } else {
    return null;
  }
  if (!(west < east) || !(south < north)) return null;
  return { lat: (north + south) / 2, lon: (west + east) / 2 };
}

/* Photon 搜索 URL：q + limit，村名重试时带 lat/lon 地图中心偏置
 * （Photon 官方参数 lat/lon，仅偏置排序不作硬过滤）。偏置非法则不带。 */
function buildPhotonUrl(query, bias) {
  var url = PLACE_SEARCH.PHOTON_URL + '?q=' + encodeURIComponent(query) +
    '&limit=' + PLACE_SEARCH.LIMIT;
  if (bias && validCoords(bias.lat, bias.lon)) {
    url += '&lat=' + bias.lat.toFixed(6) + '&lon=' + bias.lon.toFixed(6);
  }
  return url;
}

/* Nominatim jsonv2 结果规范化：只保留有合法经纬度与非空 display_name
 * 的条目（坐标字符串严格校验），文本原样保留供 textContent 展示。
 * 两源规范化为同一形状 {displayName,lat,lon,type,className,source,
 * sourceName}，村名重试判定/合并去重/点选 zoom 共用一套口径。 */
function normalizeSearchResults(data) {
  if (!Array.isArray(data)) return [];
  var out = [];
  data.forEach(function (item) {
    if (!item || typeof item !== 'object') return;
    var name = typeof item.display_name === 'string' ? item.display_name.trim() : '';
    if (!name) return;
    var lat = parseCoordValue(String(item.lat), -90, 90);
    var lon = parseCoordValue(String(item.lon), -180, 180);
    if (lat === null || lon === null) return;
    out.push({
      displayName: name.slice(0, 300),
      lat: lat,
      lon: lon,
      type: typeof item.addresstype === 'string' ? item.addresstype
        : (typeof item.type === 'string' ? item.type : ''),
      className: typeof item['class'] === 'string' ? item['class'] : '',
      source: 'nominatim',
      sourceName: 'Nominatim',
    });
  });
  return out.slice(0, PLACE_SEARCH.MAX_RESULTS);
}

/* Photon GeoJSON 结果规范化：features[].geometry.coordinates 为
 * [lng,lat]（经度在前，勿写反），properties 含 name/city/state/
 * country 等。displayName 按 name→locality/district→city→county→
 * state→country 拼接去重（与 Nominatim display_name 同为「小地名,
 * …, 市县」形状，村名重试的本县判定与同名村提醒共用）。只保留坐标
 * 为有限数字且在范围内、至少有一段地名文本的条目。 */
function normalizePhotonResults(data) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.features)) return [];
  var out = [];
  data.features.forEach(function (feature) {
    if (!feature || typeof feature !== 'object') return;
    var geom = feature.geometry;
    var coords = geom && typeof geom === 'object' ? geom.coordinates : null;
    if (!Array.isArray(coords) || coords.length < 2) return;
    var lon = coords[0];
    var lat = coords[1];
    if (!validCoords(lat, lon)) return;
    var props = feature.properties && typeof feature.properties === 'object'
      ? feature.properties : {};
    var parts = [];
    ['name', 'locality', 'district', 'city', 'county', 'state', 'country'].forEach(function (key) {
      var v = typeof props[key] === 'string' ? props[key].trim() : '';
      if (v && parts.indexOf(v) < 0) parts.push(v);
    });
    if (!parts.length) return;
    out.push({
      displayName: parts.join(', ').slice(0, 300),
      lat: lat,
      lon: lon,
      type: typeof props.type === 'string' ? props.type
        : (typeof props.osm_value === 'string' ? props.osm_value : ''),
      className: typeof props.osm_key === 'string' ? props.osm_key : '',
      source: 'photon',
      sourceName: 'Photon',
    });
  });
  return out.slice(0, PLACE_SEARCH.MAX_RESULTS);
}

/* 单源响应解析：格式异常（Photon 非 GeoJSON features 数组 /
 * Nominatim 非数组）抛错触发切源；格式正常但条目全不可用返回空数组，
 * 由搜索器按村名重试口径处理后再决定是否切源。 */
function parsePhotonResults(data) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.features)) {
    throw new Error('Photon 返回异常（非 GeoJSON features）');
  }
  return normalizePhotonResults(data);
}

function parseNominatimResults(data) {
  if (!Array.isArray(data)) throw new Error('Nominatim 返回异常');
  return normalizeSearchResults(data);
}

/* 实际搜索源标注文案（纯函数，界面状态行用）：
 * 主源成功「搜索源：Photon」；切备源写明原因（不可用/无可用结果）。 */
function searchSourceLabel(res) {
  if (!res || !res.source) return '';
  if (!res.fallbackUsed) return '搜索源：' + res.source.name;
  var reason = res.fallbackReason === 'no-results'
    ? '主源 Photon 未找到可用结果'
    : '主源 Photon 不可用';
  return reason + '，已切换 ' + res.source.name + '（搜索源：' + res.source.name + '）';
}

/* 合并首查与重试结果：重试结果优先展示，按坐标去重，上限 MAX_RESULTS。 */
function mergeSearchResults(primary, retryResults) {
  var seen = {};
  var out = [];
  (retryResults || []).concat(primary || []).forEach(function (r) {
    if (!r || out.length >= PLACE_SEARCH.MAX_RESULTS) return;
    var key = r.lat.toFixed(5) + ',' + r.lon.toFixed(5);
    if (seen[key]) return;
    seen[key] = true;
    out.push(r);
  });
  return out;
}

/* 是否需要村名重试：可提取村名，且首查无结果、或结果里没有含村名的、
 * 或含村名但不含县名核心（如同名村在别的县）——即「查不准」。
 * 首查已命中本县本村则不重试，省一次请求也不被 viewbox 偏置带偏。 */
function shouldRetrySearch(query, results) {
  var keyword = extractRetryKeyword(query);
  if (!keyword) return false;
  if (!results || !results.length) return true;
  var hasKeyword = results.some(function (r) { return r.displayName.indexOf(keyword) >= 0; });
  if (!hasKeyword) return true;
  var normalized = String(query).split(/[\s,，、]+/).join('');
  if (normalized.slice(normalized.length - keyword.length) !== keyword) return false;
  var prefix = normalized.slice(0, normalized.length - keyword.length);
  var m = prefix.match(/([^\s省市县区镇乡]{2,}?)(?:自治县|县|区|市)$/);
  if (!m) return false;
  var countyCore = m[1];
  return !results.some(function (r) { return r.displayName.indexOf(countyCore) >= 0; });
}

/* 点选结果的合适放大级别（按两源规范化后的 type：Nominatim
 * addresstype/type、Photon properties.type/osm_value）。 */
function zoomForSearchResult(result) {
  var t = result && typeof result.type === 'string' ? result.type : '';
  var table = {
    country: 5, state: 7, region: 7, province: 7, city: 11, county: 11,
    district: 11, borough: 12, town: 12, township: 12, suburb: 13,
    village: 13, locality: 13, hamlet: 14, neighbourhood: 14, quarter: 14,
    road: 15, building: 16, house: 16,
  };
  return Object.prototype.hasOwnProperty.call(table, t) ? table[t] : 13;
}

/* 创建地点搜索器：串行队列（后发搜索等前一完成）、请求开始间隔
 * ≥ minIntervalMs、timeoutMs 超时（AbortController + 竞速兜底），
 * 多源切换共用同一队列与间隔，不并发打接口。
 * search(query, boundsOrViewbox) →
 *   {query, results, retried, retryKeyword, source, fallbackUsed,
 *    fallbackReason, attempts}
 * 单源内口径（两源一致）：首查不带偏置；查不准（无结果/结果不含
 * 村名/同名村在别的县）时以村名重试一次并合并（重试优先、坐标
 * 去重），Photon 重试带地图中心 lat/lon 偏置、Nominatim 重试带
 * viewbox 偏置。
 * 降级口径：主源 Photon 整轮失败（网络/超时/HTTP 错误/响应格式
 * 异常，含重试请求失败）或整轮无可用结果（首查为空且村名重试后
 * 仍为空，或无可提取村名时首查为空）→ 切备源 Nominatim 整轮重搜，
 * 不混源、不残留主源部分结果。主源已有可用结果但查不准、重试为空
 * 时保留主源合并结果，不切源。备源成功返回其结果（可为空数组，
 * 界面明示未找到并标注已切换）；备源也失败抛错，error.attempts
 * 记录两源失败/无结果原因，由界面明示搜索失败，不编造结果。
 * deps 可注入 fetchFn/sleep/now/sources 等供 Node 测试。 */
function createPlaceSearcher(deps) {
  deps = deps || {};
  var fetchFn = deps.fetchFn || function (url, opts) { return fetch(url, opts); };
  var sleep = deps.sleep || function (ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  };
  var now = deps.now || function () { return Date.now(); };
  var sources = deps.sources || SEARCH_SOURCES;
  var timeoutMs = deps.timeoutMs == null ? PLACE_SEARCH.TIMEOUT_MS : deps.timeoutMs;
  var minIntervalMs = deps.minIntervalMs == null ? PLACE_SEARCH.MIN_INTERVAL_MS : deps.minIntervalMs;
  var lastRequestStart = 0;
  var chain = Promise.resolve();

  function fetchJsonOnce(source, url) {
    var wait = Math.max(0, minIntervalMs - (now() - lastRequestStart));
    var paced = wait > 0 ? sleep(wait) : Promise.resolve();
    return paced.then(function () {
      lastRequestStart = now();
      var controller = typeof AbortController === 'function' ? new AbortController() : null;
      var timer = null;
      var timeoutPromise = new Promise(function (resolve, reject) {
        timer = setTimeout(function () {
          if (controller) { try { controller.abort(); } catch (e) { /* 忽略 */ } }
          var err = new Error(source.name + ' 请求超时（' + Math.round(timeoutMs / 1000) + ' 秒）');
          err.code = 'timeout';
          reject(err);
        }, timeoutMs);
      });
      var fetchPromise = Promise.resolve()
        .then(function () { return fetchFn(url, controller ? { signal: controller.signal } : {}); })
        .then(function (resp) {
          if (!resp || !resp.ok) {
            var err = new Error(source.name + ' 请求失败（HTTP ' + (resp ? resp.status : '无响应') + '）');
            err.status = resp ? resp.status : null;
            throw err;
          }
          return resp.json();
        });
      return Promise.race([fetchPromise, timeoutPromise]).then(function (data) {
        clearTimeout(timer);
        return data;
      }, function (err) {
        clearTimeout(timer);
        /* 网络层错误（fetch reject）补上源名，界面才能写明哪源不可用 */
        if (err && !err.status && err.code !== 'timeout' &&
            String(err.message || '').indexOf(source.name) !== 0) {
          var wrapped = new Error(source.name + ' 请求失败（' + String(err.message || err) + '）');
          wrapped.cause = err;
          throw wrapped;
        }
        throw err;
      });
    });
  }

  function sourceUrl(source, query, bias, viewbox) {
    return source.id === 'photon'
      ? buildPhotonUrl(query, bias)
      : buildNominatimUrl(query, viewbox);
  }

  function parseSourceResults(source, data) {
    return source.id === 'photon' ? parsePhotonResults(data) : parseNominatimResults(data);
  }

  /* 单源整轮搜索：首查 + 必要时村名偏置重试。失败抛错（切源信号），
   * 成功返回 {results, retried, retryKeyword}，results 可为空。 */
  function searchFromSource(source, query, bias, viewbox) {
    return fetchJsonOnce(source, sourceUrl(source, query, null, null)).then(function (data) {
      var results = parseSourceResults(source, data);
      var keyword = extractRetryKeyword(query);
      if (!shouldRetrySearch(query, results)) {
        return { results: results, retried: false, retryKeyword: keyword };
      }
      return fetchJsonOnce(source, sourceUrl(source, keyword, bias, viewbox))
        .then(function (retryData) {
          return {
            results: mergeSearchResults(results, parseSourceResults(source, retryData)),
            retried: true,
            retryKeyword: keyword,
          };
        });
    });
  }

  function doSearch(query, boundsOrViewbox) {
    var viewbox = typeof boundsOrViewbox === 'string'
      ? (boundsCenter(boundsOrViewbox) ? boundsOrViewbox : null)
      : buildViewbox(boundsOrViewbox);
    var bias = boundsCenter(boundsOrViewbox);
    var attempts = [];
    var chain2 = Promise.reject(new Error('尚未尝试任何搜索源'));
    sources.forEach(function (source, idx) {
      chain2 = chain2.catch(function () {
        return searchFromSource(source, query, bias, viewbox).then(function (r) {
          var isLast = idx === sources.length - 1;
          if (!r.results.length && !isLast) {
            /* 无可用结果且还有备源：记录后抛切源信号，不把空结果当成功 */
            attempts.push({
              source: source.id, name: source.name, outcome: 'no-results',
              message: source.name + ' 未找到可用结果',
            });
            var err = new Error(source.name + ' 未找到可用结果');
            err.code = 'no-results';
            throw err;
          }
          return {
            query: query,
            results: r.results,
            retried: r.retried,
            retryKeyword: r.retryKeyword,
            source: source,
            fallbackUsed: idx > 0,
            fallbackReason: idx > 0
              ? (attempts[0] && attempts[0].outcome === 'no-results' ? 'no-results' : 'error')
              : null,
            attempts: attempts,
          };
        }, function (err) {
          if (!(err && err.code === 'no-results')) {
            attempts.push({
              source: source.id, name: source.name, outcome: 'error',
              message: String(err && err.message || err),
            });
          }
          throw err;
        });
      });
    });
    return chain2.catch(function () {
      var err = new Error(attempts.map(function (a) { return a.message; }).join('；'));
      err.attempts = attempts;
      throw err;
    });
  }

  return function searchPlace(query, boundsOrViewbox) {
    var run = chain.then(function () { return doSearch(query, boundsOrViewbox); });
    chain = run.then(function () {}, function () {});
    return run;
  };
}

var TerrainPure = {
  CONST: TERRAIN_CONST, SECTORS8: SECTORS8,
  validCoords: validCoords, parseCoordValue: parseCoordValue,
  parseHashCoords: parseHashCoords, buildHash: buildHash,
  azimuthDeg: azimuthDeg, sectorOfAzimuth: sectorOfAzimuth, dirName: dirName,
  buildGridPoints: buildGridPoints, analyzeGrid: analyzeGrid, basisTexts: basisTexts,
  ELEVATION_SOURCES: ELEVATION_SOURCES, BASIS_IDS: BASIS_IDS,
  chunkPoints: chunkPoints, buildElevationUrl: buildElevationUrl,
  parseElevationResults: parseElevationResults, createElevationFetcher: createElevationFetcher,
  BASE_LAYERS: BASE_LAYERS, DEFAULT_BASE_LAYER_ID: DEFAULT_BASE_LAYER_ID,
  HILLSHADE_LAYER: HILLSHADE_LAYER, LABELS_LAYER: LABELS_LAYER,
  labelsVisible: labelsVisible, baseLayerById: baseLayerById,
  PLACE_SEARCH: PLACE_SEARCH, SEARCH_SOURCES: SEARCH_SOURCES,
  parseSearchInput: parseSearchInput,
  extractRetryKeyword: extractRetryKeyword, buildViewbox: buildViewbox,
  boundsCenter: boundsCenter,
  buildPhotonUrl: buildPhotonUrl, buildNominatimUrl: buildNominatimUrl,
  normalizeSearchResults: normalizeSearchResults,
  normalizePhotonResults: normalizePhotonResults,
  parsePhotonResults: parsePhotonResults, parseNominatimResults: parseNominatimResults,
  searchSourceLabel: searchSourceLabel,
  mergeSearchResults: mergeSearchResults, shouldRetrySearch: shouldRetrySearch,
  zoomForSearchResult: zoomForSearchResult, createPlaceSearcher: createPlaceSearcher,
  QUICK_POINTS: QUICK_POINTS, quickPointById: quickPointById, LEGEND_ITEMS: LEGEND_ITEMS,
  offsetLatLon: offsetLatLon, pointAtAzimuth: pointAtAzimuth,
  sectorFanPoints: sectorFanPoints, ridgeLineEndpoints: ridgeLineEndpoints,
  annotationGeometry: annotationGeometry,
  TERRAIN_EXPLAIN: TERRAIN_EXPLAIN, EXPLAIN_PLACEHOLDER: EXPLAIN_PLACEHOLDER,
  EXPLAIN_UNAVAILABLE: EXPLAIN_UNAVAILABLE, explainTexts: explainTexts,
};
if (typeof module !== 'undefined' && module.exports) module.exports = TerrainPure;

/* ================= 浏览器层 ================= */

if (typeof document !== 'undefined' && typeof window !== 'undefined') (function () {
  var DEFAULT_ZOOM = 12;
  var LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
  var LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
  var TIMEOUT_MS = 15000;

  var map = null;
  var marker = null;
  var extentCircle = null;
  var baseTileLayers = {}; /* id -> Leaflet tileLayer（三层底图） */
  var hillshadeTileLayer = null;
  var labelsTileLayer = null;
  var currentBaseLayerId = DEFAULT_BASE_LAYER_ID;
  var hillshadeOn = false;
  var labelsOn = true; /* 地名注记默认开（仅卫星层叠加） */
  var annotationGroup = null; /* 采样标注层（失败整组清空） */
  var quickGroup = null; /* 祖坟/候选穴位参考点层（常驻） */
  var annotationCount = 0;
  var leafletState = 'idle'; /* idle | loading | ready | failed */
  var leafletTimer = null;
  var leafletCssFailed = false;
  var current = { lat: TERRAIN_CONST.DEFAULT_LAT, lon: TERRAIN_CONST.DEFAULT_LON };
  var hasPoint = false; /* 是否已明确标记（点击/输入/链接），默认中心不算 */
  var radiusM = TERRAIN_CONST.DEFAULT_RADIUS_M;
  var sittingAzimuth = 0;
  var lastSample = null; /* {lat, lon, grid, radiusM, source} 供坐向切换免重采样重算 */
  var lastStats = null; /* 最近一次 analyzeGrid 结果，供坐向切换重画标注 */
  var lastExplain = null; /* 最近一次实测解读文本，子项 DOM 后建时补填 */
  var seq = 0;
  var requestChain = Promise.resolve();
  /* 多源降级链取数器（单例：请求间隔状态跨采样保持，防打爆公共接口） */
  var elevationFetcher = createElevationFetcher({});
  /* 地点搜索器（单例：串行 + 间隔状态跨搜索/切源保持，不并发打接口） */
  var placeSearcher = createPlaceSearcher({});
  var searchDebounceTimer = null;
  var searchSeq = 0;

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

  /* ---- 高程请求：串行队列 + 多源降级链（主源失败自动切备源） ---- */
  function fetchElevations(points) {
    var run = requestChain.then(function () { return elevationFetcher(points); });
    requestChain = run.then(function () {}, function () {});
    return run; /* {elevations, source}；两源都失败则 reject（error.attempts） */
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

  /* 9 子项三段解读注入：子项 DOM 由 app.js 数据层渲染（本文件先加载），
   * 故幂等注入 + MutationObserver 兜底后建。每项在「依据」段前插入
   * 通俗解释 / 判断标准 / 本次解读三段，动态文本一律 textContent。 */
  function ensureExplanations() {
    BASIS_IDS.forEach(function (id) {
      if (byId('terrain-explain-' + id)) return;
      var basisSpan = byId('terrain-basis-' + id);
      if (!basisSpan || !basisSpan.parentNode || !basisSpan.parentNode.parentNode) return;
      var basisP = basisSpan.parentNode;
      var section = basisP.parentNode;
      var info = TERRAIN_EXPLAIN[id];
      if (!info || typeof section.insertBefore !== 'function') return;
      var plainP = document.createElement('p');
      plainP.className = 'small terrain-explain-plain';
      plainP.textContent = '通俗解释：' + info.plain;
      var standardP = document.createElement('p');
      standardP.className = 'small terrain-explain-standard';
      standardP.textContent = info.standard;
      var explainP = document.createElement('p');
      explainP.className = 'terrain-explain';
      explainP.textContent = '本次解读：';
      var explainSpan = document.createElement('span');
      explainSpan.id = 'terrain-explain-' + id;
      explainSpan.textContent = lastExplain && lastExplain[id] ? lastExplain[id] : EXPLAIN_PLACEHOLDER;
      explainP.appendChild(explainSpan);
      section.insertBefore(plainP, basisP);
      section.insertBefore(standardP, basisP);
      section.insertBefore(explainP, basisP);
    });
  }

  function applyExplain(stats) {
    lastExplain = explainTexts(stats, { radiusM: radiusM });
    ensureExplanations();
    BASIS_IDS.forEach(function (id) {
      var span = byId('terrain-explain-' + id);
      if (span) span.textContent = lastExplain[id];
    });
  }

  function clearExplain(text) {
    lastExplain = null;
    ensureExplanations();
    BASIS_IDS.forEach(function (id) {
      var span = byId('terrain-explain-' + id);
      if (span) span.textContent = text;
    });
  }

  function dispatch(name, detail) {
    if (typeof CustomEvent === 'function') {
      window.dispatchEvent(new CustomEvent(name, { detail: detail }));
    }
  }

  function applySample(lat, lon, grid, source) {
    var spacingM = radiusM / ((TERRAIN_CONST.GRID_N - 1) / 2);
    var stats = analyzeGrid(grid, spacingM, { sittingAzimuth: sittingAzimuth });
    lastSample = { lat: lat, lon: lon, grid: grid, radiusM: radiusM, source: source };
    lastStats = stats;
    var sourceNote = source && source.id !== ELEVATION_SOURCES[0].id
      ? '，主源 ' + ELEVATION_SOURCES[0].name + ' 不可用已自动切换' : '';
    setText('terrain-elevation', fmt1(stats.center) + ' 米（数据源：' +
      (source ? source.label : ELEVATION_SOURCES[0].label) + sourceNote + '）');
    setText('terrain-stats',
      '数据源 ' + (source ? source.name : ELEVATION_SOURCES[0].name) + sourceNote +
      '；半径 ' + fmt0(radiusM / 1000) + 'km 网格：周边最高 ' + fmt1(stats.max) + ' 米（' +
      whereText(stats.maxPoint.dir, stats.maxPoint.distM) + '），最低 ' + fmt1(stats.min) + ' 米（' +
      whereText(stats.minPoint.dir, stats.minPoint.distM) + '），高差 ' + fmt1(stats.range) +
      ' 米，平均 ' + fmt1(stats.mean) + ' 米，标记点' + stats.relative + ' ' +
      fmt1(Math.abs(stats.centerMinusMean)) + ' 米。');
    drawHeatmap(grid, stats);
    drawProfile(grid, stats);
    /* 先发事件让 app.js 按旧口径填一遍，再以完整实测依据覆写（同步派发，顺序确定） */
    dispatch('terrain-sample', {
      lat: lat, lon: lon, elevation: stats.center, grid: grid, stats: stats,
      source: source ? source.id : null, sourceName: source ? source.name : null,
    });
    renderAnalysis(stats);
    applyBasis(stats);
    applyExplain(stats);
    renderAnnotations(lat, lon, stats);
    return stats;
  }

  function setElevationUnavailable(lat, lon) {
    lastSample = null;
    lastStats = null;
    clearAnnotations(); /* 采样失败清空全部标注，不残留旧值 */
    setText('terrain-elevation', '高程接口暂不可用');
    setText('terrain-stats',
      '高程接口暂不可用（OpenTopoData 与 Open-Elevation 两源均失败），未显示高程数值，' +
      '旧分析已清空、不编造数值。可以：换个网络后重试；稍后重新标记或点「定位查看地形」再采样；' +
      '或把坐标（纬度 ' + fmtCoord(lat) + '，经度 ' + fmtCoord(lon) + '）发给 Muse 云端复算。地图标记仍可用。');
    clearCanvases();
    clearAnalysis();
    /* 9 子项依据与解读同步清屏，不残留旧分析值（app.js 事件监听再覆写同口径文案） */
    BASIS_IDS.forEach(function (id) {
      var span = byId('terrain-basis-' + id);
      if (span) span.textContent = '高程接口暂不可用，暂无实测依据；接口恢复后重新落点采样。';
    });
    clearExplain(EXPLAIN_UNAVAILABLE);
    dispatch('terrain-sample-error', { lat: lat, lon: lon });
  }


  /* ---- 地图标注（奥维式）：几何来自纯函数 annotationGeometry，
   * 标签元素以 textContent 建文本后作为 HTMLElement 交给 L.divIcon，
   * 不拼 innerHTML。采样失败整组清空，不残留旧值。 ---- */
  function labelMarker(lat, lon, text, cls) {
    var span = document.createElement('span');
    span.className = 'terrain-anno-text ' + (cls || '');
    span.textContent = text;
    return L.marker([lat, lon], {
      icon: L.divIcon({ className: 'terrain-anno-label', html: span, iconSize: null }),
      interactive: false, keyboard: false,
    });
  }

  function clearAnnotations() {
    annotationCount = 0;
    if (annotationGroup && typeof annotationGroup.clearLayers === 'function') {
      try { annotationGroup.clearLayers(); } catch (e) { /* 忽略 */ }
    }
  }

  function renderAnnotations(lat, lon, stats) {
    clearAnnotations();
    if (!map || typeof L === 'undefined' || typeof L.layerGroup !== 'function') return;
    try {
      if (!annotationGroup) {
        annotationGroup = L.layerGroup();
        annotationGroup.addTo(map);
      }
      var g = annotationGeometry(lat, lon, radiusM, stats);
      var layers = [];
      function add(layer) { if (layer) layers.push(layer); }
      /* 明堂扇形（坐向正前方） */
      if (typeof L.polygon === 'function') {
        add(L.polygon(g.mingtangFan.points.map(function (pt) { return [pt.lat, pt.lon]; }), {
          color: '#1e7a46', weight: 1, fillColor: '#1e7a46', fillOpacity: 0.14,
        }));
      }
      add(labelMarker(g.mingtangFan.labelPoint.lat, g.mingtangFan.labelPoint.lon,
        g.mingtangFan.label, 'anno-mingtang'));
      /* 疑似山脊虚线 + 方位角标签（只标疑似，须人工复核） */
      if (g.ridge && typeof L.polyline === 'function') {
        add(L.polyline(g.ridge.points.map(function (pt) { return [pt.lat, pt.lon]; }), {
          color: '#7d3c98', weight: 3, dashArray: '8 6', opacity: 0.9,
        }));
        add(labelMarker(g.ridge.labelPoint.lat, g.ridge.labelPoint.lon, g.ridge.label, 'anno-ridge'));
      }
      /* 靠山最高峰 / 水口最低处 */
      if (typeof L.circleMarker === 'function') {
        add(L.circleMarker([g.peak.lat, g.peak.lon], {
          radius: 7, color: '#7d3c98', weight: 2, fillColor: '#af7ac5', fillOpacity: 0.85,
        }));
        add(L.circleMarker([g.mouth.lat, g.mouth.lon], {
          radius: 7, color: '#1a5276', weight: 2, fillColor: '#5dade2', fillOpacity: 0.85,
        }));
      }
      add(labelMarker(g.peak.lat, g.peak.lon, g.peak.label, 'anno-peak'));
      add(labelMarker(g.mouth.lat, g.mouth.lon, g.mouth.label, 'anno-mouth'));
      /* 青龙 / 白虎 / 玄武方位标 */
      g.symbols.forEach(function (sym) {
        add(labelMarker(sym.lat, sym.lon, sym.label, 'anno-symbol anno-' + sym.key));
      });
      /* 八方高程差标签 */
      g.sectorLabels.forEach(function (sec) {
        add(labelMarker(sec.lat, sec.lon, sec.label, 'anno-sector'));
      });
      layers.forEach(function (layer) { annotationGroup.addLayer(layer); });
      annotationCount = layers.length;
    } catch (e) {
      clearAnnotations();
    }
  }

  /* 祖坟标记点 + 候选穴位参考点（常驻图上，候选须现场复核） */
  function renderQuickPoints() {
    if (!map || typeof L === 'undefined' || typeof L.layerGroup !== 'function' || quickGroup) return;
    try {
      quickGroup = L.layerGroup();
      quickGroup.addTo(map);
      QUICK_POINTS.forEach(function (q) {
        if (typeof L.circleMarker === 'function') {
          quickGroup.addLayer(L.circleMarker([q.lat, q.lon], {
            radius: q.kind === 'ancestral' ? 7 : 6,
            color: q.kind === 'ancestral' ? '#b03a2e' : '#b7950b', weight: 2,
            fillColor: q.kind === 'ancestral' ? '#e74c3c' : '#f9e79f', fillOpacity: 0.9,
          }));
        }
        quickGroup.addLayer(labelMarker(q.lat, q.lon,
          q.name + (q.kind === 'candidate' ? '（须现场复核）' : ''), 'anno-quick anno-quick-' + q.kind));
      });
    } catch (e) { quickGroup = null; }
  }

  /* ---- 底图三层切换 + 山体阴影叠加（卫星层） ---- */
  function syncLayerButtons() {
    if (typeof document.querySelectorAll !== 'function') return;
    document.querySelectorAll('[data-base-layer]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.getAttribute('data-base-layer') === currentBaseLayerId));
    });
    var hs = byId('btn-terrain-hillshade');
    if (hs) hs.setAttribute('aria-pressed', String(hillshadeOn));
    var lb = byId('btn-terrain-labels');
    if (lb) lb.setAttribute('aria-pressed', String(labelsOn));
  }

  function applyHillshade() {
    if (!map || !hillshadeTileLayer) return;
    var show = hillshadeOn && currentBaseLayerId === 'satellite';
    var onMap = typeof map.hasLayer === 'function' ? map.hasLayer(hillshadeTileLayer) : false;
    try {
      if (show && !onMap) hillshadeTileLayer.addTo(map);
      if (!show && onMap && typeof map.removeLayer === 'function') map.removeLayer(hillshadeTileLayer);
    } catch (e) { /* 忽略 */ }
  }

  /* 地名注记仅叠卫星层：切走移除、切回按开关恢复（labelsVisible 口径） */
  function applyLabels() {
    if (!map || !labelsTileLayer) return;
    var show = labelsVisible(currentBaseLayerId, labelsOn);
    var onMap = typeof map.hasLayer === 'function' ? map.hasLayer(labelsTileLayer) : false;
    try {
      if (show && !onMap) labelsTileLayer.addTo(map);
      if (!show && onMap && typeof map.removeLayer === 'function') map.removeLayer(labelsTileLayer);
    } catch (e) { /* 忽略 */ }
  }

  function setBaseLayer(id) {
    var def = baseLayerById(id);
    if (!def) return false;
    currentBaseLayerId = id;
    if (map) {
      BASE_LAYERS.forEach(function (layerDef) {
        var layer = baseTileLayers[layerDef.id];
        if (!layer) return;
        var onMap = typeof map.hasLayer === 'function' ? map.hasLayer(layer) : layerDef.id === id;
        try {
          if (layerDef.id === id && !onMap) layer.addTo(map);
          if (layerDef.id !== id && onMap && typeof map.removeLayer === 'function') map.removeLayer(layer);
        } catch (e) { /* 忽略 */ }
      });
      applyHillshade();
      applyLabels();
    }
    syncLayerButtons();
    setText('terrain-layer-status', '当前底图：' + def.name +
      (id === 'satellite' && hillshadeOn ? ' + 山体阴影叠加' : '') +
      (id === 'satellite' && labelsOn ? ' + 地名注记' : '') +
      (id !== 'satellite' ? '（自带地名文字，不叠加注记层）' : '') +
      '。瓦片在线免费加载，无法内置全国离线图。');
    return true;
  }

  function toggleLabels() {
    labelsOn = !labelsOn;
    applyLabels();
    syncLayerButtons();
    setText('terrain-layer-status', labelsOn
      ? (currentBaseLayerId === 'satellite'
        ? '已叠加地名注记（Esri World_Boundaries_and_Places，卫星影像上显示地名/边界文字）。瓦片在线免费加载，无法内置全国离线图。'
        : '地名注记已开启，切到卫星影像时叠加显示（地形/街道层自带文字，不叠加）。')
      : '已关闭地名注记。');
    return labelsOn;
  }

  function toggleHillshade() {
    hillshadeOn = !hillshadeOn;
    applyHillshade();
    syncLayerButtons();
    setText('terrain-layer-status', hillshadeOn
      ? (currentBaseLayerId === 'satellite'
        ? '已叠加半透明山体阴影（Esri World_Hillshade）。瓦片在线免费加载，无法内置全国离线图。'
        : '山体阴影已开启，切到卫星影像时叠加显示。')
      : '已关闭山体阴影叠加。');
    return hillshadeOn;
  }

  function goQuickPoint(id) {
    var q = quickPointById(id);
    if (!q) return Promise.resolve(false);
    ensureMap();
    setText('terrain-quick-status', '已定位：' + q.name + '（纬度 ' + fmtCoord(q.lat) +
      '，经度 ' + fmtCoord(q.lon) + '），正在采样…' +
      (q.kind === 'candidate' ? '候选穴位须现场复核、不保证吉凶。' : ''));
    return setPoint(q.lat, q.lon, { pan: true, zoom: 13 });
  }

  /* ---- 地点搜索（地图上方搜索框） ----
   * 地名：输入防抖 700ms 自动搜（回车/点「搜索」立即搜），主源
   * Photon、失败自动切备源 Nominatim，串行 + 间隔 ≥1.1s 由
   * placeSearcher 保证，状态行标注实际搜索源；坐标：回车/点「搜索」
   * 直接定位采样，不走搜索接口（半截坐标不误触发采样）。
   * 结果/状态文本全部 textContent；新搜索先清旧列表，无结果/失败明示。 */
  function clearSearchResults() {
    var list = byId('terrain-search-results');
    if (list) while (list.firstChild) list.removeChild(list.firstChild);
  }

  function renderSearchResults(results) {
    clearSearchResults();
    var list = byId('terrain-search-results');
    if (!list) return;
    results.forEach(function (r) {
      var li = document.createElement('li');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'terrain-search-result';
      var nameSpan = document.createElement('span');
      nameSpan.className = 'terrain-search-result-name';
      nameSpan.textContent = r.displayName;
      var coordSpan = document.createElement('span');
      coordSpan.className = 'small terrain-search-result-coord';
      coordSpan.textContent = '纬度 ' + fmtCoord(r.lat) + '，经度 ' + fmtCoord(r.lon);
      btn.appendChild(nameSpan);
      btn.appendChild(coordSpan);
      btn.addEventListener('click', function () { selectSearchResult(r); });
      li.appendChild(btn);
      list.appendChild(li);
    });
  }

  function selectSearchResult(r) {
    ensureMap();
    setText('terrain-search-status', '已定位：' + r.displayName +
      (r.sourceName ? '（搜索源：' + r.sourceName + '）' : '') + '，正在采样…');
    return setPoint(r.lat, r.lon, { pan: true, zoom: zoomForSearchResult(r) });
  }

  /* 当前地图范围：搜索器据此算 Photon lat/lon 中心偏置与 Nominatim
   * viewbox 偏置（村名重试用）；地图未就绪返回 null（不带偏置）。 */
  function currentMapBounds() {
    if (!map || typeof map.getBounds !== 'function') return null;
    try {
      var b = map.getBounds();
      return {
        west: b.getWest(), south: b.getSouth(), east: b.getEast(), north: b.getNorth(),
      };
    } catch (e) {
      return null;
    }
  }

  function runSearch(raw) {
    var parsed = parseSearchInput(typeof raw === 'string' ? raw : '');
    searchSeq += 1;
    var mySeq = searchSeq;
    if (parsed.kind === 'empty') {
      clearSearchResults();
      setText('terrain-search-status', '请输入地名（如 阳原县某某村）或坐标「纬度,经度」。');
      return Promise.resolve(false);
    }
    if (parsed.kind === 'invalid-coords') {
      clearSearchResults();
      setText('terrain-search-status', parsed.reason);
      return Promise.resolve(false);
    }
    if (parsed.kind === 'coords') {
      clearSearchResults();
      ensureMap();
      setText('terrain-search-status', '坐标定位：纬度 ' + fmtCoord(parsed.lat) +
        '，经度 ' + fmtCoord(parsed.lon) + '，正在采样…');
      return setPoint(parsed.lat, parsed.lon, { pan: true, zoom: 13 });
    }
    clearSearchResults(); /* 先清旧列表，搜索中/失败都不残留误导 */
    setText('terrain-search-status', '正在搜索「' + parsed.query +
      '」（主源 Photon，失败自动切换 Nominatim）…');
    return placeSearcher(parsed.query, currentMapBounds()).then(function (res) {
      if (mySeq !== searchSeq) return false; /* 已有更新的搜索，丢弃旧结果 */
      if (!res.results.length) {
        clearSearchResults();
        setText('terrain-search-status', '未找到「' + parsed.query + '」（' +
          searchSourceLabel(res) + '，无可用结果）。可以换个写法' +
          '（只输村名、或县名+村名），或直接输入坐标「纬度,经度」。');
        return false;
      }
      renderSearchResults(res.results);
      setText('terrain-search-status', '找到 ' + res.results.length + ' 个结果（' +
        searchSourceLabel(res) + '）' +
        (res.retried ? '（已按「' + res.retryKeyword + '」在当前地图范围附近重试，优先展示）' : '') +
        '。同名村多，看清结果里的市县再点选，点选后自动定位采样。');
      return true;
    }).catch(function (err) {
      if (mySeq !== searchSeq) return false;
      clearSearchResults();
      setText('terrain-search-status', '搜索失败：' + String(err && err.message || err) +
        '。地点搜索主源 Photon 与备源 Nominatim 均未给出可用结果' +
        '（接口暂不可用或网络不通），未显示任何结果；' +
        '可以稍后重试，或直接输入坐标「纬度,经度」、点击地图标记。');
      return false;
    });
  }

  function searchFromInput() {
    if (searchDebounceTimer) { clearTimeout(searchDebounceTimer); searchDebounceTimer = null; }
    var input = byId('terrain-search-input');
    return runSearch(input ? input.value : '');
  }

  function onSearchInput() {
    var input = byId('terrain-search-input');
    var parsed = parseSearchInput(input ? input.value : '');
    if (searchDebounceTimer) { clearTimeout(searchDebounceTimer); searchDebounceTimer = null; }
    if (parsed.kind === 'empty') {
      searchSeq += 1; /* 作废在途搜索结果，避免清空后旧列表冒出来 */
      clearSearchResults();
      setText('terrain-search-status', '输入地名自动搜索（主源 Photon，失败自动切换 Nominatim）；坐标「纬度,经度」输入后按回车或点「搜索」。同名村多，看清结果里的市县再点选。');
      return;
    }
    if (parsed.kind !== 'place') return; /* 坐标等回车/按钮，不防抖误触发 */
    searchDebounceTimer = setTimeout(function () {
      searchDebounceTimer = null;
      runSearch(input.value);
    }, PLACE_SEARCH.DEBOUNCE_MS);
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
    if (opts && opts.pan && map && map.setView) {
      if (opts.zoom) map.setView([lat, lon], opts.zoom); else map.setView([lat, lon]);
    }
    clearAnnotations(); /* 新采样先清旧标注，避免采样中途残留旧值 */
    syncHash();
    seq += 1;
    var mySeq = seq;
    setText('terrain-elevation', '采样中…');
    setText('terrain-stats', '正在采样半径 ' + fmt0(radiusM / 1000) +
      'km 网格高程（13×13=169 点分片串行，主源 OpenTopoData，失败自动切备源 Open-Elevation）…');
    return fetchElevations(points).then(function (result) {
      if (mySeq !== seq) return false;
      var grid = [];
      for (var r = 0; r < TERRAIN_CONST.GRID_N; r++) {
        grid.push(result.elevations.slice(r * TERRAIN_CONST.GRID_N, (r + 1) * TERRAIN_CONST.GRID_N));
      }
      applySample(lat, lon, grid, result.source);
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
      BASE_LAYERS.forEach(function (def) {
        var opts = { maxZoom: def.maxZoom, attribution: def.attribution };
        if (def.subdomains) opts.subdomains = def.subdomains;
        var layer = L.tileLayer(def.url, opts);
        if (layer && typeof layer.on === 'function') layer.on('tileerror', onTileError);
        baseTileLayers[def.id] = layer;
      });
      hillshadeTileLayer = L.tileLayer(HILLSHADE_LAYER.url, {
        maxZoom: HILLSHADE_LAYER.maxZoom, attribution: HILLSHADE_LAYER.attribution,
        opacity: HILLSHADE_LAYER.opacity, zIndex: 2,
      });
      if (hillshadeTileLayer && typeof hillshadeTileLayer.on === 'function') {
        hillshadeTileLayer.on('tileerror', onTileError);
      }
      labelsTileLayer = L.tileLayer(LABELS_LAYER.url, {
        maxZoom: LABELS_LAYER.maxZoom, attribution: LABELS_LAYER.attribution, zIndex: 3,
      });
      if (labelsTileLayer && typeof labelsTileLayer.on === 'function') {
        labelsTileLayer.on('tileerror', onTileError);
      }
      if (baseTileLayers[currentBaseLayerId]) baseTileLayers[currentBaseLayerId].addTo(map);
      applyHillshade();
      applyLabels();
      renderQuickPoints();
      if (lastStats && hasPoint) renderAnnotations(current.lat, current.lon, lastStats);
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
    setText('terrain-map-status', '地图已加载（默认卫星影像）：点击地图标记地点，或填写经纬度定位采样。');
    syncLayerButtons();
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
    if (typeof document.querySelectorAll === 'function') {
      document.querySelectorAll('[data-base-layer]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          ensureMap();
          setBaseLayer(btn.getAttribute('data-base-layer'));
        });
      });
      document.querySelectorAll('[data-quick-point]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          goQuickPoint(btn.getAttribute('data-quick-point'));
        });
      });
    }
    var hillshadeBtn = byId('btn-terrain-hillshade');
    if (hillshadeBtn) hillshadeBtn.addEventListener('click', function () {
      ensureMap();
      toggleHillshade();
    });
    var labelsBtn = byId('btn-terrain-labels');
    if (labelsBtn) labelsBtn.addEventListener('click', function () {
      ensureMap();
      toggleLabels();
    });
    var searchInput = byId('terrain-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', onSearchInput);
      searchInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); searchFromInput(); }
      });
    }
    var searchBtn = byId('btn-terrain-search');
    if (searchBtn) searchBtn.addEventListener('click', function () { searchFromInput(); });
    syncLayerButtons();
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
          lastStats = stats;
          renderAnalysis(stats);
          applyBasis(stats);
          applyExplain(stats);
          renderAnnotations(lastSample.lat, lastSample.lon, stats);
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
    /* 9 子项由 app.js 在本文件之后渲染：先试注入，再观察容器后建补注入 */
    ensureExplanations();
    if (typeof MutationObserver === 'function') {
      var itemsBox = byId('terrain-items');
      if (itemsBox) {
        new MutationObserver(function () { ensureExplanations(); })
          .observe(itemsBox, { childList: true, subtree: false });
      }
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', ensureExplanations);
    }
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
    ensureExplanations: ensureExplanations,
    setBaseLayer: setBaseLayer,
    toggleHillshade: toggleHillshade,
    toggleLabels: toggleLabels,
    searchPlace: runSearch,
    goQuickPoint: goQuickPoint,
    pure: TerrainPure,
    getState: function () {
      return {
        lat: current.lat, lon: current.lon, hasPoint: hasPoint,
        radiusM: radiusM, sittingAzimuth: sittingAzimuth,
        leafletState: leafletState, mapReady: !!map,
        baseLayerId: currentBaseLayerId, hillshadeOn: hillshadeOn, labelsOn: labelsOn,
        annotationCount: annotationCount,
      };
    },
    DEFAULT_CENTER: { lat: TERRAIN_CONST.DEFAULT_LAT, lon: TERRAIN_CONST.DEFAULT_LON },
  };

  init();
})();
