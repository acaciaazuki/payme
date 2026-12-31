const { chromium } = require('playwright');
const assert = require('assert');
const path = require('path');
const base = 'file://' + path.resolve(__dirname, '../dist') + '/';
(async () => {
  const b = await chromium.launch();
  for (const [file, label] of [[encodeURIComponent('薪事曆.html'), '單檔版'], ['web/index.html', 'App／網頁版']]) {
    const ctx = await b.newContext({ viewport: { width: 376, height: 900 }, timezoneId: 'Asia/Taipei', locale: 'zh-TW' });
    const p = await ctx.newPage();
    const errors = [], web = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    p.on('request', (r) => { if (/^https?:/.test(r.url())) web.push(r.url()); });
    await p.goto(base + file);
    await p.evaluate(() => localStorage.setItem('deskWidget.v1', JSON.stringify({ salary: 40000 })));
    await p.reload();
    await p.click('#ventBtn');
    await p.waitForSelector('#ventStage svg');
    // 兩種玩法、三種身分、十八位角色都切過一輪並各打幾下
    for (const mode of ['beat', 'pin']) {
      await p.click(`#vent [data-v="${mode}"]`);
      for (const kind of ['granny', 'monk', 'taoist']) {
        await p.click(`#vent [data-kind="${kind}"]`);
        for (const who of await p.locator('#vent .roles button').all()) {
          await who.click();
          for (let i = 0; i < 2; i++) await p.click('#ventStage');
          assert((await p.innerText('#ventSay')).trim().length > 0, '沒有台詞');
        }
      }
    }
    // 等角色講完再打：要換成新的口訣（改名的函式有跑到）
    await p.click('#vent [data-v="beat"]');
    await p.click('#ventAgain');
    await p.waitForFunction(() => !document.getElementById('vent').classList.contains('talk'), null, { timeout: 60000 });
    const opening = await p.innerText('#ventSay');
    await p.click('#ventStage');
    await p.waitForFunction((t) => document.getElementById('ventSay').innerText !== t, opening, { timeout: 10000 });
    console.log(label, '新台詞：', (await p.innerText('#ventSay')).trim());
    // 一路打到怒氣歸零
    await p.evaluate(() => { for (let i = 0; i < 260; i++) document.getElementById('ventStage').click(); });
    await p.waitForTimeout(500);
    await p.selectOption('#ventPick', '');
    await p.fill('#ventOwn', '測試甲乙');
    const stored = await p.evaluate(() => JSON.stringify(localStorage));
    assert(!stored.includes('測試甲乙'), '打的字不應儲存');
    await p.click('#vent #ventSound');
    const keys = () => p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('deskWidget')).sort());
    const before = await keys();
    for (const k of ['deskWidget.ventRage', 'deskWidget.ventSaid3', 'deskWidget.ventMute']) assert(before.includes(k), '缺 ' + k + ' ' + before);
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '版面超出寬度');
    await p.click('#setBtn');
    assert(await p.locator('#vent').isHidden(), '切到設定時出氣要收起來');
    await p.click('#wipeBtn');
    await p.click('#wipeYes');
    assert.deepStrictEqual(await keys(), [], '清除後還有資料');
    assert.strictEqual(errors.length, 0, errors.join(' | '));
    assert.strictEqual(web.length, 0, web.join());
    console.log(label, '出氣：兩種玩法、18 位角色、怒氣歸零、清除乾淨、無錯誤、無對外連線 通過');
    await ctx.close();
  }
  await b.close();
})().catch((e) => { console.error(e.message.slice(0, 600)); process.exit(1); });
