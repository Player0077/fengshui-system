/* ============================================================================
 * 风水排盘 · 前端 UI 逻辑（js/app.js）
 * ----------------------------------------------------------------------------
 * 盘数由 js/engine.js 真实计算（经 js/api.js），断语按 data/library/ 前端副本
 * 以 combination 匹配展示；形势峦头页地图与高程采样由 js/map.js 实现，本文件渲染核查清单并接收采样事件。
 * 所有动态文本一律经 textContent / DOM 节点插入，不用 HTML 字符串拼动态文本（防 XSS）。
 * 九宫方位：北上南下为默认，可切换南上。
 * ========================================================================== */
'use strict';

const { api } = window.FengshuiEngine.createEngineClient();
const Calc = api.getCalc();

let CHARTS = {};
let DIR_CN = {};
let MTNS = [];
let TRIGRAMS = [];
let MOUNTAIN_TO_PALACE = {};
let TERRAIN = null;
let PLACEHOLDERS = {};
let SELFCHECK = {};
let MINGUA_CASES = [];
const CHART_ORDER = ['A1', 'A3', 'A2'];

let chartId = 'A1';
let currentChart = null;
let orientation = 'north';
let selectedPalace = null;
let annualYear = 2026;
let selectedAnnualPalace = null;
let mgResult = null;
let mgLabel = '';
let rotation = 0;
let selectedMtn = null;
let compassMtn = null;
let lastFocus = null;
let terrainChart = 'A1';
let customChart = null;

const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
function clear(node) { node.replaceChildren(); }
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('show'), 3000);
}

/* 断语条目渲染：verified 显示 source；待核对 带「待核对」标记。全部 textContent。 */
function renderEntries(container, entries, emptyText) {
  clear(container);
  if (!entries || entries.length === 0) {
    container.appendChild(el('p', 'small', emptyText || '断语库无匹配条目（不编造断语）。'));
    return;
  }
  for (const e of entries) {
    const box = el('div', 'entry');
    const head = el('p', null);
    head.appendChild(el('strong', null, e.id + ' '));
    if (e.status === 'verified') head.appendChild(el('span', 'badge green', 'verified'));
    else head.appendChild(el('span', 'badge red', e.status === '待核对' ? '待核对' : '状态待核对'));
    box.appendChild(head);
    box.appendChild(el('p', null, e.text));
    if (e.status === 'verified') {
      box.appendChild(el('p', 'small', '来源：' + e.source));
    } else {
      box.appendChild(el('p', 'small', '待核对 · 来源：' + e.source));
    }
    container.appendChild(box);
  }
}

