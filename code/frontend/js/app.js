/* ============================================================================
 * 风水排盘 · 前端 UI 逻辑（js/app.js）
 * ----------------------------------------------------------------------------
 * 结构/路由/字段/交互与规范原型 ~/workspace/fengshui-eval/prototype.html 一致。
 * 数据来源：只通过 window.FengshuiEngine（js/api.js）读取
 * data/fengshui-data.json；本文件不硬编码任何盘数、命卦、流年数字。
 * 九宫方位：北上南下（GRID_ORDER 来自数据层）。
 * ========================================================================== */
'use strict';

const { api } = window.FengshuiEngine.createEngineClient();

/* 由数据层注入（init 时赋值）。 */
let CHARTS = {};
let GRID_ORDER = [];
let DIR_CN = {};
let MINGUA = null;
let ANNUAL = null;
let MTNS = [];          /* [{name, center}] */
let TRIGRAMS = [];      /* [{name, degree}] */
let MOUNTAIN_TO_PALACE = {};
let TERRAIN = null;
let PLACEHOLDERS = {};
let CHART_ORDER = ['A1', 'A3', 'A2']; /* 切换器顺序（原型原序） */

let chart = 'A1', mgIndex = 0, year = 2026, selectedPalace = null;
let rotation = 0, selectedMtn = null, compassMtn = null, lastFocus = null;
let terrainChart = 'A1';
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('show'), 3000);
}

