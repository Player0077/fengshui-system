/* 风水排盘前端 E2E 冒烟（playwright-skill：getByRole、web-first 断言、禁 waitForTimeout）
 * 覆盖：8 路由切换、盘切换、宫点选/方向键、表单校验、弹窗、形势标记、档案抽屉、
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
    await expect(page.getByText('原型演示数据，非真实排盘结果。').first()).toBeVisible();
    await expect(page.locator('#archive-cards article')).toHaveCount(3);
    await expect(page.locator('#archive-cards')).toContainText('A1 · 八运坐子向午');
    await expect(page.locator('#archive-cards')).toContainText('A3 · 八运坐乾向巽');
    await expect(page.locator('#archive-cards')).toContainText('A2 · 九运坐子向午');
    await expect(page.locator('#archive-cards')).toContainText('山星口径待《沈氏玄空学》典籍裁决，Calc 该盘有 P0 分歧未解决。');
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
    await expect(page.locator('#report-summary')).toContainText('A3 格局：旺山旺向。');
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
    await expect(page.locator('#a2-warn .warn-red')).toContainText('山星口径待《沈氏玄空学》典籍裁决');
    await expect(page.locator('#chart-consistency')).toContainText('不把两者平均或混用');
    await page.getByRole('button', { name: '查看格局说明' }).click();
    const dlg = page.getByRole('dialog', { name: '格局说明' });
    await expect(dlg).toBeVisible();
    await expect(dlg).toContainText('格局（Skill 口径）：双星到坐（+ 山星反吟）');
    await expect(page.locator('#pattern-warn')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dlg).toBeHidden();
    await expect(page.getByRole('button', { name: '查看格局说明' })).toBeFocused();
  });

  test('点宫联动逐宫解读 + 方向键导航', async ({ page }) => {
    await gotoPage(page, '#/flying-stars');
    const cell = page.locator('#grid9').getByRole('gridcell', { name: /离宫 南，运星3，山星8，向星8/ });
    await cell.click();
    await expect(page.locator('#palace-detail')).toContainText('离宫（南）：运星 3、山星 8、向星 8。');
    await expect(page.locator('#palace-detail')).toContainText('[待断语库建成后补充]');
    await expect(page.locator('#palace-rows .palace-row.sel')).toContainText('离宫');
    await cell.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#grid9').getByRole('gridcell', { name: /巽宫/ })).toBeFocused();
    await page.keyboard.press('Home');
    await expect(page.locator('#grid9').getByRole('gridcell', { name: /乾宫/ })).toBeFocused();
  });

  test('流年切换：2026 全表 / 2025 只给中宫星', async ({ page }) => {
    await gotoPage(page, '#/flying-stars');
    await expect(page.locator('#annual-out')).toContainText('中 1、乾 2、兑 3、艮 4、离 5、坎 6、坤 7、震 8、巽 9');
    await page.locator('#year-seg').getByRole('button', { name: '2025' }).click();
    await expect(page.locator('#annual-out')).toContainText('2025 年流年：中宫 2。');
    await expect(page.locator('#annual-out')).toContainText('其余宫位流年分布待核对');
    await page.locator('#year-seg').getByRole('button', { name: '2024' }).click();
    await expect(page.locator('#annual-out')).toContainText('2024 年流年：中宫 3。');
  });
});

test.describe('命卦 / 八宅', () => {
  test('4 例切换 + 四吉四凶表', async ({ page }) => {
    await gotoPage(page, '#/bazhai');
    await expect(page.locator('#page-bazhai .warn')).toContainText('命卦公式与外部权威口径的对照未验证');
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
    await expect(page.locator('#err-year')).toBeVisible();
    await expect(page.locator('#err-birth')).toBeVisible();
    await expect(page.locator('#err-gender')).toBeVisible();
  });

  test('年份/度数校验：1900–2043 与 0–360', async ({ page }) => {
    await gotoPage(page, '#/input');
    await page.locator('#mtn-grid').getByRole('button', { name: '子' }).click();
    await page.getByLabel('建造 / 入住年份').fill('1899');
    await page.getByRole('button', { name: '开始排盘' }).click();
    await expect(page.locator('#err-year')).toBeVisible();
    await page.getByLabel('建造 / 入住年份').fill('2008');
    await page.getByLabel('度数（0–360，不含 360）').fill('360');
    await expect(page.locator('#err-degree')).toBeVisible();
  });

  test('兼向提示：352.5° 距下侧边界 ≤1.5°', async ({ page }) => {
    await gotoPage(page, '#/input');
    await page.getByLabel('度数（0–360，不含 360）').fill('352.5');
    await expect(page.locator('#jianxiang')).toContainText('接近兼向，请核对实测度数。');
  });

  test('朝向换算：午 → 坐子 + 填表提交跳转 A1', async ({ page }) => {
    await gotoPage(page, '#/input');
    await page.getByRole('button', { name: '我只有朝向，帮我换算' }).click();
    await page.locator('#facing-select').selectOption('午');
    await expect(page.locator('#facing-result')).toContainText('已按朝向“午”换算为坐山“子”。');
    await expect(page.getByLabel('度数（0–360，不含 360）')).toHaveValue('0');
    await page.getByLabel('建造 / 入住年份').fill('2008');
    await page.getByLabel('出生日期').fill('1990-07-01');
    await page.getByRole('radio', { name: '男' }).check();
    await page.getByRole('button', { name: '开始排盘' }).click();
    await expect(page).toHaveURL(/#\/flying-stars\/A1/);
    await expect(page.getByRole('status')).toContainText('演示：不做真实计算，已跳转九宫盘（示例盘 A1）');
  });

  test('清空表单复位', async ({ page }) => {
    await gotoPage(page, '#/input');
    await page.locator('#mtn-grid').getByRole('button', { name: '子' }).click();
    await page.getByLabel('建造 / 入住年份').fill('2008');
    await page.getByRole('button', { name: '清空表单' }).click();
    await expect(page.getByLabel('建造 / 入住年份')).toHaveValue('');
    await expect(page.getByLabel('度数（0–360，不含 360）')).toHaveValue('');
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
  test('未选日期提示 + 已选仍显示占位 + 事项占位', async ({ page }) => {
    await gotoPage(page, '#/date');
    await page.getByRole('button', { name: '查询单日通书' }).click();
    await expect(page.locator('#almanac-out')).toContainText('请先选择日期。');
    await page.locator('#almanac-date').fill('2026-02-04');
    await page.getByRole('button', { name: '查询单日通书' }).click();
    await expect(page.locator('#almanac-out')).toContainText('待填入：单日通书信息');
    await page.getByRole('button', { name: '选择事项' }).click();
    await expect(page.locator('#zeri-out')).toContainText('待核对：11 类事项名称清单');
    await expect(page.getByRole('status')).toContainText('11 类事项名称清单待核对');
  });
});

test.describe('解读 / 报告', () => {
  test('A2 报告红条 + 免费区摘要 + 解锁弹窗只画 UI', async ({ page }) => {
    await gotoPage(page, '#/report/A2');
    await expect(page.locator('#report-a2-warn')).toBeVisible();
    await expect(page.locator('#report-summary')).toContainText('A2 格局（Skill 口径）：双星到坐（+ 山星反吟）。山星口径待《沈氏玄空学》典籍裁决');
    await expect(page.locator('#report-palaces')).toContainText('中宫：[待断语库建成后补充]');
    await expect(page.locator('#page-report')).toContainText('[价格待定 — REPORT 未给出风水定价，不得编造]');
    await page.getByRole('button', { name: '解锁本盘完整解读' }).click();
    const dlg = page.getByRole('dialog', { name: '解锁本盘完整解读' });
    await expect(dlg).toBeVisible();
    await expect(dlg).toContainText('[支付未实现 — 原型只画 UI，不实现支付]');
    await page.getByRole('button', { name: '确认（演示）' }).click();
    await expect(page.locator('#unlock-result')).toContainText('[支付未实现 — 原型只画 UI，不实现支付]');
    await page.keyboard.press('Escape');
    await expect(dlg).toBeHidden();
    await expect(page.getByRole('button', { name: '解锁本盘完整解读' })).toBeFocused();
  });
});

test.describe('形势峦头', () => {
  test('9 标记点击联动详情 + 9 子项齐全', async ({ page }) => {
    await gotoPage(page, '#/terrain');
    await expect(page.locator('#terrain-items .terrain-item')).toHaveCount(9);
    const markers = [
      ['龙脉疑似走向', '龙脉疑似走向'], ['来龙去脉', '来龙去脉'],
      ['砂水', '砂水'], ['疑似结穴', '疑似结穴'], ['煞气', '煞气'],
      ['明堂', '明堂'], ['财运穴位候选区', '财运穴位候选区'],
      ['案山', '案山'], ['水口', '水口'],
    ];
    for (const [name] of markers) {
      await page.locator('.terrain-map').getByRole('button', { name, exact: true }).click();
      await expect(page.locator('#terrain-detail')).not.toContainText('请点上方示意图任一标记查看说明。');
    }
    await page.locator('.terrain-map').getByRole('button', { name: '水口', exact: true }).click();
    await expect(page.locator('#terrain-detail')).toContainText('水口：疑似水口，须人工复核确认。');
    await expect(page.locator('#terrain-detail')).toContainText('[待核对]');
    await expect(page.locator('#terrain-items')).toContainText('做不了：30 米 DEM 看不了小区级结穴');
    await expect(page.locator('#terrain-items .terrain-item').first().locator('.badge')).toContainText('疑似，须人工复核');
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

  test('人工复核复选框 + 定位按钮只 toast', async ({ page }) => {
    await gotoPage(page, '#/terrain');
    await page.getByRole('checkbox', { name: '已确认主脉' }).check();
    await expect(page.getByRole('checkbox', { name: '已确认主脉' })).toBeChecked();
    await page.getByRole('button', { name: '定位查看地形' }).click();
    await expect(page.getByRole('status')).toContainText('演示：不调用真实地图接口');
    await expect(page.locator('#terrain-sources')).toContainText('高德');
    await expect(page.locator('#terrain-sources')).toContainText('Copernicus DEM GLO-30');
    await expect(page.locator('#terrain-sources')).toContainText('OpenTopography');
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
