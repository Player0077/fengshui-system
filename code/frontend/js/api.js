/* ============================================================================
 * 风水排盘 · 引擎 API 层（js/api.js）
 * ----------------------------------------------------------------------------
 * 本文件只定义接口约定 + 本地演示数据适配器，不实现后端调用。
 * 完整约定见 API_CONTRACT.md。UI 代码（js/app.js）只通过 EngineAPI 拿数，
 * 不直接读 data/fengshui-data.json，不直接写盘数。
 *
 * 适配器：
 *  - LocalDataAdapter（当前唯一实现）：读 data/fengshui-data.json，
 *    引擎就绪前作数据源；A2 山星只取 mountain_star_skill（Skill 口径），
 *    不混用、不平均（INC-1）。
 *  - HttpEngineAdapter（待引擎就绪后实现）：按 API_CONTRACT.md 的
 *    REST 约定调后端；实现后只需把 createEngineClient 的 adapter 换掉，
 *    UI 代码不用改。
 * ========================================================================== */
'use strict';

/** 接口约定版本（与 API_CONTRACT.md 同步）。 */
const API_CONTRACT_VERSION = '0.1.0-draft';

/**
 * EngineAPI 接口（UI 唯一依赖面）：
 *  getMeta()            -> { title, date, source, notes[] }
 *  getDemoLabel()       -> string
 *  getGridOrder()       -> string[]  九宫格子顺序（北上南下）
 *  getPalaceDirectionCn()-> { 宫名: 方位中文 }
 *  getCharts()          -> { A1, A3, A2 }，每盘 { id, yun, sitting_facing,
 *                            pattern | pattern_skill_only, consistency,
 *                            warning?, warning_detail?, mountain_star_source?,
 *                            palaces: { 宫名: { yun, shan, xiang, dir } } }
 *  getChart(id)         -> 单盘（同上）；id 非法返回 null
 *  getMingua()          -> { cases[], auspicious_four[], inauspicious_four[], caveat, source }
 *  getAnnual()          -> { centers: {2024,2025,2026,2027}, year_2026: {...} }
 *  getMountains()       -> [{ name, center }]  24 山
 *  getTrigrams()        -> [{ name, degree }]  八卦
 *  getMountainToPalace()-> { 山名: 宫名 }
 *  getLichun()          -> 立春 2026 口径对象
 *  getEntryConvention() -> { ui_text, detail, source }
 *  getPlaceholders()    -> { compass_layers, interpretation_per_palace,
 *                            pay_per_use_price, zeri_11_categories }
 *  getTerrain()         -> { contexts{A1,A3}, markers[], items[],
 *                            review_steps[], sources[] }
 */
class LocalDataAdapter {
  constructor(dataUrl) {
    this.dataUrl = dataUrl || 'data/fengshui-data.json';
    this._data = null;
    this._ready = null;
  }

  /** 只加载一次；失败时抛错，UI 层显示“演示数据加载失败”。 */
  ready() {
    if (!this._ready) {
      this._ready = fetch(this.dataUrl).then((r) => {
        if (!r.ok) throw new Error('演示数据加载失败：HTTP ' + r.status);
        return r.json();
      }).then((d) => { this._data = d; return d; });
    }
    return this._ready;
  }

  _require() {
    if (!this._data) throw new Error('数据未加载：请先 await adapter.ready()');
    return this._data;
  }

  /* -- 归一化：把 JSON 的宫数组转成 UI 用的“宫名 -> {yun,shan,xiang,dir}” -- */
  _normalizeChart(raw) {
    const palaces = {};
    for (const p of raw.palaces) {
      // A1/A3 用 mountain_star；A2 只含 mountain_star_skill（Skill 口径）。
      const shan = ('mountain_star' in p) ? p.mountain_star : p.mountain_star_skill;
      palaces[p.palace] = { yun: p.yun_star, shan, xiang: p.facing_star, dir: p.direction };
    }
    const out = {
      id: raw.id, yun: raw.yun, sitting_facing: raw.sitting_facing,
      consistency: raw.consistency, palaces,
    };
    if (raw.pattern) out.pattern = raw.pattern;
    if (raw.pattern_skill_only) out.pattern_skill_only = raw.pattern_skill_only;
    if (raw.mountain_star_source) out.mountain_star_source = raw.mountain_star_source;
    if (raw.warning) out.warning = raw.warning;
    if (raw.warning_detail) out.warning_detail = raw.warning_detail;
    return out;
  }

  getMeta() { return this._require().meta; }
  getDemoLabel() { return this._require().demo_label; }
  getGridOrder() { return this._require().grid_order.slice(); }
  getPalaceDirectionCn() { return Object.assign({}, this._require().palace_direction_cn); }
  getCharts() {
    const raw = this._require().charts;
    const out = {};
    for (const id of Object.keys(raw)) out[id] = this._normalizeChart(raw[id]);
    return out;
  }
  getChart(id) {
    const raw = this._require().charts[id];
    return raw ? this._normalizeChart(raw) : null;
  }
  getMingua() { return this._require().mingua; }
  getAnnual() { return this._require().annual; }
  getMountains() { return this._require().mountains24.slice(); }
  getTrigrams() { return this._require().trigrams.slice(); }
  getMountainToPalace() { return Object.assign({}, this._require().mountain_to_palace); }
  getLichun() { return this._require().lichun2026; }
  getEntryConvention() { return this._require().entry_convention; }
  getPlaceholders() { return this._require().placeholders; }
  getTerrain() { return this._require().terrain; }
}

/**
 * createEngineClient({ adapter })：UI 入口。
 * 当前传 LocalDataAdapter；引擎就绪后传 HttpEngineAdapter（见 API_CONTRACT.md）。
 * 返回 { api, adapter, contractVersion }；api 的方法与 EngineAPI 接口同名。
 */
function createEngineClient(options) {
  const adapter = (options && options.adapter) || new LocalDataAdapter();
  const api = {};
  const methods = ['getMeta', 'getDemoLabel', 'getGridOrder', 'getPalaceDirectionCn',
    'getCharts', 'getChart', 'getMingua', 'getAnnual', 'getMountains', 'getTrigrams',
    'getMountainToPalace', 'getLichun', 'getEntryConvention', 'getPlaceholders', 'getTerrain'];
  for (const m of methods) api[m] = adapter[m].bind(adapter);
  api.ready = adapter.ready.bind(adapter);
  return { api, adapter, contractVersion: API_CONTRACT_VERSION };
}

/* 浏览器全局导出（零构建、零依赖：直接 <script> 引入）。 */
window.FengshuiEngine = { createEngineClient, LocalDataAdapter, API_CONTRACT_VERSION };