/* ---------------- 路由 ---------------- */
function showPage(name, param) {
  $$('.page').forEach((p) => p.classList.remove('active'));
  const el = $('#page-' + name);
  if (el) el.classList.add('active');
  $$('[data-nav]').forEach((a) => {
    const on = a.getAttribute('data-nav') === name;
    if (on) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  if (name === 'flying-stars' && param && CHARTS[param]) setChart(param);
  if (name === 'report' && param && CHARTS[param]) setChart(param);
  window.scrollTo(0, 0);
}
function route() {
  const h = location.hash || '#/home';
  const m = h.match(/^#\/([^\/\?]+)(?:\/([A-Za-z0-9]+))?/);
  const map = { home: 'home', input: 'input', 'flying-stars': 'flying-stars', bazhai: 'bazhai', compass: 'compass', date: 'date', report: 'report', terrain: 'terrain' };
  const name = map[m ? m[1] : 'home'] || 'home';
  showPage(name, m ? m[2] : null);
}
window.addEventListener('hashchange', route);

/* ---------------- 九宫盘 ---------------- */
function patternLabel(id) {
  const c = CHARTS[id];
  return id === 'A2' ? '格局（Skill 口径）：' + c.pattern_skill_only : '格局：' + c.pattern;
}
function setChart(id) {
  chart = id;
  $$('#chart-seg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.chart === id)));
  $$('#report-seg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.chart === id)));
  const c = CHARTS[id];
  $('#chart-title').textContent = c.id + ' · ' + c.yun + c.sitting_facing;
  $('#current-chart').textContent = '当前盘：' + c.id + ' · ' + c.yun + c.sitting_facing;
  $('#pattern-badge').textContent = patternLabel(id);
  $('#a2-warn').hidden = id !== 'A2';
  $('#report-a2-warn').hidden = id !== 'A2';
  /* A2 一致性说明逐字照原型（数据层 consistency 未含“报告”二字，此处用原型原文）。 */
  $('#chart-consistency').textContent = id === 'A2'
    ? '本盘只展示 Skill 的山星值，不展示 Calc 的山星值，不把两者平均或混用。运星 9/9 一致，向星 9/9 一致，山星仅中宫一致、其余 8 宫不一致（报告 INC-1，P0）。'
    : '本盘九宫两库全部一致，格局以 REPORT §3.2 为准。';
  renderGrid();
  renderReport();
  renderPalaceRows();
}
function renderGrid() {
  const g = $('#grid9');
  g.innerHTML = '';
  for (let r = 0; r < 3; r++) {
    const row = document.createElement('div');
    row.setAttribute('role', 'row');
    row.style.display = 'contents';
    for (let i = 0; i < 3; i++) {
      const p = GRID_ORDER[r * 3 + i];
      const v = CHARTS[chart].palaces[p];
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cell';
      b.setAttribute('role', 'gridcell');
      b.setAttribute('aria-pressed', String(selectedPalace === p));
      b.setAttribute('aria-label', p + '宫 ' + DIR_CN[p] + '，运星' + v.yun + '，山星' + v.shan + '，向星' + v.xiang);
      b.innerHTML = '<div class="pal">' + p + '宫</div><div class="dir">' + DIR_CN[p] + ' · ' + v.dir + '</div><div class="stars"><div><span class="lbl">运 </span><span class="yun">' + v.yun + '</span></div><div><span class="lbl">山 </span><span class="shan">' + v.shan + '</span></div><div><span class="lbl">向 </span><span class="xiang">' + v.xiang + '</span></div></div>';
      b.addEventListener('click', () => { selectedPalace = p; renderGrid(); showPalace(p); });
      row.appendChild(b);
    }
    g.appendChild(row);
  }
}
function gridArrowNav(e) {
  const cells = Array.from($('#grid9').querySelectorAll('.cell'));
  const i = cells.indexOf(document.activeElement);
  if (i < 0) return;
  let j = null;
  if (e.key === 'ArrowRight') j = Math.min(i + 1, cells.length - 1);
  else if (e.key === 'ArrowLeft') j = Math.max(i - 1, 0);
  else if (e.key === 'ArrowDown') j = Math.min(i + 3, cells.length - 1);
  else if (e.key === 'ArrowUp') j = Math.max(i - 3, 0);
  else if (e.key === 'Home') j = 0;
  else if (e.key === 'End') j = cells.length - 1;
  if (j !== null) { e.preventDefault(); cells[j].focus(); }
}
function showPalace(p) {
  const v = CHARTS[chart].palaces[p];
  $('#palace-detail').innerHTML = '<p><strong>' + p + '宫（' + DIR_CN[p] + '）：</strong>运星 ' + v.yun + '、山星 ' + v.shan + '、向星 ' + v.xiang + '。</p><p>[' + PLACEHOLDERS.interpretation_per_palace + ']</p>';
  $$('#palace-rows .palace-row').forEach((el) => el.classList.toggle('sel', el.dataset.palace === p));
}
function renderPalaceRows() {
  const box = $('#palace-rows');
  box.innerHTML = '';
  GRID_ORDER.forEach((p) => {
    const d = document.createElement('p');
    d.className = 'palace-row';
    d.dataset.palace = p;
    d.textContent = p + '宫：[' + PLACEHOLDERS.interpretation_per_palace + ']';
    box.appendChild(d);
  });
}
function renderAnnual() {
  const out = $('#annual-out');
  $$('#year-seg button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.year === year)));
  if (year === 2026) {
    const dist = ANNUAL.year_2026.distribution;
    let html = '<table aria-label="2026年流年飞星分布"><thead><tr><th>宫</th><th>流年星</th></tr></thead><tbody>';
    GRID_ORDER.forEach((p) => {
      const star = dist.find((d) => d.palace === p).star;
      html += '<tr><td>' + p + '（' + DIR_CN[p] + '）</td><td>' + star + '</td></tr>';
    });
    html += '</tbody></table><p>中宫 ' + ANNUAL.year_2026.center_star + '（' + ANNUAL.year_2026.center_star_name + '）。分布：' + dist.map((d) => d.palace + ' ' + d.star).join('、') + '。</p>';
    out.innerHTML = html;
  } else {
    out.innerHTML = '<p>' + year + ' 年流年：中宫 ' + ANNUAL.centers[year] + '。</p><p>其余宫位流年分布待核对</p>';
  }
}
function renderReport() {
  const c = CHARTS[chart];
  const sum = chart === 'A2'
    ? 'A2 格局（Skill 口径）：' + c.pattern_skill_only + '。' + c.warning + '。其余逐宫解读，待断语库建成后补充。'
    : chart + ' 格局：' + c.pattern + '。其余逐宫解读，待断语库建成后补充。';
  $('#report-summary').textContent = sum;
  const box = $('#report-palaces');
  box.innerHTML = '';
  GRID_ORDER.forEach((p) => {
    const d = document.createElement('p');
    d.textContent = p + '宫：[' + PLACEHOLDERS.interpretation_per_palace + ']';
    box.appendChild(d);
  });
}

/* ---------------- 命卦 / 八宅 ---------------- */
function renderMingua() {
  const c = MINGUA.cases[mgIndex];
  $$('#mingua-seg button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.case === mgIndex)));
  $('#mg-title').textContent = '命卦：' + c.minggua + ' ｜ ' + c.east_west + '命';
  $('#mg-case').textContent = c.case;
  const rows = [
    ['生气', c.shengqi], ['延年', c.yannian], ['天医', c.tianyi], ['伏位', c.fuwei],
    ['祸害', c.huohai], ['六煞', c.liusha], ['五鬼', c.wugui], ['绝命', c.jueming],
  ];
  const tb = $('#mg-table');
  tb.innerHTML = '';
  rows.forEach((r) => {
    const tr = document.createElement('tr');
    const good = MINGUA.auspicious_four.includes(r[0]);
    tr.innerHTML = '<td>' + (good ? '四吉' : '四凶') + '</td><td>' + r[0] + '</td><td>' + r[1] + '</td>';
    tb.appendChild(tr);
  });
  const map = {};
  rows.forEach((r) => { map[r[1].split('（')[0]] = r[0]; });
  const mini = $('#mini9');
  mini.innerHTML = '';
  for (let r = 0; r < 3; r++) {
    const row = document.createElement('div');
    row.setAttribute('role', 'row');
    row.style.display = 'contents';
    for (let i = 0; i < 3; i++) {
      const p = GRID_ORDER[r * 3 + i];
      const d = document.createElement('div');
      d.setAttribute('role', 'gridcell');
      d.tabIndex = 0;
      if (p === '中') { d.innerHTML = "<strong>中宫</strong><br><span class='small'>—</span>"; }
      else {
        const name = map[p];
        const good = MINGUA.auspicious_four.includes(name);
        d.innerHTML = '<strong>' + p + '宫</strong><br><span class="' + (good ? 'good' : 'bad') + '">' + name + '</span><br><span class="small">' + DIR_CN[p] + '</span>';
      }
      d.addEventListener('click', () => {
        $('#mini9-detail').textContent = p === '中' ? '中宫：无四吉四凶方位名。' : p + '宫（' + DIR_CN[p] + '）：' + map[p] + '。';
      });
      d.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); d.click(); } });
      row.appendChild(d);
    }
    mini.appendChild(row);
  }
}

/* ---------------- 起盘输入 ---------------- */
function mtnForDegree(d) {
  d = ((d % 360) + 360) % 360;
  let best = MTNS[0], bd = 999;
  MTNS.forEach((m) => {
    let diff = Math.abs(d - m.center);
    diff = Math.min(diff, 360 - diff);
    if (diff < bd) { bd = diff; best = m; }
  });
  return best;
}
function setMtn(name, fromDegree) {
  selectedMtn = name;
  $$('#mtn-grid button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mtn === name)));
  const m = MTNS.find((x) => x.name === name);
  if (m && !fromDegree) $('#degree').value = m.center;
  $('#err-mtn').hidden = true;
}
function buildMtn() {
  const g = $('#mtn-grid');
  MTNS.forEach((m) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.mtn = m.name;
    b.setAttribute('aria-pressed', 'false');
    b.innerHTML = m.name + '<small>' + m.center + '°</small>';
    b.addEventListener('click', () => setMtn(m.name));
    g.appendChild(b);
  });
  const fs = $('#facing-select');
  MTNS.forEach((m) => {
    const o = document.createElement('option');
    o.value = m.name;
    o.textContent = m.name + '（' + m.center + '°）';
    fs.appendChild(o);
  });
  fs.addEventListener('change', () => {
    const f = fs.value;
    const idx = MTNS.findIndex((x) => x.name === f);
    const opp = MTNS[(idx + 12) % 24].name;
    setMtn(opp);
    $('#facing-result').textContent = '已按朝向“' + f + '”换算为坐山“' + opp + '”。';
  });
}
function bindInputForm() {
  $('#btn-facing').addEventListener('click', () => { $('#facing-box').hidden = false; $('#facing-select').focus(); });
  $('#degree').addEventListener('input', (e) => {
    const raw = e.target.value.trim();
    const v = parseFloat(raw);
    if (raw === '' || isNaN(v)) { $('#jianxiang').textContent = ''; $('#err-degree').hidden = true; return; }
    if (v < 0 || v >= 360) { $('#err-degree').hidden = false; return; }
    $('#err-degree').hidden = true;
    const m = mtnForDegree(v);
    setMtn(m.name, true);
    /* 兼向边界在中心度 ±7.5°，两侧都要查（352.5° 等下侧边界亦覆盖） */
    const bd = Math.min(...[(m.center + 7.5) % 360, (m.center - 7.5 + 360) % 360].map((b) => {
      const d = Math.abs(v - b);
      return Math.min(d, 360 - d);
    }));
    $('#jianxiang').textContent = bd <= 1.5 ? '接近兼向，请核对实测度数。' : '';
  });
  $('#btn-clear').addEventListener('click', () => {
    $('#input-form').reset();
    selectedMtn = null;
    $$('#mtn-grid button').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    $('#degree').value = '';
    $('#facing-box').hidden = true;
    $('#facing-result').textContent = '';
    $('#jianxiang').textContent = '';
    toast('表单已清空');
  });
  $('#input-form').addEventListener('submit', (e) => {
    e.preventDefault();
    let first = null;
    const deg = parseFloat($('#degree').value);
    const yearTxt = $('#build-year').value.trim();
    const yearNum = /^\d{4}$/.test(yearTxt) ? +yearTxt : NaN;
    const yearOk = yearNum >= 1900 && yearNum <= 2043;
    const birthVal = $('#birth').value;
    const today = new Date();
    const todayStr = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
    const birthOk = !!birthVal && birthVal <= todayStr;
    const genderOk = !!document.querySelector('input[name="gender"]:checked');
    $('#err-mtn').hidden = !!selectedMtn; if (!selectedMtn) first = first || $('#mtn-grid button');
    $('#err-degree').hidden = !(isNaN(deg) || deg < 0 || deg >= 360); if (isNaN(deg) || deg < 0 || deg >= 360) first = first || $('#degree');
    $('#err-year').hidden = yearOk; if (!yearOk) first = first || $('#build-year');
    $('#err-birth').hidden = birthOk; if (!birthOk) first = first || $('#birth');
    $('#err-gender').hidden = genderOk; if (!genderOk) first = first || document.querySelector('input[name="gender"]');
    const errBox = $('#form-error');
    if (first) {
      errBox.hidden = false;
      errBox.textContent = '请补全必填项：坐山、度数、建造 / 入住年份、出生日期、性别。';
      errBox.focus();
      if (first.focus) first.focus();
      return;
    }
    errBox.hidden = true;
    toast('演示：不做真实计算，已跳转九宫盘（示例盘 A1）');
    location.hash = '#/flying-stars/A1';
  });
}

/* ---------------- 罗盘 ---------------- */
const NS = 'http://www.w3.org/2000/svg';
function polar(cx, cy, r, deg) {
  const a = (deg - 90) * Math.PI / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
}
function buildCompass() {
  const r24 = $('#ring24'), r8 = $('#ring8'), r9 = $('#ring9');
  MTNS.forEach((m) => {
    const [x, y] = polar(200, 200, 171, m.center);
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', x); t.setAttribute('y', y + 4);
    t.setAttribute('text-anchor', 'middle'); t.setAttribute('font-size', '13');
    t.style.fill = 'var(--ink)';
    t.setAttribute('data-mtn', m.name);
    t.textContent = m.name;
    t.style.cursor = 'pointer';
    t.setAttribute('tabindex', '0');
    t.setAttribute('role', 'button');
    t.setAttribute('aria-label', m.name + '山 ' + m.center + '°');
    t.addEventListener('click', () => selectCompassMtn(m.name));
    t.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectCompassMtn(m.name); } });
    r24.appendChild(t);
  });
  TRIGRAMS.forEach((tg) => {
    const [x, y] = polar(200, 200, 129, tg.degree);
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', x); t.setAttribute('y', y + 5);
    t.setAttribute('text-anchor', 'middle'); t.setAttribute('font-size', '15');
    t.setAttribute('font-weight', '700');
    t.style.fill = 'var(--pine)';
    t.textContent = tg.name;
    r8.appendChild(t);
  });
  for (let i = 1; i <= 9; i++) {
    const deg = (i - 1) * 40;
    const [x, y] = polar(200, 200, 85, deg);
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', x); t.setAttribute('y', y + 4);
    t.setAttribute('text-anchor', 'middle'); t.setAttribute('font-size', '13');
    t.style.fill = 'var(--ink-soft)';
    t.textContent = i;
    r9.appendChild(t);
  }
  const cm = $('#compass-mtn');
  MTNS.forEach((m) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = m.name;
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => selectCompassMtn(m.name));
    cm.appendChild(b);
  });
  const mini = $('#compass-mini9');
  GRID_ORDER.forEach((p) => {
    const d = document.createElement('div');
    d.dataset.palace = p;
    d.innerHTML = '<strong>' + p + '宫</strong><br><span class="small">' + DIR_CN[p] + '</span>';
    mini.appendChild(d);
  });
}
function setRotation(deg, fromSlider) {
  rotation = ((deg % 360) + 360) % 360;
  $('#compass-rotor').style.transform = 'rotate(' + rotation + 'deg)';
  if (!fromSlider) $('#rot-slider').value = Math.round(rotation);
  const m = mtnForDegree(rotation);
  $('#compass-reading').textContent = m.name + '山 ' + Math.round(rotation) + '°';
}
function selectCompassMtn(name) {
  compassMtn = name;
  $$('#compass-mtn button').forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === name)));
  $$('#ring24 text').forEach((t) => { t.style.fill = t.dataset.mtn === name ? 'var(--cinnabar)' : 'var(--ink)'; });
  const pal = MOUNTAIN_TO_PALACE[name];
  $('#compass-mtn-detail').textContent = name + '山属' + pal + '宫（' + DIR_CN[pal] + '），向星见九宫盘。';
  $$('#compass-mini9 div').forEach((d) => { d.style.outline = d.dataset.palace === pal ? '3px solid var(--cinnabar)' : 'none'; });
  const m = MTNS.find((x) => x.name === name);
  setRotation(m.center);
}
function bindCompass() {
  let dragging = false, zoom = 1;
  const svg = $('#compass-svg');
  svg.addEventListener('pointerdown', (e) => { dragging = true; svg.setPointerCapture(e.pointerId); });
  svg.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoom = Math.min(2, Math.max(1, zoom + (e.deltaY < 0 ? 0.2 : -0.2)));
    svg.style.transform = 'scale(' + zoom.toFixed(1) + ')';
    svg.style.transformOrigin = 'center';
  }, { passive: false });
  svg.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const r = svg.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const ang = Math.atan2(e.clientY - cy, e.clientX - cx) * 180 / Math.PI + 90;
    setRotation(ang);
  });
  svg.addEventListener('pointerup', () => { dragging = false; });
  $('#rot-slider').addEventListener('input', (e) => setRotation(+e.target.value, true));
  $('#btn-reset-rot').addEventListener('click', () => { setRotation(0); zoom = 1; svg.style.transform = ''; toast('已复位 0°，缩放已还原'); });
  $('#btn-to-sitting').addEventListener('click', () => {
    if (!selectedMtn) { toast('请先在起盘页选坐山'); location.hash = '#/input'; return; }
    const m = MTNS.find((x) => x.name === selectedMtn);
    setRotation(m.center);
    toast('已旋转到坐山' + selectedMtn + ' ' + m.center + '°');
  });
}

