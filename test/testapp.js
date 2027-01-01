const { chromium } = require('playwright');
const assert = require('assert');
const path = require('path');
const mock = (kind) => {
  window.__calls = [];
  const log = (name, arg) => window.__calls.push([name, arg]);
  const state = { overlay: 'prompt', 'menu-bar': 'prompt' };
  const install = { state: async () => 'available', request: async () => { log('request'); return 'installed'; }, open: async () => { log('open'); return 'opened'; } };
  if (kind === 'none') return;
  const desktop = kind === 'viewer' ? { install } : {
    install,
    permissions: { state: async (n) => state[n] },
    os: { platform: async () => (kind === 'win' ? 'win32' : 'darwin') },
    app: { dock: { setIcon: async (u) => { log('icon', u); return { written: true }; } } },
    window: { setOptions: async (o) => { if (o.alwaysOnTop) state.overlay = 'granted'; log('options', o); return { applied: 'now' }; }, show: async () => log('show') },
    tray: { set: async (o) => { state['menu-bar'] = 'granted'; log('tray', o); return true; }, remove: async () => log('remove') },
  };
  window.claude = { use: async (n) => (n === 'desktop' ? desktop : null) };
};
(async () => {
  const b = await chromium.launch();
  const open = async (kind) => {
    const ctx = await b.newContext({ timezoneId: 'Asia/Taipei', viewport: { width: 376, height: 720 }, deviceScaleFactor: 2 });
    const p = await ctx.newPage();
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.clock.install({ time: new Date('2026-12-28T15:30:00+08:00') });
    await p.addInitScript(mock, kind);
    await p.addInitScript(() => localStorage.setItem('deskWidget.v1', JSON.stringify({ salary: 50000, birth: '2000-03-15', grad: '2027-06-20' })));
    await p.goto('file://' + path.resolve(__dirname, '../dist/web/index.html'));
    await p.clock.runFor(1000);
    return { p, ctx, errors, calls: (name) => p.evaluate((n) => window.__calls.filter((c) => c[0] === n).map((c) => c[1]), name) };
  };
  /* 一般瀏覽器：沒有桌面功能，照常顯示、沒有多餘按鈕 */
  let t = await open('none');
  assert(await t.p.locator('#installBtn').isHidden() && await t.p.locator('#floatBtn').isHidden() && await t.p.locator('#platformRow').isHidden());
  assert((await t.p.textContent('#earned')).startsWith('$'));
  assert.deepStrictEqual(t.errors, []); await t.ctx.close();
  /* claude.ai 裡：只有安裝按鈕 */
  t = await open('viewer');
  assert.strictEqual(await t.p.textContent('#installBtn'), '安裝成桌面 App');
  assert.strictEqual(await t.p.locator('#platformRow').getAttribute('hidden'), null, '瀏覽器要保留留言');
  assert.strictEqual(await t.p.evaluate(() => getComputedStyle(document.getElementById('platformRow')).display), 'flex', '瀏覽器要顯示留言列');
  await t.p.click('#installBtn');
  assert.strictEqual((await t.calls('request')).length, 1);
  assert.strictEqual(await t.p.textContent('#installBtn'), '開啟桌面 App');
  assert.deepStrictEqual(t.errors, []); await t.ctx.close();
  /* App 視窗：Mac 與 Windows */
  for (const kind of ['mac', 'win']) {
    t = await open(kind);
    /* 空的標籤本來就量不到大小，所以直接看算出來的樣式 */
    assert.strictEqual(await t.p.evaluate(() => getComputedStyle(document.getElementById('platformRow')).display), 'none', 'App 視窗不顯示留言');
    assert.strictEqual(await t.p.textContent('#today'), '2026/12/28　週一');
    const [icon] = await t.calls('icon');
    assert(icon.startsWith('data:image/png') && icon.length < 256 * 1024);
    assert.deepStrictEqual(await t.calls('options'), [{ width: 376, height: 750 }]);
    assert.strictEqual((await t.calls('tray')).length, 0, '沒按之前不能要求權限');
    await t.p.click('#modeBtn');
    assert.strictEqual(await t.p.textContent('#modeBtn'), '精簡');
    assert.deepStrictEqual((await t.calls('options')).pop(), { width: 360, height: 300 });
    await t.p.click('#modeBtn');
    assert.strictEqual(await t.p.textContent('#modeBtn'), '迷你');
    assert.deepStrictEqual((await t.calls('options')).pop(), { width: 260, height: 190 });
    await t.p.click('#modeBtn');
    assert.strictEqual(await t.p.textContent('#modeBtn'), '完整');
    assert.deepStrictEqual((await t.calls('options')).pop(), { width: 376, height: 750 });
    await t.p.click('#floatBtn');
    assert.deepStrictEqual((await t.calls('options')).pop(), { width: 376, height: 750, alwaysOnTop: true });
    await t.p.click('#setBtn');
    await t.p.check('#trayBox');
    await t.p.clock.runFor(200);
    let tray = (await t.calls('tray')).pop();
    assert.strictEqual(tray.iconIsTemplate, kind === 'mac');
    assert.strictEqual('title' in tray, kind === 'mac');
    assert(/^本月已經賺到 \$[\d,]+$/.test(tray.toolTip), tray.toolTip);
    await t.p.click('#cancelBtn');
    await t.p.click('#hideBtn');
    await t.p.clock.runFor(300);
    tray = (await t.calls('tray')).pop();
    assert(tray.toolTip.includes('•'), '藏金額時選單列也要藏');
    await t.p.click('#setBtn');
    await t.p.uncheck('#trayBox');
    assert.strictEqual((await t.calls('remove')).length, 1);
    assert.deepStrictEqual(t.errors, []);
    if (kind === 'mac') { await t.p.screenshot({ path: 'app-settings.png' }); await t.p.click('#cancelBtn'); await t.p.click('#hideBtn'); await t.p.clock.runFor(1500); await t.p.screenshot({ path: 'app-window.png' }); }
    /* 清除本機資料：選單列的金額也要跟著拿掉 */
    if (await t.p.locator('#form').isHidden()) await t.p.click('#setBtn');
    await t.p.check('#trayBox');
    await t.p.clock.runFor(200);
    const removed = (await t.calls('remove')).length;
    await t.p.click('#wipeBtn');
    await t.p.click('#wipeYes');
    assert.strictEqual((await t.calls('remove')).length, removed + 1, '清除後選單列要拿掉');
    assert(!(await t.p.isChecked('#trayBox')));
    const painted = (await t.calls('tray')).length;
    await t.p.clock.runFor(61000);
    assert.strictEqual((await t.calls('tray')).length, painted, '清除後不能再更新選單列');
    assert.deepStrictEqual(await t.p.evaluate(() => Object.keys(localStorage)), []);
    assert.deepStrictEqual(t.errors, []);
    await t.ctx.close();
  }
  await b.close();
  console.log('桌面 App 版測試通過（一般瀏覽器、claude.ai 內、Mac、Windows）');
})().catch((e) => { console.error(e.message); process.exit(1); });
