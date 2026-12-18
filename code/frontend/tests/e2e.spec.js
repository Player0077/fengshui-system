/* 风水排盘前端 E2E 冒烟（playwright-skill：getByRole、web-first 断言、禁 waitForTimeout）
 * 覆盖：8 路由切换、盘切换、宫点选/方向键、表单校验、弹窗、形势核查清单与地图采样、档案抽屉、
 * 九宫全表逐值核对（27 格 × 运/山/向）、窄屏无横向溢出。
 * 数字期望值照 ALIGNMENT.md §6 附表（REPORT §3.2）转抄。
 */
import { test, expect } from '@playwright/test';

/* 宫名 -> [运星, 山星, 向星] */
const CHARTS = {
  A1: { '中': [8, 4, 3], '乾': [9, 5, 2], '兑': [1, 6, 1], '艮': [2, 7, 9], '离': [3, 8, 8], '坎': [4, 9, 7], '坤': [5, 1, 6], '震': [6, 2, 5], '巽': [7, 3, 4] },
  A3: { '中': [8, 9, 7], '乾': [9, 8, 6], '兑': [1, 7, 5], '艮': [2, 6, 4], '离': [3, 5, 3], '坎': [4, 4, 2], '坤': [5, 3, 1], '震': [6, 2, 9], '巽': [7, 1, 8] },
  A2: { '中': [9, 5, 4], '乾': [1, 4, 5], '兑': [2, 3, 6], '艮': [3, 2, 7], '离': [4, 1, 8], '坎': [5, 9, 9], '坤': [6, 8, 1], '震': [7, 7, 2], '巽': [8, 6, 3] },
};
const DIR_CN = { '乾': '西北', '坎': '北', '艮': '东北', '兑': '西', '中': '中宫', '震': '东', '坤': '西南', '离': '南', '巽': '东南' };

async function gotoPage(page, hash) {
  await page.goto(`/${hash}`);
  await expect(page.locator('body[data-ready="true"]')).toBeAttached();
}

test.describe('首页与路由', () => {
  test('首页：演示标注 + 3 档案卡 + A2 警告', async ({ page }) => {
    await gotoPage(page, '#/home');
    await expect(page.locator('#page-home')).toHaveClass(/active/);
    await expect(page.getByText('前端引擎真实计算（口径同 Python 引擎）；门禁未全绿，不得宣称已验证准确。').first()).toBeVisible();
    await expect(page.locator('#archive-cards article')).toHaveCount(3);
    await expect(page.locator('#archive-cards')).toContainText('A1 · 八运坐子向午');
    await expect(page.locator('#archive-cards')).toContainText('A3 · 八运坐乾向巽');
    await expect(page.locator('#archive-cards')).toContainText('A2 · 九运坐子向午');
    await expect(page.locator('#archive-cards')).toContainText('山星按 G6 裁决的 Skill 口径（五入中借坐山子阴逆飞）；Calc 反向算法已禁用。');
    await expect(page.locator('#archive-cards')).toContainText('自检：27/27 一致');
    await expect(page.locator('footer')).toContainText('门禁状态：REPORT §6 12 项中 11 项未绿，0 项可交付');
  });

  test('8 路由切换 + aria-current 同步', async ({ page }) => {
    const routes = [
      ['#/home', 'home'], ['#/input', 'input'], ['#/flying-stars', 'flying-stars'],
      ['#/bazhai', 'bazhai'], ['#/compass', 'compass'], ['#/date', 'date'],
      ['#/report', 'report'], ['#/terrain', 'terrain'],
    ];
    await gotoPage(page, '#/home');
    for (const [hash, name] of routes) {
      await page.goto(`/${hash}`);
      await expect(page.locator(`#page-${name}`)).toHaveClass(/active/);
      /* 报告链接只在 ≤639px 底导航可见，断言属性而非可见性 */
      await expect(page.locator(`a[href="${hash}"][aria-current="page"]`).first()).toHaveAttribute('aria-current', 'page');
      await expect(page.locator(`#page-${name} .demo`).first()).toBeVisible();
    }
  });

  test('路由直达带参：#/flying-stars/A2 与 #/report/A3', async ({ page }) => {
    await gotoPage(page, '#/flying-stars/A2');
    await expect(page.locator('#a2-warn')).toBeVisible();
    await expect(page.locator('#current-chart')).toContainText('A2 · 九运坐子向午');
    await gotoPage(page, '#/report/A3');
    await expect(page.locator('#report-summary')).toContainText('格局：旺山旺向');
  });
});

test.describe('九宫盘', () => {
  test('A1/A3/A2 九宫全表逐值核对（27 格 × 运/山/向）', async ({ page }) => {
    await gotoPage(page, '#/flying-stars');
    for (const id of ['A1', 'A3', 'A2']) {
      await page.locator('#chart-seg').getByRole('button', { name: new RegExp(`^${id} ·`) }).click();
      await expect(page.locator('#current-chart')).toContainText(id);
      for (const [palace, [yun, shan, xiang]] of Object.entries(CHARTS[id])) {
        const cell = page.locator('#grid9').getByRole('gridcell', { name: `${palace}宫 ${DIR_CN[palace]}，运星${yun}，山星${shan}，向星${xiang}` });
        await expect(cell).toBeVisible();
      }
    }
  });

  test('A2 红条警告 + 格局弹窗含裁决提示', async ({ page }) => {
    await gotoPage(page, '#/flying-stars/A2');
    await expect(page.locator('#a2-warn .warn-red')).toContainText('山星按 G6 裁决的 Skill 口径计算，Calc 反向算法已禁用');
    await expect(page.locator('#chart-consistency')).toContainText('不展示 Calc 山星值');
    await page.getByRole('button', { name: '查看格局说明' }).click();
    const dlg = page.getByRole('dialog', { name: '格局说明' });
    await expect(dlg).toBeVisible();
    await expect(dlg).toContainText('格局：双星到坐');
    await expect(dlg).toContainText('山星反吟');
    await expect(page.locator('#pattern-warn')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dlg).toBeHidden();
    await expect(page.getByRole('button', { name: '查看格局说明' })).toBeFocused();
  });

  test('点宫联动逐宫解读 + 方向键导航', async ({ page }) => {
    await gotoPage(page, '#/flying-stars');
    const cell = page.locator('#grid9').getByRole('gridcell', { name: /离宫 南，运星3，山星8，向星8/ });
    await cell.click();
    await expect(page.locator('#palace-detail')).toContainText('离宫（南）：运星 3');
    await expect(page.locator('#palace-detail')).toContainText('山星 8');
    await expect(page.locator('#palace-detail')).toContainText('FS-81');
    await expect(page.locator('#palace-rows .palace-row.sel')).toContainText('离宫');
    await cell.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#grid9').getByRole('gridcell', { name: /巽宫/ })).toBeFocused();
    await page.keyboard.press('Home');
    await expect(page.locator('#grid9').getByRole('gridcell', { name: /乾宫/ })).toBeFocused();
  });

  test('流年切换：任意年份全表 + 自检面板 27/27', async ({ page }) => {
    await gotoPage(page, '#/flying-stars');
    await expect(page.locator('#annual-out')).toContainText('中 1、乾 2、兑 3、艮 4、离 5、坎 6、坤 7、震 8、巽 9');
    await page.locator('#year-seg').getByRole('button', { name: '2025' }).click();
    await expect(page.locator('#annual-center')).toContainText('中宫 2');
    await expect(page.locator('#annual-out')).toContainText('分布：中 2、乾 3、兑 4、艮 5、离 6、坎 7、坤 8、震 9、巽 1');
    await page.locator('#year-seg').getByRole('button', { name: '2024' }).click();
    await expect(page.locator('#annual-center')).toContainText('中宫 3');
    await expect(page.locator('#selfcheck-summary')).toContainText('A1（八运坐子）：27/27 一致');
    await expect(page.locator('#selfcheck-summary')).toContainText('A2（九运坐子）：27/27 一致');
  });
});

