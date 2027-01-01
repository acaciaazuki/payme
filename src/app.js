/* ---------- 桌面 App（從 Claude 桌面版安裝後使用） ---------- */
const $id = (id) => document.getElementById(id);

function drawIcon(size, background, ink) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d');
  if (background) { g.fillStyle = background; g.beginPath(); g.roundRect(0, 0, size, size, size * 0.22); g.fill(); }
  g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `500 ${Math.round(size * (background ? 0.68 : 0.9))}px BodoniDigits, Georgia, serif`;
  g.fillText('$', size / 2, size * 0.53);
  return canvas.toDataURL('image/png');
}

async function offerInstall(install) {
  if (!install) return;
  const button = $id('installBtn');
  const show = (state) => {
    button.dataset.state = state;
    button.hidden = !(state === 'available' || (state === 'installed' && install.open));
    button.textContent = state === 'installed' ? '開啟桌面 App' : '安裝成桌面 App';
  };
  button.addEventListener('click', async () => {
    const call = button.dataset.state === 'installed' ? install.open() : install.request();
    const result = await call.catch(() => 'failed');
    if (result === 'installed' || result === 'opened') show('installed');
    else if (result !== 'cancelled') button.textContent = '沒有成功，請再按一次';
  });
  show(await install.state().catch(() => 'unavailable'));
}

async function startApp(desktop) {
  const KEY = 'deskWidget.app';
  let pref = { top: false, tray: false };
  try { pref = { ...pref, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* 讀不到就用預設值 */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(pref)); } catch { /* 存不了就只在這次有效 */ } };
  const granted = (name) => desktop.permissions.state(name).then((s) => s === 'granted', () => false);
  document.body.classList.add('floating');
  const windows = (await desktop.os.platform().catch(() => '')) === 'win32';

  await document.fonts.load('500 160px BodoniDigits', '$').catch(() => {});
  desktop.app.dock.setIcon(drawIcon(256, '#465163', '#f3f0ea')).catch(() => {});

  /* 依顯示模式調整桌面視窗；保留置頂狀態與原本完整模式尺寸 */
  const sizeForMode = () => {
    let mode = 'full';
    try { mode = JSON.parse(localStorage.getItem('deskWidget.v1'))?.displayMode || 'full'; } catch { /* 使用完整模式 */ }
    return mode === 'mini' ? { width: 260, height: 190 }
      : mode === 'compact' ? { width: 360, height: 300 }
      : { width: 376, height: 750 };
  };
  let size = sizeForMode();
  let topped = { ...size, alwaysOnTop: true };
  const resizeForMode = () => {
    size = sizeForMode();
    topped = { ...size, alwaysOnTop: true };
    desktop.window.setOptions(pref.top ? topped : size).catch(() => {});
  };
  $id('modeBtn').addEventListener('click', resizeForMode);
  const topButton = $id('floatBtn');
  const onTop = pref.top && await granted('overlay');
  if (onTop || !pref.top) desktop.window.setOptions(onTop ? topped : size).catch(() => {});
  topButton.hidden = false;
  topButton.setAttribute('aria-pressed', String(onTop));
  topButton.addEventListener('click', async () => {
    const next = topButton.getAttribute('aria-pressed') !== 'true';
    pref.top = next; save();
    try {
      await desktop.window.setOptions(next ? topped : size);
      topButton.setAttribute('aria-pressed', String(next));
    } catch {
      pref.top = !next; save();
      topButton.textContent = '無法置頂';
    }
  });

  /* 選單列（Mac）或系統匣（Windows） */
  const box = $id('trayBox');
  const note = $id('trayNote');
  $id('trayRow').hidden = false;
  $id('trayLabel').textContent = windows ? '在右下角系統匣放圖示，滑鼠移上去看本月賺多少' : '在上方選單列顯示本月賺多少';
  let timer = 0;
  const paint = () => {
    const amount = $id('earned').textContent.replace(/\.\d\d$/, '');
    return desktop.tray.set({
      icon: windows ? drawIcon(32, '#465163', '#f3f0ea') : drawIcon(36, null, '#000000'),
      iconIsTemplate: !windows,
      ...(windows ? {} : { title: amount.slice(0, 30) }),
      toolTip: `本月已經賺到 ${amount}`.slice(0, 100),
      menu: [{ label: '打開薪事曆', click: () => desktop.window.show().catch(() => {}) }],
    });
  };
  const start = async () => {
    await paint();
    clearInterval(timer);
    timer = setInterval(() => paint().catch(() => {}), 30000);
  };
  box.addEventListener('change', async () => {
    pref.tray = box.checked; save();
    note.hidden = true;
    if (!box.checked) { clearInterval(timer); desktop.tray.remove().catch(() => {}); return; }
    try { await start(); } catch {
      box.checked = pref.tray = false; save();
      note.textContent = '沒有開成功：要在跳出的視窗按允許。';
      note.hidden = false;
    }
  });
  /* 藏金額或改月薪後，選單列跟著更新 */
  const refresh = () => setTimeout(() => { if (box.checked) paint().catch(() => {}); }, 100);
  $id('hideBtn').addEventListener('click', refresh);
  $id('form').addEventListener('submit', refresh);
  /* 清除本機資料：選單列的金額也要拿掉 */
  window.addEventListener('deskwidget:wiped', () => {
    pref = { top: false, tray: false };
    clearInterval(timer);
    box.checked = false;
    note.hidden = true;
    desktop.tray.remove().catch(() => {});
  });
  if (pref.tray && await granted('menu-bar')) { box.checked = true; start().catch(() => {}); }
}

/* 換新版時保留打到一半的三個字 */
window.claude?.hot?.snapshot(() => ({ z: $id('zgInput').value }));
window.claude?.hot?.ready((d) => { if (d?.z) $id('zgInput').value = d.z; });

(async () => {
  if (!window.claude?.use) return;
  const desktop = await window.claude.use('desktop').catch(() => null);
  /* App 視窗裡的留言框有些按鈕沒反應，浮動按鈕也會擋到畫面，所以留言只在瀏覽器顯示 */
  if (!desktop?.window) $id('platformRow').hidden = false;
  if (!desktop) return;
  if (desktop.window) await startApp(desktop);
  else await offerInstall(desktop.install);
})();
