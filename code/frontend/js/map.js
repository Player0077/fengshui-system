/* ============================================================================
 * 风水排盘 · 形势峦头地图与高程采样（js/map.js）
 * ----------------------------------------------------------------------------
 * 底图：Leaflet + OpenStreetMap 瓦片（免 key，CDN 引入 Leaflet CSS/JS，
 * 动态注入以免阻塞页面加载；CDN 失败时降级为经纬度定位采样）。
 * 高程：OpenTopoData 公共接口（免 key）SRTM 30m，落点周边 5×5 网格
 * （间距约 250 米）批量一次请求；接口失败/超时/非 200 时明示
 * 「高程接口暂不可用」，不编造数值，地图落点仍可用。
 * 所有动态文本一律经 textContent / DOM 节点插入，不用 HTML 字符串拼动态文本。
 * 采样结果经 window 事件 terrain-sample / terrain-sample-error 交给
 * js/app.js 填写峦头核查清单「依据」栏；结论一律待人工复核，本文件不做判定。
 * ========================================================================== */
'use strict';

(function () {
  var DEFAULT_LAT = 40.04;
  var DEFAULT_LON = 116.21;
  var DEFAULT_ZOOM = 12;
  var GRID_N = 5;
  var GRID_HALF = 2;
  var SPACING_M = 250;
  var METERS_PER_DEG_LAT = 111320;
  var ELEVATION_URL = 'https://api.opentopodata.org/v1/srtm30m';
  var LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
  var LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
  var TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  var TIMEOUT_MS = 10000;

  var map = null;
  var marker = null;
  var leafletState = 'idle'; /* idle | loading | ready | failed */
  var leafletTimer = null;
  var leafletCssFailed = false;
  var current = { lat: DEFAULT_LAT, lon: DEFAULT_LON };
  var seq = 0;

  function byId(id) { return document.getElementById(id); }
  function setText(id, text) {
    var n = byId(id);
    if (n) n.textContent = text;
  }
  function fmt(v, digits) { return Number(v).toFixed(digits == null ? 1 : digits); }
  function fmtCoord(v) { return Number(v).toFixed(6); }
  function isTerrainActive() { return (location.hash || '').indexOf('#/terrain') === 0; }

  function dirName(dx, dy) {
    if (dx === 0 && dy === 0) return '落点处';
    var ew = dx > 0 ? '东' : dx < 0 ? '西' : '';
    var ns = dy > 0 ? '北' : dy < 0 ? '南' : '';
    return ew + ns;
  }

  /* 5×5 网格点（行优先，北→南），与 code/terrain 的 OpenTopoData 网格采样同一口径 */
  function buildGridPoints(lat, lon) {
    var cosLat = Math.cos(lat * Math.PI / 180);
    var points = [];
    for (var r = 0; r < GRID_N; r++) {
      var northM = (GRID_HALF - r) * SPACING_M;
      var pLat = lat + northM / METERS_PER_DEG_LAT;
      for (var c = 0; c < GRID_N; c++) {
        var eastM = (c - GRID_HALF) * SPACING_M;
        var pLon = lon + eastM / (METERS_PER_DEG_LAT * cosLat);
        points.push({ lat: pLat, lon: pLon, row: r, col: c });
      }
    }
    return points;
  }

  function computeStats(grid) {
    var flat = [];
    grid.forEach(function (row) { row.forEach(function (v) { flat.push(v); }); });
    var min = Math.min.apply(null, flat);
    var max = Math.max.apply(null, flat);
    var sum = flat.reduce(function (a, b) { return a + b; }, 0);
    var mean = sum / flat.length;
    var center = grid[GRID_HALF][GRID_HALF];
    function posOf(target) {
      for (var r = 0; r < GRID_N; r++) {
        for (var c = 0; c < GRID_N; c++) {
          if (grid[r][c] === target) {
            var dx = c - GRID_HALF;
            var dy = GRID_HALF - r;
            return { dir: dirName(dx, dy), dist: Math.round(SPACING_M * Math.sqrt(dx * dx + dy * dy)) };
          }
        }
      }
      return { dir: '落点处', dist: 0 };
    }
    var maxPos = posOf(max);
    var minPos = posOf(min);
    var rank = 1 + flat.filter(function (v) { return v > center; }).length;
    function rowMean(r) { return grid[r].reduce(function (a, b) { return a + b; }, 0) / GRID_N; }
    function colMean(c) {
      var s = 0;
      for (var r = 0; r < GRID_N; r++) s += grid[r][c];
      return s / GRID_N;
    }
    var diff = center - mean;
    return {
      center: center, min: min, max: max, range: max - min, mean: mean,
      centerMinusMean: diff,
      relative: diff > 0.5 ? '高于周边平均' : diff < -0.5 ? '低于周边平均' : '接近周边平均',
      maxDir: maxPos.dir, maxDist: maxPos.dist,
      minDir: minPos.dir, minDist: minPos.dist,
      rank: rank,
      northMean: rowMean(0), southMean: rowMean(GRID_N - 1),
      westMean: colMean(0), eastMean: colMean(GRID_N - 1),
    };
  }

  function drawHeatmap(grid, stats) {
    var canvas = byId('terrain-heatmap');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var cell = canvas.width / GRID_N;
    var range = stats.range || 1;
    for (var r = 0; r < GRID_N; r++) {
      for (var c = 0; c < GRID_N; c++) {
        var t = (grid[r][c] - stats.min) / range;
        var hue = Math.round(240 - 240 * t);
        ctx.fillStyle = 'hsl(' + hue + ',70%,55%)';
        ctx.fillRect(c * cell, r * cell, cell, cell);
      }
    }
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.strokeRect(GRID_HALF * cell + 2, GRID_HALF * cell + 2, cell - 4, cell - 4);
    ctx.strokeStyle = '#333333';
    ctx.lineWidth = 1;
    ctx.strokeRect(GRID_HALF * cell + 5, GRID_HALF * cell + 5, cell - 10, cell - 10);
    canvas.dataset.rendered = 'true';
    canvas.setAttribute('aria-label',
      '周边高程热力小图：最高 ' + fmt(stats.max) + ' 米，最低 ' + fmt(stats.min) + ' 米，中心格为落点');
  }

  function drawProfile(grid, stats) {
    var canvas = byId('terrain-profile');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var row = grid[GRID_HALF];
    var w = canvas.width;
    var h = canvas.height;
    var padX = 16;
    var padY = 14;
    var lo = stats.min - (stats.range * 0.1 || 1);
    var hi = stats.max + (stats.range * 0.1 || 1);
    function xAt(i) { return padX + (w - padX * 2) * i / (GRID_N - 1); }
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
      if (i === 0) ctx.moveTo(xAt(i), yAt(v));
      else ctx.lineTo(xAt(i), yAt(v));
    });
    ctx.stroke();
    ctx.fillStyle = '#b03a2e';
    row.forEach(function (v, i) {
      ctx.beginPath();
      ctx.arc(xAt(i), yAt(v), i === GRID_HALF ? 4 : 3, 0, Math.PI * 2);
      ctx.fill();
    });
    canvas.dataset.rendered = 'true';
    canvas.setAttribute('aria-label',
      '东西向高程剖面：西端 ' + fmt(row[0]) + ' 米，落点 ' + fmt(row[GRID_HALF]) +
      ' 米，东端 ' + fmt(row[GRID_N - 1]) + ' 米');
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

  function dispatch(name, detail) {
    if (typeof CustomEvent === 'function') {
      window.dispatchEvent(new CustomEvent(name, { detail: detail }));
    }
  }

  function whereText(dir, dist) {
    return dist === 0 ? '落点处' : dir + '方，距落点约 ' + dist + ' 米';
  }

  function applySample(lat, lon, elevations) {
    var grid = [];
    for (var r = 0; r < GRID_N; r++) grid.push(elevations.slice(r * GRID_N, (r + 1) * GRID_N));
    var stats = computeStats(grid);
    setText('terrain-elevation', fmt(stats.center) + ' 米（OpenTopoData SRTM 30m）');
    setText('terrain-stats',
      '周边最高 ' + fmt(stats.max) + ' 米（' + whereText(stats.maxDir, stats.maxDist) + '），' +
      '最低 ' + fmt(stats.min) + ' 米（' + whereText(stats.minDir, stats.minDist) + '），' +
      '高差 ' + fmt(stats.range) + ' 米，周边平均 ' + fmt(stats.mean) + ' 米，' +
      '落点' + stats.relative + ' ' + fmt(Math.abs(stats.centerMinusMean)) + ' 米。');
    drawHeatmap(grid, stats);
    drawProfile(grid, stats);
    dispatch('terrain-sample', { lat: lat, lon: lon, elevation: stats.center, grid: grid, stats: stats });
  }

  function setElevationUnavailable(lat, lon) {
    setText('terrain-elevation', '高程接口暂不可用');
    setText('terrain-stats', '高程接口暂不可用，未显示高程数值；地图落点仍可用，接口恢复后重新落点采样。');
    clearCanvases();
    dispatch('terrain-sample-error', { lat: lat, lon: lon });
  }

  function fetchElevations(points) {
    var locations = points.map(function (p) { return fmtCoord(p.lat) + ',' + fmtCoord(p.lon); }).join('|');
    var url = ELEVATION_URL + '?locations=' + encodeURIComponent(locations);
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
  }

  function validCoords(lat, lon) {
    return typeof lat === 'number' && typeof lon === 'number' &&
      isFinite(lat) && isFinite(lon) &&
      lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
  }

  function setPoint(lat, lon, opts) {
    if (!validCoords(lat, lon)) {
      setText('terrain-stats', '经纬度无效：纬度须在 -90~90、经度须在 -180~180，或点击地图落点。');
      return Promise.resolve(false);
    }
    current = { lat: lat, lon: lon };
    var latInput = byId('terrain-lat');
    var lngInput = byId('terrain-lng');
    if (latInput) latInput.value = fmtCoord(lat);
    if (lngInput) lngInput.value = fmtCoord(lon);
    setText('terrain-coords', '纬度 ' + fmtCoord(lat) + '，经度 ' + fmtCoord(lon));
    if (marker && marker.setLatLng) marker.setLatLng([lat, lon]);
    if (opts && opts.pan && map && map.setView) map.setView([lat, lon]);
    seq += 1;
    var mySeq = seq;
    setText('terrain-elevation', '采样中…');
    setText('terrain-stats', '正在采样周边高程…');
    return fetchElevations(buildGridPoints(lat, lon)).then(function (elevations) {
      if (mySeq !== seq) return false;
      applySample(lat, lon, elevations);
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
    var lat = latInput ? parseFloat(latInput.value) : NaN;
    var lon = lngInput ? parseFloat(lngInput.value) : NaN;
    if (!validCoords(lat, lon)) {
      setText('terrain-stats', '经纬度无效：纬度须在 -90~90、经度须在 -180~180，或点击地图落点。');
      if (latInput) latInput.focus();
      return Promise.resolve(false);
    }
    ensureMap();
    return setPoint(lat, lon, { pan: true });
  }

  function onTileError() {
    setText('terrain-map-status', '地图瓦片加载失败：底图可能不完整，落点与高程采样仍可用。');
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
      map.setView([DEFAULT_LAT, DEFAULT_LON], DEFAULT_ZOOM);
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
    setText('terrain-map-status', '地图已加载：点击地图落点，或填写经纬度定位采样。');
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
      if (map) setText('terrain-map-status', '地图样式加载失败：底图显示可能异常，落点与高程采样仍可用。');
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

  function init() {
    var latInput = byId('terrain-lat');
    var lngInput = byId('terrain-lng');
    if (latInput && !latInput.value) latInput.value = fmtCoord(DEFAULT_LAT);
    if (lngInput && !lngInput.value) lngInput.value = fmtCoord(DEFAULT_LON);
    setText('terrain-coords', '纬度 ' + fmtCoord(DEFAULT_LAT) + '，经度 ' + fmtCoord(DEFAULT_LON) + '（默认中心，点击地图可改落点）');
    [latInput, lngInput].forEach(function (input) {
      if (!input) return;
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); locateFromInputs(); }
      });
    });
    window.addEventListener('hashchange', function () { if (isTerrainActive()) ensureMap(); });
    window.addEventListener('resize', function () { if (map && map.invalidateSize) map.invalidateSize(); });
    if (isTerrainActive()) ensureMap();
  }

  window.TerrainMap = {
    setPoint: setPoint,
    locateFromInputs: locateFromInputs,
    ensureMap: ensureMap,
    getState: function () {
      return { lat: current.lat, lon: current.lon, leafletState: leafletState, mapReady: !!map };
    },
    DEFAULT_CENTER: { lat: DEFAULT_LAT, lon: DEFAULT_LON },
  };

  init();
})();