test.describe('命卦 / 八宅', () => {
  test('4 例切换 + 四吉四凶表', async ({ page }) => {
    await gotoPage(page, '#/bazhai');
    await expect(page.locator('#page-bazhai .warn').first()).toContainText('命卦公式未经外部权威对照（G9未绿）');
    await page.locator('#mingua-seg').getByRole('button', { name: '男 1985-02-20' }).click();
    await expect(page.locator('#mg-title')).toContainText('命卦：6 乾 ｜ 西四命');
    await expect(page.locator('#mg-table')).toContainText('生气');
    await expect(page.locator('#mg-table')).toContainText('兑（西）');
    await expect(page.locator('#mg-table')).toContainText('绝命');
    await expect(page.locator('#mg-table')).toContainText('离（南）');
    await page.locator('#mingua-seg').getByRole('button', { name: '女 1990-07-01' }).click();
    await expect(page.locator('#mg-title')).toContainText('命卦：8 艮（raw 5，女命五寄艮） ｜ 西四命');
  });

  test('小九宫点宫联动吉凶名', async ({ page }) => {
    await gotoPage(page, '#/bazhai');
    const cell = page.locator('#mini9').getByRole('gridcell', { name: /巽宫/ });
    await cell.click();
    await expect(page.locator('#mini9-detail')).toContainText('巽宫（东南）：生气。');
  });
});

