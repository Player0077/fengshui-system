/* ============================================================================
 * 风水排盘 · 引擎 API 层（js/api.js）
 * ----------------------------------------------------------------------------
 * UI（js/app.js）只通过本层拿数：盘数由 js/engine.js（Python 引擎的 JS 移植）
 * 真实计算；断语由 data/library/ 四个 JSON 的前端副本以 combination 匹配；
 * 形势峦头演示数据仍读 data/fengshui-data.json（terrain 部分，本轮不改其逻辑）。
 *
 * 数据文件：
 *  - data/fengshui-data.json   形势演示数据 + 占位文案（盘数部分已不再使用）
 *  - data/presets.json         A1/A2/A3 预置算例期望值（REPORT §3.2 三表）
 *  - data/library/*.json       data/library/ 四个断语 JSON 的逐字节副本
 *                              （来源：~/workspace/fengshui-system-staging/data/library/；
 *                               共 206 条，verified 189 / 待核对 17（2026-12-18），本层不改其内容）
 * 断语匹配规则（以 combination 为准，不现编断语）：
 *  - flying_star：combination.mountain_star == 山星 且 facing_star == 向星
 *  - pattern：combination.pattern 与引擎格局名对应（见 matchPatterns 的映射注）；
 *    combination.case 为具体算例（A1/A2/A3）时还须与当前盘的元运/坐山/向首一致，
 *    不把算例专属断语套到其他盘上
 *  - bazhai：combination.ming_gua == 命卦数 且 auspicious_direction == 游年名
 *  - nine_star/annual：combination.star（+ 2026 年须 annual_position_2026/palace 相符；
 *    annual 条目另须 combination.year == 查询年）
 *  - zeri：combination.solar_term == 节气名，或 combination.topic 命中查询主题
 * 无匹配时返回空数组，UI 明示“断语库无匹配条目”，不编造。
 * ========================================================================== */
'use strict';

const API_CONTRACT_VERSION = '0.2.0-js-engine';

const CalcLib = window.FengshuiCalc;
if (!CalcLib) throw new Error('js/engine.js 未加载：api.js 须在其后引入');

const LIBRARY_FILES = {
  flyingStars: 'data/library/flying-stars.json',
  patterns: 'data/library/patterns.json',
  bazhai: 'data/library/bazhai.json',
  nineStarsAnnual: 'data/library/nine-stars-annual.json'
};

async function fetchJson(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error('数据加载失败：' + url + ' HTTP ' + r.status);
  return r.json();
}

class JsEngineAdapter {
  constructor() {
    this._data = null;
    this._presets = null;
    this._library = null;
    this._ready = null;
  }

  ready() {
    if (!this._ready) {
      this._ready = (async () => {
        const [data, presets, fs, pat, bz, nsa] = await Promise.all([
          fetchJson('data/fengshui-data.json'),
          fetchJson('data/presets.json'),
          fetchJson(LIBRARY_FILES.flyingStars),
          fetchJson(LIBRARY_FILES.patterns),
          fetchJson(LIBRARY_FILES.bazhai),
          fetchJson(LIBRARY_FILES.nineStarsAnnual)
        ]);
        this._data = data;
        this._presets = presets;
        this._library = {
          flyingStars: fs.entries, patterns: pat.entries,
          bazhai: bz.entries, nineStarsAnnual: nsa.entries,
          counts: {
            flyingStars: fs.count, patterns: pat.count,
            bazhai: bz.count, nineStarsAnnual: nsa.count,
            total: fs.count + pat.count + bz.count + nsa.count
          }
        };
        return this;
      })();
    }
    return this._ready;
  }

  _require() {
    if (!this._data) throw new Error('数据未加载：请先 await adapter.ready()');
  }

  /* ---------- 基础 ---------- */
  getGridOrder(orientation) { return CalcLib.getGridOrder(orientation || 'north'); }
  getPalaceDirectionCn() {
    const out = {};
    for (const p of Object.keys(CalcLib.PALACE_DIR)) out[p] = p === '中' ? '中宫' : CalcLib.PALACE_DIR[p];
    return out;
  }
  getMountains() { return CalcLib.mountains24(); }
  getTrigrams() { return CalcLib.trigrams(); }
  getMountainToPalace() { return CalcLib.mountainToPalace(); }
  getTerrain() { this._require(); return this._data.terrain; }
  getPlaceholders() { this._require(); return this._data.placeholders; }
  getPresets() { this._require(); return this._presets; }
  getLibraryCounts() { this._require(); return this._library.counts; }
  getCalc() { return CalcLib; }