/* ---------------- 形势峦头 ---------------- */
function setTerrainChart(id) {
  terrainChart = id;
  $$('#terrain-seg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tchart === id)));
  const c = TERRAIN.contexts[id];
  $('#terrain-ctx-title').innerHTML = '<strong>当前演示盘：' + c.title + '</strong>';
  $('#terrain-ctx-pattern').textContent = '格局：' + c.pattern + '（REPORT §3.2 已核对）';
  /* 刻意不联动全局当前盘（CEO 2026-11-25 15:00 拍板维持现状）。 */
}
function buildTerrain() {
  $$('#terrain-seg button').forEach((b) => b.addEventListener('click', () => setTerrainChart(b.dataset.tchart)));
  $$('.terrain-marker').forEach((b) => b.addEventListener('click', () => {
    $$('.terrain-marker').forEach((x) => x.setAttribute('aria-pressed', 'false'));
    b.setAttribute('aria-pressed', 'true');
    const m = TERRAIN.markers.find((x) => x.id === b.dataset.marker);
    $('#terrain-detail').innerHTML = '<p>' + m.detail + '</p>';
  }));
  $('#btn-terrain-locate').addEventListener('click', () => toast('演示：不调用真实地图接口'));
  setTerrainChart('A1'); /* 初始选中态与原型一致（A1 红底） */
  const itemsBox = $('#terrain-items');
  TERRAIN.items.forEach((it) => {
    const s = document.createElement('section');
    s.className = 'terrain-item';
    s.setAttribute('aria-labelledby', 'ti-' + it.id);
    let html = '<h3 id="ti-' + it.id + '">' + it.title + '</h3>'
      + '<p>状态：' + (it.status_badge ? '<span class="badge">' + it.status + '</span>' : it.status) + '</p>'
      + '<p>地形事实：' + it.fact + '</p>'
      + '<p>断语：' + it.reading + '</p>';
    if (it.note) html += '<p class="small">' + it.note + '</p>';
    s.innerHTML = html;
    itemsBox.appendChild(s);
  });
  const stepsBox = $('#review-steps');
  TERRAIN.review_steps.forEach((st) => {
    const li = document.createElement('li');
    li.textContent = st;
    stepsBox.appendChild(li);
  });
  const srcBody = $('#terrain-sources');
  TERRAIN.sources.forEach((row) => {
    const tr = document.createElement('tr');
    tr.innerHTML = '<td>' + row.name + '</td><td>' + row.quota + '</td><td>' + row.use + '</td>';
    srcBody.appendChild(tr);
  });
}

/* ---------------- 首页档案卡 / 切换器（由数据层渲染） ---------------- */
function chartTitle(id) {
  const c = CHARTS[id];
  return c.id + ' · ' + c.yun + c.sitting_facing;
}
function buildHomeCards() {
  const box = $('#archive-cards');
  CHART_ORDER.forEach((id) => {
    const c = CHARTS[id];
    const art = document.createElement('article');
    art.className = 'card';
    const badge = id === 'A2'
      ? '<span class="badge red">山星口径待裁决</span>'
      : '<span class="badge green">两库一致</span>';
    let html = '<p>' + badge + ' <span class="caption">演示数据</span></p>'
      + '<h3>' + chartTitle(id) + '</h3>'
      + '<p>' + patternLabel(id) + '</p>';
    if (id === 'A2') html += '<div class="warn">' + c.warning + '。</div>';
    html += '<div class="btnrow"><a class="btn secondary" href="#/flying-stars/' + id + '">查看九宫盘</a>'
      + '<a class="btn ghost" href="#/report/' + id + '">查看解读</a></div>';
    art.innerHTML = html;
    box.appendChild(art);
  });
}
function buildSegs() {
  const mk = (box, attr, order) => {
    order.forEach((id) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset[attr] = id;
      b.setAttribute('aria-pressed', 'false');
      b.textContent = chartTitle(id);
      box.appendChild(b);
    });
  };
  mk($('#chart-seg'), 'chart', CHART_ORDER);
  mk($('#report-seg'), 'chart', CHART_ORDER);
  $$('#chart-seg button').forEach((b) => b.addEventListener('click', () => setChart(b.dataset.chart)));
  $$('#report-seg button').forEach((b) => b.addEventListener('click', () => setChart(b.dataset.chart)));
  const yseg = $('#year-seg');
  Object.keys(ANNUAL.centers).sort().forEach((y) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.year = y;
    b.setAttribute('aria-pressed', 'false');
    b.textContent = y;
    b.addEventListener('click', () => { year = +b.dataset.year; renderAnnual(); });
    yseg.appendChild(b);
  });
  const mseg = $('#mingua-seg');
  MINGUA.cases.forEach((c, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.case = i;
    b.setAttribute('aria-pressed', 'false');
    b.textContent = c.case;
    b.addEventListener('click', () => { mgIndex = +b.dataset.case; renderMingua(); });
    mseg.appendChild(b);
  });
  const tseg = $('#terrain-seg');
  Object.keys(TERRAIN.contexts).forEach((id) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.tchart = id;
    b.setAttribute('aria-pressed', 'false');
    b.textContent = TERRAIN.contexts[id].title;
    tseg.appendChild(b);
  });
}