/* ---------------- 路由 ---------------- */
function showPage(name, param) {
  $$('.page').forEach((p) => p.classList.remove('active'));
  const page = $('#page-' + name);
  if (page) page.classList.add('active');
  $$('[data-nav]').forEach((a) => {
    const on = a.getAttribute('data-nav') === name;
    if (on) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  if ((name === 'flying-stars' || name === 'report') && param && CHARTS[param]) setChart(param);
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
function chartTitleOf(c) { return c.id + ' · ' + c.yun + c.sitting_facing; }
function setChart(id) {
  chartId = id;
  currentChart = CHARTS[id];
  selectedPalace = null;
  renderChartHead();
  renderGrid();
  renderPalaceRows();
  renderReport();
  renderSelfCheck();
}
function setCustomChart(c) {
  chartId = 'CUSTOM';
  customChart = c;
  currentChart = c;
  selectedPalace = null;
  buildChartSegs();
  renderChartHead();
  renderGrid();
  renderPalaceRows();
  renderReport();
  renderSelfCheck();
}
function renderChartHead() {
  const c = currentChart;
  $$('#chart-seg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.chart === chartId)));
  $$('#report-seg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.chart === chartId)));
  $('#chart-title').textContent = chartTitleOf(c);
  $('#current-chart').textContent = '当前盘：' + chartTitleOf(c);
  $('#pattern-badge').textContent = '格局：' + c.pattern;
  $('#a2-warn').hidden = chartId !== 'A2';
  $('#report-a2-warn').hidden = chartId !== 'A2';
  $('#chart-consistency').textContent = chartId === 'A2'
    ? '本盘山星按 G6 裁决的 Skill 口径计算（五入中借坐山子阴逆飞）；Calc 反向算法已禁用，不展示 Calc 山星值，不平均、不混用。'
    : '本盘由前端引擎按 Python 引擎口径计算（坐山编码入参、内部换算向首）。';
  const patBox = $('#chart-patterns');
  clear(patBox);
  if (c.patterns.length) {
    patBox.appendChild(el('p', 'small', '格局判定：' + c.patterns.join('；')));
  } else {
    patBox.appendChild(el('p', 'small', '格局判定：无四大格局及合十/三般卦等判定。'));
  }
}
function gridOrder() { return api.getGridOrder(orientation); }
function renderGrid() {
  const g = $('#grid9');
  clear(g);
  g.setAttribute('aria-label', orientation === 'north' ? '九宫盘，坎北在上，离南在下' : '九宫盘，离南在上，坎北在下');
  const order = gridOrder();
  for (let r = 0; r < 3; r++) {
    const row = el('div');
    row.setAttribute('role', 'row');
    row.style.display = 'contents';
    for (let i = 0; i < 3; i++) {
      const p = order[r * 3 + i];
      const v = currentChart.palaces[p];
      const b = el('button', 'cell');
      b.type = 'button';
      b.setAttribute('role', 'gridcell');
      b.setAttribute('aria-pressed', String(selectedPalace === p));
      b.setAttribute('aria-label', p + '宫 ' + DIR_CN[p] + '，运星' + v.yun + '，山星' + v.shan + '，向星' + v.xiang);
      b.appendChild(el('div', 'pal', p + '宫'));
      b.appendChild(el('div', 'dir', DIR_CN[p] + ' · ' + v.dir));
      const stars = el('div', 'stars');
      const mk = (lbl, cls, val) => {
        const d = el('div');
        d.appendChild(el('span', 'lbl', lbl));
        d.appendChild(el('span', cls, String(val)));
        return d;
      };
      stars.appendChild(mk('运 ', 'yun', v.yun));
      stars.appendChild(mk('山 ', 'shan', v.shan));
      stars.appendChild(mk('向 ', 'xiang', v.xiang));
      b.appendChild(stars);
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
  const v = currentChart.palaces[p];
  const box = $('#palace-detail');
  clear(box);
  const head = el('p');
  head.appendChild(el('strong', null, p + '宫（' + DIR_CN[p] + '）：'));
  head.appendChild(document.createTextNode('运星 ' + v.yun + '（' + Calc.STAR_NAMES[v.yun] + '）、山星 ' + v.shan + '（' + Calc.STAR_NAMES[v.shan] + '，' + Calc.starStatus(v.shan, currentChart.yunNumber) + '）、向星 ' + v.xiang + '（' + Calc.STAR_NAMES[v.xiang] + '，' + Calc.starStatus(v.xiang, currentChart.yunNumber) + '）。'));
  box.appendChild(head);
  const annualStar = Calc.annualChart(annualYear)[p];
  const flags = Calc.palaceFlags(v.shan, v.xiang, annualStar);
  box.appendChild(el('p', 'small', annualYear + ' 年流年星 ' + annualStar + (flags.length ? '；提示：' + flags.join('、') : '；无五黄/二五交加提示')));
  const entriesBox = el('div');
  renderEntries(entriesBox, api.matchFlyingStar(v.shan, v.xiang), '该山向组合断语库无匹配条目（不编造断语）。');
  box.appendChild(entriesBox);
  $$('#palace-rows .palace-row').forEach((n) => n.classList.toggle('sel', n.dataset.palace === p));
}
function renderPalaceRows() {
  const box = $('#palace-rows');
  clear(box);
  for (const p of gridOrder()) {
    const v = currentChart.palaces[p];
    const entries = api.matchFlyingStar(v.shan, v.xiang);
    const tag = entries.length ? entries.map((e) => e.id + '（' + e.status + '）').join('、') : '无匹配断语';
    const d = el('p', 'palace-row', p + '宫：运 ' + v.yun + ' · 山 ' + v.shan + ' · 向 ' + v.xiang + '；断语 ' + tag);
    d.dataset.palace = p;
    box.appendChild(d);
  }
}
function renderSelfCheck() {
  const sum = $('#selfcheck-summary');
  clear(sum);
  for (const id of CHART_ORDER) {
    const r = SELFCHECK[id];
    sum.appendChild(el('p', null, id + '（' + Calc.YUN_LABELS[r.yun] + '坐' + r.sit + '）：' + r.pass + '/' + r.total + ' 一致' + (r.pass === r.total ? '（全部一致）' : '（有不一致，见下表）')));
  }
  const detailId = SELFCHECK[chartId] ? chartId : 'A1';
  $('#selfcheck-title').textContent = '逐宫比对：' + detailId + '（运/山/向共 27 项）';
  const tb = $('#selfcheck-table');
  clear(tb);
  const kindCn = { yun: '运星', shan: '山星', xiang: '向星' };
  for (const p of Calc.LUOSHU_PATH) {
    const items = SELFCHECK[detailId].items.filter((x) => x.palace === p);
    const tr = el('tr');
    tr.appendChild(el('td', null, p + '宫'));
    for (const it of items) {
      tr.appendChild(el('td', null, kindCn[it.kind] + ' 期望 ' + it.expected + ' / 计算 ' + it.actual + ' ' + (it.ok ? '一致' : '不一致')));
    }
    tb.appendChild(tr);
  }
}
function renderAnnual() {
  $$('#year-seg button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.year === annualYear)));
  const input = $('#annual-year-input');
  if (input && +input.value !== annualYear) input.value = annualYear;
  const a = api.getAnnual(annualYear);
  $('#annual-title').textContent = annualYear + ' 年流年飞星';
  $('#annual-center').textContent = '中宫 ' + a.center + '（' + a.centerName + '）';
  $('#annual-sha').textContent = '太岁' + a.sha.taisui + '、岁破' + a.sha.suipo + '、三煞' + a.sha.sansha + '、五黄' + a.sha.wuhuang + '、二黑' + a.sha.erhei + '（干支 ' + a.sha.ganzhi + '）';
  const out = $('#annual-out');
  clear(out);
  const table = el('table');
  table.setAttribute('aria-label', annualYear + '年流年飞星分布');
  const thead = el('thead');
  const htr = el('tr');
  htr.appendChild(el('th', null, '宫'));
  htr.appendChild(el('th', null, '流年星'));
  thead.appendChild(htr);
  table.appendChild(thead);
  const tbody = el('tbody');
  for (const p of gridOrder()) {
    const tr = el('tr');
    tr.appendChild(el('td', null, p + '（' + DIR_CN[p] + '）'));
    tr.appendChild(el('td', null, String(a.chart[p])));
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);
  out.appendChild(table);
  out.appendChild(el('p', null, '分布：' + a.distributionText + '。'));
  const grid = $('#annual-grid');
  clear(grid);
  for (const p of gridOrder()) {
    const b = el('button', 'cell');
    b.type = 'button';
    b.setAttribute('aria-pressed', String(selectedAnnualPalace === p));
    b.appendChild(el('div', 'pal', p + '宫'));
    b.appendChild(el('div', 'dir', DIR_CN[p]));
    b.appendChild(el('div', 'shan', String(a.chart[p])));
    b.addEventListener('click', () => { selectedAnnualPalace = p; renderAnnual(); showAnnualPalace(p); });
    grid.appendChild(b);
  }
  const topics = el('div');
  renderEntries(topics, api.matchAnnualTopics(annualYear), annualYear + ' 年断语库无年度主题条目。');
  $('#annual-topics').replaceChildren(el('h3', null, '年度断语（断语库匹配）'), topics);
  try {
    $('#lichun-out').textContent = annualYear + ' 年立春 ' + api.lichunMoment(annualYear) + '（北京时间，lunar_python 口径节气表）；立春分年按此精确时刻判定。';
  } catch (err) {
    $('#lichun-out').textContent = err.message;
  }
  if (selectedAnnualPalace) showAnnualPalace(selectedAnnualPalace);
}
function showAnnualPalace(p) {
  const star = Calc.annualChart(annualYear)[p];
  const box = $('#annual-detail');
  clear(box);
  box.appendChild(el('p', null, p + '宫（' + DIR_CN[p] + '）：' + annualYear + ' 年流年星 ' + star + '（' + Calc.STAR_NAMES[star] + '）。'));
  const entriesBox = el('div');
  renderEntries(entriesBox, api.matchAnnual(annualYear, p, star), '该年该宫断语库无精确匹配条目（不编造断语）。');
  box.appendChild(entriesBox);
}
function renderReport() {
  const c = currentChart;
  $('#report-summary').textContent = chartTitleOf(c) + '，格局：' + c.pattern + '。' + (c.patterns.length ? '判定：' + c.patterns.join('；') + '。' : '');
  const patBox = $('#report-patterns');
  clear(patBox);
  const entriesBox = el('div');
  renderEntries(entriesBox, api.matchPatterns(c.patterns, c), '该格局断语库无匹配条目（不编造断语）。');
  patBox.appendChild(entriesBox);
  const box = $('#report-palaces');
  clear(box);
  for (const p of gridOrder()) {
    const v = c.palaces[p];
    const sec = el('section');
    sec.appendChild(el('h3', null, p + '宫（' + DIR_CN[p] + '）：运 ' + v.yun + ' · 山 ' + v.shan + ' · 向 ' + v.xiang));
    const eb = el('div');
    renderEntries(eb, api.matchFlyingStar(v.shan, v.xiang), '该山向组合断语库无匹配条目（不编造断语）。');
    sec.appendChild(eb);
    box.appendChild(sec);
  }
}

/* ---------------- 命卦 / 八宅 ---------------- */
function setMinguaResult(result, label) {
  mgResult = result;
  mgLabel = label;
  renderMingua();
}
function renderMingua() {
  const r = mgResult;
  if (!r) return;
  $('#mg-title').textContent = '命卦：' + r.label + ' ｜ ' + r.group + '命';
  $('#mg-case').textContent = mgLabel + '；立春分年年份 ' + r.lichunYear + '（立春 ' + r.lichunMoment + '）';
  $('#mg-boundary').hidden = !r.boundaryDay;
  if (r.boundaryDay) {
    $('#mg-boundary').textContent = '出生日为立春日且未填出生时刻：按当日 00:00 判定为 ' + r.lichunYear + ' 年。立春当日凌晨出生者请填出生时刻复核（立春时刻 ' + r.lichunMoment + '）。';
  }
  const tb = $('#mg-table');
  clear(tb);
  for (const name of Calc.YOUNIAN_ORDER) {
    const pal = r.younian[name];
    const tr = el('tr');
    tr.appendChild(el('td', null, Calc.YOUNIAN_JI.includes(name) ? '四吉' : '四凶'));
    tr.appendChild(el('td', null, name));
    tr.appendChild(el('td', null, pal + '（' + Calc.PALACE_DIR[pal] + '）'));
    tb.appendChild(tr);
  }
  const byPalace = {};
  for (const name of Calc.YOUNIAN_ORDER) byPalace[r.younian[name]] = name;
  const mini = $('#mini9');
  clear(mini);
  const order = gridOrder();
  for (let rowI = 0; rowI < 3; rowI++) {
    const row = el('div');
    row.setAttribute('role', 'row');
    row.style.display = 'contents';
    for (let i = 0; i < 3; i++) {
      const p = order[rowI * 3 + i];
      const d = el('div');
      d.setAttribute('role', 'gridcell');
      d.tabIndex = 0;
      d.setAttribute('aria-label', p === '中' ? '中宫' : p + '宫 ' + byPalace[p]);
      d.appendChild(el('strong', null, p + '宫'));
      d.appendChild(el('br'));
      if (p === '中') {
        d.appendChild(el('span', 'small', '—'));
      } else {
        const name = byPalace[p];
        d.appendChild(el('span', Calc.YOUNIAN_JI.includes(name) ? 'good' : 'bad', name));
        d.appendChild(el('br'));
        d.appendChild(el('span', 'small', DIR_CN[p]));
      }
      const show = () => showBazhaiPalace(p, byPalace[p]);
      d.addEventListener('click', show);
      d.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(); } });
      row.appendChild(d);
    }
    mini.appendChild(row);
  }
}
function showBazhaiPalace(p, name) {
  $('#mini9-detail').textContent = p === '中' ? '中宫：无四吉四凶方位名。' : p + '宫（' + DIR_CN[p] + '）：' + name + '。';
  const box = $('#mg-detail');
  clear(box);
  if (p !== '中' && name) {
    const eb = el('div');
    renderEntries(eb, api.matchBazhai(mgResult.number, name), '该方位断语库无匹配条目（不编造断语）。');
    box.appendChild(eb);
  }
}
function bindMinguaCustom() {
  $('#btn-mg-compute').addEventListener('click', () => {
    const birth = $('#mg-birth').value;
    const time = $('#mg-birth-time').value;
    const g = document.querySelector('input[name="mg-gender"]:checked');
    const err = $('#mg-error');
    if (!birth || !g) {
      err.hidden = false;
      err.textContent = '请填出生日期并选性别。';
      return;
    }
    err.hidden = true;
    try {
      const r = api.computeMingua(birth, g.value, time || '');
      $$('#mingua-seg button').forEach((b) => b.setAttribute('aria-pressed', 'false'));
      setMinguaResult(r, (g.value === '男' ? '男 ' : '女 ') + birth + (time ? ' ' + time : ''));
      toast('已计算命卦：' + r.label);
    } catch (e) {
      err.hidden = false;
      err.textContent = e.message;
    }
  });
}

/* ---------------- 起盘输入 ---------------- */
function setMtn(name, fromDegree) {
  selectedMtn = name;
  $$('#mtn-grid button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mtn === name)));
  const m = MTNS.find((x) => x.name === name);
  if (m && !fromDegree) $('#degree').value = m.center;
  $('#err-mtn').hidden = true;
}
function buildMtn() {
  const g = $('#mtn-grid');
  for (const m of MTNS) {
    const b = el('button');
    b.type = 'button';
    b.dataset.mtn = m.name;
    b.setAttribute('aria-pressed', 'false');
    b.appendChild(document.createTextNode(m.name));
    b.appendChild(el('small', null, m.center + '°'));
    b.addEventListener('click', () => setMtn(m.name));
    g.appendChild(b);
  }
  const fs = $('#facing-select');
  for (const m of MTNS) {
    const o = el('option', null, m.name + '（' + m.center + '°）');
    o.value = m.name;
    fs.appendChild(o);
  }
  fs.addEventListener('change', () => {
    const opp = Calc.opposite(fs.value);
    setMtn(opp);
    $('#facing-result').textContent = '已按朝向“' + fs.value + '”换算为坐山“' + opp + '”。';
  });
  const yunSel = $('#yun-select');
  for (let y = 1; y <= 9; y++) {
    const o = el('option', null, Calc.YUN_LABELS[y]);
    o.value = y;
    yunSel.appendChild(o);
  }
  yunSel.value = '8';
  const syncYunDisplay = () => {
    const y = +yunSel.value;
    const r = Calc.yunRange(y);
    $('#yun-display').textContent = '当前元运：' + Calc.YUN_LABELS[y] + '（' + r.start + '–' + r.end + '，年份以立春为界）';
  };
  yunSel.addEventListener('change', syncYunDisplay);
  syncYunDisplay();
}
function bindInputForm() {
  $('#btn-facing').addEventListener('click', () => { $('#facing-box').hidden = false; $('#facing-select').focus(); });
  $('#degree').addEventListener('input', (e) => {
    const raw = e.target.value.trim();
    const v = parseFloat(raw);
    if (raw === '' || isNaN(v)) { $('#jianxiang').textContent = ''; $('#err-degree').hidden = true; return; }
    if (v < 0 || v >= 360) { $('#err-degree').hidden = false; return; }
    $('#err-degree').hidden = true;
    const r = Calc.degToMountain(v);
    setMtn(r.mountain, true);
    const warns = Calc.jianWarnings(r.mountain, r.offset);
    $('#jianxiang').textContent = '坐山 ' + r.mountain + '，偏离中线 ' + r.offset.toFixed(1) + '°。' + (warns.length ? warns.join(' ') : '无兼向/空亡提示。');
  });
  $('#build-year').addEventListener('input', (e) => {
    const t = e.target.value.trim();
    if (/^\d{4}$/.test(t)) {
      const y = +t;
      if (y >= 1900 && y <= 2043) {
        $('#yun-select').value = String(Calc.yunOfYear(y));
        $('#yun-select').dispatchEvent(new Event('change'));
      }
    }
  });
  $('#btn-clear').addEventListener('click', () => {
    $('#input-form').reset();
    selectedMtn = null;
    $$('#mtn-grid button').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    $('#degree').value = '';
    $('#facing-box').hidden = true;
    $('#facing-result').textContent = '';
    $('#jianxiang').textContent = '';
    $('#tigua-note').hidden = true;
    $('#yun-select').value = '8';
    $('#yun-select').dispatchEvent(new Event('change'));
    toast('表单已清空');
  });
  $('#input-form').addEventListener('submit', (e) => {
    e.preventDefault();
    let first = null;
    const degRaw = $('#degree').value.trim();
    const deg = degRaw === '' ? NaN : parseFloat(degRaw);
    const degBad = degRaw !== '' && (isNaN(deg) || deg < 0 || deg >= 360);
    const yearTxt = $('#build-year').value.trim();
    const yearBad = yearTxt !== '' && !(/^\d{4}$/.test(yearTxt) && +yearTxt >= 1900 && +yearTxt <= 2043);
    const birthVal = $('#birth').value;
    const genderEl = document.querySelector('input[name="gender"]:checked');
    const pairBad = (birthVal && !genderEl) || (!birthVal && genderEl);
    const today = new Date();
    const todayStr = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
    const birthBad = !!birthVal && birthVal > todayStr;
    $('#err-mtn').hidden = !!selectedMtn; if (!selectedMtn) first = first || $('#mtn-grid button');
    $('#err-degree').hidden = !degBad; if (degBad) first = first || $('#degree');
    $('#err-year').hidden = !yearBad; if (yearBad) first = first || $('#build-year');
    $('#err-birth').hidden = !(birthBad || pairBad); if (birthBad || pairBad) first = first || $('#birth');
    $('#err-gender').hidden = !pairBad; if (pairBad) first = first || document.querySelector('input[name="gender"]');
    const errBox = $('#form-error');
    if (first) {
      errBox.hidden = false;
      errBox.textContent = '请补全必填项：坐山必填；建造年份如填须为 1900–2043；出生日期与性别须成对填写（可都不填）。';
      errBox.focus();
      if (first.focus) first.focus();
      return;
    }
    const yun = yearTxt !== '' ? Calc.yunOfYear(+yearTxt) : +$('#yun-select').value;
    const tigua = $('#tigua-toggle').checked;
    let chart;
    try {
      chart = api.computeChart(yun, selectedMtn, { tigua });
    } catch (err) {
      errBox.hidden = false;
      if (err && err.code === 'TIGUA_UNDECIDED') {
        $('#tigua-note').hidden = false;
        $('#tigua-note').textContent = '替卦口径未定：' + err.message;
        errBox.textContent = '替卦口径未定，未计算。请取消替卦后按下卦正向排盘。';
      } else {
        errBox.textContent = err.message;
      }
      errBox.focus();
      return;
    }
    $('#tigua-note').hidden = true;
    errBox.hidden = true;
    if (birthVal && genderEl) {
      try {
        const r = api.computeMingua(birthVal, genderEl.value, $('#birth-time').value || '');
        setMinguaResult(r, (genderEl.value === '男' ? '男 ' : '女 ') + birthVal);
      } catch (err) {
        errBox.hidden = false;
        errBox.textContent = err.message;
        return;
      }
    }
    setCustomChart(chart);
    toast('已计算：' + chart.yun + chart.sitting_facing + '，格局 ' + chart.pattern);
    location.hash = '#/flying-stars';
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
  for (const m of MTNS) {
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
  }
  for (const tg of TRIGRAMS) {
    const [x, y] = polar(200, 200, 129, tg.degree);
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', x); t.setAttribute('y', y + 5);
    t.setAttribute('text-anchor', 'middle'); t.setAttribute('font-size', '15');
    t.setAttribute('font-weight', '700');
    t.style.fill = 'var(--pine)';
    t.textContent = tg.name;
    r8.appendChild(t);
  }
  for (let i = 1; i <= 9; i++) {
    const [x, y] = polar(200, 200, 85, (i - 1) * 40);
    const t = document.createElementNS(NS, 'text');
    t.setAttribute('x', x); t.setAttribute('y', y + 4);
    t.setAttribute('text-anchor', 'middle'); t.setAttribute('font-size', '13');
    t.style.fill = 'var(--ink-soft)';
    t.textContent = i;
    r9.appendChild(t);
  }
  const cm = $('#compass-mtn');
  for (const m of MTNS) {
    const b = el('button', null, m.name);
    b.type = 'button';
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => selectCompassMtn(m.name));
    cm.appendChild(b);
  }
  const mini = $('#compass-mini9');
  for (const p of api.getGridOrder('north')) {
    const d = el('div');
    d.dataset.palace = p;
    d.appendChild(el('strong', null, p + '宫'));
    d.appendChild(el('br'));
    d.appendChild(el('span', 'small', DIR_CN[p]));
    mini.appendChild(d);
  }
}
function setRotation(deg, fromSlider) {
  rotation = ((deg % 360) + 360) % 360;
  $('#compass-rotor').style.transform = 'rotate(' + rotation + 'deg)';
  if (!fromSlider) $('#rot-slider').value = Math.round(rotation);
  const r = Calc.degToMountain(rotation);
  const pal = MOUNTAIN_TO_PALACE[r.mountain];
  $('#compass-reading').textContent = r.mountain + '山 ' + Math.round(rotation) + '°（偏离中线 ' + r.offset.toFixed(1) + '°，属' + pal + '宫）';
}
function selectCompassMtn(name) {
  compassMtn = name;
  $$('#compass-mtn button').forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === name)));
  $$('#ring24 text').forEach((t) => { t.style.fill = t.dataset.mtn === name ? 'var(--cinnabar)' : 'var(--ink)'; });
  const pal = MOUNTAIN_TO_PALACE[name];
  const m = MTNS.find((x) => x.name === name);
  $('#compass-mtn-detail').textContent = name + '山属' + pal + '宫（' + DIR_CN[pal] + '），向星见九宫盘。中心度 ' + m.center + '°，' + m.yuanlongName + '，阴阳 ' + (m.yinyang === '+' ? '阳' : '阴') + '。';
  $$('#compass-mini9 div').forEach((d) => { d.style.outline = d.dataset.palace === pal ? '3px solid var(--cinnabar)' : 'none'; });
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

/* ---------------- 形势峦头（地图采样 + 核查清单） ---------------- */
function setTerrainChart(id) {
  terrainChart = id;
  $$('#terrain-seg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tchart === id)));
  const c = TERRAIN.contexts[id];
  const title = $('#terrain-ctx-title');
  clear(title);
  title.appendChild(el('strong', null, '当前演示盘：' + c.title));
  $('#terrain-ctx-pattern').textContent = '格局：' + c.pattern + '（REPORT §3.2 已核对）';
}
function terrainConclusion(id) {
  if (id === 'ridge') return '疑似，须人工复核（不自动判定龙脉成立）';
  if (id === 'jiexue') return '待人工复核（30 米级采样看不了小区级结穴，只做大势参考）';
  if (id === 'caiyun') return '待人工复核（不编位置、分数、价格）';
  if (id === 'sha') return '待人工复核（高程采样不能判定煞气）';
  if (id === 'mouth') return '待人工复核（高程采样不含水文数据）';
  return '待人工复核';
}
function updateTerrainBasis(detail) {
  if (!detail || !detail.stats) return;
  const st = detail.stats;
  const f = (v) => Number(v).toFixed(1);
  const maxWhere = st.maxDist === 0 ? '落点处' : st.maxDir + '方，距落点约 ' + st.maxDist + ' 米';
  const minWhere = st.minDist === 0 ? '落点处' : st.minDir + '方，距落点约 ' + st.minDist + ' 米';
  const diffText = st.relative + ' ' + f(Math.abs(st.centerMinusMean)) + ' 米';
  const basis = {
    ridge: '落点高程 ' + f(st.center) + ' 米；周边最高 ' + f(st.max) + ' 米（' + maxWhere + '），高差 ' + f(st.range) + ' 米；落点' + diffText + '。山脊线须结合地形数据与实地核对。',
    lailong: '周边最高点在' + maxWhere + '（' + f(st.max) + ' 米），最低点在' + minWhere + '（' + f(st.min) + ' 米）；来去方向须人工复核。',
    mouth: '周边最低点在' + minWhere + '（' + f(st.min) + ' 米），与最高点高差 ' + f(st.range) + ' 米；水系与水口须人工复核。',
    shashui: '四方采样均值：北 ' + f(st.northMean) + ' 米、东 ' + f(st.eastMean) + ' 米、南 ' + f(st.southMean) + ' 米、西 ' + f(st.westMean) + ' 米；砂水环绕须人工复核。',
    mingtang: '落点高程 ' + f(st.center) + ' 米，' + diffText + '；周边高差 ' + f(st.range) + ' 米。明堂开阔程度须人工复核。',
    anshan: '周边最高点在' + maxWhere + '（' + f(st.max) + ' 米）；朝向未定，案山朝山须人工复核。',
    sha: '周边高差 ' + f(st.range) + ' 米，落点在 169 个采样点中排第 ' + st.rank + ' 高；煞气布局须人工复核。',
    caiyun: '落点高程 ' + f(st.center) + ' 米，' + diffText + '；财运穴位须人工复核。',
    jiexue: '落点高程 ' + f(st.center) + ' 米，周边高差 ' + f(st.range) + ' 米；结穴须人工复核。',
  };
  for (const id of Object.keys(basis)) {
    const span = $('#terrain-basis-' + id);
    if (span) span.textContent = basis[id];
  }
}
function resetTerrainBasis(msg) {
  $$('#terrain-items span[id^="terrain-basis-"]').forEach((span) => { span.textContent = msg; });
}
function buildTerrain() {
  $$('#terrain-seg button').forEach((b) => b.addEventListener('click', () => setTerrainChart(b.dataset.tchart)));
  $('#btn-terrain-locate').addEventListener('click', () => {
    if (window.TerrainMap) window.TerrainMap.locateFromInputs();
    else toast('地图脚本未加载，无法定位采样');
  });
  setTerrainChart('A1');
  const itemsBox = $('#terrain-items');
  for (const it of TERRAIN.items) {
    const s = el('section', 'terrain-item');
    s.setAttribute('aria-labelledby', 'ti-' + it.id);
    const h = el('h3', null, it.title);
    h.id = 'ti-' + it.id;
    s.appendChild(h);
    const st = el('p', null, '状态：');
    if (it.status_badge) st.appendChild(el('span', 'badge', it.status));
    else st.appendChild(document.createTextNode(it.status));
    s.appendChild(st);
    const basisP = el('p', null, '依据：');
    const basisSpan = el('span', null, '尚未落点采样，待落点后自动填入实测值。');
    basisSpan.id = 'terrain-basis-' + it.id;
    basisP.appendChild(basisSpan);
    s.appendChild(basisP);
    const conclP = el('p', null, '结论：');
    const conclSpan = el('span', null, terrainConclusion(it.id));
    conclSpan.id = 'terrain-conclusion-' + it.id;
    conclP.appendChild(conclSpan);
    s.appendChild(conclP);
    if (it.note) s.appendChild(el('p', 'small', it.note));
    itemsBox.appendChild(s);
  }
  window.addEventListener('terrain-sample', (e) => updateTerrainBasis(e.detail));
  window.addEventListener('terrain-sample-error', () => {
    resetTerrainBasis('高程接口暂不可用，暂无实测依据；接口恢复后重新落点采样。');
  });
  const stepsBox = $('#review-steps');
  for (const st of TERRAIN.review_steps) stepsBox.appendChild(el('li', null, st));
  const srcBody = $('#terrain-sources');
  const extraSources = [
    { name: 'OpenStreetMap', quota: '免 key 底图瓦片，额度与使用政策以 OpenStreetMap 公开说明为准', use: '峦头页地图底图（WGS-84）' },
    { name: 'OpenTopoData SRTM 30m', quota: '免 key 公共接口，额度与限速以官网说明为准', use: '落点与周边 13×13 高程采样' },
  ];
  for (const row of [...TERRAIN.sources, ...extraSources]) {
    const tr = el('tr');
    tr.appendChild(el('td', null, row.name));
    tr.appendChild(el('td', null, row.quota));
    tr.appendChild(el('td', null, row.use));
    srcBody.appendChild(tr);
  }
}

/* ---------------- 首页档案卡 / 切换器 ---------------- */
function buildHomeCards() {
  const box = $('#archive-cards');
  clear(box);
  for (const id of CHART_ORDER) {
    const c = CHARTS[id];
    const art = el('article', 'card');
    const head = el('p');
    head.appendChild(el('span', id === 'A2' ? 'badge red' : 'badge green', id === 'A2' ? 'G6 口径（Skill）' : '自检一致'));
    head.appendChild(document.createTextNode(' '));
    head.appendChild(el('span', 'caption', '预置算例'));
    art.appendChild(head);
    art.appendChild(el('h3', null, chartTitleOf(c)));
    art.appendChild(el('p', null, '格局：' + c.pattern));
    const r = SELFCHECK[id];
    art.appendChild(el('p', 'small', '自检：' + r.pass + '/' + r.total + ' 一致（REPORT §3.2）'));
    if (id === 'A2') art.appendChild(el('div', 'warn', '山星按 G6 裁决的 Skill 口径（五入中借坐山子阴逆飞）；Calc 反向算法已禁用。'));
    const btnrow = el('div', 'btnrow');
    const a1 = el('a', 'btn secondary', '查看九宫盘');
    a1.href = '#/flying-stars/' + id;
    const a2 = el('a', 'btn ghost', '查看解读');
    a2.href = '#/report/' + id;
    btnrow.appendChild(a1);
    btnrow.appendChild(a2);
    art.appendChild(btnrow);
    box.appendChild(art);
  }
}
function buildChartSegs() {
  const fill = (box) => {
    clear(box);
    for (const id of CHART_ORDER) {
      const b = el('button', null, chartTitleOf(CHARTS[id]));
      b.type = 'button';
      b.dataset.chart = id;
      b.setAttribute('aria-pressed', String(chartId === id));
      b.addEventListener('click', () => setChart(id));
      box.appendChild(b);
    }
    if (customChart) {
      const b = el('button', null, chartTitleOf(customChart));
      b.type = 'button';
      b.dataset.chart = 'CUSTOM';
      b.setAttribute('aria-pressed', String(chartId === 'CUSTOM'));
      b.addEventListener('click', () => setCustomChart(customChart));
      box.appendChild(b);
    }
  };
  fill($('#chart-seg'));
  fill($('#report-seg'));
}
function buildSegs() {
  buildChartSegs();
  const yseg = $('#year-seg');
  clear(yseg);
  for (const y of [2024, 2025, 2026, 2027]) {
    const b = el('button', null, String(y));
    b.type = 'button';
    b.dataset.year = y;
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => { annualYear = y; renderAnnual(); });
    yseg.appendChild(b);
  }
  const mseg = $('#mingua-seg');
  clear(mseg);
  MINGUA_CASES.forEach((c, i) => {
    const b = el('button', null, c.case);
    b.type = 'button';
    b.dataset.case = i;
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      $$('#mingua-seg button').forEach((x) => x.setAttribute('aria-pressed', String(+x.dataset.case === i)));
      setMinguaResult(c.result, c.case);
    });
    mseg.appendChild(b);
  });
  const tseg = $('#terrain-seg');
  clear(tseg);
  for (const id of Object.keys(TERRAIN.contexts)) {
    const b = el('button', null, TERRAIN.contexts[id].title);
    b.type = 'button';
    b.dataset.tchart = id;
    b.setAttribute('aria-pressed', 'false');
    tseg.appendChild(b);
  }
}

/* ---------------- 弹窗 / 档案 / 择日 ---------------- */
function bindDialogs() {
  $('#btn-pattern').addEventListener('click', (e) => {
    lastFocus = e.currentTarget;
    $('#pattern-text').textContent = chartTitleOf(currentChart) + '：格局：' + currentChart.pattern + '。判定：' + currentChart.patterns.join('；');
    $('#pattern-warn').hidden = chartId !== 'A2';
    const eb = $('#pattern-entries');
    renderEntries(eb, api.matchPatterns(currentChart.patterns, currentChart), '该格局断语库无匹配条目（不编造断语）。');
    $('#dlg-pattern').showModal();
  });
  $('#btn-unlock').addEventListener('click', (e) => {
    lastFocus = e.currentTarget;
    $('#unlock-result').textContent = '';
    $('#dlg-unlock').showModal();
  });
  $('#btn-unlock-demo').addEventListener('click', () => {
    $('#unlock-result').textContent = '[支付未实现 — 本页只展示解锁形态，不实现支付]';
  });
  $$('dialog [data-close]').forEach((b) => b.addEventListener('click', () => {
    b.closest('dialog').close();
    if (lastFocus) lastFocus.focus();
  }));
  $$('dialog').forEach((d) => d.addEventListener('click', (e) => {
    if (e.target === d) { d.close(); if (lastFocus) lastFocus.focus(); }
  }));
  $$('dialog').forEach((d) => d.addEventListener('close', () => {
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }));
  $('#btn-annual').addEventListener('click', () => {
    const y = parseInt($('#annual-year-input').value, 10);
    if (!Number.isInteger(y)) { toast('请输入年份'); return; }
    annualYear = y;
    renderAnnual();
  });
  $('#grid-orient').addEventListener('change', (e) => {
    orientation = e.target.value;
    renderGrid();
    renderPalaceRows();
    renderAnnual();
    renderMingua();
    renderReport();
  });
  $('#btn-almanac').addEventListener('click', () => {
    const v = $('#almanac-date').value;
    const out = $('#almanac-out');
    clear(out);
    if (!v) { out.appendChild(el('p', null, '请先选择日期。')); return; }
    let d;
    try {
      d = api.almanacDay(v, $('#almanac-time').value || '');
    } catch (err) {
      out.appendChild(el('p', 'warn-red', err.message));
      return;
    }
    out.appendChild(el('p', null, '立春分年：' + d.lichunYear + ' 年（' + d.ganzhi + '，' + d.shengxiao + '）；当年立春 ' + d.lichunMoment + '。'));
    out.appendChild(el('p', null, '元运：' + Calc.YUN_LABELS[d.yun] + '（' + d.yunRange.start + '–' + d.yunRange.end + '）；节气月：' + d.monthZhi + '月（月序 ' + d.monthIndex + '，' + d.jie + ' ' + d.jieMoment + ' 起）。'));
    out.appendChild(el('p', null, '流年紫白：中宫 ' + d.annualCenter + '（' + Calc.STAR_NAMES[d.annualCenter] + '）；流月紫白：中宫 ' + d.monthlyCenter + '（' + Calc.STAR_NAMES[d.monthlyCenter] + '）。'));
    out.appendChild(el('p', null, '流月九宫：' + Calc.LUOSHU_PATH.map((p) => p + ' ' + d.monthlyChart[p]).join('、') + '。'));
    out.appendChild(el('p', null, '年煞：太岁' + d.yearSha.taisui + '、岁破' + d.yearSha.suipo + '、三煞' + d.yearSha.sansha + '、五黄' + d.yearSha.wuhuang + '、二黑' + d.yearSha.erhei + '。'));
    if (d.prevTerm) out.appendChild(el('p', null, '上一节气：' + d.prevTerm.name + ' ' + d.prevTerm.moment + '；下一节气：' + (d.nextTerm ? d.nextTerm.name + ' ' + d.nextTerm.moment : '—') + '。'));
    out.appendChild(el('h3', null, '断语库匹配（节气）'));
    const eb = el('div');
    const matched = []
      .concat(d.prevTerm ? api.matchZeriByTerm(d.prevTerm.name) : [])
      .concat(d.nextTerm ? api.matchZeriByTerm(d.nextTerm.name) : []);
    renderEntries(eb, matched, '相邻节气断语库无匹配条目（不编造断语）。');
    out.appendChild(eb);
    out.appendChild(el('p', 'note', 'almanac.py 只提供立春分年、节气时刻与节气月计算，不提供宜忌与事项打分；本页不编造宜忌结论。'));
  });
  $('#btn-zeri').addEventListener('click', () => {
    const out = $('#zeri-out');
    clear(out);
    const eb = el('div');
    renderEntries(eb, api.matchZeriTopic('择日事项总数'), '断语库无匹配条目。');
    out.appendChild(eb);
    out.appendChild(el('p', null, '11 类事项名称清单待核对，本页不编造事项名称与打分。'));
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
  clear(list);
  for (const id of CHART_ORDER) {
    const b = el('button');
    b.type = 'button';
    b.setAttribute('aria-pressed', String(chartId === id));
    b.appendChild(el('strong', null, chartTitleOf(CHARTS[id])));
    b.appendChild(el('br'));
    b.appendChild(el('span', 'small', '格局：' + CHARTS[id].pattern + ' · 自检 ' + SELFCHECK[id].pass + '/' + SELFCHECK[id].total + ' 一致'));
    b.addEventListener('click', () => {
      $('#dlg-archive').close();
      setChart(id);
      location.hash = '#/flying-stars/' + id;
      toast('已切换到' + chartTitleOf(CHARTS[id]));
    });
    list.appendChild(b);
  }
}

/* ---------------- 启动 ---------------- */
async function init() {
  try {
    await api.ready();
  } catch (err) {
    const main = document.getElementById('main');
    const p = el('p', 'warn-red', '数据加载失败，请检查 data/ 下文件是否可访问（需经 HTTP 服务访问本站，见 README.md）。');
    p.setAttribute('role', 'alert');
    main.prepend(p);
    return;
  }
  CHARTS = api.getCharts();
  DIR_CN = api.getPalaceDirectionCn();
  MTNS = api.getMountains();
  TRIGRAMS = api.getTrigrams();
  MOUNTAIN_TO_PALACE = api.getMountainToPalace();
  TERRAIN = api.getTerrain();
  PLACEHOLDERS = api.getPlaceholders();
  SELFCHECK = api.getSelfCheck();
  MINGUA_CASES = api.getMinguaCases();

  buildHomeCards();
  buildSegs();
  buildMtn();
  bindInputForm();
  buildCompass();
  bindCompass();
  buildTerrain();
  bindDialogs();
  bindMinguaCustom();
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
  $$('#mingua-seg button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.case === 0)));
  setMinguaResult(MINGUA_CASES[0].result, MINGUA_CASES[0].case);
  setRotation(0);
  route();
  document.body.dataset.ready = 'true';
}

init();
