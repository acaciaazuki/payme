const { chromium } = require('playwright');
const assert = require('assert');
const path = require('path');
const url = 'file://' + path.resolve(__dirname, '../dist/薪事曆.html');
const cfg = { salary: 50000, workStart: '09:00', workEnd: '18:00', workDays: [1,2,3,4,5], grad: '2027-06-20', mode: 'all', hide: false };
(async () => {
  const browser = await chromium.launch();
  const open = async (when, over = {}, opts = {}) => {
    const ctx = await browser.newContext({ timezoneId: 'Asia/Taipei', viewport: { width: 430, height: 800 }, ...opts });
    const page = await ctx.newPage();
    const errors = [], requests = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => m.type() === 'error' && errors.push(m.text()));
    page.on('request', r => !/^(file|data):/.test(r.url()) && requests.push(r.url()));
    await page.clock.setFixedTime(new Date(when));
    if (over !== null) await page.addInitScript(c => { if (!localStorage.getItem('deskWidget.v1')) localStorage.setItem('deskWidget.v1', c); }, JSON.stringify({ ...cfg, ...over }));
    await page.goto(url);
    const t = id => page.locator('#' + id).innerText().then(x => x.replace(/\s+/g, ' ').trim());
    return { page, t, errors, requests, ctx };
  };
  const cases = [
    // 時間, 設定覆蓋, 預期
    ['2026-12-24T15:30:00+08:00', {}, { offLabel: '離下班還有', offValue: '02:30:00', satValue: '2 天', longLabel: '下一個連假還有', longValue: '1 天', longName: '行憲紀念日', longRange: '12/25 到 12/27，放 3 天', gradValue: '178 天' }],
    ['2026-12-25T10:00:00+08:00', {}, { offLabel: '今天放假', longLabel: '連假中，還剩', longValue: '3 天', longRange: '放到 12/27 為止' }],
    ['2026-12-26T10:00:00+08:00', {}, { satValue: '就是今天', longValue: '2 天' }],
    ['2026-12-28T08:00:00+08:00', {}, { offLabel: '離上班還有', offValue: '01:00:00', longValue: '4 天', longName: '元旦', longRange: '1/1 到 1/3，放 3 天', satValue: '5 天' }],
    ['2026-12-28T18:00:00+08:00', {}, { offLabel: '今天下班了', offValue: '自由時間' }],
    ['2027-01-04T12:00:00+08:00', {}, { longName: '春節', longRange: '2/4 到 2/10，放 7 天' }],
    ['2027-12-27T12:00:00+08:00', {}, { longName: '元旦', longRange: '12/31 到 1/2，放 3 天' }],
    ['2028-03-01T12:00:00+08:00', {}, { longValue: '待公布' }],
    ['2027-06-20T12:00:00+08:00', {}, { gradLabel: '畢業', gradValue: '就是今天' }],
    ['2027-06-22T12:00:00+08:00', {}, { gradLabel: '畢業已經過了', gradValue: '2 天' }],
    // 大夜班：22:00 到 06:00
    ['2026-12-23T02:00:00+08:00', { workStart: '22:00', workEnd: '06:00' }, { offLabel: '離下班還有', offValue: '04:00:00' }],
    // 薪水：12 月過了一半 = 月薪一半
    ['2026-12-16T12:00:00+08:00', {}, { earned: '$25,000.00', rate: '每分鐘 +$1.12', monthNote: '月底累積到 $50,000，現在走到 50%' }],
    ['2026-12-01T00:00:00+08:00', {}, { earned: '$0.00' }],
    ['2026-12-31T23:59:59+08:00', {}, { earned: '$49,999.98' }],
    // 只算上班時間：2026/12 有 22 個上班日（12/25 放假）
    ['2026-12-01T13:30:00+08:00', { mode: 'work' }, { earned: '$1,136.36', rate: '每分鐘 +$4.21' }],
    ['2026-12-31T18:00:00+08:00', { mode: 'work' }, { earned: '$50,000.00', rate: '現在不是上班時間，暫停累積' }],
    ['2026-12-16T12:00:00+08:00', { hide: true }, { earned: '$ •••••', rate: '每分鐘 +$•••' }],
    // 自訂倒數名稱
    ['2026-12-24T15:30:00+08:00', { gradName: '去日本', grad: '2027-03-01' }, { gradLabel: '離去日本還有', gradValue: '67 天', gradNote: '2027/3/1' }],
    // 第二個倒數（考試）
    ['2026-12-24T15:30:00+08:00', {}, { examLabel: '離考試還有', examValue: '填日期' }],
    ['2026-12-24T15:30:00+08:00', { exam: '2027-01-12', examName: '期末考' }, { examLabel: '離期末考還有', examValue: '19 天', examNote: '2027/1/12' }],
    // 寶寶月齡
    ['2026-12-24T15:30:00+08:00', { birth: '2000-03-15' }, { babyValue: '321 個月又 9 天大', babyNote: '再 81 天多一歲', gradNote: '2027/6/20' }],
    ['2026-12-24T15:30:00+08:00', { birth: '2000-12-24' }, { babyValue: '312 個月大', babyNote: '今天生日快樂' }],
    ['2027-02-27T12:00:00+08:00', { birth: '2001-01-31' }, { babyValue: '312 個月又 27 天大', babyNote: '再 338 天多一歲' }],
    ['2027-02-28T12:00:00+08:00', { birth: '2001-01-31' }, { babyValue: '313 個月大', babyNote: '再 337 天多一歲' }],
    ['2027-02-28T12:00:00+08:00', { birth: '2000-02-29' }, { babyValue: '324 個月大', babyNote: '今天生日快樂' }],
    ['2027-03-14T12:00:00+08:00', { birth: '2000-03-15' }, { babyValue: '323 個月又 27 天大', babyNote: '再 1 天多一歲' }],
    ['2027-03-16T12:00:00+08:00', { birth: '2000-03-15' }, { babyValue: '324 個月又 1 天大', babyNote: '再 365 天多一歲' }],
    // 舊版留下的設定沒有生日：其他資料照常，寶寶那格請使用者填
    ['2026-12-24T15:30:00+08:00', {}, { babyValue: '填生日', gradValue: '178 天' }],
  ];
  let failed = 0;
  for (const [when, over, expect] of cases) {
    const { t, errors, requests, ctx } = await open(when, over);
    for (const [id, want] of Object.entries(expect)) {
      const got = await t(id);
      if (got !== want) { failed++; console.log('不符', when, id, JSON.stringify(got), '預期', JSON.stringify(want)); }
    }
    if (errors.length || requests.length) { failed++; console.log(when, errors, requests); }
    await ctx.close();
  }
  // 第一次開啟：填寫、儲存、重新整理後仍在
  {
    const { page, t, errors, ctx } = await open('2026-12-24T15:30:00+08:00', null);
    assert(await page.locator('#form').isVisible());
    await page.click('#form button[type=submit]');
    assert.strictEqual(await t('error'), '請填月薪（數字）。');
    await page.fill('#salary', '36000');
    await page.fill('#birth', '2030-01-01');
    await page.click('#form button[type=submit]');
    assert.strictEqual(await t('error'), '生日不能晚於今天。');
    await page.fill('#birth', '2000-03-15');
    assert.strictEqual(await page.inputValue('#gradName'), '畢業');
    await page.fill('#grad', '2027-06-20');
    await page.click('#form button[type=submit]');
    assert(await page.locator('#board').isVisible());
    await page.reload();
    assert(await page.locator('#form').isHidden());
    assert.strictEqual(await t('gradValue'), '178 天');
    assert.strictEqual(await t('babyValue'), '321 個月又 9 天大');
    await page.click('#hideBtn');
    assert.strictEqual(await t('earned'), '$ •••••');
    assert.deepStrictEqual(errors, []);
    await ctx.close();
  }
  // 顯示模式與工具列：舊設定保留、三種模式循環、偏好可儲存
  {
    const oldSettings = { salary: 42000, workStart: '08:30', workEnd: '17:30', workDays: [1,2,3,4,5], theme: 'night', hide: true };
    const { page, errors, ctx } = await open('2026-12-24T15:30:00+08:00', oldSettings);
    assert.strictEqual(await page.getAttribute('#widget', 'data-display-mode'), 'full');
    assert.strictEqual(await page.locator('#modeBtn').textContent(), '完整');
    assert.strictEqual(await page.locator('#earned').textContent(), '$ •••••');
    await page.click('#modeBtn');
    assert.strictEqual(await page.getAttribute('#widget', 'data-display-mode'), 'compact');
    assert.strictEqual(await page.locator('#modeBtn').textContent(), '精簡');
    assert(await page.locator('.off').isVisible());
    assert(await page.locator('.sat').isHidden());
    await page.click('#toolbarBtn');
    await page.uncheck('[data-toolbar-action="bwaBtn"]');
    assert(await page.locator('#bwaBtn').isHidden());
    await page.selectOption('#compactTheme', 'night');
    assert.strictEqual(await page.getAttribute('#widget', 'data-compact-theme'), 'night');
    await page.click('#modeBtn');
    assert.strictEqual(await page.getAttribute('#widget', 'data-display-mode'), 'mini');
    assert(await page.locator('.off').isHidden());
    await page.click('#modeBtn');
    assert.strictEqual(await page.getAttribute('#widget', 'data-display-mode'), 'full');
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('deskWidget.v1')));
    assert.strictEqual(saved.salary, 42000, '原薪資設定必須保留');
    assert.strictEqual(saved.workStart, '08:30');
    assert.strictEqual(saved.theme, 'night');
    assert.strictEqual(saved.hide, true);
    assert.strictEqual(saved.displayMode, 'full');
    assert.strictEqual(saved.compactTheme, 'night');
    assert.strictEqual(saved.toolbar.bwaBtn, false);
    await page.reload();
    assert.strictEqual(await page.getAttribute('#widget', 'data-display-mode'), 'full');
    assert(await page.locator('#bwaBtn').isHidden());
    assert.deepStrictEqual(errors, []);
    await ctx.close();
    console.log('完整／精簡／迷你模式、工具列偏好與舊資料遷移通過');
  }
  // 節日與節氣：到當天才換圖
  {
    const days = [
      ['2026-12-23', '冬至時節', ''], ['2026-12-24', '今天平安夜', 'xmasEve'], ['2026-12-25', '今天聖誕節', 'xmas'], ['2026-12-26', '冬至時節', ''],
      ['2026-12-22', '今天冬至', ''], ['2026-12-31', '今天跨年夜', 'countdown'], ['2027-01-01', '今天元旦', 'newyear'], ['2027-02-05', '今天除夕', 'cnyEve'], ['2027-02-06', '今天春節', 'cny'],
      ['2027-02-20', '今天元宵節', 'lantern'], ['2027-04-14', '今天泰國潑水節', 'songkran'], ['2027-06-09', '今天端午節', 'dragon'], ['2027-09-15', '今天中秋節（韓國秋夕）', 'moon'],
      ['2027-10-29', '今天印度排燈節', 'diwali'], ['2027-11-14', '今天泰國水燈節', 'loy'], ['2027-11-25', '今天感恩節', 'thanksgiving'], ['2027-03-28', '今天復活節', 'easter'], ['2027-05-09', '今天母親節', 'mother'],
    ];
    for (const [day, label, festival] of days) {
      const { page, t, errors, ctx } = await open(day + 'T12:00:00+08:00');
      assert.strictEqual(await t('occasion'), label, day);
      assert.strictEqual((await page.getAttribute('#art', 'data-key')).split('|')[1], festival, day);
      assert.deepStrictEqual(errors, []);
      await ctx.close();
    }
    // 偷看其他節日、關閉面板後回到今天、動畫開關會記住
    const { page, t, errors, ctx } = await open('2026-12-28T12:00:00+08:00');
    await page.click('#themeBtn');
    const values = await page.$$eval('#preview option', (o) => o.map((n) => n.value).filter(Boolean));
    for (const value of values) await page.selectOption('#preview', value);
    await page.selectOption('#preview', 'f:songkran');
    assert.strictEqual(await t('occasion'), '預覽：泰國潑水節');
    await page.click('#themeBtn');
    assert.strictEqual(await t('occasion'), '冬至時節');
    assert.strictEqual(await page.locator('#widget.moving').count(), 1);
    await page.click('#themeBtn');
    await page.click('#motionBtn');
    assert.strictEqual(await page.locator('#widget.moving').count(), 0);
    assert.strictEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('deskWidget.v1')).motion), false);
    assert.deepStrictEqual(errors, []);
    await ctx.close();
    console.log(`節日切換 ${days.length} 天、預覽 ${values.length} 款通過`);
  }
  // 擲筊：三種結果、聖筊連續計數、動畫開關、回儀表板
  {
    const { page, t, errors, ctx } = await open('2026-12-24T15:30:00+08:00');
    await page.click('#bwaBtn');
    assert(await page.locator('#bwa').isVisible() && await page.locator('#board').isHidden());
    assert.deepStrictEqual(await page.locator('#askTabs button').allTextContents(), ['諸葛神數', '六十甲子籤']);
    assert(await page.locator('#askZhuge').isVisible() && await page.locator('#askJiazi').isHidden() && await page.locator('#jzBtn').isHidden());
    assert.strictEqual(await page.locator('#throwBtn').count(), 0);
    await page.click('#setBtn');
    assert(await page.locator('#form').isVisible() && await page.locator('#bwa').isHidden());
    await page.click('#bwaBtn');
    assert(await page.locator('#bwa').isVisible() && await page.locator('#form').isHidden());
    const ask = async (word) => {
      await page.fill('#zgInput', word);
      await page.press('#zgInput', 'Enter');
      return [await t('zgNo'), await t('zgCalc'), (await page.locator('#zgPoem p').allTextContents()).join('')];
    };
    assert.deepStrictEqual(await ask('佑咱統'), ['第 24 籤', '佑 7 畫、咱 9 畫、統 12 畫，取個位得 792', '意孜孜，心戚戚，要平安，防出入。']);
    assert.strictEqual((await ask(' 我很 壞 '))[0], '第 31 籤');
    assert.strictEqual((await ask('王水心'))[0], '第 60 籤');
    for (const [word, message] of [['兩個', '要剛好三個字'], ['四個字喔', '要剛好三個字'], ['abc', '要寫中文字']]) {
      assert.deepStrictEqual(await ask(word), ['', '', '']);
      assert((await t('zgError')).startsWith(message), word);
    }
    // 全部 384 籤都有內容，最長的一籤在浮動視窗高度內放得下
    const stats = await page.evaluate(() => ({
      zg: ZG_POEMS.length, jz: JZ_LOTS.length,
      bad: ZG_POEMS.filter((p) => !/^[\u4e00-\u9fff，。；！？：、]{8,}[。！]$/.test(p)).length,
      longest: ZG_POEMS.map((p, i) => [p.match(/[^，。；！？：]+[，。；！？：]?/g).length, i]).sort((a, b) => b[0] - a[0])[0][1],
    }));
    assert.deepStrictEqual([stats.zg, stats.jz, stats.bad], [384, 60, 0]);
    await page.setViewportSize({ width: 360, height: 690 });
    await page.evaluate((i) => {
      const p = ZG_POEMS[i].match(/[^，。；！？：]+[，。；！？：]?/g);
      document.getElementById('zgNo').textContent = `第 ${i + 1} 籤`;
      document.getElementById('zgCalc').textContent = '龍 16 畫、鳳 14 畫、龜 16 畫，取個位得 646';
      document.getElementById('zgPoem').replaceChildren(...p.map((s) => Object.assign(document.createElement('p'), { textContent: s })));
    }, stats.longest);
    const tallest = Math.round((await page.locator('#widget').boundingBox()).height);
    console.log('最長籤詩時的面板高度', tallest);
    assert(tallest <= 690, '最長籤詩超出置頂小視窗 ' + tallest);
    // 六十甲子籤：連續三個聖筊才出籤詩，斷掉就整個重來
    await page.click('[data-ask=jiazi]');
    assert(await page.locator('#jzBtn').isVisible() && await page.locator('#askZhuge').isHidden() && await page.locator('#jzCups').isHidden());
    const state = async () => ({
      no: await t('jzNo'), button: await t('jzBtn'), poem: await page.locator('#jzPoem p').count(),
      on: await page.locator('#jzDots i.on').count(),
    });
    const draw = async () => {
      await page.evaluate(() => { const real = Math.random; Math.random = () => { Math.random = real; return 0; }; });
      await page.click('#jzBtn');
    };
    const confirmWith = async (a, b) => {
      await page.evaluate(([x, y]) => { const q = [x, y]; const real = Math.random; Math.random = () => (q.length ? q.shift() : real()); }, [a, b]);
      await page.click('#jzBtn');
      await page.waitForFunction(() => !document.getElementById('jzBtn').disabled);
      const faces = (await page.locator('#jzCups').getAttribute('data-faces')).split(',');
      assert.strictEqual(faces.filter((f) => f === 'flat').length, [a, b].filter((v) => v < 0.5).length, '筊的樣子要跟結果一致');
    };
    const YES = [0.1, 0.9], LAUGH = [0.1, 0.1], NO = [0.9, 0.9];
    await draw();
    assert.deepStrictEqual(await state(), { no: '第 1 籤 甲子', button: '擲筊', poem: 0, on: 0 });
    await confirmWith(...YES);
    await confirmWith(...YES);
    assert.deepStrictEqual(await state(), { no: '第 1 籤 甲子', button: '擲筊', poem: 0, on: 2 });
    await page.click('[data-ask=zhuge]');
    await page.click('[data-ask=jiazi]');
    assert.strictEqual((await state()).on, 2);
    await confirmWith(...YES);
    assert.deepStrictEqual(await state(), { no: '第 1 籤 甲子', button: '重新抽籤', poem: 4, on: 3 });
    assert.deepStrictEqual(await page.locator('#jzPoem p').allTextContents(), ['日出便見風雲散，', '光明清淨照世間。', '一向前途通大道，', '萬事清吉保平安。']);
    await page.setViewportSize({ width: 360, height: 690 });
    console.log('甲子籤確認後的面板高度', Math.round((await page.locator('#widget').boundingBox()).height));
    for (const [bad, name] of [[LAUGH, '笑筊'], [NO, '陰筊']]) {
      await draw();
      assert.deepStrictEqual(await state(), { no: '第 1 籤 甲子', button: '擲筊', poem: 0, on: 0 });
      await confirmWith(...YES);
      await confirmWith(...YES);
      await confirmWith(...bad);
      assert.deepStrictEqual(await state(), { no: '', button: '抽籤', poem: 0, on: 0 }, name);
      assert.strictEqual(await t('jzStatus'), `${name}，聖筊歸零。請重新抽籤。`);
    }
    await draw();
    await confirmWith(...YES);
    assert.strictEqual((await state()).on, 1);
    await page.click('#bwaBack');
    assert(await page.locator('#board').isVisible() && await page.locator('#bwa').isHidden());
    await page.click('#bwaBtn');
    assert.deepStrictEqual([await t('jzNo'), await t('zgNo'), await page.inputValue('#zgInput')], ['', '', '']);
    assert(await page.locator('#askZhuge').isVisible());
    await page.click('#bwaBack');
    await page.setViewportSize({ width: 360, height: 690 });
    assert.strictEqual(await page.evaluate(() => new Set([...document.querySelectorAll('nav button:not([hidden])')].map((b) => b.offsetTop)).size), 1, '頁首按鈕換行了');
    assert((await page.locator('header').boundingBox()).height < 70, '頁首太高');
    assert.deepStrictEqual(errors, []);
    await ctx.close();
    console.log('問神（諸葛神數、甲子籤三聖筊）通過');
  }
  // 風格：跟季節自動切換、手動選擇會記住、每款文字對比都夠清楚
  {
    for (const [when, season] of [['2027-03-10', 'spring'], ['2027-07-10', 'summer'], ['2027-10-20', 'autumn'], ['2027-12-10', 'winter']]) {
      const { page, errors, ctx } = await open(when + 'T12:00:00+08:00');
      assert.strictEqual(await page.getAttribute('#widget', 'data-theme'), season);
      assert.deepStrictEqual(errors, []);
      await ctx.close();
    }
    const { page, errors, ctx } = await open('2026-12-24T15:30:00+08:00');
    await page.click('#themeBtn');
    const low = [];
    for (const name of ['spring', 'summer', 'autumn', 'winter', 'night', 'plain']) {
      await page.click(`[data-t="${name}"]`);
      assert.strictEqual(await page.getAttribute('#widget', 'data-theme'), name);
      const ratios = await page.evaluate(() => {
        const lum = (c) => { const [r, g, b] = c.match(/\d+(\.\d+)?/g).slice(0, 3).map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
        const ratio = (a, b) => (Math.max(lum(a), lum(b)) + .05) / (Math.min(lum(a), lum(b)) + .05);
        return ['header', '.money', '.off', '.sat', '.holiday', '.baby', '.grad', '.exam'].map((sel) => {
          const n = document.querySelector(sel);
          const bg = getComputedStyle(sel === 'header' ? document.querySelector('.widget') : n).backgroundColor;
          const fg = getComputedStyle(sel === '.money' ? n.querySelector('.quiet') : n).color;
          return [sel, +ratio(fg, bg).toFixed(2)];
        });
      });
      for (const [sel, r] of ratios) if (r < 4.5) low.push(`${name} ${sel} ${r}`);
    }
    assert.deepStrictEqual(low, [], '對比不足');
    await page.reload();
    assert.strictEqual(await page.getAttribute('#widget', 'data-theme'), 'plain');
    assert.deepStrictEqual(errors, []);
    await ctx.close();
    console.log('六款風格切換、記憶與文字對比通過');
  }
  // 清除本機資料：確認後才刪，刪完就像第一次打開
  {
    const { page, t, errors, ctx } = await open('2026-12-24T15:30:00+08:00', null);
    await page.evaluate((c) => {
      localStorage.setItem('deskWidget.v1', c);
      localStorage.setItem('deskWidget.app', '{"tray":true}');
      localStorage.setItem('別人的資料', '保留');
    }, JSON.stringify({ ...cfg, birth: '2000-03-15', exam: '2027-01-05', gradName: '退休', hide: true, theme: 'night', motion: false }));
    await page.reload();
    const keys = () => page.evaluate(() => Object.keys(localStorage).sort());
    assert.strictEqual(await page.getAttribute('#form', 'autocomplete'), 'off');
    await page.click('#bwaBtn');
    await page.fill('#zgInput', '天地人');
    await page.click('#zgForm button[type=submit]');
    await page.click('#setBtn');
    await page.click('#wipeBtn');
    assert(await page.locator('#wipeAsk').isVisible() && await page.locator('#wipeStart').isHidden());
    await page.click('#wipeNo');
    assert.strictEqual((await keys()).length, 3, '按「先不要」不能刪');
    await page.click('#wipeBtn');
    await page.click('#wipeYes');
    assert.strictEqual(await t('wipeDone'), '已清除這台電腦上的資料。');
    assert.deepStrictEqual(await keys(), ['別人的資料']);
    for (const id of ['salary', 'birth', 'grad', 'exam', 'zgInput']) assert.strictEqual(await page.inputValue('#' + id), '', id);
    assert.strictEqual(await page.inputValue('#gradName'), '畢業');
    assert.strictEqual(await page.locator('#zgCalc').textContent(), '');
    assert.strictEqual(await page.getAttribute('#widget', 'data-theme'), 'winter');
    await page.click('#cancelBtn');
    assert.strictEqual(await t('earned'), '先填月薪');
    assert.strictEqual(await t('babyValue'), '填生日');
    assert.strictEqual(await t('gradValue'), '填日期');
    assert.strictEqual(await t('hideBtn'), '藏金額');
    await page.click('#setBtn');
    assert(await page.locator('#wipeDone').isHidden() && await page.locator('#wipeStart').isVisible());
    await page.reload();
    assert(await page.locator('#form').isVisible(), '重新整理後要回到第一次開啟的畫面');
    assert.deepStrictEqual(await keys(), ['別人的資料']);
    assert.deepStrictEqual(errors, []);
    await ctx.close();
    console.log('清除本機資料通過');
  }

  // 隱私權、授權與發布者：展開看得到內容，授權全文有放進去，版面不超出寬度
  {
    const { page, errors, requests, ctx } = await open('2027-01-01T10:00:00+08:00', {}, { viewport: { width: 320, height: 700 } });
    await page.click('#setBtn');
    assert(await page.locator('.publisher').isVisible());
    assert.strictEqual((await page.innerText('.publisher')).trim(), '發布者：acacia');
    assert(!(await page.locator('#privacy .doc').isVisible()), '預設應收合');
    await page.click('#privacy > summary');
    assert((await page.innerText('#privacy .doc')).includes('只存在你這台裝置的瀏覽器或 App 裡'));
    await page.click('#licenses > summary');
    const lic = await page.locator('#licenses').textContent();
    for (const must of ['SIL OPEN FONT LICENSE Version 1.1', 'PERMISSION & CONDITIONS', 'UNICODE LICENSE V3', 'AS IS', '行政院人事行政總處', 'Canva']) assert(lic.includes(must), must);
    assert(!/__[A-Z_]+__/.test(lic), '有沒換掉的占位字');
    for (const sum of await page.locator('#licenses details > summary').all()) await sum.click();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '版面超出寬度');
    assert.strictEqual(errors.length, 0, errors.join());
    assert.strictEqual(requests.length, 0, '不應對外連線');
    await ctx.close();
    console.log('隱私權、授權與發布者通過');
  }
  await browser.close();
  console.log(failed ? `失敗 ${failed} 項` : `全部通過（${cases.length} 個情境＋首次設定流程）`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