/* ---------------- 弹窗 / 档案抽屉 ---------------- */
function bindDialogs() {
  $('#btn-pattern').addEventListener('click', (e) => {
    lastFocus = e.currentTarget;
    $('#pattern-text').textContent = chartTitle(chart) + '：' + patternLabel(chart) + '。';
    $('#pattern-warn').hidden = chart !== 'A2';
    $('#dlg-pattern').showModal();
  });
  $('#btn-unlock').addEventListener('click', (e) => {
    lastFocus = e.currentTarget;
    $('#unlock-result').textContent = '';
    $('#dlg-unlock').showModal();
  });
  $('#btn-unlock-demo').addEventListener('click', () => {
    $('#unlock-result').textContent = '[支付未实现 — 原型只画 UI，不实现支付]';
  });
  $$('dialog [data-close]').forEach((b) => b.addEventListener('click', () => {
    b.closest('dialog').close();
    if (lastFocus) lastFocus.focus();
  }));
  $$('dialog').forEach((d) => d.addEventListener('click', (e) => {
    if (e.target === d) { d.close(); if (lastFocus) lastFocus.focus(); }
  }));
  /* Esc 关闭 dialog 时也把焦点还给触发按钮（原生 close 事件，含 Esc 与 backdrop 点击） */
  $$('dialog').forEach((d) => d.addEventListener('close', () => {
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }));
  $('#btn-almanac').addEventListener('click', () => {
    const v = $('#almanac-date').value;
    /* 单日通书占位文案逐字照原型（该占位未进数据文件，属 UI 文案）。 */
    $('#almanac-out').textContent = v
      ? '[待填入：单日通书信息 — 依赖 lunar_python，缺依赖时单日信息不可用并明确提示]'
      : '请先选择日期。';
  });
  $('#btn-zeri').addEventListener('click', () => {
    $('#zeri-out').textContent = PLACEHOLDERS.zeri_11_categories;
    toast('11 类事项名称清单待核对');
  });
  $('#btn-archive').addEventListener('click', (e) => {
    lastFocus = e.currentTarget;
    buildArchive();
    $('#dlg-archive').showModal();
  });
  $('#archive-new').addEventListener('click', () => { $('#dlg-archive').close(); });
}
function buildArchive() {
  const list = $('#archive-list');
  list.innerHTML = '';
  CHART_ORDER.forEach((id) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-pressed', String(chart === id));
    b.innerHTML = '<strong>' + chartTitle(id) + '</strong><br><span class="small">' + patternLabel(id) + ' · ' + CHARTS[id].consistency + '</span>';
    b.addEventListener('click', () => {
      $('#dlg-archive').close();
      setChart(id);
      location.hash = '#/flying-stars/' + id;
      toast('已切换到' + chartTitle(id));
    });
    list.appendChild(b);
  });
}