test.describe('起盘输入', () => {
  test('空表单提交：错误条聚焦 + 逐项报错', async ({ page }) => {
    await gotoPage(page, '#/input');
    await page.getByRole('button', { name: '开始排盘' }).click();
    await expect(page.locator('#form-error')).toBeVisible();
    await expect(page.locator('#form-error')).toContainText('请补全必填项');
    await expect(page.locator('#err-mtn')).toBeVisible();
    await expect(page.locator('#err-year')).toBeHidden();
  });

  test('年份/度数校验：1900–2043 与 0–360', async ({ page }) => {
    await gotoPage(page, '#/input');
    await page.locator('#mtn-grid').getByRole('button', { name: '子' }).click();
    await page.locator('#page-input').getByLabel('建造 / 入住年份').fill('1899');
    await page.getByRole('button', { name: '开始排盘' }).click();
    await expect(page.locator('#err-year')).toBeVisible();
    await page.locator('#page-input').getByLabel('建造 / 入住年份').fill('2008');
    await page.locator('#page-input').getByLabel('度数（0–360，不含 360）').fill('360');
    await expect(page.locator('#err-degree')).toBeVisible();
  });

  test('兼向提示：352.5° 距下侧边界 ≤1.5°', async ({ page }) => {
    await gotoPage(page, '#/input');
    await page.locator('#page-input').getByLabel('度数（0–360，不含 360）').fill('352.5');
    await expect(page.locator('#jianxiang')).toContainText('接近子/壬交界');
    await expect(page.locator('#jianxiang')).toContainText('兼向超过 3°');
  });

  test('朝向换算：午 → 坐子 + 填表提交真实计算', async ({ page }) => {
    await gotoPage(page, '#/input');
    await page.getByRole('button', { name: '我只有朝向，帮我换算' }).click();
    await page.locator('#facing-select').selectOption('午');
    await expect(page.locator('#facing-result')).toContainText('已按朝向“午”换算为坐山“子”。');
    await expect(page.locator('#page-input').getByLabel('度数（0–360，不含 360）')).toHaveValue('0');
    await page.locator('#page-input').getByLabel('建造 / 入住年份').fill('2008');
    await page.locator('#page-input').getByLabel('出生日期（可选，与性别成对填写）').fill('1990-07-01');
    await page.locator('#page-input').getByRole('radio', { name: '男' }).check();
    await page.getByRole('button', { name: '开始排盘' }).click();
    await expect(page).toHaveURL(/#\/flying-stars/);
    await expect(page.getByRole('status')).toContainText('已计算：八运坐子向午，格局 双星到向');
    await expect(page.locator('#current-chart')).toContainText('八运坐子向午');
  });

  test('清空表单复位', async ({ page }) => {
    await gotoPage(page, '#/input');
    await page.locator('#mtn-grid').getByRole('button', { name: '子' }).click();
    await page.locator('#page-input').getByLabel('建造 / 入住年份').fill('2008');
    await page.getByRole('button', { name: '清空表单' }).click();
    await expect(page.locator('#page-input').getByLabel('建造 / 入住年份')).toHaveValue('');
    await expect(page.locator('#page-input').getByLabel('度数（0–360，不含 360）')).toHaveValue('');
    await expect(page.locator('#mtn-grid button[aria-pressed="true"]')).toHaveCount(0);
  });
});

test.describe('罗盘', () => {
  test('滑杆旋转 + 24 山点选联动小九宫', async ({ page }) => {
    await gotoPage(page, '#/compass');
    await expect(page.locator('#page-compass .warn-red')).toContainText('不作实地定向依据');
    await page.locator('#rot-slider').fill('180');
    await expect(page.locator('#compass-reading')).toContainText('午山 180°');
    await page.locator('#compass-mtn').getByRole('button', { name: '午', exact: true }).click();
    await expect(page.locator('#compass-mtn-detail')).toContainText('午山属离宫（南），向星见九宫盘。');
    await expect(page.locator('#compass-reading')).toContainText('午山 180°');
  });

  test('复位 0° + 未选坐山时“旋转到坐山”跳输入页', async ({ page }) => {
    await gotoPage(page, '#/compass');
    await page.locator('#rot-slider').fill('90');
    await page.getByRole('button', { name: '复位 0°' }).click();
    await expect(page.locator('#compass-reading')).toContainText('子山 0°');
    await page.getByRole('button', { name: '旋转到坐山' }).click();
    await expect(page).toHaveURL(/#\/input/);
    await expect(page.getByRole('status')).toContainText('请先在起盘页选坐山');
  });
});

test.describe('择日', () => {
  test('未选日期提示 + 单日真实计算 + 事项断语匹配', async ({ page }) => {
    await gotoPage(page, '#/date');
    await page.getByRole('button', { name: '查询单日通书' }).click();
    await expect(page.locator('#almanac-out')).toContainText('请先选择日期。');
    await page.locator('#almanac-date').fill('2026-02-04');
    await page.getByRole('button', { name: '查询单日通书' }).click();
    await expect(page.locator('#almanac-out')).toContainText('立春分年：2025 年');
    await expect(page.locator('#almanac-out')).toContainText('下一节气：立春 2026-02-04 04:02:08');
    await page.getByRole('button', { name: '选择事项' }).click();
    await expect(page.locator('#zeri-out')).toContainText('择日共 11 类事项筛选');
    await expect(page.locator('#zeri-out')).toContainText('11 类事项名称清单待核对');
  });
});

test.describe('解读 / 报告', () => {
  test('A2 报告红条 + 免费区摘要 + 解锁弹窗只画 UI', async ({ page }) => {
    await gotoPage(page, '#/report/A2');
    await expect(page.locator('#report-a2-warn')).toBeVisible();
    await expect(page.locator('#report-summary')).toContainText('格局：双星到坐');
    await expect(page.locator('#report-summary')).toContainText('山星反吟');
    await expect(page.locator('#report-palaces')).toContainText('FS-50');
    await expect(page.locator('#page-report')).toContainText('[价格待定]');
    await page.getByRole('button', { name: '解锁本盘完整解读' }).click();
    const dlg = page.getByRole('dialog', { name: '解锁本盘完整解读' });
    await expect(dlg).toBeVisible();
    await expect(dlg).toContainText('[支付未实现 — 原型只画 UI，不实现支付]');
    await page.getByRole('button', { name: '确认（演示）' }).click();
    await expect(page.locator('#unlock-result')).toContainText('[支付未实现 — 本页只展示解锁形态，不实现支付]');
    await page.keyboard.press('Escape');
    await expect(dlg).toBeHidden();
    await expect(page.getByRole('button', { name: '解锁本盘完整解读' })).toBeFocused();
  });

  test('格局断语算例专属条目不套用到其他盘', async ({ page }) => {
    await gotoPage(page, '#/report/A1');
    await expect(page.locator('#report-patterns')).toContainText('FS-93');
    await gotoPage(page, '#/input');
    await page.locator('#mtn-grid').getByRole('button', { name: '子' }).click();
    await page.locator('#yun-select').selectOption('1');
    await page.getByRole('button', { name: '开始排盘' }).click();
    await expect(page).toHaveURL(/#\/flying-stars/);
    await expect(page.locator('#current-chart')).toContainText('一运坐子向午');
    await page.evaluate(() => { location.hash = '#/report'; });
    await expect(page.locator('#report-summary')).toContainText('格局：双星到向');
    await expect(page.locator('#report-patterns')).not.toContainText('FS-93');
    await expect(page.locator('#report-patterns')).toContainText('该格局断语库无匹配条目');
  });
});

test.describe('形势峦头', () => {
  test('核查清单 9 项：依据/结论齐全 + 红线文案', async ({ page }) => {
    await gotoPage(page, '#/terrain');
    const items = page.locator('#terrain-items .terrain-item');
    await expect(items).toHaveCount(9);
    for (let i = 0; i < 9; i++) {
      await expect(items.nth(i)).toContainText('依据：');
      await expect(items.nth(i)).toContainText('结论：');
      await expect(items.nth(i)).toContainText('尚未落点采样');
    }
    await expect(items.first().locator('.badge')).toContainText('疑似，须人工复核');
    await expect(page.locator('#terrain-conclusion-ridge')).toContainText('疑似，须人工复核');
    await expect(page.locator('#terrain-conclusion-jiexue')).toContainText('待人工复核');
    await expect(page.locator('#terrain-items')).toContainText('做不了：30 米 DEM 看不了小区级结穴');
    await expect(page.locator('#terrain-items')).toContainText('不编位置、分数、价格');
    await expect(page.locator('#terrain-items')).toContainText('不编具体煞形与吉凶');
  });

  test('演示盘切换只改本页上下文，不联动全局当前盘', async ({ page }) => {
    await gotoPage(page, '#/terrain');
    await page.locator('#terrain-seg').getByRole('button', { name: 'A3 · 八运坐乾向巽' }).click();
    await expect(page.locator('#terrain-ctx-title')).toContainText('当前演示盘：A3 · 八运坐乾向巽');
    await expect(page.locator('#terrain-ctx-pattern')).toContainText('格局：旺山旺向');
    await expect(page.locator('#current-chart')).toContainText('当前盘：A1 · 八运坐子向午');
    await expect(page.locator('#terrain-seg')).not.toContainText('A2');
  });

  test('人工复核复选框 + 数据来源含地图接口', async ({ page }) => {
    await gotoPage(page, '#/terrain');
    await page.getByRole('checkbox', { name: '已确认主脉' }).check();
    await expect(page.getByRole('checkbox', { name: '已确认主脉' })).toBeChecked();
    await expect(page.locator('#terrain-sources')).toContainText('高德');
    await expect(page.locator('#terrain-sources')).toContainText('Copernicus DEM GLO-30');
    await expect(page.locator('#terrain-sources')).toContainText('OpenTopography');
    await expect(page.locator('#terrain-sources')).toContainText('OpenStreetMap');
    await expect(page.locator('#terrain-sources')).toContainText('OpenTopoData');
  });

  /* 地图采样：Leaflet CDN 在测试环境可能被拦，用 route 拦截 CDN 返回本地 stub
   * （只实现 js/map.js 用到的 L.map / tileLayer / circleMarker 最小面），
   * 瓦片请求直接 abort；OpenTopoData 用 route 返回固定高程（100 + 序号；13×13=169 点分片连续序号，中心序号 84 → 184，最高 268，最低 100，高差 168）。 */
  const LEAFLET_STUB = `
window.__terrainStubLayers = [];
function __mkLayer(kind, arg, opts) {
  var layer = {
    kind: kind, arg: arg, opts: opts || {}, _tileerror: null, _layers: [],
    addTo: function () { window.__terrainStubLayers.push(layer); return layer; },
    on: function (ev, fn) { if (ev === 'tileerror') layer._tileerror = fn; return layer; },
    addLayer: function (l) { layer._layers.push(l); return layer; },
    clearLayers: function () { layer._layers = []; return layer; },
    setLatLng: function (ll) { layer.arg = ll; window.__terrainStubMarker = ll; return layer; },
    setRadius: function () { return layer; },
  };
  return layer;
}
window.L = {
  map: function (id) {
    var el = document.getElementById(id);
    var m = {
      _click: null, _onMap: [],
      setView: function (ll, z) { window.__terrainStubView = [ll, z]; return m; },
      getBounds: function () {
        return {
          getWest: function () { return 113.9; }, getSouth: function () { return 40.0; },
          getEast: function () { return 114.3; }, getNorth: function () { return 40.3; },
        };
      },
      on: function (ev, fn) { if (ev === 'click') m._click = fn; return m; },
      invalidateSize: function () { return m; },
      hasLayer: function (l) { return m._onMap.indexOf(l) >= 0; },
      removeLayer: function (l) {
        var i = m._onMap.indexOf(l);
        if (i >= 0) m._onMap.splice(i, 1);
        return m;
      },
    };
    window.__terrainStubMap = m;
    if (el) el.classList.add('leaflet-container');
    return m;
  },
  tileLayer: function (url, opts) {
    var layer = __mkLayer('tile', url, opts);
    var origAdd = layer.addTo;
    layer.addTo = function () {
      if (window.__terrainStubMap) window.__terrainStubMap._onMap.push(layer);
      return origAdd();
    };
    (window.__terrainStubTileLayers = window.__terrainStubTileLayers || []).push(layer);
    window.__terrainStubTileLayer = layer;
    return layer;
  },
  circleMarker: function (latlng, opts) { return __mkLayer('circleMarker', latlng, opts); },
  circle: function (latlng, opts) { return __mkLayer('circle', latlng, opts); },
  polygon: function (pts, opts) { return __mkLayer('polygon', pts, opts); },
  polyline: function (pts, opts) { return __mkLayer('polyline', pts, opts); },
  marker: function (latlng, opts) { return __mkLayer('marker', latlng, opts); },
  divIcon: function (opts) { return { kind: 'divIcon', opts: opts }; },
  layerGroup: function () {
    var g = __mkLayer('layerGroup', null, {});
    (window.__terrainStubGroups = window.__terrainStubGroups || []).push(g);
    return g;
  },
};
window.__terrainStubClick = function (lat, lon) {
  if (window.__terrainStubMap && window.__terrainStubMap._click) {
    window.__terrainStubMap._click({ latlng: { lat: lat, lng: lon } });
  }
};
window.__terrainStubTileError = function () {
  (window.__terrainStubTileLayers || []).forEach(function (l) { if (l._tileerror) l._tileerror({}); });
};
window.__terrainStubAnnoTexts = function () {
  var texts = [];
  (window.__terrainStubGroups || []).forEach(function (g) {
    g._layers.forEach(function (l) {
      if (l.kind === 'marker' && l.opts.icon && l.opts.icon.opts.html) {
        texts.push(l.opts.icon.opts.html.textContent);
      }
    });
  });
  return texts;
};
`;

  async function stubLeaflet(page) {
    await page.route('**/leaflet.css', (route) => route.fulfill({ contentType: 'text/css', body: '' }));
    await page.route('**/leaflet.js', (route) => route.fulfill({ contentType: 'text/javascript', body: LEAFLET_STUB }));
    await page.route('**/tile.openstreetmap.org/**', (route) => route.abort());
    await page.route('**/server.arcgisonline.com/**', (route) => route.abort());
    await page.route('**/tile.opentopomap.org/**', (route) => route.abort());
  }

  async function stubElevationSuccess(page) {
    let offset = 0;
    await page.route('**/api.opentopodata.org/**', async (route) => {
      const url = new URL(route.request().url());
      const locs = (url.searchParams.get('locations') || '').split('|').filter(Boolean);
      const results = locs.map((s, i) => {
        const parts = s.split(',').map(Number);
        return { dataset: 'srtm30m', elevation: 100 + offset + i, location: { lat: parts[0], lng: parts[1] } };
      });
      offset += locs.length;
      await route.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ status: 'OK', results }) });
    });
  }

  /* Photon mock（主源）：handler(q, url) 返回 features 数组、{status} 或原始对象；
   * {abort:true} 模拟主源网络不可达；记录请求 URL */
  function photonFeature(name, lat, lon, props) {
    return {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [lon, lat] },
      properties: Object.assign({ name, country: '中国' }, props || {}),
    };
  }
  async function stubPhoton(page, handler) {
    const urls = [];
    await page.route('**/photon.komoot.io/**', async (route) => {
      const url = new URL(route.request().url());
      urls.push(url);
      const out = handler(url.searchParams.get('q') || '', url);
      if (out && out.abort) {
        await route.abort();
      } else if (out && out.status) {
        await route.fulfill({ status: out.status, contentType: 'text/plain', headers: { 'access-control-allow-origin': '*' }, body: 'error' });
      } else {
        const body = Array.isArray(out) ? { type: 'FeatureCollection', features: out } : (out || { type: 'FeatureCollection', features: [] });
        await route.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
      }
    });
    return urls;
  }

  /* Nominatim mock（备源）：handler(q, url) 返回结果数组或 {status}；记录请求 URL */
  async function stubNominatim(page, handler) {
    const urls = [];
    await page.route('**/nominatim.openstreetmap.org/**', async (route) => {
      const url = new URL(route.request().url());
      urls.push(url);
      const out = handler(url.searchParams.get('q') || '', url);
      if (out && out.status) {
        await route.fulfill({ status: out.status, contentType: 'text/plain', headers: { 'access-control-allow-origin': '*' }, body: 'error' });
      } else {
        await route.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(out || []) });
      }
    });
    return urls;
  }

  test('地图落点采样成功：经纬度/高程/热力图/依据出现', async ({ page }) => {
    await stubLeaflet(page);
    await stubElevationSuccess(page);
    await gotoPage(page, '#/terrain');
    await expect(page.locator('#terrain-map')).toHaveAttribute('data-ready', 'true');
    await page.evaluate(() => window.__terrainStubClick(40.04, 116.21));
    await expect(page.locator('#terrain-coords')).toContainText('40.040000');
    await expect(page.locator('#terrain-coords')).toContainText('116.210000');
    await expect(page.locator('#terrain-elevation')).toContainText('184.0 米');
    await expect(page.locator('#terrain-elevation')).toContainText('数据源：OpenTopoData');
    await expect(page.locator('#terrain-stats')).toContainText('最高 268.0');
    await expect(page.locator('#terrain-stats')).toContainText('最低 100.0');
    await expect(page.locator('#terrain-stats')).toContainText('高差 168.0');
    await expect(page.locator('#terrain-stats')).toContainText('平均 184.0');
    await expect(page.locator('#terrain-heatmap')).toBeVisible();
    await expect(page.locator('#terrain-heatmap')).toHaveAttribute('data-rendered', 'true');
    await expect(page.locator('#terrain-profile')).toHaveAttribute('data-rendered', 'true');
    await expect(page.locator('#terrain-basis-ridge')).toContainText('周边最高 268.0 米');
    await expect(page.locator('#terrain-basis-ridge')).toContainText('高差 168.0 米');
    await expect(page.locator('#terrain-conclusion-ridge')).toContainText('疑似，须人工复核');
    await expect(page.locator('#terrain-basis-jiexue')).toContainText('结穴须人工复核');
    await page.evaluate(() => window.__terrainStubClick(40.05, 116.22));
    await expect(page.locator('#terrain-coords')).toContainText('40.050000');
    await expect(page.locator('#terrain-coords')).toContainText('116.220000');
    const markerPos = await page.evaluate(() => window.__terrainStubMarker);
    expect(markerPos).toEqual([40.05, 116.22]);
  });

  test('高程两源都失败：明示暂不可用+可操作提示，无编造数值，落点仍可用', async ({ page }) => {
    await stubLeaflet(page);
    await page.route('**/api.opentopodata.org/**', (route) => route.fulfill({ status: 500, contentType: 'text/plain', headers: { 'access-control-allow-origin': '*' }, body: 'error' }));
    await page.route('**/api.open-elevation.com/**', (route) => route.fulfill({ status: 500, contentType: 'text/plain', headers: { 'access-control-allow-origin': '*' }, body: 'error' }));
    await gotoPage(page, '#/terrain');
    await expect(page.locator('#terrain-map')).toHaveAttribute('data-ready', 'true');
    await page.evaluate(() => window.__terrainStubClick(40.04, 116.21));
    await expect(page.locator('#terrain-elevation')).toContainText('高程接口暂不可用', { timeout: 15000 });
    await expect(page.locator('#terrain-stats')).toContainText('换个网络');
    await expect(page.locator('#terrain-stats')).toContainText('Muse 云端复算');
    await expect(page.locator('#terrain-coords')).toContainText('40.040000');
    await expect(page.locator('#terrain-heatmap')).toHaveAttribute('data-rendered', 'false');
    await expect(page.locator('#terrain-basis-ridge')).toContainText('高程接口暂不可用');
    await expect(page.locator('#terrain-explain-ridge')).toContainText('无法解读');
    const elevText = await page.locator('#terrain-elevation').textContent();
    expect(elevText).not.toMatch(/\d+(\.\d+)?\s*米/);
    const failState = await page.evaluate(() => window.TerrainMap.getState());
    expect(failState.annotationCount).toBe(0);
  });

  test('主源失败自动切备源 Open-Elevation：界面标注实际数据源', async ({ page }) => {
    await stubLeaflet(page);
    await page.route('**/api.opentopodata.org/**', (route) => route.fulfill({ status: 500, contentType: 'text/plain', headers: { 'access-control-allow-origin': '*' }, body: 'error' }));
    let offset = 0;
    const chunkSizes = [];
    await page.route('**/api.open-elevation.com/**', async (route) => {
      const url = new URL(route.request().url());
      const locs = (url.searchParams.get('locations') || '').split('|').filter(Boolean);
      chunkSizes.push(locs.length);
      const results = locs.map((s2, i) => {
        const parts = s2.split(',').map(Number);
        return { latitude: parts[0], longitude: parts[1], elevation: 100 + offset + i };
      });
      offset += locs.length;
      await route.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ results }) });
    });
    await gotoPage(page, '#/terrain');
    await expect(page.locator('#terrain-map')).toHaveAttribute('data-ready', 'true');
    await page.evaluate(() => window.__terrainStubClick(40.04, 116.21));
    await expect(page.locator('#terrain-elevation')).toContainText('184.0 米', { timeout: 15000 });
    await expect(page.locator('#terrain-elevation')).toContainText('数据源：Open-Elevation');
    await expect(page.locator('#terrain-elevation')).toContainText('自动切换');
    await expect(page.locator('#terrain-stats')).toContainText('最高 268.0');
    expect(chunkSizes).toEqual([30, 30, 30, 30, 30, 19]);
  });

  test('9 子项通俗解释/判断标准可见，未采样解读为占位、采样后生成实测解读', async ({ page }) => {
    await stubLeaflet(page);
    await stubElevationSuccess(page);
    await gotoPage(page, '#/terrain');
    const items = page.locator('#terrain-items .terrain-item');
    await expect(items).toHaveCount(9);
    for (let i = 0; i < 9; i++) {
      await expect(items.nth(i)).toContainText('通俗解释：');
      await expect(items.nth(i)).toContainText('判断标准：');
      await expect(items.nth(i)).toContainText('采样后自动解读');
    }
    await expect(page.locator('#terrain-items')).toContainText('明堂是房子或坟前面的空地');
    await expect(page.locator('#terrain-items')).toContainText('水口是水流出去的口子');
    await expect(page.locator('#terrain-map')).toHaveAttribute('data-ready', 'true');
    await page.evaluate(() => window.__terrainStubClick(40.04, 116.21));
    await expect(page.locator('#terrain-elevation')).toContainText('184.0 米', { timeout: 15000 });
    for (const id of ['ridge', 'lailong', 'mouth', 'shashui', 'mingtang', 'anshan', 'sha', 'caiyun', 'jiexue']) {
      await expect(page.locator('#terrain-explain-' + id)).toContainText('本次采样');
    }
    await expect(page.locator('#terrain-explain-ridge')).toContainText('疑似');
    await expect(page.locator('#terrain-explain-caiyun')).toContainText('不保证财运');
    const itemsText = await page.locator('#terrain-items').textContent();
    expect(itemsText).not.toMatch(/必发财|大吉|大凶/);
  });

  test('底图三层切换 + 山体阴影开关 + 图例与离线说明可见', async ({ page }) => {
    await stubLeaflet(page);
    await stubElevationSuccess(page);
    await gotoPage(page, '#/terrain');
    await expect(page.locator('#terrain-map')).toHaveAttribute('data-ready', 'true');
    const sat = page.locator('[data-base-layer="satellite"]');
    const ter = page.locator('[data-base-layer="terrain"]');
    const street = page.locator('[data-base-layer="street"]');
    await expect(sat).toBeVisible();
    await expect(sat).toContainText('卫星影像');
    await expect(ter).toContainText('地形等高线');
    await expect(street).toContainText('街道地图');
    await expect(sat).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#terrain-layer-status')).toContainText('无法内置全国离线图');
    await expect(page.locator('#terrain-legend')).toContainText('靠山最高峰');
    await expect(page.locator('#terrain-legend')).toContainText('疑似山脊走向');
    await expect(page.locator('#terrain-legend')).toContainText('候选穴位须现场复核、不保证吉凶');
    await ter.click();
    await expect(ter).toHaveAttribute('aria-pressed', 'true');
    await expect(sat).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#terrain-layer-status')).toContainText('地形等高线');
    await street.click();
    await expect(page.locator('#terrain-layer-status')).toContainText('街道地图');
    await sat.click();
    const hs = page.locator('#btn-terrain-hillshade');
    await expect(hs).toContainText('山体阴影');
    await hs.click();
    await expect(hs).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#terrain-layer-status')).toContainText('山体阴影');
    const tileUrls = await page.evaluate(() => (window.__terrainStubTileLayers || []).map((l) => l.arg));
    expect(tileUrls).toContain('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}');
    expect(tileUrls).toContain('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png');
    expect(tileUrls).toContain('https://tile.openstreetmap.org/{z}/{x}/{y}.png');
    expect(tileUrls).toContain('https://server.arcgisonline.com/ArcGIS/rest/services/Elevation/World_Hillshade/MapServer/tile/{z}/{y}/{x}');
    const attributions = await page.evaluate(() => (window.__terrainStubTileLayers || []).map((l) => l.opts.attribution).join(' '));
    expect(attributions).toContain('Esri');
    expect(attributions).toContain('OpenTopoMap');
    expect(attributions).toContain('OpenStreetMap');
  });

  test('地名注记：卫星层默认叠加、开关可关、切走移除切回按开关恢复', async ({ page }) => {
    await stubLeaflet(page);
    await stubElevationSuccess(page);
    await gotoPage(page, '#/terrain');
    await expect(page.locator('#terrain-map')).toHaveAttribute('data-ready', 'true');
    const labelsBtn = page.locator('#btn-terrain-labels');
    await expect(labelsBtn).toContainText('地名注记');
    await expect(labelsBtn).toHaveAttribute('aria-pressed', 'true');
    const onMapUrls = () => page.evaluate(() => window.__terrainStubMap._onMap.map((l) => l.arg));
    const LABELS_URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';
    expect(await onMapUrls()).toContain(LABELS_URL);
    const labelsAttribution = await page.evaluate(() =>
      (window.__terrainStubTileLayers || []).filter((l) => l.arg.indexOf('World_Boundaries_and_Places') >= 0)
        .map((l) => l.opts.attribution).join(' '));
    expect(labelsAttribution).toContain('Esri');
    await expect(page.locator('#terrain-legend')).toContainText('地名注记');
    /* 关闭注记 → 卫星层上移除 */
    await labelsBtn.click();
    await expect(labelsBtn).toHaveAttribute('aria-pressed', 'false');
    expect(await onMapUrls()).not.toContain(LABELS_URL);
    /* 关着切到地形再切回卫星 → 仍不叠加（按开关状态） */
    await page.locator('[data-base-layer="terrain"]').click();
    expect(await onMapUrls()).not.toContain(LABELS_URL);
    await page.locator('[data-base-layer="satellite"]').click();
    expect(await onMapUrls()).not.toContain(LABELS_URL);
    /* 重新开启 → 卫星层恢复叠加；开着切街道 → 移除（自带文字不叠） */
    await labelsBtn.click();
    await expect(labelsBtn).toHaveAttribute('aria-pressed', 'true');
    expect(await onMapUrls()).toContain(LABELS_URL);
    await page.locator('[data-base-layer="street"]').click();
    expect(await onMapUrls()).not.toContain(LABELS_URL);
    await expect(page.locator('#terrain-layer-status')).toContainText('不叠加注记层');
    await page.locator('[data-base-layer="satellite"]').click();
    expect(await onMapUrls()).toContain(LABELS_URL);
    const state = await page.evaluate(() => window.TerrainMap.getState());
    expect(state.labelsOn).toBe(true);
  });

  test('地点搜索：Photon 主源地名防抖出结果，点选定位放大并自动采样（结果文本纯文本）', async ({ page }) => {
    await stubLeaflet(page);
    await stubElevationSuccess(page);
    const photonUrls = await stubPhoton(page, () => ([
      photonFeature('西庄村', 40.17, 114.10, { city: '张家口市', county: '阳原县', state: '河北省', type: 'village' }),
      photonFeature('<img src=x onerror=alert(1)>村', 39.8, 114.5, { city: '蔚县', state: '河北省', type: 'village' }),
    ]));
    const nominatimUrls = await stubNominatim(page, () => []);
    await gotoPage(page, '#/terrain');
    await expect(page.locator('#terrain-map')).toHaveAttribute('data-ready', 'true');
    await expect(page.locator('#terrain-search-status')).toContainText('主源 Photon，失败自动切换 Nominatim');
    await expect(page.locator('#terrain-search-status')).toContainText('同名村多，看清结果里的市县');
    await page.locator('#terrain-search-input').fill('阳原县西庄村');
    const results = page.locator('#terrain-search-results .terrain-search-result');
    await expect(results).toHaveCount(2, { timeout: 10000 });
    await expect(results.first()).toContainText('西庄村, 张家口市, 阳原县');
    await expect(page.locator('#terrain-search-status')).toContainText('找到 2 个结果');
    await expect(page.locator('#terrain-search-status')).toContainText('搜索源：Photon');
    /* XSS：接口文本按纯文本呈现，不生成 img 元素 */
    await expect(page.locator('#terrain-search-results img')).toHaveCount(0);
    await expect(results.nth(1)).toContainText('<img src=x onerror=alert(1)>村');
    expect(photonUrls.length).toBe(1);
    expect(photonUrls[0].searchParams.get('q')).toBe('阳原县西庄村');
    expect(photonUrls[0].searchParams.get('limit')).toBe('5');
    expect(photonUrls[0].searchParams.get('lat')).toBeNull();
    expect(nominatimUrls.length).toBe(0);
    await results.first().click();
    await expect(page.locator('#terrain-coords')).toContainText('40.170000');
    await expect(page.locator('#terrain-coords')).toContainText('114.100000');
    await expect(page.locator('#terrain-elevation')).toContainText('184.0 米', { timeout: 15000 });
    await expect(page.locator('#terrain-search-status')).toContainText('已定位：西庄村');
    await expect(page.locator('#terrain-search-status')).toContainText('搜索源：Photon');
    const view = await page.evaluate(() => window.__terrainStubView);
    expect(view).toEqual([[40.17, 114.1], 13]);
  });

  test('地点搜索：县+村查不准自动村名+lat/lon 偏置重试（Photon），重试结果优先', async ({ page }) => {
    await stubLeaflet(page);
    await stubElevationSuccess(page);
    const photonUrls = await stubPhoton(page, (q) => (q === '阳原县西庄村'
      ? [photonFeature('阳原县', 40.10, 114.15, { city: '张家口市', state: '河北省', type: 'county' })]
      : [photonFeature('西庄村', 40.17, 114.10, { city: '张家口市', county: '阳原县', state: '河北省', type: 'village' })]));
    const nominatimUrls = await stubNominatim(page, () => []);
    await gotoPage(page, '#/terrain');
    await expect(page.locator('#terrain-map')).toHaveAttribute('data-ready', 'true');
    await page.locator('#terrain-search-input').fill('阳原县西庄村');
    const results = page.locator('#terrain-search-results .terrain-search-result');
    await expect(results.first()).toContainText('西庄村, 张家口市, 阳原县', { timeout: 15000 });
    await expect(page.locator('#terrain-search-status')).toContainText('已按「西庄村」在当前地图范围附近重试');
    await expect(page.locator('#terrain-search-status')).toContainText('搜索源：Photon');
    expect(photonUrls.length).toBe(2);
    expect(photonUrls[1].searchParams.get('q')).toBe('西庄村');
    /* stub 地图范围 west113.9/south40.0/east114.3/north40.3 → 中心 40.15,114.10 */
    expect(photonUrls[1].searchParams.get('lat')).toBe('40.150000');
    expect(photonUrls[1].searchParams.get('lon')).toBe('114.100000');
    expect(nominatimUrls.length).toBe(0);
  });

  test('地点搜索：Photon 不可达自动切 Nominatim，状态标注切换且点选采样', async ({ page }) => {
    await stubLeaflet(page);
    await stubElevationSuccess(page);
    const photonUrls = await stubPhoton(page, () => ({ abort: true }));
    const nominatimUrls = await stubNominatim(page, () => ([
      { display_name: '西庄村, 东井集镇, 阳原县, 张家口市', lat: '40.170000', lon: '114.100000', addresstype: 'village' },
    ]));
    await gotoPage(page, '#/terrain');
    await expect(page.locator('#terrain-map')).toHaveAttribute('data-ready', 'true');
    await page.locator('#terrain-search-input').fill('阳原县西庄村');
    const results = page.locator('#terrain-search-results .terrain-search-result');
    await expect(results).toHaveCount(1, { timeout: 15000 });
    await expect(results.first()).toContainText('西庄村, 东井集镇, 阳原县');
    await expect(page.locator('#terrain-search-status')).toContainText('主源 Photon 不可用，已切换 Nominatim');
    expect(photonUrls.length).toBe(1);
    expect(nominatimUrls.length).toBe(1);
    expect(nominatimUrls[0].searchParams.get('format')).toBe('jsonv2');
    expect(nominatimUrls[0].searchParams.get('limit')).toBe('5');
    expect(nominatimUrls[0].searchParams.get('accept-language')).toBe('zh-CN');
    expect(nominatimUrls[0].searchParams.get('q')).toBe('阳原县西庄村');
    await results.first().click();
    await expect(page.locator('#terrain-coords')).toContainText('40.170000');
    await expect(page.locator('#terrain-elevation')).toContainText('184.0 米', { timeout: 15000 });
    await expect(page.locator('#terrain-search-status')).toContainText('搜索源：Nominatim');
  });

  test('地点搜索：Photon 无可用结果切 Nominatim 村名重试，标注无结果切换', async ({ page }) => {
    await stubLeaflet(page);
    await stubElevationSuccess(page);
    const photonUrls = await stubPhoton(page, () => []);
    const nominatimUrls = await stubNominatim(page, (q) => (q === '阳原县西庄村'
      ? [{ display_name: '阳原县, 张家口市, 河北省, 中国', lat: '40.100000', lon: '114.150000', addresstype: 'county' }]
      : [{ display_name: '西庄村, 东井集镇, 阳原县, 张家口市', lat: '40.170000', lon: '114.100000', addresstype: 'village' }]));
    await gotoPage(page, '#/terrain');
    await expect(page.locator('#terrain-map')).toHaveAttribute('data-ready', 'true');
    await page.locator('#terrain-search-input').fill('阳原县西庄村');
    const results = page.locator('#terrain-search-results .terrain-search-result');
    await expect(results.first()).toContainText('西庄村, 东井集镇, 阳原县', { timeout: 20000 });
    await expect(page.locator('#terrain-search-status')).toContainText('主源 Photon 未找到可用结果，已切换 Nominatim');
    await expect(page.locator('#terrain-search-status')).toContainText('已按「西庄村」在当前地图范围附近重试');
    /* Photon 首查+村名 lat/lon 重试仍空 → Nominatim 首查+村名 viewbox 重试 */
    expect(photonUrls.length).toBe(2);
    expect(photonUrls[1].searchParams.get('q')).toBe('西庄村');
    expect(photonUrls[1].searchParams.get('lat')).toBe('40.150000');
    expect(nominatimUrls.length).toBe(2);
    expect(nominatimUrls[1].searchParams.get('q')).toBe('西庄村');
    expect(nominatimUrls[1].searchParams.get('viewbox')).toBe('113.900000,40.300000,114.300000,40.000000');
    expect(nominatimUrls[1].searchParams.get('bounded')).toBe('0');
  });

  test('地点搜索：两源无结果/两源失败明示且不残留旧列表', async ({ page }) => {
    await stubLeaflet(page);
    await stubElevationSuccess(page);
    await stubPhoton(page, (q) => {
      if (q.indexOf('不存在') >= 0) return [];
      if (q.indexOf('故障') >= 0) return { status: 500 };
      return [photonFeature('西庄村', 40.17, 114.10, { city: '张家口市', county: '阳原县', state: '河北省', type: 'village' })];
    });
    await stubNominatim(page, (q) => {
      if (q.indexOf('不存在') >= 0) return [];
      if (q.indexOf('故障') >= 0) return { status: 500 };
      return [{ display_name: '西庄村, 东井集镇, 阳原县', lat: '40.170000', lon: '114.100000', addresstype: 'village' }];
    });
    await gotoPage(page, '#/terrain');
    await expect(page.locator('#terrain-map')).toHaveAttribute('data-ready', 'true');
    const results = page.locator('#terrain-search-results .terrain-search-result');
    await page.locator('#terrain-search-input').fill('阳原县西庄村');
    await expect(results).toHaveCount(1, { timeout: 10000 });
    await page.locator('#terrain-search-input').fill('不存在的村子xyz');
    await expect(page.locator('#terrain-search-status')).toContainText('未找到「不存在的村子xyz」', { timeout: 15000 });
    await expect(page.locator('#terrain-search-status')).toContainText('已切换 Nominatim');
    await expect(results).toHaveCount(0);
    await page.locator('#terrain-search-input').fill('故障村');
    await expect(page.locator('#terrain-search-status')).toContainText('搜索失败', { timeout: 15000 });
    await expect(page.locator('#terrain-search-status')).toContainText('Photon');
    await expect(page.locator('#terrain-search-status')).toContainText('Nominatim');
    await expect(page.locator('#terrain-search-status')).toContainText('未显示任何结果');
    await expect(results).toHaveCount(0);
  });

  test('地点搜索：坐标直达定位采样不走两源搜索接口，非法坐标明示', async ({ page }) => {
    await stubLeaflet(page);
    await stubElevationSuccess(page);
    const photonUrls = await stubPhoton(page, () => []);
    const urls = await stubNominatim(page, () => []);
    await gotoPage(page, '#/terrain');
    await expect(page.locator('#terrain-map')).toHaveAttribute('data-ready', 'true');
    await page.locator('#terrain-search-input').fill('91,114');
    await page.locator('#btn-terrain-search').click();
    await expect(page.locator('#terrain-search-status')).toContainText('坐标超出范围');
    expect(photonUrls.length).toBe(0);
    expect(urls.length).toBe(0);
    await page.locator('#terrain-search-input').fill('40.174388，114.107010');
    await page.locator('#btn-terrain-search').click();
    await expect(page.locator('#terrain-coords')).toContainText('40.174388');
    await expect(page.locator('#terrain-coords')).toContainText('114.107010');
    await expect(page.locator('#terrain-elevation')).toContainText('184.0 米', { timeout: 15000 });
    await expect(page.locator('#terrain-search-status')).toContainText('坐标定位');
    expect(photonUrls.length).toBe(0);
    expect(urls.length).toBe(0);
    const view = await page.evaluate(() => window.__terrainStubView);
    expect(view).toEqual([[40.174388, 114.10701], 13]);
  });

  test('快捷定位：祖坟/候选按钮可见，点击定位采样并标出四点与分析标注', async ({ page }) => {
    await stubLeaflet(page);
    await stubElevationSuccess(page);
    await gotoPage(page, '#/terrain');
    await expect(page.locator('#terrain-map')).toHaveAttribute('data-ready', 'true');
    await expect(page.locator('[data-quick-point="ancestral"]')).toContainText('祖坟标记点 40.174388,114.107010');
    await expect(page.locator('[data-quick-point="candidate-1"]')).toContainText('候选穴位 1');
    await expect(page.locator('[data-quick-point="candidate-2"]')).toContainText('候选穴位 2');
    await expect(page.locator('[data-quick-point="candidate-3"]')).toContainText('候选穴位 3');
    await expect(page.locator('#terrain-quick-status')).toContainText('候选穴位须现场复核、不保证吉凶');
    const quickTexts = await page.evaluate(() => window.__terrainStubAnnoTexts());
    expect(quickTexts.join(' ')).toContain('祖坟标记点');
    expect(quickTexts.join(' ')).toContain('候选穴位 1（须现场复核）');
    await page.locator('[data-quick-point="ancestral"]').click();
    await expect(page.locator('#terrain-coords')).toContainText('40.174388');
    await expect(page.locator('#terrain-coords')).toContainText('114.107010');
    await expect(page.locator('#terrain-elevation')).toContainText('184.0 米', { timeout: 15000 });
    const state = await page.evaluate(() => window.TerrainMap.getState());
    expect(state.baseLayerId).toBe('satellite');
    expect(state.annotationCount).toBeGreaterThan(10);
    const annoTexts = await page.evaluate(() => window.__terrainStubAnnoTexts().join(' '));
    expect(annoTexts).toContain('靠山最高峰');
    expect(annoTexts).toContain('水口最低处');
    expect(annoTexts).toContain('明堂');
    expect(annoTexts).toContain('青龙');
    expect(annoTexts).toContain('白虎');
    expect(annoTexts).toContain('玄武');
    expect(annoTexts).toContain('北方');
  });

  test('瓦片加载失败：降级提示出现', async ({ page }) => {
    await stubLeaflet(page);
    await stubElevationSuccess(page);
    await gotoPage(page, '#/terrain');
    await expect(page.locator('#terrain-map')).toHaveAttribute('data-ready', 'true');
    await page.evaluate(() => window.__terrainStubTileError());
    await expect(page.locator('#terrain-map-status')).toContainText('瓦片加载失败');
  });

  test('Leaflet CDN 失败：经纬度定位采样仍可用', async ({ page }) => {
    await page.route('**/leaflet.css', (route) => route.fulfill({ contentType: 'text/css', body: '' }));
    await page.route('**/leaflet.js', (route) => route.abort());
    await stubElevationSuccess(page);
    await gotoPage(page, '#/terrain');
    await expect(page.locator('#terrain-map-status')).toContainText('地图组件加载失败');
    await page.locator('#terrain-lat').fill('40.040000');
    await page.locator('#terrain-lng').fill('116.210000');
    await page.getByRole('button', { name: '定位查看地形' }).click();
    await expect(page.locator('#terrain-elevation')).toContainText('184.0 米');
    await expect(page.locator('#terrain-basis-ridge')).toContainText('周边最高 268.0 米');
    await expect(page.locator('#terrain-basis-ridge')).toContainText('高差 168.0 米');
  });
});

test.describe('档案抽屉与窄屏', () => {
  test('档案抽屉点行切换当前盘并跳九宫盘', async ({ page }) => {
    await gotoPage(page, '#/home');
    await page.getByRole('button', { name: '我的档案' }).click();
    const dlg = page.getByRole('dialog', { name: '我的档案' });
    await expect(dlg).toBeVisible();
    await expect(page.locator('#archive-list button')).toHaveCount(3);
    await page.locator('#archive-list').getByRole('button', { name: /A3 · 八运坐乾向巽/ }).click();
    await expect(page).toHaveURL(/#\/flying-stars\/A3/);
    await expect(page.locator('#current-chart')).toContainText('A3 · 八运坐乾向巽');
  });

  test('390px 与 320px 无横向溢出', async ({ page }) => {
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      for (const hash of ['#/home', '#/flying-stars', '#/terrain', '#/input']) {
        await gotoPage(page, hash);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `${width}px ${hash} 横向溢出`).toBeLessThanOrEqual(0);
      }
    }
  });
});