  /* ---------- 飞星盘 ---------- */
  /* 把引擎盘归一化为 UI 形状：palaces[宫] = {yun, shan, xiang, dir} */
  _normalize(engineChart, id) {
    const palaces = {};
    for (const p of CalcLib.LUOSHU_PATH) {
      palaces[p] = {
        yun: engineChart.yunpan[p], shan: engineChart.shan[p],
        xiang: engineChart.xiang[p], dir: CalcLib.PALACE_DIR[p]
      };
    }
    const main = CalcLib.mainPattern(engineChart);
    return {
      id: id || 'CUSTOM',
      yun: CalcLib.YUN_LABELS[engineChart.yun],
      yunNumber: engineChart.yun,
      sit: engineChart.sit, facing: engineChart.facing,
      sitting_facing: '坐' + engineChart.sit + '向' + engineChart.facing,
      sitPalace: engineChart.sitPalace, facePalace: engineChart.facePalace,
      pattern: main || '无四大格局',
      patterns: engineChart.patterns.slice(),
      shanEntry: engineChart.shanEntry, xiangEntry: engineChart.xiangEntry,
      palaces
    };
  }

  computeChart(yun, sit, options) {
    return this._normalize(CalcLib.feixingChart(yun, sit, options || {}), (options && options.id) || 'CUSTOM');
  }

  getCharts() {
    this._require();
    const out = {};
    for (const id of Object.keys(this._presets.presets)) {
      const pr = this._presets.presets[id];
      out[id] = this.computeChart(pr.yun, pr.sit, { id });
    }
    return out;
  }
  getChart(id) {
    this._require();
    const pr = this._presets.presets[id];
    return pr ? this.computeChart(pr.yun, pr.sit, { id }) : null;
  }

  /* 自检：引擎输出 vs presets 期望，逐宫 27 项（运/山/向） */
  getSelfCheck() {
    this._require();
    const results = {};
    for (const id of Object.keys(this._presets.presets)) {
      const pr = this._presets.presets[id];
      const chart = CalcLib.feixingChart(pr.yun, pr.sit);
      const items = [];
      let pass = 0;
      for (const p of CalcLib.LUOSHU_PATH) {
        const exp = pr.expected[p];
        const got = { yun: chart.yunpan[p], shan: chart.shan[p], xiang: chart.xiang[p] };
        for (const k of ['yun', 'shan', 'xiang']) {
          const ok = got[k] === exp[k];
          if (ok) pass++;
          items.push({ palace: p, kind: k, expected: exp[k], actual: got[k], ok });
        }
      }
      results[id] = { id, yun: pr.yun, sit: pr.sit, total: items.length, pass, items };
    }
    return results;
  }

  /* ---------- 命卦 / 八宅 ---------- */
  /* birth: 'YYYY-MM-DD'，time: 'HH:MM' 或 'HH:MM:SS'（可选；缺省按当日 00:00，
     与 Python lichun_year(date) 语义一致）。返回命卦对象 + 边界提示信息。 */
  computeMingua(birth, gender, time) {
    const moment = birth + ' ' + (time ? (time.length === 5 ? time + ':00' : time) : '00:00:00');
    const ly = CalcLib.lichunYear(moment);
    const mg = CalcLib.minguaOf(ly.year, gender);
    const lichunDate = CalcLib.lichunMoment(+birth.slice(0, 4)).slice(0, 10);
    return {
      birth, time: time || '', gender: mg.gender,
      lichunYear: ly.year, lichunMoment: CalcLib.lichunMoment(+birth.slice(0, 4)),
      boundaryDay: birth === lichunDate && !time,
      raw: mg.raw, number: mg.number, gua: mg.gua, group: mg.group,
      jigong: mg.jigong, younian: mg.younian,
      label: mg.number + ' ' + mg.gua + (mg.jigong ? '（raw ' + mg.raw + '，' + mg.jigong + '）' : '')
    };
  }
  getMinguaCases() {
    return [
      { case: '男 1990-07-01', birth: '1990-07-01', gender: '男' },
      { case: '女 1990-07-01', birth: '1990-07-01', gender: '女' },
      { case: '男 1985-02-20', birth: '1985-02-20', gender: '男' },
      { case: '女 1985-02-20', birth: '1985-02-20', gender: '女' }
    ].map((c) => Object.assign({}, c, { result: this.computeMingua(c.birth, c.gender) }));
  }