/* ---------------- 启动 ---------------- */
async function init() {
  try {
    await api.ready();
  } catch (err) {
    document.getElementById('main').insertAdjacentHTML('afterbegin',
      '<p class="warn-red" role="alert">演示数据加载失败，请检查 data/fengshui-data.json 是否可访问（需经 HTTP 服务访问本站，见 README.md）。</p>');
    return;
  }
  CHARTS = api.getCharts();
  GRID_ORDER = api.getGridOrder();
  DIR_CN = api.getPalaceDirectionCn();
  MINGUA = api.getMingua();
  ANNUAL = api.getAnnual();
  MTNS = api.getMountains();
  TRIGRAMS = api.getTrigrams();
  MOUNTAIN_TO_PALACE = api.getMountainToPalace();
  TERRAIN = api.getTerrain();
  PLACEHOLDERS = api.getPlaceholders();

  buildHomeCards();
  buildSegs();
  buildMtn();
  bindInputForm();
  buildCompass();
  bindCompass();
  buildTerrain();
  bindDialogs();
  $('#grid9').addEventListener('keydown', gridArrowNav);
  $('#mini9').addEventListener('keydown', (e) => {
    const cells = Array.from($('#mini9').querySelectorAll("[role='gridcell']"));
    const i = cells.indexOf(document.activeElement);
    if (i < 0) return;
    let j = null;
    if (e.key === 'ArrowRight') j = Math.min(i + 1, cells.length - 1);
    else if (e.key === 'ArrowLeft') j = Math.max(i - 1, 0);
    else if (e.key === 'ArrowDown') j = Math.min(i + 3, cells.length - 1);
    else if (e.key === 'ArrowUp') j = Math.max(i - 3, 0);
    if (j !== null) { e.preventDefault(); cells[j].focus(); }
  });
  setChart('A1');
  renderAnnual();
  renderMingua();
  setRotation(0);
  route();
  document.body.dataset.ready = 'true';
}

init();
