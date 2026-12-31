const { chromium } = require('playwright');
const assert = require('assert');
const path = require('path');
const url = 'file://' + path.resolve(__dirname, '../dist/薪事曆.html');
const GL = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];

/* 數一數 3D 畫布上有多少紅色像素 */
const redPixels = (id) => `(() => {
  const d = window.documentPictureInPicture?.window?.document || document;
  const c = d.querySelector('[data-pair="${id}"]') || null;
})()`;
async function inspect(page, box) {
  return page.evaluate((name) => {
    const doc = window.documentPictureInPicture?.window?.document || document;
    const root = doc.getElementById(name);
    const canvas = root.querySelector('canvas'), svg = root.querySelector('svg');
    let red = 0;
    if (!canvas.hidden) {
      const copy = doc.createElement('canvas');
      copy.width = canvas.width; copy.height = canvas.height;
      const ctx = copy.getContext('2d');
      ctx.drawImage(canvas, 0, 0);
      const px = ctx.getImageData(0, 0, copy.width, copy.height).data;
      for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 250 && px[i] > 90 && px[i] > px[i + 1] * 2.5) red++;
    }
    return { use3d: !canvas.hidden, flatShown: !svg.hasAttribute('hidden'), red, faces: root.dataset.faces };
  }, box);
}

(async () => {
  for (const [label, args, want3d] of [['有 3D', GL, true], ['沒有 3D', ['--disable-3d-apis'], false]]) {
    const browser = await chromium.launch({ args });
    const ctx = await browser.newContext({ viewport: { width: 400, height: 760 } });
    await ctx.addInitScript(() => localStorage.setItem('deskWidget.v1', JSON.stringify({ salary: 50000, motion: true })));
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if ((m.type() === 'error' || /WebGL/i.test(m.text())) && !/GPU stall due to ReadPixels/.test(m.text())) errors.push(m.text()); });
    await page.goto(url);
    const press = async (sel) => {
      await page.click(sel);
      await page.waitForFunction((s) => !document.querySelector(s).disabled, sel, { timeout: 30000 });
    };
    await page.click('#bwaBtn');
    await page.click('[data-ask=jiazi]');
    await page.click('#jzBtn');
    let s = await inspect(page, 'jzCups');
    assert.strictEqual(s.use3d, want3d, label); assert.strictEqual(s.flatShown, !want3d, label);
    for (let i = 0; i < 3; i++) {
      await press('#jzBtn');
      s = await inspect(page, 'jzCups');
      if (want3d) assert(s.red > 1500, '3D 沒畫出來 ' + s.red);
      /* 沒過關就重新抽一支 */
      if ((await page.locator('#jzBtn').textContent()) !== '擲筊') await page.click('#jzBtn');
    }
    console.log(label, '一般視窗正常', s);

    if (want3d) {
      /* 搬到置頂小視窗後，3D 要還能畫 */
      await page.click('#floatBtn'); await page.waitForTimeout(800);
      await page.evaluate(() => { const d = window.documentPictureInPicture.window.document; d.getElementById('jzBtn').click(); });
      await page.waitForFunction(() => !window.documentPictureInPicture.window.document.getElementById('jzBtn').disabled, null, { timeout: 30000 });
      s = await inspect(page, 'jzCups');
      assert(s.use3d && s.red > 1500, '置頂視窗 3D 失效 ' + JSON.stringify(s));
      console.log('置頂小視窗正常', s);
      await page.click('#backBtn'); await page.waitForTimeout(800);
      if ((await page.locator('#jzBtn').textContent()) !== '擲筊') await page.click('#jzBtn');
      await press('#jzBtn');
      s = await inspect(page, 'jzCups');
      assert(s.use3d && s.red > 1500, '收回後 3D 失效 ' + JSON.stringify(s));
      console.log('收回後正常', s);
    }
    assert.deepStrictEqual(errors, [], label);
    await browser.close();
  }
  console.log('3D 與備援測試通過');
})().catch((e) => { console.error(e.message); process.exit(1); });