  /* ---------- 流年 / 历法 ---------- */
  getAnnual(year) {
    const chart = CalcLib.annualChart(year);
    const sha = CalcLib.yearSha(year);
    return {
      year, center: CalcLib.annualCenter(year),
      centerName: CalcLib.STAR_NAMES[CalcLib.annualCenter(year)],
      chart, sha,
      distributionText: CalcLib.LUOSHU_PATH.map((p) => p + ' ' + chart[p]).join('、')
    };
  }
  almanacDay(date, time) {
    const moment = date + ' ' + (time ? (time.length === 5 ? time + ':00' : time) : '00:00:00');
    return CalcLib.almanacDay(moment);
  }
  lichunMoment(year) { return CalcLib.lichunMoment(year); }

  /* ---------- 断语匹配 ---------- */
  matchFlyingStar(shan, xiang) {
    this._require();
    return this._library.flyingStars.filter((e) =>
      e.combination.mountain_star === shan && e.combination.facing_star === xiang);
  }
  /* 引擎格局名 → 断语库 pattern 的映射：库中 pattern 为格局短名；
     引擎的「山星伏吟/向星伏吟」对应库「伏吟」、「山星反吟」对应库「山星反吟」、
     「连珠三般卦」对应库「连珠」、「山星与运星合十/向星与运星合十」对应库「合十」。
     「打劫」引擎不判定（feixing.py 无打劫判定），不匹配、不展示。
     算例专属条目（combination.case 形如「A1 八运坐子向午」）只对同元运/坐山/向首的盘展示；
     case 为「待核对」的通用条目按格局名匹配。 */
  matchPatterns(enginePatterns, chart) {
    this._require();
    const names = new Set();
    for (const p of enginePatterns || []) {
      const head = p.split('（')[0];
      names.add(head);
      if (head === '山星伏吟' || head === '向星伏吟') names.add('伏吟');
      if (head === '山星与运星合十' || head === '向星与运星合十') names.add('合十');
      if (head === '连珠三般卦') names.add('连珠');
    }
    const caseMatches = (e) => {
      const c = e.combination.case;
      if (!c || c === '待核对') return true;
      if (!chart) return false;
      const expected = CalcLib.YUN_LABELS[chart.yunNumber] + '坐' + chart.sit + '向' + chart.facing;
      return c.endsWith(expected);
    };
    return this._library.patterns.filter((e) => names.has(e.combination.pattern) && caseMatches(e));
  }
  matchBazhai(mingGuaNumber, younianName) {
    this._require();
    return this._library.bazhai.filter((e) =>
      e.combination.ming_gua === mingGuaNumber &&
      e.combination.auspicious_direction === younianName);
  }
  matchAnnual(year, palace, star) {
    this._require();
    return this._library.nineStarsAnnual.filter((e) => {
      const c = e.combination;
      if (e.type === 'nine_star') {
        return c.star === star && year === 2026 && c.annual_position_2026 === palace + '宫';
      }
      if (e.type === 'annual') {
        if (c.year !== year) return false;
        if (c.palace) return c.palace === palace + '宫' && c.star === star;
        return false; /* topic 型年度条目由 matchAnnualTopics 单独取 */
      }
      return false;
    });
  }
  matchAnnualTopics(year) {
    this._require();
    return this._library.nineStarsAnnual.filter((e) =>
      e.type === 'annual' && e.combination.year === year && e.combination.topic);
  }
  matchZeriByTerm(termName) {
    this._require();
    return this._library.nineStarsAnnual.filter((e) =>
      e.type === 'zeri' && e.combination.solar_term === termName);
  }
  matchZeriTopic(topic) {
    this._require();
    return this._library.nineStarsAnnual.filter((e) =>
      e.type === 'zeri' && e.combination.topic === topic);
  }
}

function createEngineClient(options) {
  const adapter = (options && options.adapter) || new JsEngineAdapter();
  const api = {};
  const methods = ['getGridOrder', 'getPalaceDirectionCn', 'getCharts', 'getChart',
    'computeChart', 'getSelfCheck', 'computeMingua', 'getMinguaCases', 'getAnnual',
    'almanacDay', 'lichunMoment', 'getMountains', 'getTrigrams', 'getMountainToPalace',
    'getTerrain', 'getPlaceholders', 'getPresets', 'getLibraryCounts', 'getCalc',
    'matchFlyingStar', 'matchPatterns', 'matchBazhai', 'matchAnnual',
    'matchAnnualTopics', 'matchZeriByTerm', 'matchZeriTopic'];
  for (const m of methods) api[m] = adapter[m].bind(adapter);
  api.ready = adapter.ready.bind(adapter);
  return { api, adapter, contractVersion: API_CONTRACT_VERSION };
}

window.FengshuiEngine = { createEngineClient, JsEngineAdapter, API_CONTRACT_VERSION };
