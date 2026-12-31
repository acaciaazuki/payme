const { chromium } = require('playwright');
const assert = require('assert');
const path = require('path');
const url = 'file://' + path.resolve(__dirname, '../dist/薪事曆.html');
const cfg = { salary: 50000, workStart: '00:00', workEnd: '23:59', workDays: [0,1,2,3,4,5,6], grad: '2027-06-20', birth: '2000-03-15', mode: 'all', hide: false };
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 440, height: 700 } });
  await ctx.addInitScript(c => localStorage.setItem('deskWidget.v1', c), JSON.stringify(cfg));
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(url);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');
  const metric = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  const a = await metric(); await page.waitForTimeout(30000); const b = await metric();
  console.log(`30 秒內運算時間 ${((b.TaskDuration - a.TaskDuration) * 1000).toFixed(0)} 毫秒（約 ${((b.TaskDuration - a.TaskDuration) / 30 * 100).toFixed(2)}% 單核心），JS 記憶體 ${(b.JSHeapUsedSize / 1048576).toFixed(1)} MB`);
  // 浮動視窗
  await page.click('#floatBtn');
  await page.waitForTimeout(800);
  const state = () => page.evaluate(() => {
    const w = window.documentPictureInPicture.window;
    return { 浮動中: !!w, 金額: w?.document.getElementById('earned')?.textContent, 收起提示: !document.getElementById('away').hidden, 主頁有小工具: !!document.getElementById('widget') };
  });
  const s1 = await state(); await page.waitForTimeout(2500); const s2 = await state();
  console.log(s1, s2);
  assert(s1.浮動中 && s1.收起提示 && !s1.主頁有小工具 && s1.金額 !== s2.金額, '浮動視窗沒有持續跳動');
  await page.click('#backBtn');
  await page.waitForTimeout(800);
  const s3 = await state(); console.log(s3);
  assert(!s3.浮動中 && s3.主頁有小工具 && !s3.收起提示, '收回失敗');
  const t1 = await page.locator('#earned').innerText(); await page.waitForTimeout(2200);
  assert.notStrictEqual(t1, await page.locator('#earned').innerText(), '收回後沒有繼續跳動');
  assert.deepStrictEqual(errors, []);
  console.log('浮動開啟與收回正常');
  await browser.close();
})().catch(e => { console.error(e.message); process.exit(1); });
